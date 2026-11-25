# Corrección comercial de la web pública

Fecha: 24/11/2026

Alcance: copy, metadatos y JSON-LD del sitio público de `ClassClick-FrontEnd`.
No se modificaron módulos privados, backend financiero, integraciones, permisos
ni reglas de negocio. No se hicieron commits, pushes, PR ni despliegues.

## 1. Objetivo

Alinear la comunicación pública con la matriz comercial del producto y con la
implementación verificada:

- Eliminar los estados públicos ambiguos `Validar`, `Configuración` y
  `Pendiente`.
- Comunicar Mercado Pago, documentación, carnet digital, cuotas, asistencias,
  comunicaciones, inscripciones y reportes como disponibles en las cuatro
  soluciones.
- Distinguir control de ingreso, credenciales digitales y permisos de usuario.
- Comunicar Web, PWA y aplicación Android sin afirmar una publicación en Google
  Play no verificada.
- No inventar enlaces de descarga, hardware compatible ni modalidades de acceso.

## 2. Matriz pública aplicada

| Funcionalidad | Deportiva | Educativa | Fitness | Natatorios |
|---|---|---|---|---|
| Cuotas y pagos | Disponible | Disponible | Disponible | Disponible |
| Asistencias | Disponible | Disponible | Disponible | Disponible |
| Mercado Pago | Disponible | Disponible | Disponible | Disponible |
| Documentación | Disponible | Disponible | Disponible | Disponible |
| Comunicaciones | Disponible | Disponible | Disponible | Disponible |
| Carnet digital | Disponible | Disponible | Disponible | Disponible |
| Inscripciones y cupos | Disponible | Disponible | Disponible | Disponible |
| Reportes | Disponible | Disponible | Disponible | Disponible |
| Control de acceso | Consultar | Consultar | Disponible (QR) | Disponible (QR/NFC) |

Mercado Pago se comunica como funcionalidad incluida. El texto aclara que cada
institución conecta su propia cuenta y que la conciliación mantiene el estado de
cada operación.

El modelo público de estados quedó reducido a dos valores:

- `Disponible`: la función forma parte de la plataforma según el plan y el
  alcance contratado.
- `Consultar`: la modalidad se define con la institución según su operación o el
  equipamiento disponible.

Se eliminaron las etiquetas `Incluida en la plataforma`, `Según configuración` y
`Validación previa`, junto con sus leyendas en catálogo, fichas, verticales,
comparador y centro de recursos.

## 3. Plataformas comunicadas

La web pública ahora comunica:

- **Web**: administración, docentes, profesores, recepción y equipos de gestión.
- **PWA**: instalación desde el navegador compatible.
- **App Android**: orientada a alumnos y socios.

No se afirma que la app esté publicada en Google Play ni se inventó un enlace de
descarga. La llamada a la acción indica consultar el acceso con el equipo.

### Verificación del proyecto Android

- Proyecto: `ClassClick-Mobile` (Expo / React Native).
- Nombre visible: `ClassClick`.
- Package Android: `com.systemsdevsolutions.classclick`.
- `versionCode`: 7.
- Firma local configurada en `.secrets/android-signing.properties`.
- `public/.well-known/assetlinks.json` declara el mismo package y la huella
  SHA-256 de firma.
- No se encontró una ficha pública ni un enlace `play.google.com` en los
  proyectos revisados.

### Alcance de la app Android

El código móvil resuelve inicio para Deportiva, Educativa y Fitness. Natatorios
redirige a una pantalla no soportada. Por eso la web comunica que la
administración completa y la operación de Natatorios se realizan desde Web y PWA,
sin prometer paridad móvil total.

## 4. Control de acceso: implementación verificada

- **Deportiva**: accesos para eventos y credenciales con QR. Se publica como
  `Consultar`, alineado con la matriz.
- **Fitness**: módulo de acceso genérico, credencial del socio y validación por
  QR desde la plataforma. Se publica como disponible con modalidad QR.
- **Natatorios**: módulo específico de acceso y credenciales QR/NFC. Se publica
  como disponible, aclarando que NFC requiere hardware compatible.
- **Educativa**: no se encontró un módulo central de acceso dentro de la vertical.
  Se publica como `Consultar`, no como disponibilidad universal.

La web diferencia explícitamente:

- control de ingreso;
- credencial o carnet digital;
- permisos y roles de usuario.

No se afirma que QR, NFC o credencial física funcionen de forma universal.

## 5. Contradicciones y decisiones pendientes

1. **Matriz vs. Educativa en control de acceso.** La matriz comercial indica
   disponibilidad para Educativa, pero el código no evidencia un módulo central
   de acceso en esa vertical. La web publica `Consultar` y este punto queda
   pendiente de aprobación comercial.
2. **Distribución Android.** Existe proyecto, firma y `assetlinks`, pero no hay
   evidencia de publicación en Google Play ni enlace oficial. La web comunica la
   app Android sin afirmar tienda ni URL de descarga.
3. **Natatorios en Android.** La app móvil no resuelve esa vertical. La web
   aclara que la operación de Natatorios se realiza desde Web y PWA.
4. **Modalidades de acceso.** QR está implementado; NFC depende de hardware.
   La modalidad concreta por institución debe confirmarse en la implementación.
5. **Producción.** El entorno público actual puede seguir sirviendo un build
   anterior. No se afirma indexación, publicación ni disponibilidad en producción.

## 6. Archivos principales modificados

- `src/content/site.ts`: modelo de estados, textos compartidos, FAQ y alcance.
- `src/content/features.ts`: matriz de funcionalidades, Mercado Pago, acceso,
  carnet, comunicaciones y reportes.
- `src/content/verticals.ts`: módulos y FAQ de las cuatro verticales, matriz
  comparativa y plataformas.
- `src/content/resources.ts`: guías, comparación, FAQ y página de disponibilidad.
- `src/components/landing/site/content-sections.tsx`: badges, leyendas y alcance.
- `src/components/landing/site/home-sections.tsx`: landing, plataformas y pagos.
- `src/components/landing/site/division-sections.tsx`: tarjetas de recursos.
- `src/components/landing/site/landing-footer.tsx`: plataformas en el pie.
- `src/pages/landing/features/index.tsx`: catálogo y tabla de disponibilidad.
- `src/pages/landing/features/detail.tsx`: ficha de funcionalidad.
- `src/pages/landing/compare.tsx`: comparador y sección de plataformas.
- `src/pages/landing/resources/index.tsx`: centro de recursos.
- `src/pages/landing/index.tsx`, `index.html`, `src/lib/seo-jsonld.ts`:
  metadatos, descripciones y JSON-LD.
- `src/content/terms-of-use.html`: se retiraron las notas internas de
  “publicación definitiva” y los datos registrales pendientes. El documento
  mantiene las condiciones generales y deriva las consultas legales al canal de
  soporte.
- Componentes públicos heredados (`faq-section`, `landing-hero`,
  `solution-sections`, `trust-section`, `landing-footer`): copy alineado.

## 7. Validación ejecutada

- `npx tsc -b`: sin errores.
- `npm run lint`: sin errores; se mantiene un warning previo y ajeno a estos
  cambios en `src/pages/familia/payments/page.tsx`.
- `npm test`: 16/16 tests.
- `npm run build`: build correcto y 32 rutas prerenderizadas.
- `node scripts/seo-audit.mjs` contra Nginx: 32 páginas, 0 fallos, 0 warnings,
  0 títulos/descripciones/H1 duplicados, sitemap de 32 URLs.
- `node scripts/nginx-public-check.mjs`: 32 páginas 200, 301, 404 real, gzip,
  caché, cabeceras y SPA shell correctos.
- Playwright público y SEO contra Nginx: 50/50 tests aprobados, incluidos
  metadatos, 404 real, `X-Robots-Tag`, redirects 301 y overflow a 390 px.
- Suite responsive/accessibility complementaria contra `vite preview`: 229
  tests aprobados. Los 3 tests de cabeceras/redirects que `vite preview` no
  implementa se validaron por separado contra Nginx.

## 8. Criterio de publicación

Antes de publicar, se recomienda aprobar:

- el estado público de control de acceso en Educativa;
- si existirá un enlace oficial de descarga Android y desde qué fecha;
- el alcance de la app Android para Natatorios;
- las modalidades de acceso ofrecidas comercialmente por vertical.
