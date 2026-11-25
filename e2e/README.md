# E2E Educativa — datos sintéticos y ejecución

Requisitos: PostgreSQL local, API en `https://localhost:7117`, frontend en `http://localhost:5173`.

## 1. Base aislada

La base E2E debe llamarse con sufijo `_e2e`:

```powershell
$env:E2E_CONNECTION_STRING="Host=localhost;Port=5432;Database=classclickdb_e2e;Username=postgres;Password=postgres"
dotnet test ClassClick.Api.Tests --filter "FullyQualifiedName~E2ESeedTests"
```

El seed elimina y recrea la base E2E, aplica migraciones y carga usuarios/datos sintéticos.
Credenciales: todas usan `E2ePassword123!`.

- `e2e-super@classclick.test` (SuperAdmin)
- `e2e-admin@classclick.test` (Admin)
- `e2e-admin-sede@classclick.test` (Admin restringido por sede)
- `e2e-docente@classclick.test` (Docente asignado)
- `e2e-docente-sin@classclick.test` (Docente sin asignación)
- `e2e-alumno@classclick.test` (Alumno)
- `e2e-hermano@classclick.test` (Hermano)
- `e2e-familia@classclick.test` (Responsable con pago)
- `e2e-familia-sinpago@classclick.test` (Responsable sin CanPay)
- Institución: `e2e-educativa`

## 2. API y frontend

```powershell
$env:ASPNETCORE_ENVIRONMENT="Development"
$env:ConnectionStrings__DefaultConnection=$env:E2E_CONNECTION_STRING
dotnet run --project ClassClick.Api --no-launch-profile --urls https://localhost:7117
```

```powershell
cd ClassClick-FrontEnd
npm run dev -- --port 5173
```

## 3. Playwright

```powershell
$env:E2E_STUDENT_EMAIL="e2e-alumno@classclick.test"; $env:E2E_STUDENT_PASSWORD="E2ePassword123!"; $env:E2E_STUDENT_SLUG="e2e-educativa"
$env:E2E_FAMILY_EMAIL="e2e-familia@classclick.test"; $env:E2E_FAMILY_PASSWORD="E2ePassword123!"; $env:E2E_FAMILY_SLUG="e2e-educativa"
$env:E2E_FAMILY_NOPAY_EMAIL="e2e-familia-sinpago@classclick.test"; $env:E2E_FAMILY_NOPAY_PASSWORD="E2ePassword123!"; $env:E2E_FAMILY_NOPAY_SLUG="e2e-educativa"
$env:E2E_TEACHER_EMAIL="e2e-docente@classclick.test"; $env:E2E_TEACHER_PASSWORD="E2ePassword123!"
$env:E2E_TEACHER_NOASSIGN_EMAIL="e2e-docente-sin@classclick.test"; $env:E2E_TEACHER_NOASSIGN_PASSWORD="E2ePassword123!"
$env:E2E_ADMIN_EMAIL="e2e-admin@classclick.test"; $env:E2E_ADMIN_PASSWORD="E2ePassword123!"; $env:E2E_ADMIN_SLUG="e2e-educativa"
$env:E2E_SUPER_EMAIL="e2e-super@classclick.test"; $env:E2E_SUPER_PASSWORD="E2ePassword123!"
$env:E2E_RESTRICTED_EMAIL="e2e-admin-sede@classclick.test"; $env:E2E_RESTRICTED_PASSWORD="E2ePassword123!"; $env:E2E_RESTRICTED_SLUG="e2e-educativa"

npx playwright test e2e/educativa-stage7.spec.ts --trace=off
npx playwright test e2e/educativa-mobile.spec.ts --trace=off
```

No usar datos de clientes reales. No ejecutar contra producción.
