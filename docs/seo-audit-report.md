# Auditoría SEO integral — ClassClick

Fecha: 24/11/2026

Alcance: 32 URLs públicas prerenderizadas, catálogo de funcionalidades, centro de
recursos, cuatro verticales, páginas legales, rutas privadas y serving con
Nginx. Sin cambios en reglas de negocio, pagos, permisos ni bases de datos. Sin
commits, pushes, PR ni despliegues.

Documentos relacionados:

- [`docs/landing-redesign-report.md`](./landing-redesign-report.md)
- [`docs/seo-keyword-map.md`](./seo-keyword-map.md)
- `test-results/seo-audit.json` (salida de la última auditoría automática)

## 1. Inventario de URLs

Públicas indexables: **32**.

| Grupo | Cantidad | URLs |
|---|---:|---|
| Home y soluciones | 5 | `/`, `/deportiva`, `/educativa`, `/fitness`, `/natatorios` |
| Comparación y contacto | 2 | `/comparar`, `/contacto` |
| Catálogo | 10 | `/funcionalidades` + 9 funcionalidades |
| Recursos | 11 | `/recursos` + 10 artículos |
| Conversión | 1 | `/prueba-gratis` |
| Legal | 2 | `/privacidad`, `/terminos` |
| 404 | 1 | `/404.html` (no indexable) |

Rutas privadas principales verificadas: `/admin`, `/login`, `/student`,
`/fitness/:slug/...`, `/natatorios/:slug/...`, `/educativa/:slug/...`.

Sitemap: `https://classclick.com.ar/sitemap.xml`, 32 URLs exactas, sin URLs
extra.

## 2. Estado SEO de cada página

Auditoría automática contra Nginx local con gzip y `dist` limpio.

| URL | HTTP | Title (car.) | Description (car.) | H1 | H2/H3 | Datos estructurados | Indexabilidad |
|---|---|---:|---:|---:|---:|---|---|
| `/` | 200 | 51 | 152 | 1 | 15/17 | WebSite, Organization, SoftwareApplication, WebPage | Indexable |
| `/deportiva` | 200 | 55 | 161 | 1 | 14/41 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/educativa` | 200 | 42 | 156 | 1 | 14/43 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/fitness` | 200 | 56 | 149 | 1 | 14/41 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/natatorios` | 200 | 60 | 140 | 1 | 14/46 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/comparar` | 200 | 43 | 128 | 1 | 11/4 | WebSite, BreadcrumbList, Organization, WebPage, FAQPage | Indexable |
| `/funcionalidades` | 200 | 53 | 144 | 1 | 16/6 | WebSite, BreadcrumbList, Organization, CollectionPage | Indexable |
| `/funcionalidades/gestion-de-cuotas` | 200 | 64 | 130 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/control-de-asistencia` | 200 | 49 | 100 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/mercado-pago` | 200 | 54 | 148 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/gestion-documental` | 200 | 60 | 109 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/comunicaciones` | 200 | 63 | 117 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/control-de-acceso` | 200 | 62 | 123 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/carnet-digital` | 200 | 62 | 102 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/inscripciones-y-cupos` | 200 | 51 | 108 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/funcionalidades/reportes` | 200 | 55 | 112 | 1 | 13/7 | WebSite, BreadcrumbList, Organization, SoftwareApplication, WebPage, FAQPage | Indexable |
| `/recursos` | 200 | 48 | 125 | 1 | 12/11 | WebSite, BreadcrumbList, Organization, CollectionPage | Indexable |
| `/recursos/descripcion-general` | 200 | 54 | 125 | 1 | 9/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/guia-deportiva` | 200 | 38 | 144 | 1 | 12/0 | WebSite, BreadcrumbList, Organization, Article, WebPage, FAQPage | Indexable |
| `/recursos/guia-educativa` | 200 | 38 | 166 | 1 | 12/0 | WebSite, BreadcrumbList, Organization, Article, WebPage, FAQPage | Indexable |
| `/recursos/guia-fitness` | 200 | 36 | 124 | 1 | 12/0 | WebSite, BreadcrumbList, Organization, Article, WebPage, FAQPage | Indexable |
| `/recursos/guia-natatorios` | 200 | 39 | 150 | 1 | 13/0 | WebSite, BreadcrumbList, Organization, Article, WebPage, FAQPage | Indexable |
| `/recursos/comparacion-de-soluciones` | 200 | 52 | 127 | 1 | 8/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/preguntas-frecuentes` | 200 | 34 | 132 | 1 | 11/3 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/prueba-y-contratacion` | 200 | 42 | 101 | 1 | 9/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/guia-de-implementacion` | 200 | 44 | 113 | 1 | 10/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/estado-de-las-soluciones` | 200 | 38 | 121 | 1 | 11/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/recursos/seguridad-y-datos` | 200 | 46 | 97 | 1 | 9/0 | WebSite, BreadcrumbList, Organization, Article, WebPage | Indexable |
| `/contacto` | 200 | 41 | 113 | 1 | 5/0 | WebSite, BreadcrumbList, Organization, ContactPage, WebPage, FAQPage | Indexable |
| `/prueba-gratis` | 200 | 36 | 138 | 1 | 1/0 | WebSite, BreadcrumbList, Organization, WebPage | Indexable |
| `/privacidad` | 200 | 35 | 156 | 1 | 17/0 | WebPage, Organization | Indexable |
| `/terminos` | 200 | 35 | 154 | 1 | 27/0 | WebPage, Organization | Indexable |

Resumen:

- Titles: 34–64 caracteres; promedio 48.
- Descriptions: 97–166 caracteres; promedio 130.
- Un H1 por página.
- 0 titles, descriptions o H1 duplicados.
- 0 pares de páginas con similitud ≥ 0,72.
- 80 imágenes; 0 sin atributo `alt`; 59 decorativas con `alt=""`.
- 696 comprobaciones de enlaces internos; 0 roto.
- 0 fallos y 0 warnings en la última ejecución.

## 3. Palabra clave principal por URL

El mapa completo está en [`docs/seo-keyword-map.md`](./seo-keyword-map.md).
Resumen de asignación:

| URL | Keyword principal | Intención |
|---|---|---|
| `/` | software de gestión para instituciones | Comercial / informativa |
| `/deportiva` | software para clubes deportivos | Comercial |
| `/educativa` | software de gestión educativa | Comercial |
| `/fitness` | software para gimnasios | Comercial |
| `/natatorios` | software para natatorios | Comercial |
| `/funcionalidades` | funcionalidades de software de gestión institucional | Informativa / comercial |
| `/funcionalidades/gestion-de-cuotas` | software para cobro de cuotas | Comercial |
| `/funcionalidades/control-de-asistencia` | software para gestión de asistencias | Comercial |
| `/funcionalidades/mercado-pago` | Mercado Pago para cuotas | Comercial |
| `/funcionalidades/gestion-documental` | gestión documental para instituciones | Comercial |
| `/funcionalidades/comunicaciones` | comunicaciones para instituciones | Comercial |
| `/funcionalidades/control-de-acceso` | control de acceso QR/NFC | Comercial |
| `/funcionalidades/carnet-digital` | carnet digital para alumnos y socios | Comercial |
| `/funcionalidades/inscripciones-y-cupos` | inscripciones y cupos para actividades | Comercial |
| `/funcionalidades/reportes` | reportes de gestión | Comercial |
| `/comparar` | comparar software de gestión | Informativa / comercial |
| `/recursos` | recursos de gestión institucional | Informativa |
| `/contacto` | contacto software de gestión | Transaccional |
| `/prueba-gratis` | prueba gratis software de gestión | Transaccional |

No se asignaron volúmenes ni dificultades: no hubo una herramienta verificable
de keywords disponible en esta ejecución. La competencia del mapa es una
estimación cualitativa, no una métrica.

## 4. Problemas encontrados

1. `dist` conservaba iconos de builds anteriores: `icon-512.png` de 1,5 MB,
   `favicon.png` e `icon-192.png` de 413 KB. Lighthouse los descargaba.
2. El prerender guardaba `modulepreload` absolutos con
   `http://127.0.0.1:4176`, generando `ERR_CONNECTION_REFUSED` y bloqueando
   precargas en el dominio real.
3. El logo de página usaba `icon-512.png` de 266 KB para 36–40 px.
4. `fondo-cancha.png` (1,5 MB) y varias imágenes de heroes antiguos se copiaban
   al deploy sin usarse.
5. `/privacidad` y `/terminos` no tenían OG/Twitter ni `Organization` en JSON-LD.
6. `/prueba-gratis` no tenía H2.
7. Algunas descriptions superaban 160–170 caracteres y el title de `/comparar`
   tenía un carácter corrupto (`gesti?n`).
8. Nginx marcaba con `X-Robots-Tag: noindex` a `/educativa`, `/fitness` y
   `/natatorios` porque el `map` usaba `$uri` y se reevaluaba tras el
   `try_files` a `index.html`. Se corrigió usando `$request_uri`.
9. La producción actual (edge Cloudflare, build anterior) devuelve 200 para
   `/educacion` y rutas inexistentes, y sirve la shell SPA con canonical de la
   home en `/deportiva`. La nueva implementación no está publicada.
10. No hay HSTS observado en producción.

## 5. Correcciones implementadas

- Limpieza obligatoria de `dist` antes de compilar (`scripts/clean-dist.mjs`).
- Normalización de URLs absolutas del prerender a rutas relativas.
- Logo de página a `icon-192.png`; eliminación de startup image de 512.
- Eliminación de assets no usados y conversión de dashboards a WebP.
- Nginx con gzip, caché de assets, `no-cache` de HTML, cabeceras de seguridad,
  404 real, 301 y `X-Robots-Tag` para rutas internas.
- `_redirects` sin catch-all global: rutas SPA explícitas para permitir 404 real
  en Cloudflare Pages/Netlify.
- Títulos y descriptions alineados a keywords, sin duplicados.
- OG/Twitter y JSON-LD `Organization` en legales estáticos.
- H2 en `/prueba-gratis`.
- Corrección de encoding en el title de `/comparar`.
- `X-Robots-Tag` corregido para no aplicar `noindex` a landings públicas.
- Auditoría automática de 32 páginas y E2E SEO de 38 verificaciones.

## 6. Datos estructurados

Tipos implementados y validados:

- `WebSite`: global.
- `Organization`: global y en páginas legales.
- `SoftwareApplication`: home, verticales y funcionalidades.
- `WebPage`: páginas comerciales y legales.
- `CollectionPage`: catálogo y centro de recursos.
- `ContactPage`: contacto.
- `BreadcrumbList`: verticales, funcionalidades, recursos, comparación,
  contacto y prueba.
- `FAQPage`: solo donde hay FAQ visible; se validó que las preguntas del schema
  aparezcan en el contenido.
- `Article`: artículos de recursos con `headline`, `datePublished`,
  `dateModified` y `author`.

No se agregaron reseñas, ratings, precios, testimonios ni datos de empresas que
no estén visibles. Google puede no mostrar rich results de FAQ en sitios
comerciales; el marcado se mantiene porque describe contenido visible y no se
usa como promesa de resultado.

## 7. Resultados Lighthouse antes/después

### Home mobile simulado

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

### Otras mediciones finales

| Página | Performance | A11y | BP | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home desktop | 99 | 100 | 100 | 100 | 1.0 s | 0 | 0 ms |
| `/deportiva` mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 30 ms |
| `/natatorios` mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 20 ms |
| `/funcionalidades/gestion-de-cuotas` mobile | 100 | 100 | 100 | 100 | 0.9 s | 0 | 20 ms |

## 8. Core Web Vitals

- **LCP**: 1.1 s en home móvil; 0.9–1.1 s en páginas internas medidas.
- **CLS**: 0 en todas las mediciones.
- **INP**: sin dato de campo. Proxy con Event Timing API y CPU 4×: máximo 64 ms
  en menú móvil y 32 ms en formulario de contacto.
- **TTFB**: 39–48 ms en Nginx local; ~183 ms en producción actual (build
  anterior). No hay CrUX del nuevo build.
- **TBT**: 20–80 ms en páginas medidas; 0 ms en desktop home.

No se dispone de datos de usuarios reales; no se afirma cumplimiento de CWV de
campo. La conclusión es de laboratorio y debe validarse post-despliegue en
Search Console/CrUX.

## 9. Estado de indexabilidad

- 32 páginas públicas: indexables, con canonical propio, contenido en HTML
  inicial, H1 único, sitemap y sin `X-Robots-Tag: noindex`.
- Rutas privadas: `X-Robots-Tag: noindex, nofollow` en Nginx y bloqueo en
  `robots.txt`.
- 404: status 404 real en Nginx local y `noindex` en el HTML.
- Redirects: 301 de `/educacion`, `/deportes`, `/gimnasios`, `/natatorio`,
  `/funciones`, `/contact`; normalización de barra final; sin cadenas.
- Producción actual: **no refleja este estado**. El edge sirve un build anterior
  y no aplica 404/redirects nuevos. No se afirma indexación ni posicionamiento.
- Verificación DNS: existen dos registros TXT `google-site-verification`, lo que
  sugiere una propiedad de Search Console ya verificada. No se accedió a la
  cuenta ni se comprobó cobertura.

## 10. Recomendaciones de Google Search Console

1. Confirmar la propiedad de dominio ya verificada por TXT.
2. Enviar `https://classclick.com.ar/sitemap.xml` después del despliegue.
3. Inspeccionar una URL por vertical, una funcionalidad, un recurso y la home.
4. Revisar “Páginas”/cobertura:
   - excluidas por noindex;
   - duplicadas sin canónica;
   - 404 y soft 404;
   - redirects.
5. Revisar “Core Web Vitals” cuando existan datos de campo.
6. Configurar alertas de errores de cobertura y seguridad.
7. No solicitar indexación de las nuevas URLs hasta que producción sirva el
   build nuevo y los 404/redirects estén validados.
8. No cambiar DNS, propiedad ni verificaciones sin autorización.

## 11. Oportunidades de posicionamiento

1. **Deportiva**: “software para clubes deportivos” y “software para escuelas
   deportivas” tienen alta coincidencia con la página y el producto.
2. **Fitness**: “software para gimnasios” y “gestión de socios” son consultas
   comerciales con página específica.
3. **Natatorios**: nicho con menor competencia estimada; reforzar “software para
   escuelas de natación”.
4. **Cuotas y asistencias**: funcionalidades transversales con intención
   comercial; enlazan a las cuatro verticales.
5. **Implementación y prueba**: fondo de embudo; el centro de recursos ya cubre
   estas consultas sin páginas vacías.
6. **Enlaces internos**: mantener el enlazado contextual entre recursos,
   funcionalidades y verticales; evitar repetir la misma keyword en todas las
   páginas.

## 12. Limitaciones y acciones que requieren autorización

- Publicar el build nuevo y validar el edge real (Cloudflare/origen Nginx).
- Verificar 404, 301 y `_redirects` en producción.
- Acceder a Search Console y enviar el sitemap.
- Evaluar HSTS después de auditar subdominios.
- Definir precios públicos y condiciones comerciales.
- Validar Mercado Pago, QR/NFC, push y correo con credenciales autorizadas.
- Obtener datos de campo de CWV y tráfico orgánico antes de afirmar mejoras de
  posicionamiento.
- Revisar el sponsor de terceros visible en la captura del portal del alumno.
- Confirmar que no se publiquen capturas con datos de instituciones reales.

No se realizaron commits, pushes, PR, cambios de DNS ni despliegues. No se afirmó
indexación ni posicionamiento sin evidencia.
