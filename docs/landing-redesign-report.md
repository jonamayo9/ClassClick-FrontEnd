# Renovación de la web pública de ClassClick

Fecha: 24/11/2026

Alcance: sitio público del frontend (`ClassClick-FrontEnd`). No se modificaron
reglas de negocio, pagos, permisos ni bases de datos. No se hicieron commits,
pushes, PR ni despliegues.

Informe SEO detallado: [`docs/seo-audit-report.md`](./seo-audit-report.md)
Mapa de keywords: [`docs/seo-keyword-map.md`](./seo-keyword-map.md)
Corrección comercial y plataformas: [`docs/commercial-alignment-report.md`](./commercial-alignment-report.md)

## 1. Páginas nuevas y modificadas

### Nuevas

- `/funcionalidades` — catálogo público de funcionalidades.
- `/funcionalidades/gestion-de-cuotas`
- `/funcionalidades/control-de-asistencia`
- `/funcionalidades/mercado-pago`
- `/funcionalidades/gestion-documental`
- `/funcionalidades/comunicaciones`
- `/funcionalidades/control-de-acceso`
- `/funcionalidades/carnet-digital`
- `/funcionalidades/inscripciones-y-cupos`
- `/funcionalidades/reportes`
- `/recursos` — centro de documentación comercial y funcional.
- `/recursos/descripcion-general`
- `/recursos/guia-deportiva`
- `/recursos/guia-educativa`
- `/recursos/guia-fitness`
- `/recursos/guia-natatorios`
- `/recursos/comparacion-de-soluciones`
- `/recursos/preguntas-frecuentes`
- `/recursos/prueba-y-contratacion`
- `/recursos/guia-de-implementacion`
- `/recursos/estado-de-las-soluciones`
- `/recursos/seguridad-y-datos`
- `/comparar` — comparación de las cuatro soluciones.
- `/contacto` — formulario de demo y contacto.
- Página 404 pública con `noindex`.

### Reemplazadas / actualizadas

- `/` — nueva landing principal con cuatro soluciones, capturas reales,
  funcionalidades transversales, PWA, pagos, pasos de inicio, planes, FAQ,
  contacto y footer completo.
- `/deportiva` — landing específica completa.
- `/educativa` — landing específica completa.
- `/fitness` — nueva landing pública. Los usuarios autenticados conservan el
  acceso a la aplicación; los visitantes ven la landing.
- `/natatorios` — nueva landing pública. Los usuarios autenticados conservan el
  acceso a la aplicación; los visitantes ven la landing.
- `/prueba-gratis` — metadatos, validación antispam y contenido alineado.
- Header, footer, SEO, sitemap, robots, manifest y redirects.

## 2. Contenido por vertical

### Deportiva

Alumnos y socios, familias y hermanos, cursos y profesores, asistencias y QR,
cuotas y cobranza, Mercado Pago opcional, documentación y legajos, carnet
digital, indumentaria, eventos y accesos, partidos y torneos, comunicaciones,
sponsors y página pública, reportes.

### Educativa

Instituciones y sedes, alumnos y responsables, docentes y staff, formaciones y
comisiones, materias y planes de estudio, calendario, asistencias,
calificaciones y evaluaciones, exámenes, biblioteca y materiales, tareas y
entregas, documentación y trámites, certificados con QR, comunicaciones,
finanzas y pagos, trayectoria académica.

Estado comunicado: **implementación guiada**. La documentación interna indica
que la solución está preparada pero no desplegada; la web no la presenta como
producción ni promete cobros reales sin validación.

### Fitness

Socios, grupos familiares, planes y membresías, modalidades, horarios y
calendario, inscripciones y cupos, lista de espera, asistencias, cuotas y cargos,
pagos y comprobantes, Mercado Pago opcional, documentación, portal del socio,
reportes y control de acceso según equipamiento.

Estado comunicado: módulos implementados; alcance y puesta en marcha se validan
en la prueba.

### Natatorios

Socios y grupos familiares, piletas y espacios, actividades y niveles,
profesores e instructores, horarios, cupos y sobrecupos, inscripciones y
contratos, planes y facturación, cuotas/descuentos/saldos, pagos y comprobantes,
Mercado Pago opcional, asistencias, recuperaciones, clases de prueba,
evaluaciones, control QR/NFC, natación libre, reportes y auditoría.

Estado comunicado: módulos implementados; cobros online, hardware QR/NFC y
políticas de auditoría/retención requieren validación previa.

## 3. Funcionalidades documentadas

Cada página del catálogo incluye problema, funcionamiento, alcance, beneficios,
disponibilidad por vertical, capturas cuando existen, FAQ y enlaces
relacionados. Se documentaron:

1. Gestión de cuotas.
2. Control de asistencia.
3. Mercado Pago.
4. Gestión documental.
5. Comunicaciones.
6. Control de acceso.
7. Carnet digital.
8. Inscripciones y cupos.
9. Reportes.

Clasificación vigente en la web y en `/recursos/estado-de-las-soluciones`:

- **Disponible**: módulo incluido en la plataforma, según plan y alcance.
- **Consultar**: la modalidad se define con la institución según su operación o
  el equipamiento disponible.

La versión inicial de este informe usaba tres estados (`Incluida`, `Según
configuración` y `Validación previa`). Fueron reemplazados por el modelo de dos
estados en la corrección comercial documentada en
[`docs/commercial-alignment-report.md`](./commercial-alignment-report.md).

## 4. Capturas y recursos visuales

Capturas propias utilizadas en `public/landing`:

- `admin-panel.webp`: panel de cobranza. Se redactaron la institución y datos de
  contexto; el resto es una captura real de la interfaz.
- `student-panel.webp`: portal del alumno recortado para eliminar el bloque con
  nombre/DNI. No contiene datos personales.
- `mobile-demo.webp`: panel del docente sin encabezado institucional.
- `fitness-dashboard.webp`: dashboard real de Fitness capturado en entorno local
  con datos sintéticos.
- `natatorios-dashboard.webp`: panel real de Natatorios capturado en entorno
  local con datos sintéticos.

Las capturas de Fitness y Natatorios se generan con
`scripts/capture-vertical-screenshots.mjs` y APIs simuladas. Los nombres e
importes son de demostración. No se inventaron interfaces ni se usaron capturas
genéricas como si fueran del producto.

`educativa-visual.svg` es una ilustración abstracta, no una captura. La landing
de Educativa indica que las pantallas se muestran en la demo guiada.

## 5. SEO implementado

- Título único y meta description por ruta.
- Un H1 por página y jerarquía H2/H3.
- Canonical por ruta.
- Open Graph y Twitter Cards.
- JSON-LD: `WebSite`, `Organization`, `SoftwareApplication`, `WebPage`,
  `CollectionPage`, `ContactPage`, `BreadcrumbList`, `FAQPage`, `Article`.
- Breadcrumbs visibles y estructurados.
- Enlaces internos entre soluciones, funcionalidades, recursos y contacto.
- Sitemap XML con 32 URLs generado en build.
- `robots.txt` con bloqueo de rutas privadas y de aplicación.
- `noindex` en app autenticada y en 404.
- Redirects de URLs antiguas/equivalentes en `public/_redirects`.
- Manifest y metadatos PWA actualizados.

### Auditoría SEO de las 32 páginas

`scripts/seo-audit.mjs` validó las 32 URLs públicas contra el build servido por
Nginx:

- 32/32 con status 200 y HTML prerenderizado.
- 0 titles, descriptions o H1 duplicados.
- 0 páginas con contenido similar (Jaccard de shingles ≥ 0,72).
- 0 imágenes sin atributo `alt`; 59 imágenes decorativas con `alt=""`.
- 696 comprobaciones de enlaces internos, sin enlaces roto.
- 0 fallos y 0 warnings en la última ejecución.
- Sitemap con exactamente 32 URLs.
- Rutas privadas con `X-Robots-Tag: noindex` y bloqueo en `robots.txt`.
- 404 real, 301 de URLs antiguas y ausencia de cadenas de redirección.

El detalle por URL, keywords y resultados está en
[`docs/seo-audit-report.md`](./seo-audit-report.md).

### Prerenderizado

El build ejecuta `scripts/prerender-public.mjs`:

1. Sirve el build con una shell limpia.
2. Renderiza cada ruta pública en un navegador headless.
3. Guarda HTML estático en `dist/<ruta>/index.html`.
4. Genera `dist/404.html` y `dist/sitemap.xml`.
5. Marca `data-prerender-route` para hidratar solo cuando la URL coincide.

`main.tsx` hidrata cuando hay HTML prerenderizado y la ruta coincide; en caso
contrario usa `createRoot`. Esto evita mismatches en rutas desconocidas o cuando
el hosting sirve la shell de otra ruta.

## 6. Indexabilidad

- Rutas públicas: indexables, con canonical y contenido prerenderizado.
- Rutas privadas: bloqueadas en robots y `noindex` desde `AppLayout`.
- 404: `noindex`.
- Rutas por institución (`/natatorios/:slug/...`, `/fitness/:slug/...`,
  `/educativa/:slug/...`): bloqueadas en robots.
- `/privacidad` y `/terminos` mantienen además sus HTML estáticos generados por
  los scripts existentes, con OG, Twitter y JSON-LD `WebPage` + `Organization`.
- Nginx local validado con `scripts/nginx-public-check.mjs`: 32 páginas 200,
  redirects 301, normalización de barra final, shell SPA solo para rutas
  internas, 404 real, gzip, caché y `X-Robots-Tag` en rutas privadas.
- Producción actual: el edge responde por Cloudflare y sirve un build anterior.
  `/educacion` y las rutas inexistentes devuelven 200, y `/deportiva` entrega la
  shell SPA con canonical de la home. La nueva implementación **no está
  desplegada**; no se afirma indexación ni posicionamiento.

## 7. Resultados de Lighthouse

Servidor local de producción (`dist`) con Nginx, gzip y assets limpios.
Chromium headless.

### Antes / después — home mobile simulado

| Métrica | Antes | Después |
|---|---:|---:|
| Performance | 88 | **100** |
| Accessibility | 100 | **100** |
| Best Practices | 100 | **100** |
| SEO | 100 | **100** |
| LCP | 2.9 s | **1.1 s** |
| CLS | 0 | **0** |
| TBT | 110 ms | **80 ms** |
| FCP | 2.9 s | **1.1 s** |
| Speed Index | 4.0 s | **1.7 s** |

El “antes” corresponde a la medición previa sobre servidor estático sin gzip y
con assets heredados de builds anteriores. El “después” usa Nginx con gzip,
iconos correctos y modulepreloads relativos.

### Otras páginas finales

| Página | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 80 ms |
| Home desktop | 99 | 100 | 100 | 100 | 1.0 s | 0 | 0 ms |
| `/deportiva` mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 30 ms |
| `/natatorios` mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 20 ms |
| `/funcionalidades/gestion-de-cuotas` mobile | 100 | 100 | 100 | 100 | 0.9 s | 0 | 20 ms |

### Core Web Vitals de laboratorio

- LCP: 1.1 s en home móvil; 0.9–1.1 s en páginas internas.
- CLS: 0 en todas las mediciones.
- INP: no hay dato de campo. Proxy con Event Timing API y CPU 4×:
  máximo 64 ms en menú móvil y 32 ms en formulario de contacto.
- TTFB local Nginx: 39–48 ms. TTFB de producción actual (build anterior):
  ~183 ms. No hay datos de campo de CrUX para el nuevo build.

### Causas corregidas

1. `dist` conservaba iconos de builds anteriores de 1,5 MB y 413 KB. Se agregó
   limpieza obligatoria de `dist` antes de compilar.
2. El prerender guardaba modulepreloads absolutos apuntando al puerto local
   `4176`, generando errores de consola y bloqueando precargas en producción.
   Ahora se normalizan a rutas relativas.
3. El logo de página usaba `icon-512.png` de 266 KB para 36–40 px. Se cambió a
   `icon-192.png` y se retiró la startup image de 512.
4. Se eliminaron assets no usados (`fondo-cancha.png`, imágenes de heroes
   antiguos) y se convirtieron los dashboards Fitness/Natatorios a WebP.
5. Nginx aplica gzip, caché inmutable para assets, `no-cache` para HTML y
   cabeceras de seguridad.

No se manipularon las mediciones: se ejecutaron con la misma versión de
Lighthouse/Chromium y el mismo entorno local.

## 8. Pruebas realizadas

- `npm run build`: OK. Incluye TypeScript, Vite, service worker, prerender de 32
  rutas y sitemap.
- `npm run lint`: sin warnings en los archivos nuevos/modificados. Persisten
  warnings preexistentes del proyecto en otros módulos.
- `npm test`: 16 tests, 4 archivos, todos OK.
- `npx playwright test e2e/public-landing.spec.ts`: 12/12 OK contra Nginx.
- `npx playwright test e2e/seo-public.spec.ts`: 38/38 OK contra Nginx.
  - 32 páginas públicas con status, metadatos, HTML prerenderizado y ausencia de
    noindex.
  - sitemap, robots, rutas privadas, 404 real, redirect 301 y overflow móvil.
- `scripts/seo-audit.mjs`: 32/32 páginas, 0 fallos, 0 warnings.
  - Sin titles, descriptions o H1 duplicados.
  - Sin contenido similar entre páginas.
  - 0 imágenes sin `alt`; 696 comprobaciones de enlaces internos.
- `scripts/nginx-public-check.mjs`: 32 páginas 200, 6 redirects 301, 4 shells
  SPA, 404 real, sitemap/robots, gzip, caché y cabeceras.
- `scripts/measure-inp.mjs`: proxy INP máximo 64 ms con CPU 4×.
- `e2e/responsive.spec.ts` existente: en la última ejecución completa tuvo 12
  fallos en rutas de aplicación autenticada con mocks. Los fallos corresponden a
  payloads de mock incompletos (`J.find is not a function`) en páginas no
  modificadas; no afectan las rutas públicas nuevas. No se repitió la suite
  completa después de los últimos ajustes de SEO; queda pendiente revisar esos
  mocks o ejecutarla contra backend real.

## 9. Limitaciones

- No se desplegó ni publicó nada.
- La producción actual sigue sirviendo un build anterior desde el edge
  Cloudflare: `/deportiva` devuelve la shell SPA con canonical de la home,
  `/educacion` y las rutas inexistentes responden 200. El nuevo build solo está
  validado en local.
- Nginx fue validado localmente con Docker. El edge público es Cloudflare, por lo
  que las reglas de `_redirects`, 404 y `X-Robots-Tag` deben verificarse o
  replicarse en el hosting real antes de afirmar que producción cumple.
- No hay HSTS observado en producción. Activarlo requiere autorización y
  verificación previa de subdominios.
- No se accedió a Google Search Console. Existen dos tokens TXT
  `google-site-verification` en DNS, pero no se comprobó cobertura, indexación ni
  rendimiento de campo.
- No hay datos de campo de Core Web Vitals ni de CrUX para el nuevo build. Las
  métricas de INP son un proxy de laboratorio con Event Timing API.
- No se usaron volúmenes de búsqueda ni dificultad SEO porque no hubo una
  herramienta verificable disponible en esta ejecución.
- No se modificaron precios ni condiciones comerciales; los planes muestran
  “Consultar” o “A medida” si no hay `VITE_PRICE_*`.
- El formulario de contacto usa WhatsApp como canal efectivo si no se configura
  `VITE_CONTACT_ENDPOINT`. No se creó una integración de backend nueva.
- Mercado Pago, push, correo, storage y QR/NFC no se activaron ni validaron con
  credenciales reales.
- Educativa no se presenta como desplegada.
- Las capturas de Fitness y Natatorios usan datos sintéticos y APIs simuladas.
- No se validaron las reglas de `_redirects` en el hosting de producción.
- No se ejecutaron pruebas de carga ni pruebas con usuarios reales.
- No se añadieron testimonios, clientes, estadísticas ni certificaciones.

## 10. Cambios pendientes de publicación / revisión

1. Revisar y aprobar el copy comercial y la disponibilidad de cada vertical
   (ver [`docs/commercial-alignment-report.md`](./commercial-alignment-report.md)).
2. Definir precios públicos reales si se autoriza mostrarlos.
3. Validar en el hosting real (Cloudflare y/u origen Nginx):
   - precedencia de `dist/<ruta>/index.html`;
   - `_redirects` y fallback SPA;
   - 404 real y redirects 301 sin cadenas;
   - `sitemap.xml`, `robots.txt` y `X-Robots-Tag`;
   - canonical y metadatos en el dominio real.
4. En Google Search Console:
   - confirmar la propiedad ya verificada por TXT;
   - enviar `https://classclick.com.ar/sitemap.xml`;
   - inspeccionar una URL por vertical y una funcionalidad;
   - revisar “Páginas”/cobertura, canónicas y 404;
   - esperar datos de campo de Core Web Vitals antes de conclusiones.
5. Evaluar HSTS después de confirmar que todos los subdominios usan HTTPS.
6. Ejecutar Lighthouse sobre `https://classclick.com.ar` después del despliegue.
7. QA de sesión y login después del cambio de hidratación inicial.
8. Validar Mercado Pago, QR/NFC y correo/push en entorno controlado.
9. Revisar los mocks de `e2e/responsive.spec.ts` para las rutas de aplicación.
10. Confirmar que las capturas publicadas no contienen datos de instituciones
   reales antes de la aprobación final. La captura del portal del alumno incluye
   un sponsor de terceros del entorno de demostración; revisar si se autoriza su
   publicación o reemplazarlo por una captura con sponsors vacíos.
11. Revisar legalmente la página de estado de las soluciones y las notas de
   alcance.

## Fuente de contenido

- `src/content/site.ts`: marca, contacto, planes, condiciones, capturas y
  funcionalidades compartidas.
- `src/content/verticals.ts`: contenido de las cuatro soluciones y comparación.
- `src/content/features.ts`: catálogo de funcionalidades.
- `src/content/resources.ts`: documentación comercial y guías.
- `scripts/public-routes.mjs`: rutas públicas para prerender y sitemap.

Los componentes de presentación están en
`src/components/landing/site/` y las páginas en `src/pages/landing/`.
