# Auditoría PWA y responsive — ClassClick Frontend

Fecha: 2026-11-23  
Alcance: Deportiva, Educativa, Fitness, Natatorios + pantallas globales (login, registro, recuperación, selección de institución, SuperAdmin, perfil, configuración, notificaciones y navegación).

## 1. Método y entorno

- Inventario derivado de `src/App.tsx` (no se inventaron rutas).
- Build de producción servido con `vite preview` en `http://127.0.0.1:4173`.
- Playwright administra el servidor (`webServer`) durante toda la suite.
- Backend local no disponible (cadenas de conexión y claves vacías en `appsettings`).
  Para rutas autenticadas se usó una sesión sintética y una API simulada por
  intercepción de red (`e2e/support/session.ts`, `e2e/support/mock-api.ts`).
  Esto valida shell, navegación, tablas, formularios, modales, PWA y overflow,
  pero **no** reglas de negocio ni datos reales.
- Viewports: 320, 375, 390, 430, 768, 1024, 1280 y 1920 px.
  Se agregó horizontal 844×390 y viewport Android 393×851 con UA móvil.

## 2. Inventario de rutas

| Métrica | Valor |
| --- | ---: |
| Declaraciones `<Route>` en `App.tsx` | 358 |
| Rutas con atributo `path` | 280 |
| Patrones únicos de `path` | 223 |
| Rutas `index` | 76 |
| Redirecciones legacy `/src/pages/...` | 8 |
| Pantallas principales en la matriz de pruebas | 196 |

### Cobertura por vertical / rol

| Grupo | Rutas en matriz |
| --- | ---: |
| Público / global | 21 |
| Deportiva — administración | 24 |
| Educativa — administración | 40 |
| Fitness — administración | 21 |
| Natatorios — administración | 32 |
| Alumnos Deportiva | 7 |
| Alumnos Educativa | 9 |
| Alumnos Fitness | 7 |
| Alumnos Natatorios | 1 |
| Familias Educativa | 6 |
| Docentes | 7 |
| Profesores Deportiva | 4 |
| Delegados | 5 |
| Instructor Natatorios | 1 |
| SuperAdmin | 10 |
| Grupo / Group Admin | 1 |

No se probaron todas las rutas parametrizadas de detalle (por ejemplo cada
`id` de evento, curso, comisión, pedido o conversación). Se cubrió al menos un
ejemplo real por familia de pantalla.

## 3. Problemas encontrados y corregidos

### Navegación y layout

1. **Barra inferior Educativa renderizaba todas las secciones** (hasta ~34)
   en una fila `flex`, con accesos de pocos píxeles e imposibles de tocar en
   celular. Se limita a 5 accesos + botón “Más”.
2. El panel “Más” sólo existía para Deportiva/SuperAdmin. Se generalizó para
   Educativa, Fitness y Natatorios, manteniendo submenús y cierre al navegar.
3. El drawer móvil no cerraba con Escape, no atrapaba el foco, no bloqueaba el
   scroll de fondo y su altura desbordaba por `mt-14` sobre `inset-y-0`.
4. El header desbordaba **57 px** a 320 px (botón “Salir” con texto). Se
   compactó a icono en < 640 px y se permitió truncar el nombre de empresa.
5. La sección activa no se marcaba en rutas hijas. Se agregó detección por
   prefijo y `aria-current="page"` en sidebar, drawer y barras inferiores.
6. El panel de notificaciones tenía ancho fijo `w-80` (320 px) y se salía del
   viewport a 320 px. Ahora usa `min(20rem, 100vw - 1.5rem)`.

### Formularios, modales y accesibilidad

7. `Modal`, `ConfirmModal` y el selector de fechas móvil no bloqueaban scroll
   ni administraban foco/Escape. Se creó `useDialogBehavior` con pila de
   diálogos, foco inicial, trampa de Tab/Shift+Tab, restauración de foco y
   bloqueo de scroll compartido.
8. Se mantiene `85vh` con mejora progresiva a `85dvh` para teclados móviles y
   se agregó `overscroll-contain`.
9. Botones icono sin nombre accesible en socios Fitness/Natatorios y enlaces
   que anidaban botones. Se convirtieron en enlaces con `aria-label`.
10. `FieldLabel` de Natatorios no asociaba etiqueta y control. Ahora enlaza el
    control inmediato mediante `aria-labelledby`.
11. Select de “Tipo de cuota” del dashboard Deportiva sin nombre accesible.
12. Id duplicado `contacto` en la landing (formulario + CTA final). El CTA
    final usa `id="demo-final"`.

### Tablas y textos

13. Dos tablas dentro de modales sin contenedor de scroll horizontal
    (`admin/access`, `admin/billing`). Se agregó `overflow-x-auto`.
14. Mojibake visible en `admin/access`, `student/access-credential` y
    `lib/fitness.ts` (`Ã³`, `â€”`, `Membresía` con U+FFFD). Corregido a UTF-8.

### PWA y notificaciones

15. `manifest.json` declaraba `orientation: portrait-primary`, forzando retrato
    en PWA instalada. Ahora `any`.
16. El Service Worker hacía `skipWaiting()` en `install` y la app recargaba
    automáticamente al activarse, pudiendo interrumpir formularios o pagos.
    Ahora la versión nueva **espera**; la app muestra “Nueva versión disponible”
    y sólo recarga cuando el usuario confirma.
17. Navegación offline devolvía texto plano `Offline` (503). Ahora devuelve el
    shell cacheado o una pantalla HTML “Sin conexión” con botón Reintentar.
18. El estado de push se basaba en una marca de `localStorage` y podía quedar
    desactualizado (“Activadas” sin suscripción real). Ahora se deriva de
    `PushManager.getSubscription()` + permiso y sincroniza/limpia la marca.
19. El login pedía permiso de notificaciones automáticamente. Ahora sólo
    sincroniza si el permiso ya estaba concedido; la activación es explícita.
20. Se agregó aviso global de “Sin conexión” y `aria-live` para cambios de red.

## 4. Pruebas ejecutadas

### Archivos agregados

- `e2e/responsive.spec.ts` — 222 pruebas de rutas, viewports, navegación,
  tablas, formularios y modales.
- `e2e/pwa.spec.ts` — 6 pruebas de manifest, SW, caché, offline, actualización
  y estado de notificaciones.
- `e2e/accessibility.spec.ts` — 7 pantallas con verificación de nombres
  accesibles, `alt`, etiquetas y ids duplicados.
- `e2e/performance.spec.ts` — 4 mediciones móviles.
- `e2e/evidence.spec.ts` — 7 capturas de evidencia.
- `e2e/support/session.ts`, `e2e/support/mock-api.ts` — sesión y API sintéticas.

### Resultados

| Comando | Resultado |
| --- | --- |
| `npx tsc -b --force` | Aprobado (0 errores) |
| `npm run lint` | Aprobado (0 errores, 1 warning preexistente en `familia/payments`) |
| `npm test` | 4 archivos / 16 tests aprobados |
| `npm run build` | Aprobado |
| Suite propia (responsive + PWA + a11y + performance + dashboard) | **243/243 aprobadas** |
| Evidencia visual | **7/7 aprobadas** |
| Total declarado en `e2e/` | 319 tests en 12 archivos |
| Suite completa del repositorio | 299 aprobadas, 11 omitidas, 9 fallidas |

Las 9 fallas de la suite completa están bloqueadas por el entorno y no por las correcciones:

- `e2e/natatorios.spec.ts` (5): login real contra API.
- `e2e/educativa-stage7.spec.ts › token inválido redirige al login` (1):
  requiere que la API responda 401 para invalidar la sesión.
- `e2e/seo-public.spec.ts` (3): requieren un host que aplique `_redirects`
  (301/404 y `X-Robots-Tag`); `vite preview` no los implementa.

Las 11 omitidas requieren cuentas `E2E_*` reales y datos sembrados.

### Capturas

En `docs/audit-screenshots/`:

- `01-admin-320-header.png`
- `02-educativa-320-bottom-nav.png`
- `03-natatorios-390-cards.png`
- `04-natatorios-320-modal.png`
- `05-notificaciones-320.png`
- `06-landing-390.png`
- `07-admin-1920.png`

## 5. PWA

| Verificación | Estado |
| --- | --- |
| Manifest válido, `start_url`, `scope`, `display` | Aprobada |
| Iconos 192/512 `any` y `maskable` | Aprobada |
| Orientación libre (`any`) | Corregida y verificada |
| Service Worker registrado y controlando | Aprobada |
| Caché sin `/api`, sin tokens y sin respuestas privadas | Aprobada |
| Navegación offline informada | Aprobada |
| Actualización sin recarga forzada | Aprobada (flujo en espera + aviso) |
| Deep link desde notificación | Revisado por código; no ejecutado con push real |
| Instalación real en Android/iOS | No ejecutada (sin dispositivo) |
| Push real (alta, recepción, apertura) | Bloqueada: Chromium headless deniega notificaciones |
| Estado visual de push sin datos obsoletos | Corregida y verificada |

## 6. Accesibilidad

Aprobado en las 7 pantallas auditadas:

- Botones y enlaces visibles con nombre accesible.
- Imágenes visibles con `alt`.
- Campos visibles con etiqueta, placeholder o `aria-label`.
- Sin ids duplicados.
- Diálogos con `role`, `aria-modal`, Escape, foco inicial y trampa de foco.

Pendiente / no medido:

- Contraste automático (no se instaló axe; no se incorporaron dependencias).
- Asociación programática en todos los formularios de todas las verticales
  (se corrigió el componente compartido de Natatorios y los casos auditados).
- Lectores de pantalla reales (NVDA/VoiceOver) y teclado físico iOS/Android.
- `h1` ausente en el dashboard Educativa (se detectó, no se modificó por estar
  fuera del alcance visual/PWA y en código con cambios concurrentes).

## 7. Rendimiento móvil

Auditoría completa y comparación antes/después: `docs/PERFORMANCE_AUDIT_2026-11-23.md`.

Medición con viewport 390×844, build de producción, API simulada y caché fría:

| Pantalla | JS transferido | CSS | Nodos DOM | GET iniciales |
| --- | ---: | ---: | ---: | ---: |
| Dashboard Deportiva (antes) | 485 KB | 89 KB | 560 | 19 |
| Dashboard Deportiva (después) | **280 KB** | 89 KB | 514 | **10** |
| Dashboard Fitness | 312 KB | 89 KB | 632 | 4 |
| Dashboard Natatorios | 316 KB | 89 KB | 549 | 5 |

- Deportiva: FCP 208 → 164 ms, LCP 684 → 568 ms, CLS 0.159 → 0, long tasks 53 → 0 ms.
- Imágenes iniciales: 1.94 MB → 44 KB (iconos PWA redimensionados).
- `index.js`: 684 KB (182 KB gzip) → 382 KB (108 KB gzip).
- Landing, Recharts, PDF y modales pasan a chunks diferidos.
- Caché caliente con Service Worker: 0 bytes de JS por red, TTFB 6 ms, LCP 440 ms.
- Sin peticiones GET duplicadas en dashboards ni landing.
- Las rutas usan `React.lazy`; no se cargan todos los módulos al iniciar.


## 8. Limitaciones del entorno

- Sin backend local ni base de datos sembrada: no se validaron reglas de
  negocio, permisos reales ni respuestas autenticadas reales.
- La API simulada puede diferir de formas reales; las rutas que dependen de
  datos específicos se validaron a nivel de shell/lista vacía.
- Chromium headless deniega notificaciones incluso con `grantPermissions`.
- No se probó una PWA instalada, ni Android/iOS reales, ni teclado virtual.
- No se ejecutaron migraciones ni pruebas backend (no hubo cambios backend).
- El árbol de trabajo tenía cambios concurrentes en landing/SEO mientras se
  ejecutaba esta auditoría; esos cambios no forman parte de este informe.

## 9. Clasificación final

| Área | Clasificación |
| --- | --- |
| Rutas principales de las 4 verticales a 390 px | Aprobadas |
| Viewports 320–1920 en pantallas clave | Aprobadas |
| Navegación móvil y drawer | Corregida y verificada |
| Tablas adaptativas | Aprobadas |
| Formularios y modales móviles | Corregida y verificada |
| Manifest / SW / caché / offline | Corregida y verificada |
| Actualización PWA sin interrumpir | Corregida y verificada (simulación) |
| Push real | Bloqueada por entorno |
| Instalación en dispositivo real | No ejecutada |
| Accesibilidad básica automatizada | Aprobada |
| Contraste y lectores reales | No ejecutada |
| TypeScript / lint / build / unit | Aprobados |
| Regresión E2E con backend | Bloqueada |
