# Clicky · feature flags por sección

Fecha: 24/11/2026

Alcance: visibilidad y activación de Clicky en landing, paneles de alumnos/socios
y paneles administrativos. No se modificaron permisos, conocimiento comercial,
reglas de respuesta ni módulos ajenos al asistente. No se hicieron commits,
pushes, PR ni despliegues.

## 1. Mecanismo reutilizado

No se creó un sistema paralelo de flags. Se extendió el mecanismo existente del
asistente:

- Entidad singleton: `AssistantGlobalSettings`.
- API de administración: `GET/PUT /api/assistant/admin/settings`.
- Autorización existente: política `AssistantPolicies.SuperAdmin`.
- UI existente: pestaña **Configuración** de `/superadmin/assistant`.
- Caché existente: React Query.

### Flags implementados

| Nombre funcional | Columna EF | Campo JSON |
|---|---|---|
| `Clicky.Landing.Enabled` | `LandingEnabled` | `landingEnabled` |
| `Clicky.Students.Enabled` | `StudentsEnabled` | `studentsEnabled` |
| `Clicky.Admins.Enabled` | `AdminsEnabled` | `adminsEnabled` |

Se mantiene `ChatbotEnabled` como interruptor maestro. Si está apagado, Clicky
no se muestra ni inicia conversaciones aunque los tres flags estén encendidos.

## 2. Ubicación en SuperAdmin

`/superadmin/assistant` → pestaña **Configuración** → bloque
**“Clicky · visibilidad por sección”**.

Cada flag tiene su propio switch independiente y una descripción del alcance. El
panel de estado muestra también el valor guardado de cada uno.

## 3. Valores iniciales

Los tres flags se crean y migran con valor `true`:

- `LandingEnabled = true`
- `StudentsEnabled = true`
- `AdminsEnabled = true`

Esto preserva el comportamiento existente: Clicky ya aparecía en la landing,
en paneles de alumnos/socios y en paneles administrativos donde estaba montado.
La migración usa `defaultValue: true` para las filas existentes.

`ChatbotEnabled` conserva su valor actual; no se reinicia durante la migración.

## 4. Persistencia y actualización

- Los flags viven en la fila única `AssistantGlobalSettings`.
- Migración: `20261125013759_AddClickySectionFlags`.
- Se guardan con el mismo `PUT /api/assistant/admin/settings` que ya usa
  SuperAdmin.
- Los campos nuevos del request son nullable en backend: un cliente anterior
  que no los envíe no sobrescribe los valores guardados.
- La lectura pública usa `GET /api/assistant/public/capabilities`, que ya
  existía para Clicky. Solo expone los booleanos de visibilidad, no credenciales,
  presupuesto ni configuración de proveedores.
- En frontend, React Query usa la clave `assistant-public-capabilities` con
  `staleTime: 60_000` y `refetchOnWindowFocus: true`.
- Al guardar en SuperAdmin se invalida esa clave en la sesión actual.
- Otras sesiones aplican el cambio al navegar, recuperar foco, recargar o cuando
  vence el `staleTime`. No hay polling ni llamadas por conversación.

## 5. Fallback ante errores

Política aplicada: **fail-closed cuando no hay datos confirmados**.

- Si la consulta inicial de flags falla, Clicky no se monta.
- Si la consulta sigue cargando, Clicky no se monta.
- Si una recarga en segundo plano falla pero ya había datos válidos, se conserva
  la última configuración conocida.
- Si el backend es anterior a esta migración y no devuelve los campos nuevos, se
  asumen `true` para no cambiar el comportamiento durante el despliegue
  escalonado.
- Si el backend no puede leer la configuración, la creación de conversaciones y
  el envío de mensajes fallan; no se inicia el asistente.
- `ChatbotEnabled = false` tiene prioridad sobre los tres flags.

La única llamada que puede ocurrir con un flag apagado es
`GET /api/assistant/public/capabilities`, necesaria para conocer el estado del
flag. No se solicita el chunk de `ClickWidget`, no se monta el asistente y no se
llama a creación de conversaciones, mensajes ni soporte.

## 6. Alcance por flag

### `Clicky.Landing.Enabled`

- Landing principal `/`.
- Páginas públicas comerciales: `/deportiva`, `/educativa`, `/fitness`,
  `/natatorios`, `/comparar`, `/funcionalidades/**`, `/recursos/**`,
  `/contacto` y `/prueba-gratis`.
- Login público (`/login`), que ya mostraba Clicky como contexto anónimo.
- No se muestra a usuarios autenticados que navegan páginas públicas, igual que
  antes.

### `Clicky.Students.Enabled`

- Paneles de alumnos y socios donde Clicky ya estaba montado.
- Incluye los roles `Student` de Deportiva, Educativa y Fitness.
- No crea superficies nuevas: familias/responsables no montan Clicky hoy.
- Excluye Natatorios, grupos y contextos sin institución activa, igual que el
  comportamiento previo.

### `Clicky.Admins.Enabled`

- Paneles administrativos institucionales de Deportiva, Educativa y Fitness.
- **No incluye SuperAdmin.** El backend ya rechazaba SuperAdmin en el asistente
  de institución (`ASSISTANT_SUPERADMIN_NOT_ALLOWED`).
- Excluye grupos, Natatorios y roles docentes/delegados.

## 7. Seguridad y endpoints

- La autorización de `/api/assistant/admin/**` sigue siendo exclusiva de
  SuperAdmin; los flags no relajan ni amplían permisos.
- La autorización de las conversaciones de institución sigue pasando por
  `AssistantModeResolver` y `AssistantPolicyEngine`.
- El flag no reemplaza la autorización: solo agrega una condición de
  habilitación.
- Se bloquean desde backend:
  - creación de conversaciones públicas cuando Landing está apagado;
  - creación de conversaciones de alumno cuando Students está apagado;
  - creación de conversaciones de admin cuando Admins está apagado;
  - envío de mensajes en esos mismos contextos;
  - creación de solicitudes de soporte en esos contextos.
- Se mantienen disponibles lectura, listado y cierre de conversaciones ya
  existentes para permitir limpieza y auditoría.
- La administración de conocimiento, proveedores, métricas y auditoría de
  SuperAdmin no se ve afectada.

## 8. Montaje único y carga diferida

- `PublicClickyHost` vive fuera de `<Routes>` en `App.tsx`, por lo que conserva
  una sola instancia y el estado de la conversación al navegar entre landings.
- `ClickyGate` es el único punto de montaje:
  - consulta los flags;
  - aplica el retraso de 1,2 s en landing;
  - monta `ClickWidget` con `lazy`;
  - no solicita el chunk ni inicia conversación si el flag está apagado.
- En paneles autenticados, `AppLayout` monta una sola instancia condicionada por
  rol y contexto.
- `/login` usa el mismo gate y dejó de importar `ClickWidget` de forma estática.

## 9. Pruebas realizadas

### Backend

- `dotnet build ClassClick.Api.Tests/ClassClick.Api.Tests.csproj`: correcto.
- `dotnet test ... --filter "FullyQualifiedName~Assistant"`: **71/71**.
- Nuevas pruebas:
  - ocho combinaciones de los tres flags;
  - independencia entre secciones;
  - prioridad del interruptor maestro;
  - valores por defecto;
  - códigos de error por sección;
  - persistencia y relectura de los flags;
  - actualización parcial sin sobrescribir flags omitidos.

### Frontend

- `npx tsc -b`: sin errores.
- `npm run lint`: sin errores; queda un warning previo ajeno a este cambio en
  `src/pages/familia/payments/page.tsx`.
- `npm test`: **27/27**, incluidos 11 tests de flags.
- `npm run build`: correcto, **32 rutas prerenderizadas**.

### E2E

- `npx playwright test e2e/clicky-flags.spec.ts`: **27/27**.
  - 8 combinaciones en landing;
  - 8 combinaciones en panel de alumno;
  - 8 combinaciones en panel administrativo;
  - flag maestro;
  - navegación pública sin duplicar instancia;
  - persistencia desde SuperAdmin y relectura tras recargar;
  - cero llamadas a endpoints de conversaciones.
- `npx playwright test e2e/public-landing.spec.ts e2e/seo-public.spec.ts`: **50/50**
  contra Nginx.
- `npx playwright test e2e/accessibility.spec.ts`: **7/7**.
- `node scripts/nginx-public-check.mjs`: 32 páginas 200, 301, 404 real, gzip,
  caché y cabeceras correctas.
- `node scripts/seo-audit.mjs`: 32 páginas, **0 fallos, 0 warnings**, sin
  duplicados y sitemap de 32 URLs.

## 10. Limitaciones conocidas

1. **Familias/responsables:** el alcance funcional de Students las menciona, pero
   Clicky no está montado en esas rutas y el backend solo resuelve `Student` o
   `Admin`. Este cambio no agrega esa superficie; hacerlo requiere un modo de
   asistente para responsables.
2. **SuperAdmin:** no se incluye en `Clicky.Admins.Enabled` por diseño y porque
   el backend ya lo rechaza en el asistente de institución.
3. **Natatorios:** el asistente de institución no está soportado por la política
   actual (`ASSISTANT_VERTICAL_NOT_SUPPORTED`). El flag no habilita esa vertical.
4. **Propagación:** una pestaña ya abierta puede tardar hasta 60 s, recuperar
   foco o navegar para ver un cambio hecho en otra sesión.
5. **Backend:** la migración `AddClickySectionFlags` debe aplicarse antes de
   desplegar la API. El frontend tolera un backend anterior asumiendo `true`.
6. **Lectura/cierre:** los flags bloquean creación y mensajes nuevos, pero no la
   lectura o el cierre de conversaciones existentes.
7. **Globalidad:** los flags son globales; no hay configuración por institución.

## 11. Archivos principales

Backend:

- `ClassClick.Api/Entities/Assistant/AssistantGlobalSettings.cs`
- `ClassClick.Api/Dtos/Assistant/AssistantConfigurationDtos.cs`
- `ClassClick.Api/Dtos/Assistant/AssistantDtos.cs`
- `ClassClick.Api/Data/ClassClickDbContext.cs`
- `ClassClick.Api/Services/Assistant/AssistantConfigurationService.cs`
- `ClassClick.Api/Services/Assistant/AssistantFeatureFlagPolicy.cs`
- `ClassClick.Api/Services/Assistant/AssistantConversationService.cs`
- `ClassClick.Api/Controller/Assistant/AssistantController.cs`
- `ClassClick.Api/Migrations/20261125013759_AddClickySectionFlags.cs`
- `ClassClick.Api.Tests/AssistantFeatureFlagTests.cs`
- `ClassClick.Api.Tests/AssistantConfigurationFlagsPersistenceTests.cs`

Frontend:

- `src/features/assistant/use-clicky-flags.ts`
- `src/features/assistant/use-clicky-flags.test.ts`
- `src/features/assistant/components/clicky-gate.tsx`
- `src/features/assistant/components/public-clicky-host.tsx`
- `src/components/layouts/app-layout.tsx`
- `src/pages/auth/login.tsx`
- `src/pages/superadmin/assistant.tsx`
- `src/types/assistant.ts`
- `e2e/clicky-flags.spec.ts`
