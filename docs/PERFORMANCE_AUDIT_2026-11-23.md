# Auditoría de rendimiento — Dashboard Deportiva

Fecha de ejecución: 2026-11-24  
Build: producción (`npm run build`) servido con `vite preview` en `127.0.0.1:4173`.  
Viewport de referencia: **390 × 844**, red local, API simulada por intercepción de Playwright.

> El backend local no está disponible (sin cadena de conexión ni base sembrada). Las
> mediciones de red del cliente son comparables entre sí, pero los tamaños y tiempos
> de respuesta de API y las consultas SQL no representan al backend real.

## 1. Causas identificadas

1. **Todo el sitio público estaba en el bundle principal.** `App.tsx` importaba
   estáticamente las landings, funcionalidades, recursos, comparador, contacto,
   legales y trial. Cualquier usuario autenticado descargaba el código de marketing.
2. **El prerender contaminaba el shell de la SPA con `modulepreload` de la landing.**
   Al prerenderizar `/`, el HTML guardado como `dist/index.html` incluía preloads
   inyectados por Vite para los chunks de la home. Como `_redirects` usa
   `index.html` como fallback, `/admin` descargaba esos chunks.
3. **Recharts y los gráficos se cargaban antes de ser visibles.** Donuts y líneas
   importaban Recharts (~304 KB) en el primer render aunque estuvieran debajo del fold.
4. **Datos secundarios se consultaban en el arranque.** Evoluciones, próximos
   vencimientos, alertas, modales de facturas/novedades e indumentaria se pedían
   sin esperar a que su bloque estuviera visible.
5. **Consultas sin `staleTime`.** Volver a la pestaña o navegar dentro del panel
   podía repetir consultas idénticas.
6. **Iconos PWA sobredimensionados.** `icon-192.png` y `icon-512.png` eran ambos
   PNG de 1254 × 1254; pesaban 413 KB y 1.5 MB. El overlay de `LegalGate` cargaba
   el de 512 KB (1.5 MB) en cada arranque.
7. **Widgets globales no esenciales** (asistente y carnet digital) se cargaban
   aunque el usuario no los abriera.

## 2. Auditoría de las 19 solicitudes GET

Medición base: 19 GET al abrir `/admin`. Tamaños de respuesta son los del mock
(no representan al backend); duración real de API y SQL no medida por ausencia
de backend.

| # | Endpoint | Origen | Momento | Necesaria para 1er render | Duplicada | Acción |
|---:|---|---|---|---|---|---|
| 1 | `/api/legal/status` | `LegalGate` | arranque | Sí (seguridad/legal) | No | Mantener |
| 2 | `/api/notifications/unread-count` | `NotificationsBell` | arranque + 60 s | Sí (global) | No | Mantener |
| 3 | `/api/admin/{slug}/billing/summary` | `CompanyBillingBanner` | arranque + 5 min | No crítica | No | Mantener, `staleTime` 5 min |
| 4 | `/api/admin/companies` | `AppLayout` / `PermissionsRefresh` | arranque / foco | Sí (permisos e institución) | No | Mantener |
| 5 | `/api/admin/{slug}/dashboard` | `useDashboardKpis` | primer render | **Sí** | No | Mantener, `staleTime` 60 s |
| 6 | `/api/admin/{slug}/dashboard/distribution/students` | Donut Alumnos | visible | No (bajo el fold) | No | Diferir hasta viewport |
| 7 | `.../distribution/charges` | Donut Cuotas | visible | No | No | Diferir hasta viewport |
| 8 | `.../distribution/documents` | Donut Requisitos | visible + flags KPI | No | No | Diferir hasta viewport |
| 9 | `.../distribution/attendance` | Donut Asistencia | visible + flags KPI | No | No | Diferir hasta viewport |
| 10 | `.../evolution/income` | Línea Ingresos | visible | No | No | Diferir hasta viewport |
| 11 | `.../evolution/students` | Línea Altas | visible | No | No | Diferir hasta viewport |
| 12 | `.../dashboard/alerts` | Secuencia de alertas | idle | No | No | Diferir tras primer pintado |
| 13 | `.../dashboard/upcoming` | `UpcomingTable` | visible | No | No | Diferir hasta viewport |
| 14 | `/api/admin/{slug}/charge-types` | Filtro de período | primer render | Sí (filtro visible) | No | Mantener, `staleTime` 10 min |
| 15 | `/api/admin/{slug}/billing/overdue` | Banner/modal factura | idle | No | No | Diferir tras primer pintado |
| 16 | `/api/admin/{slug}/news` | Modal Novedades | idle | No | No | Diferir tras primer pintado |
| 17 | `/api/admin/{slug}/reviews/pending-summary` | `ReviewBanners` | arranque + 5 min | No bloqueante (aviso) | No | Mantener, `staleTime` 60 s |
| 18 | `/api/admin/{slug}/clothing/orders/dashboard` | Card Indumentaria | visible | No | No | Diferir hasta viewport |
| 19 | `/api/admin/{slug}/clothing/financial/summary` | Card Indumentaria financiera | visible | No | No | Diferir hasta viewport |

### Tamaño y duración

El mock devuelve entre 1 y ~2.970 bytes por respuesta y responde en menos de 1 ms;
esos valores **no son representativos del backend**. No se pudieron medir tamaños
reales, latencia ni consultas SQL por ausencia de backend/base de datos. La columna
"Momento" y "Acción" documenta el comportamiento del cliente, que es el alcance
modificado en esta tarea.

### Resultado de la auditoría

- **Sin duplicados** en el arranque.
- **6 GET bloquean el primer render efectivo**: legales, notificaciones, facturación
  global, empresas/permisos, KPI del dashboard y tipos de cuota.
- **3 GET se ejecutan en idle** y no bloquean: alertas, facturación vencida y novedades.
- **1 GET de aviso** (`reviews`) permanece por ser un banner superior.
- **9 GET bajo demanda**: 4 distribuciones, 2 evoluciones, próximos vencimientos y
  2 tarjetas de indumentaria. Sólo se piden al acercarse al viewport.

**GET medidos en la ventana inicial: 19 → 10 (-47.4 %).**

No se eliminó ningún request de seguridad, permisos, institución ni sincronización.

## 3. Cambios implementados

### Código público / shell

- `src/App.tsx`: landings y páginas públicas pasan a `lazyNamed`.
- `scripts/prerender-public.mjs`: se eliminan del `index.html` (fallback SPA) los
  `modulepreload` inyectados dinámicamente por la home. Las páginas públicas
  prerenderizadas conservan sus propios preloads.

### Dashboard Deportiva

- `src/pages/admin/dashboard/index.tsx`:
  - `DonutChart`, `LineChartWidget`, `UpcomingTable`, `AlertModal`,
    `OverdueInvoiceModal`, `NovedadesModal` y `DashboardDetailModal` con `lazy`.
  - `LazyMount` para gráficos, tabla de vencimientos, indumentaria y tarjetas.
  - `useAfterFirstPaint` para alertas/facturas/novedades.
  - `enabled` por visibilidad para distribuciones, evoluciones y próximos vencimientos.
- `src/components/ui/lazy-mount.tsx` (nuevo): montaje por `IntersectionObserver` y
  callback `onVisible`.
- `src/hooks/useAfterFirstPaint.ts` (nuevo): idle tras el primer pintado.
- `src/hooks/useDashboard.ts`: `staleTime` 60 s/10 min y parámetro `enabled` en
  distribuciones, evoluciones, alertas y vencimientos.
- `src/components/dashboard/clothing-financial-card.tsx`: modal de detalle diferido.
- `src/pages/admin/dashboard/components/KpiCard.tsx`: KPI clickeables con
  `role="button"`, `tabIndex` y activación por Enter/Espacio.

### Globales

- `src/components/layouts/app-layout.tsx`: `ClickWidget` y `StudentCarnetModal`
  diferidos hasta idle/uso.
- `src/App.tsx`: `DashboardCacheInvalidation` invalida las claves del dashboard
  y sus resúmenes tras cualquier mutación exitosa, preservando la frescura de
  datos con `staleTime`.
- `src/components/legal-gate.tsx`: icono 192 en lugar del 512.
- `public/icons/icon-192.png` → 192 × 192 (22.9 KB).
- `public/icons/icon-512.png` → 512 × 512 (271.7 KB).
- `public/icons/favicon.png` → 64 × 64 (4.6 KB).

## 4. Comparación antes / después

Condiciones equivalentes: mismo viewport 390×844, build de producción, API mock,
cache fría, `serviceWorkers: block`. Mediana de 3 ejecuciones posteriores. La línea
base reproducible de hoy es 485 KB transferidos; el informe PWA anterior citaba
919 KB para un build previo, por lo que no se usa como base directa.

| Métrica | Antes | Después | Mejora |
|---|---:|---:|---:|
| GET iniciales | 19 | 10 | **-47.4 %** |
| JS transferido | 485 KB | 280 KB | **-42.2 %** |
| JS encoded | 469 KB | 260 KB | **-44.5 %** |
| Imágenes | 1.94 MB | 44 KB | **-97.7 %** |
| FCP | 208 ms | 160 ms | **-23.1 %** |
| LCP | 684 ms | 568 ms | **-17.0 %** |
| Load (ventana) | 211 ms | 164 ms | **-22.3 %** |
| DOMContentLoaded | 209 ms | 162 ms | **-22.5 %** |
| CLS | 0.159 | 0 | **-100 %** |
| Long tasks / TBT aprox. | 53 ms | 0 ms | **-100 %** |
| ScriptDuration (CDP) | 150.2 ms | 98.8 ms | **-34.3 %** |
| TaskDuration (CDP) | 455.5 ms | 311.7 ms | **-31.6 %** |
| JS heap usado | 8.64 MB | 7.17 MB | **-17.0 %** |
| Nodos DOM | 560 | 514 | **-8.2 %** |

La última ejecución individual mejoró aún más (FCP 144 ms, LCP 544 ms), pero se
reporta la mediana para no presentar el mejor caso.

### Bundle

| Artefacto | Antes | Después |
|---|---:|---:|
| `index.js` | 684 KB (182 KB gzip) | 382 KB (108 KB gzip) |
| Landing | dentro del bundle principal | chunk propio de 254 KB, sólo en rutas públicas |
| Recharts (`CategoricalChart`) | cargado en el dashboard | 304 KB diferido hasta gráficos visibles |
| PDF worker / viewer | ya diferido | sin cambios |
| Iconos PWA | 1.9 MB | 299 KB totales |

### Caché caliente

Segunda carga con Service Worker controlando la página:

- JS de red: **0 bytes** (servido desde CacheStorage).
- TTFB: **6 ms**.
- DOMContentLoaded: **37.8 ms**.
- Load: **90.4 ms**.
- LCP: **440 ms**.
- GET de API: 10 (las APIs no se cachean por diseño y no deben cachearse).

## 5. Endpoint agregado `/dashboard/overview`

Se evaluó. Reduciría 9 llamadas del dashboard a una, pero:

- Requiere cambios backend (controller, DTO, service) sin entorno local/DB para
  validar resultados idénticos, permisos, institución activa y consultas SQL.
- Debe mantener compatibilidad con todos los endpoints actuales.
- El frontend ya redujo las llamadas bloqueantes a 6 y difiere las secundarias.

**Decisión: no implementado en esta iteración.** Queda como propuesta para una
tarea backend con base de datos de prueba y comparación de payloads/SQL.

## 6. Pruebas ejecutadas

| Comando / suite | Resultado |
|---|---|
| `npx tsc -b --force` | 0 errores |
| `npm run lint` | 0 errores (1 warning preexistente en `familia/payments`) |
| `npm test` | 16/16 |
| `npm run build` | Correcto, incluye prerender de 32 rutas públicas |
| `e2e/responsive.spec.ts` | 222/222 |
| `e2e/pwa.spec.ts` | 6/6 |
| `e2e/accessibility.spec.ts` | 7/7 |
| `e2e/performance.spec.ts` | 4/4 |
| `e2e/dashboard-performance.spec.ts` | 2/2 |
| `e2e/perf-audit.spec.ts` | 2/2 (frío + caliente) |
| Suite propia total | **243/243** |
| Suite completa del repo | 299 aprobadas, 11 omitidas, 9 fallidas |

Fallidas de la suite completa, ninguna atribuible a este cambio:

- 6 requieren backend real (`natatorios.spec.ts` ×5 y token inválido de Educativa).
- 3 de `seo-public.spec.ts` requieren un host que aplique `public/_redirects`
  (301/404 y `X-Robots-Tag`); `vite preview` no los aplica.

### Verificación funcional del dashboard

`e2e/dashboard-performance.spec.ts` comprueba:

- KPI con valores (`42`, `$100.000`, `80 %`) y Estado General.
- Antes del scroll no se piden distribuciones, evoluciones, vencimientos ni indumentaria.
- Al hacer scroll se montan donuts, líneas, tabla e indumentaria y se realizan sus GET.
- El modal de detalle se abre y cierra correctamente (carga diferida).
- Navegar a Alumnos y volver al Dashboard **no repite** el GET de KPI dentro de 60 s.

## 7. Limitaciones

- Sin backend/DB: no se midieron SQL, payloads reales ni latencia de API.
- La API simulada devuelve estructuras mínimas; los tiempos de render reales con
  datos completos pueden variar.
- No se probó en dispositivos Android/iOS reales; sí viewport Android y PWA en
  Chromium.
- La métrica de caché caliente `encodedBodySize` no es comparable porque el
  Service Worker sintetiza respuestas; el dato relevante es **transferencia de red 0**.
- No se modificó backend, Mercado Pago, Web Push, correo, permisos ni multiinstitución.

## 8. Pendientes justificados

- Implementar `/dashboard/overview` cuando exista entorno backend con DB de prueba.
- Evaluar consolidación de distribuciones/evoluciones en el backend para reducir
  payload y SQL duplicado.
- Medir con datos reales los tamaños de respuesta y el tiempo de las 6 llamadas
  bloqueantes.
- Sustituir el loader de `LegalGate` por un mark inline si se quiere eliminar el
  último request de icono en el arranque.
