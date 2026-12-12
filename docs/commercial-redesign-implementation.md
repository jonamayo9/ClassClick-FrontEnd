# Rediseño del sitio comercial — implementación

Estado: implementado en la rama local `feature/commercial-website-redesign` (worktree `ClassClick-FrontEnd-commercial`). **Sin commits ni despliegues.**

## 1. Alcance

Rediseño completo del sitio público con la dirección visual aprobada (propuesta C) y doce demos interactivas:

- Home comercial, cuatro landings verticales (Deportiva, Educativa, Fitness, Natatorios), catálogo y detalle de funcionalidades, recursos y detalle, comparador, contacto, prueba gratis, legales, 404.
- Demos estáticas aisladas en `public/demo` (panel admin web, portal del alumno/socio web y app móvil por vertical).
- Sin cambios en backend, paneles privados, autenticación, PWA privada ni app nativa.

## 2. Arquitectura del cambio

| Pieza | Ubicación | Rol |
|---|---|---|
| Sistema visual | `src/components/commercial/commercial.css` | Tokens, componentes y overrides del sitio comercial |
| Shell | `src/components/commercial/shell.tsx` | Header, footer y layout (`CommercialLayout`) |
| Home | `src/components/commercial/home.tsx` | Landing principal |
| Landing vertical | `src/components/commercial/vertical.tsx` | Página data-driven por vertical |
| UI compartida | `src/components/commercial/ui.tsx` | CTA, WhatsApp, planes, FAQ, formulario comercial |
| Páginas | `src/pages/landing/**` | Contacto, catálogo, detalle, recursos, comparador, legales, 404, trial |
| Demos | `public/demo/**` | Aplicación estática servida en `/demo/` |
| Imágenes | `public/landing/commercial/*.webp` | Capturas de producto por vertical |

- `LandingLayout` deja de usarse en las páginas públicas; `Seo` se conserva con canonical, OG, Twitter, breadcrumbs y JSON-LD.
- `/demo` y `/demo/*` se resuelven con `DemoRedirect`, que redirige a `/demo/index.html` preservando el hash.
- La demo no consume backend: estado en `localStorage`, datos ficticios y botón de reinicio.

## 3. Rutas públicas

32 URLs prerenderizadas (`scripts/public-routes.mjs`): `/`, cuatro verticales, ocho funcionalidades, once recursos, `/comparar`, `/contacto`, `/prueba-gratis`, `/privacidad`, `/terminos` y `404.html`.

`/home`, `/admin`, `/login` y el resto de rutas privadas mantienen su comportamiento previo.

## 4. Prerender e hidratación

`scripts/prerender-public.mjs` genera cada ruta con Playwright y guarda el DOM ya renderizado. Ese enfoque tiene una limitación: dos nodos de texto adyacentes en React se serializan como uno solo y, al hidratar, React falla con el error #418.

Se corrigieron los casos existentes (texto + expresión dentro del mismo elemento) y se agregó una verificación automática en el prerender que avisa si vuelve a aparecer un nodo de texto adyacente:

```
[prerender] AVISO: nodos de texto adyacentes que fallarán al hidratar (error #418 de React).
```

El build actual no emite ese aviso y las 33 rutas cargan sin errores de hidratación en consola.

## 5. Validaciones ejecutadas

Todas sobre el build de producción servido estáticamente y con compresión gzip (equivalente a nginx/Cloudflare).

| Validación | Resultado |
|---|---|
| `npm run build` (`tsc -b`, `vite build`, prerender) | OK, EXIT 0, 32 URLs + 404 |
| Hidratación en 33 rutas públicas | 0 errores de consola |
| Responsive 18 rutas × 6 viewports (108 casos) | 0 overflow horizontal, 0 errores de consola |
| Móvil 7 rutas × 5 anchos × claro/oscuro (70 casos) | 0 defects; solo tablas con scroll interno intencional |
| axe-core WCAG 2.0/2.1 A+AA en 12 páginas | 0 violaciones |
| Lighthouse desktop (home, 4 verticales, contacto) | Performance 96, Accesibilidad 100, SEO 100, Best Practices 96 |
| Lighthouse demo (admin y mobile) | Performance 73/82, Accesibilidad 100, Best Practices 100, SEO 100 |
| Enlaces internos (44 hrefs) | 0 destinos inexistentes |
| Formulario de contacto | Validación por campo, sin request con datos vacíos |
| Formulario comercial (WhatsApp) | Abre `wa.me` con vertical, plan e intención |
| Regresión privada `/login`, `/admin`, `/home` | Redirigen a `/login`, sin shell comercial |
| Demo móvil (320/360/375/390/430) | Barra 51 px, sin marco de teléfono, modo inmersivo con salida, config sheet con targets ≥ 40 px |

## 6. Limitaciones conocidas

- `PublicClickyHost` intenta `https://localhost:7117/api/assistant/public/capabilities` sin backend local: `ERR_CONNECTION_REFUSED` preexistente. Afecta el puntaje de Best Practices (96) por errores de consola y no se reproduce en producción.
- Las demos consumen ancho completo en móvil y su contenido tabular usa scroll horizontal interno; es intencional.
- CLS de la demo bajo throttling simulado de Lighthouse (0.76 en admin): con red local el CLS medido es 0.0006. Se precargó la tipografía para reducirlo, pero no se refactorizó el shell de la demo.
- `public/privacidad.html` y `public/terminos.html` siguen generándose por scripts previos; las URLs canónicas `/privacidad` y `/terminos` ahora son páginas React prerenderizadas y `_redirects`/nginx apuntan a ellas.
- No se probó en dispositivos físicos ni en Play Store; la emulación móvil no reemplaza un dispositivo real.
- No se valida el envío real del formulario de contacto porque requiere backend.

## 7. Cómo reproducir

```powershell
npm ci
npm run build
node ..\..\..\AppData\Local\Temp\opencode\static-server-gzip.cjs .\dist 4178
```

Luego abrir `http://127.0.0.1:4178/`. Las demos están en `http://127.0.0.1:4178/demo/`.

## 8. Evidencia

`test-results/2026-12-10-commercial/` contiene `summary.md` y los JSON de cada validación: hidratación, responsive, móvil, axe, enlaces, formularios, panel de la demo y Lighthouse (con y sin compresión).
