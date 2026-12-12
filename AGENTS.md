# ClassClick FrontEnd — contexto del repositorio

> Se suma al `AGENTS.md` de la raíz. Leer ambos antes de intervenir.

## Stack y estructura

- React 19, Vite 8, TypeScript 6, Tailwind 4 CSS-first, React Router 7, Zustand 5, TanStack Query 5, Radix puntual.
- `src/App.tsx` concentra las rutas; `src/pages/` se agrupa por vertical/rol; `src/components/` y `src/components/ui/` son el design system.
- Alias `@ -> src`. No hay `tailwind.config`: los tokens viven en `src/index.css`.

## Rutas, roles y verticales

- Público: landings, funcionalidades, recursos, legales, tienda, eventos, registro y validación de certificados.
- Deportiva: `/admin/*`, `/student/*`, `/teacher/*`, `/delegate/*`, `/event-operator`.
- Educativa: `/educativa/:companySlug/*`, `/estudiante/*`, `/familia/:companySlug/*`, `/docente/*`.
- Fitness: `/fitness/:companySlug/*` y portal del socio.
- Natatorios: `/natatorios/:companySlug/*`, instructor y portal.
- SuperAdmin: `/superadmin/*`; Group: `/group-admin/:companySlug`.
- `resolveHomePath` (`src/lib/auth-route.ts`) es la resolución única de inicio por estructura, vertical, rol y permisos. No duplicar esa lógica.
- Guards: `RoleGuard`, `CompanyContextGuard`, `FitnessIsolationGate`, `NatatoriosIsolationGate`, `StudentVerticalGate`, `RegistrationGate`, `ModuleGuard`, `PermissionGuard`.
- No montar rutas de una vertical sin sus guards. No mezclar roles/verticales.

## Auth y contexto

- `src/stores/auth.ts`: token, refresh, usuario, empresas, `activeCompanySlug`, `activeRole`, modo `direct|group`.
- Los permisos/módulos vienen del snapshot de `Company`; no se decodifica el JWT.
- Fitness y Natatorios deniegan por defecto si no hay permisos; Educativa/Deportiva tienen compatibilidad heredada. No cambiar defaults para “hacer pasar” una pantalla.
- `PermissionGuard` muestra “Sin permisos” con reintento; `ModuleGuard` oculta módulos no contratados.
- El backend es la autoridad de tenant/roles/permisos. Los guards del frontend son UX.

## Identidad y componentes

- Tokens en `src/index.css`: landing oscura, navy, azul, verde, violeta/cian; Inter local; modo claro/oscuro.
- Reutilizar `src/components/ui` (button, input, select, combobox, modal, confirm, date-picker, badge, card, toast, tabs, pagination, empty-state, carruseles, QR).
- Modales: usar `Modal`/`ConfirmModal` y `useDialogBehavior` (foco, Escape, scroll lock). No crear un segundo sistema de diseño.
- Mantener responsive de 320 a 1920 px, safe areas, bottom nav, dark mode y accesibilidad.
- No modificar a mano el HTML generado de privacidad/términos; se regenera en build.

## PWA

- `public/manifest.json`: standalone, iconos 192/512, `orientation: any`.
- `public/service-worker.js`: cachés versionadas, solo GET público; nunca `/api`, `Authorization`, `no-store` ni respuestas privadas; actualización con confirmación y sin `skipWaiting` automático.
- `npm run build` estampa `__APP_VERSION__`, prerenderiza público y genera páginas legales.
- No romper instalación, offline shell, push, actualización ni deep links.
- TWA/Play Store: `docs/playstore-twa.md`; no afirmar publicación ni funcionamiento sin verificar consola/dispositivo. Hay una discrepancia de package entre `assetlinks.json` y el doc.

## API y contratos

- `src/lib/api.ts`: base URL por configuración; refresh single-flight; reintento 401 solo en métodos idempotentes; nunca reenviar escrituras.
- Manejo de 403 `LEGAL_ACCEPTANCE_REQUIRED` y `REGISTRATION_INCOMPLETE`.
- No cambiar endpoints, formas de respuesta, códigos ni idempotencia sin coordinar backend/mobile.
- Tipos duplicados manualmente; no asumir un contrato OpenAPI compartido.

## Testing y comandos

```powershell
npm ci
npm run dev
npm run build
npm run lint
npm test
npx playwright test
```

- Vitest + Testing Library; Playwright con 1 worker.
- E2E requiere PostgreSQL aislada con sufijo `_e2e`, API local y datos sintéticos; leer `e2e/README.md`.
- Probar navegador real, responsive, teclado, accesibilidad, consola y red. No declarar terminado solo por compilar.

## Seguridad y cambios

- No leer `.env`, `.env.local` ni secretos; no apuntar pruebas a producción.
- No hacer commits, push, merges ni deploys sin autorización.
- Pantallas nuevas o rediseños importantes: prototipo navegable, validación desktop/tablet/mobile y **aprobación explícita** antes de tocar la app.
- Reutilizar componentes/patrones existentes; no introducir dependencias sin justificación.
- Actualizar este archivo solo si cambian arquitectura, convenciones o reglas relevantes.

## Documentación

- `docs/pwa-responsive-audit.md`
- `docs/playstore-twa.md`
- `docs/commercial-alignment-report.md`
- `docs/clicky-feature-flags.md`
- `docs/PERFORMANCE_AUDIT_2026-11-23.md`
- `e2e/README.md`
- `endpoints-backend.md` (contrato puntual, no completo)
