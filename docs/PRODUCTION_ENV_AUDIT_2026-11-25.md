# Auditoría de variables de entorno para producción

Fecha: 25/11/2026

Alcance: cambios de esta rama relacionados con la landing pública, SEO, copy
comercial, Clicky y los tres feature flags. No se reauditaron funcionalidades
previas salvo cuando impactan directamente en estos cambios. Las variables
preexistentes se listan solo como contexto; no se propone modificarlas por esta
rama.

Restricciones respetadas:

- No se modificó ningún `.env`.
- No se modificaron secretos ni credenciales.
- No se ejecutaron migraciones ni seeds.
- No se reiniciaron servicios.
- No se accedió al servidor de producción.
- No se hicieron commits ni push.
- No se mostraron valores sensibles.

## 1. Resumen ejecutivo

**No se detectaron variables de entorno nuevas obligatorias para los tres flags
de Clicky, el conocimiento comercial ni la integración de Clicky en la landing.**

Los flags `LandingEnabled`, `StudentsEnabled` y `AdminsEnabled` viven en la base
de datos (`AssistantGlobalSettings`). No deben duplicarse como variables `.env`.

El proveedor de IA de Clicky ya está configurado en base de datos. La credencial
local está cifrada en `AssistantProviderCredentials`; no se requiere una variable
nueva para el proveedor si producción mantiene el mismo mecanismo.

La landing usa variables `VITE_*` que ya existían. Hay una variable nueva de uso
opcional, `VITE_CONTACT_ENDPOINT`, que no es obligatoria porque el formulario
tiene fallback a WhatsApp. No existe un endpoint de contacto en el backend actual.

### Respuesta corta

Para el backend, **el `.env` existente debería seguir siendo suficiente para estos
cambios**: no hay variables nuevas obligatorias. La confirmación definitiva no se
pudo hacer porque no se inspeccionó `/opt/classclick/.env`; además deben aplicarse
la migración y la reimportación del conocimiento por fuera de `.env`.

Para el frontend, **no hay variables nuevas obligatorias**, pero la versión actual
debe reconstruirse con los `VITE_*` de producción. El riesgo principal es que un
build local use `.env.local` y apunte a `https://localhost:7117`.

## 2. Mecanismos de configuración relevados

### Backend

Prioridad efectiva de ASP.NET Core:

1. `appsettings.json`.
2. `appsettings.Development.json` en desarrollo local.
3. User Secrets en desarrollo.
4. Variables de entorno.
5. Línea de comandos.

En producción, `docs/security-hardening.md` documenta:

- `/opt/classclick/docker-compose.yml`.
- Variables en `/opt/classclick/.env` mediante `env_file`.
- Contenedor `classclick-api`.
- Nginx del host proxya a `127.0.0.1:5000`.
- Cloudflare en modo DNS-only.

El `docker-compose.yml` de producción no está versionado en el repositorio. No se
pudo verificar su contenido ni el `.env` efectivo.

`appsettings.Production.json` no existe en el repositorio. Producción debe recibir
los valores por entorno.

### Frontend

- Vite resuelve `import.meta.env.VITE_*` en tiempo de build.
- No hay configuración runtime de frontend.
- Cambiar una `VITE_*` exige reconstruir y volver a publicar `dist`.
- `.env.example` está versionado.
- `.env.local` existe localmente, está ignorado por `*.local` y apunta a
  `https://localhost:7117`. No debe usarse para un build de producción.
- No existe `.env.production` versionado.
- El `.gitignore` del frontend no bloquea explícitamente `.env` ni
  `.env.production`; solo `*.local`. Conviene revisarlo antes de agregar archivos.
- El hosting público actual es Cloudflare y, según la documentación, sirve un
  build anterior. No hay workflow de despliegue de frontend en el repositorio.

### Infraestructura

- `Dockerfile` del backend usa `SIXLABORS_LICENSE_KEY` como secreto de build.
- El workflow `build-api-image.yml` se dispara con push a `main` y usa variables
  de GitHub Actions y AWS SSM. No se ejecutó ni se modificó.
- La configuración Nginx del frontend en `infra/nginx/classclick.conf` es de
  referencia local. No reemplaza el proxy `/api/`, TLS ni la configuración real
  del hosting.

## 3. Variables existentes relevantes

Estado: **OK en repositorio** significa que el código y la plantilla son
coherentes. **REVISAR** significa que no se pudo confirmar el valor efectivo en
producción.

| Variable / grupo | Componente | Estado actual | Acción necesaria | Prioridad |
|---|---|---|---|---|
| `ConnectionStrings__DefaultConnection` | API / PostgreSQL | Existente, obligatoria | Confirmar en `.env` de producción | Alta |
| `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpiresMinutes` | API / autenticación | Existentes, `Jwt__Key` obligatoria | Confirmar en producción | Alta |
| `AzureStorage__ConnectionString` | API / archivos | Existente, obligatoria al arrancar | Confirmar en producción | Alta |
| `QrTokenSettings__SigningKey` | API / QR | Existente, obligatoria y validada al arrancar | Confirmar en producción | Alta |
| `Email__Enabled` y `Email__Smtp__*` | API / correo | Existentes; SMTP requerido si `Email__Enabled=true` | Confirmar en producción | Media |
| `WebAuthn__ServerDomain`, `WebAuthn__Origins__0` | API / biometría | Existentes | Confirmar en producción | Media |
| `MercadoPago__ClientId`, `ClientSecret`, `RedirectUri`, `WebhookSecret` | API / pagos | Existentes; cada institución conecta su cuenta | Confirmar sin modificar flujos | Alta |
| `WebPush__PublicKey`, `WebPush__PrivateKey`, `WebPush__Subject` | API / push web | Existentes | Confirmar; la clave pública debe coincidir con la del frontend | Media |
| `Firebase__*`, `MobilePush__*` | API / push móvil | Existentes, opcionales para arranque | Confirmar si se usa push móvil | Baja |
| `AccessCrypto__CurrentKeyId`, `AccessCrypto__Keys__0__*` | API / ClassClick Access | Existentes; documentadas como posiblemente ausentes en producción | Revisar antes de usar accesos | Alta |
| `App__PublicUrl`, `App__FrontendBaseUrl`, `App__PublicApiBaseUrl` | API / URLs y CORS | Existentes en `appsettings.json` | Confirmar valores efectivos | Alta |
| `AllowedHosts` | API | Existente; incluye `classclick.com.ar` y `www.classclick.com.ar` | Confirmar en producción | Media |
| `Database__MigrateOnStartup` | API / migraciones | `false` en `appsettings.json` | Mantener `false`; migrar en paso controlado | Alta |
| `ReverseProxy__*` | API / IP real | Existentes, opcionales | Confirmar si está activo | Media |
| `AuthRateLimit__*` | API / límites | Existentes, opcionales con defaults | No requiere cambio | Baja |
| `VITE_API_BASE_URL` | Frontend / API | Existente; default de producción | Confirmar build limpio | Alta |
| `VITE_PUBLIC_BASE_URL` | Frontend / enlaces públicos | Existente en código; default `https://classclick.com.ar` | Confirmar si el dominio público difiere | Media |
| `VITE_GOOGLE_CLIENT_ID` | Frontend / Google Sign-In | Existente en `.env.example` | Confirmar valor de producción | Media |
| `VITE_PRICE_INITIAL`, `VITE_PRICE_PRO`, `VITE_PRICE_INSTITUTIONAL` | Frontend / planes | Existentes, opcionales | Definir solo si se autorizan importes | Media |
| `VITE_TRIAL_SIGNUP_ENDPOINT` | Frontend / prueba gratis | Existente, opcional; fallback WhatsApp | Confirmar si se usa endpoint | Baja |
| `VITE_CONTACT_ENDPOINT` | Frontend / formulario demo | Usada por el nuevo formulario; **no está en `.env.example`** | Opcional; dejar vacío o configurar endpoint real | Media |
| `GITHUB_SHA` | Build / versión | Existente, build-time | No requiere cambio | Baja |
| `SIXLABORS_LICENSE_KEY` | CI / build de imagen | Existente como secreto de GitHub | No regenerar ni cambiar | Media |
| `AWS_REGION`, `ECR_REPOSITORY`, `EC2_INSTANCE_ID`, `HEALTH_CHECK_URL`, `AWS_ROLE_ARN` | CI / despliegue backend | Existentes en workflow | No requiere cambio para esta rama | Baja |
| `PUBLIC_BASE_URL`, `DIST_DIR`, `SKIP_PRERENDER`, `PRERENDER_STRICT`, `PRERENDER_PORT`, `NGINX_TEST_PORT`, `AUDIT_BASE_URL` | Scripts locales | Solo validación local | No son variables de producción | Baja |
| `ANDROID_APP_LINK_SHA256` | Script de assetlinks | Opcional, build/manual | No relacionada con esta rama | Baja |

## 4. Variables nuevas requeridas

### Backend

**Ninguna variable nueva obligatoria.**

- Los tres flags son columnas de `AssistantGlobalSettings` y se administran por
  SuperAdmin.
- El conocimiento comercial es un seed en base de datos.
- El proveedor de IA y sus credenciales ya están configurados en base de datos.
- El endpoint público de Clicky usa la configuración de CORS existente.
- No se agregaron variables para el modelo, proveedor, límites ni presupuesto.

Variables opcionales/de operación:

| Variable | Uso | ¿Obligatoria? | Observación |
|---|---|---|---|
| `Assistant__ImportKnowledgeSeedOnStartup` | Importación one-off del seed al arrancar | No | Si es `true`, la API importa y **termina sin servir HTTP**. No dejar activa en producción. |
| `Assistant__ImportKnowledgeSeedVertical` | Filtro del seed anterior | No | Solo tiene sentido con la importación one-off. |
| `Assistant__Enabled` | Overview legacy del proveedor | No | El runtime de Clicky usa `AssistantGlobalSettings.AiEnabled` y la configuración de proveedor en DB. No agregar por este cambio. |
| `Assistant__Providers__*` | Catálogo legacy de proveedores | No | No es la fuente del runtime actual. No agregar si el proveedor ya está configurado en SuperAdmin. |

### Frontend

**Ninguna variable nueva obligatoria.**

| Variable | Uso | ¿Obligatoria? | Observación |
|---|---|---|---|
| `VITE_CONTACT_ENDPOINT` | Enviar el formulario de demo/contacto por API | No | Si está vacía, el formulario usa WhatsApp. No existe endpoint de contacto en el backend actual. |
| `VITE_PUBLIC_BASE_URL` | Enlaces de páginas públicas | No | Default `https://classclick.com.ar`. Útil si el dominio público cambia. |

`VITE_CONTACT_ENDPOINT` y `VITE_PUBLIC_BASE_URL` se resuelven en build. Cambiarlas
requiere reconstruir el frontend.

## 5. Variables que necesitan modificación o revisión

| Variable / configuración | Motivo | Acción |
|---|---|---|
| `App__FrontendBaseUrl` / CORS | Clicky llama a `https://api.classclick.com.ar` desde la landing. El backend permite `App:FrontendBaseUrl` y `https://classclick.com.ar`. Si el sitio se sirve también como `https://www.classclick.com.ar`, CORS no incluye ese origen. | Confirmar el dominio canónico. Si se usa `www`, agregar el origen o redirigir `www` al dominio canónico. Esto requiere cambio de código/config, no una variable nueva aislada. |
| `Database__MigrateOnStartup` | La migración `AddClickySectionFlags` debe aplicarse antes de usar los flags. Si está en `true`, el arranque migra automáticamente y un error puede dejar el contenedor caído. | Mantener `false` y aplicar la migración en un paso controlado con backup. |
| `Assistant__ImportKnowledgeSeedOnStartup` | Si queda en `true`, la API no sirve HTTP: importa y termina. | Confirmar que esté ausente o en `false` en producción. |
| Build del frontend | `.env.local` local apunta a `https://localhost:7117`. Si se construye con ese archivo, se publica una API local. | Construir en entorno limpio o sin `.env.local`; verificar `VITE_API_BASE_URL`. |
| `VITE_PUBLIC_BASE_URL` | Si el dominio público no es `classclick.com.ar`, los enlaces de páginas públicas quedan mal. | Definir el dominio canónico antes del build. |
| `VITE_CONTACT_ENDPOINT` | No hay endpoint de contacto en el backend actual. Si se configura una URL inválida, el formulario falla. | Dejar vacío para usar WhatsApp o configurar un endpoint real y probado. |
| `VITE_PRICE_*` | Sin valores, la landing muestra “Consultar”/“A medida”. | Configurar solo si hay precios autorizados; requiere rebuild. |
| `.gitignore` del frontend | No bloquea explícitamente `.env` ni `.env.production`. | Revisar antes de agregar archivos de entorno; no es un cambio de esta rama. |

## 6. Variables obsoletas

No se identificaron variables obsoletas introducidas por esta rama.

Observaciones:

- `VITE_TRIAL_SIGNUP_ENDPOINT` sigue utilizándose en `/prueba-gratis`.
- `VITE_CONTACT_ENDPOINT` se usa en el formulario de demo, aunque no figure en
  `.env.example`.
- `Assistant__Enabled` y `Assistant__Providers__*` no son necesarias para el
  runtime actual de Clicky, pero no deben eliminarse sin revisar el overview
  legacy del proveedor.
- No se encontraron referencias nuevas a variables de flags en `.env`.

## 7. Variables pendientes de confirmar

No se pudo inspeccionar el servidor de producción. Quedan pendientes:

1. Contenido real de `/opt/classclick/.env`.
2. Presencia de todas las variables obligatorias históricas.
3. Valor efectivo de `App__FrontendBaseUrl`.
4. Referencia de credencial del proveedor de IA en producción:
   - cifrada en `AssistantProviderCredentials`, o
   - `env:...` / `secret:...` con una clave existente.
5. Estado de migraciones aplicadas en producción.
6. Cantidad/versión del conocimiento de Clicky en producción.
7. Configuración real del hosting del frontend y sus variables de build.
8. Configuración Nginx/Cloudflare para 404, 301 y cabeceras.
9. Coincidencia entre `WebPush__PublicKey` del backend y la clave VAPID
   hardcodeada en `src/lib/config.ts` (tema previo, no de esta rama).

## 8. Evidencia local (no producción)

Consultas de solo lectura contra `classclickdb` en el PostgreSQL local:

- Migración `20261125013759_AddClickySectionFlags` registrada.
- `AssistantGlobalSettings`: `LandingEnabled=true`, `StudentsEnabled=true`,
  `AdminsEnabled=true`, `ChatbotEnabled=true`, `AiEnabled=true`.
- Proveedor activo: `gemini` / `gemini-3.5-flash-lite`.
- `AssistantProviderConfigurations`: proveedor habilitado y default, sin
  `CredentialReference`; existe una credencial cifrada en
  `AssistantProviderCredentials`.
- `AssistantKnowledgeArticles`: 146 artículos.
- Seed versionado: 153 artículos.
- Conclusión local: el seed actualizado aún no fue reimportado. No se ejecutó en
  esta auditoría.

Estos datos son de desarrollo local. No confirman el estado de producción.

## 9. Diferencias frontend/backend

| Tema | Backend | Frontend |
|---|---|---|
| Momento de configuración | Runtime | Build |
| Fuente | `appsettings`, `.env`, user secrets, variables de entorno | `.env`, `.env.local`, `.env.production`, variables del proveedor de build |
| Cambio requiere redeploy | Reinicio del contenedor | Rebuild y publicación de `dist` |
| Secretos | Sí, por entorno/gestor | No debe haber secretos; solo `VITE_*` públicos |
| Flags de Clicky | Base de datos | Consulta `/api/assistant/public/capabilities` |
| URL de API | No aplica | `VITE_API_BASE_URL`, default `https://api.classclick.com.ar` |
| Dominio canónico | `App__FrontendBaseUrl` / CORS | `SITE_URL` hardcodeado y `VITE_PUBLIC_BASE_URL` |

Riesgo concreto: `.env.local` existe en el workspace con
`VITE_API_BASE_URL=https://localhost:7117`. Está ignorado por Git, pero Vite lo
carga en builds locales. Un build de producción ejecutado desde este workspace
sin limpiar ese archivo incrustaría localhost.

## 10. Riesgos para el despliegue

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Migración `AddClickySectionFlags` no aplicada | `AssistantGlobalSettings` no tiene las columnas; el endpoint de capacidades y la configuración de Clicky fallan. | Aplicar migración controlada antes de desplegar la API. |
| Seed 153 no reimportado | Clicky conserva conocimiento anterior (146 artículos en la DB local). | Reimportar por SuperAdmin después del despliegue. |
| `Assistant__ImportKnowledgeSeedOnStartup=true` | La API importa y termina; no queda sirviendo. | Verificar que esté ausente o `false`. |
| Build frontend con `.env.local` | La app pública llama a `localhost:7117`. | Build limpio; verificar `VITE_API_BASE_URL`. |
| CORS sin `www` | Clicky no puede consultar flags desde `www.classclick.com.ar`. | Confirmar canónico o agregar origen/redirección. |
| `VITE_CONTACT_ENDPOINT` inválido | El formulario de demo falla en vez de usar WhatsApp. | Dejarlo vacío o probar el endpoint real. |
| `VITE_PRICE_*` ausente | La landing muestra “Consultar”/“A medida”. | Aceptar el fallback o configurar precios autorizados. |
| Hosting frontend sin workflow en repo | No se puede reproducir el build de producción desde el repositorio. | Documentar/automatizar el build y sus variables. |
| `www` vs canonical hardcodeado | Canonical/OG/JSON-LD apuntan a `https://classclick.com.ar`. | Confirmar dominio canónico antes de publicar. |
| Push web con VAPID distinto | Las suscripciones no coinciden con el backend. | Verificar par de claves; tema previo. |

## 11. Configuración de Clicky

### Flags

- `LandingEnabled`, `StudentsEnabled`, `AdminsEnabled`.
- Persistidos en `AssistantGlobalSettings`.
- No requieren variables `.env`.
- Migración: `20261125013759_AddClickySectionFlags`.
- En la DB local de desarrollo la migración está aplicada y los tres flags están
  en `true`; el proveedor configurado es `gemini` con credencial cifrada.
- En producción no se verificó el estado de la migración ni de los flags.

### Proveedor de IA

- La configuración activa vive en `AssistantProviderConfigurations` y
  `AssistantGlobalSettings.ActiveProviderId/ActiveModelId`.
- La credencial puede estar cifrada en `AssistantProviderCredentials` o
  referenciada como `env:`/`secret:`.
- En local hay una credencial cifrada y no hay referencia `env:`/`secret:`.
- No se requiere una variable nueva si producción mantiene la credencial cifrada.
- No se regeneraron credenciales ni se cambió el proveedor.

### Conocimiento

- Seed versionado: `ClassClick.Api/Seed/Assistant/assistant-knowledge.seed.json`,
  **153 artículos**.
- Importación idempotente por `FeatureKey + Vertical + Audience`.
- No borra artículos de otras claves.
- Sí actualiza el contenido de artículos que coincidan con una clave del seed;
  una personalización sobre esa misma clave se sobrescribe.
- La DB local tiene **146 artículos**, por lo que el seed actualizado no está
  reimportado allí.
- No se ejecutó el seed en esta auditoría.
- No requiere variables `.env`; se ejecuta por endpoint de SuperAdmin o por la
  importación one-off.

### Integración pública

- `GET /api/assistant/public/capabilities` es anónimo y devuelve los flags.
- Los endpoints de conversación pública son anónimos con rate limiting.
- No se agregaron variables de rate limiting; usan políticas internas.
- CORS depende de `App__FrontendBaseUrl` y del origen `https://classclick.com.ar`.
- `VITE_API_BASE_URL` debe apuntar a `https://api.classclick.com.ar`.

## 12. Configuración de las cuatro verticales

Los cambios de landing/SEO no introducen variables nuevas por vertical.

- **Deportiva, Educativa, Fitness y Natatorios:** contenido estático y
  prerenderizado; no requieren variables adicionales.
- **Precios:** `VITE_PRICE_*` es transversal y opcional.
- **Mercado Pago:** cada institución conecta su cuenta; no se modifican
  credenciales globales ni variables.
- **Documentación, asistencias, comunicaciones, inscripciones, carnet y
  reportes:** se sirven desde la aplicación; no requieren variables nuevas.
- **Control de acceso:** depende de módulos/equipamiento; no es una variable de
  entorno.
- **Natatorios/Android:** las limitaciones son funcionales y comerciales, no de
  configuración de entorno.
- **Storage, correo, push y Firebase:** son preexistentes y no se modificaron.

## 13. Recomendaciones previas a producción y checklist

### Antes del deploy

- [ ] Confirmar el contenido de `/opt/classclick/.env` sin imprimir secretos.
- [ ] Confirmar que las variables obligatorias históricas están presentes.
- [ ] Confirmar `App__FrontendBaseUrl` y el dominio canónico.
- [ ] Confirmar que `www` redirige al canónico o que CORS lo permite.
- [ ] Verificar que `Assistant__ImportKnowledgeSeedOnStartup` no esté en `true`.
- [ ] Verificar que `Database__MigrateOnStartup` sea `false`.
- [ ] Hacer backup de PostgreSQL antes de migrar.
- [ ] Aplicar `20261125013759_AddClickySectionFlags` en un paso controlado.
- [ ] Reimportar el seed de 153 artículos por SuperAdmin.
- [ ] Confirmar que el proveedor de IA usa la credencial cifrada existente o una
  referencia `env:`/`secret:` válida.
- [ ] Construir el frontend en un entorno limpio, sin `.env.local`.
- [ ] Definir `VITE_API_BASE_URL` de producción.
- [ ] Definir `VITE_PUBLIC_BASE_URL` si el dominio público no es el default.
- [ ] Decidir si se usa `VITE_CONTACT_ENDPOINT`; si no hay endpoint real, dejarlo
  vacío.
- [ ] Definir `VITE_PRICE_*` solo si hay precios autorizados.
- [ ] Verificar el build de 32 rutas y el sitemap.
- [ ] Verificar `GET /api/assistant/public/capabilities` con los flags esperados.
- [ ] Verificar que Clicky aparezca/desaparezca de forma independiente en landing,
  alumnos y admins.
- [ ] Verificar 404/301/SEO en el hosting real.

### Después del deploy

- [ ] Confirmar health check de la API.
- [ ] Confirmar que la landing no llama a localhost.
- [ ] Confirmar que Clicky puede consultar flags desde el dominio público.
- [ ] Confirmar que el chat público inicia conversación y que el seed comercial
  responde con las cuatro verticales.
- [ ] Confirmar que desactivar un flag oculta Clicky y bloquea nuevas
  conversaciones de esa sección.

## 14. Conclusión

**¿Se puede desplegar la versión actual con el `.env` existente del servidor o
hay que agregar/modificar variables?**

- **Backend:** para los cambios de esta rama, **no se requieren variables nuevas**.
  El `.env` existente debería ser suficiente si ya contiene las variables
  históricas obligatorias. No pude confirmarlo porque no tuve acceso al
  `/opt/classclick/.env`. Antes de desplegar hay que aplicar la migración y
  reimportar el conocimiento; eso no se hace por `.env`.
- **Frontend:** **no se requieren variables nuevas obligatorias**, pero hay que
  reconstruir con los `VITE_*` de producción y sin `.env.local`.
  `VITE_CONTACT_ENDPOINT` es opcional; si se deja vacía, el formulario usa
  WhatsApp. `VITE_PRICE_*` sigue siendo opcional.
- **Único punto que puede requerir cambio de configuración:** si el sitio se
  sirve también en `www.classclick.com.ar`, hay que permitir ese origen en CORS
  o redirigirlo al dominio canónico. No es una variable nueva aislada; es un
  ajuste de `App__FrontendBaseUrl`/código.
- **Riesgo crítico:** no desplegar la API sin la migración
  `20261125013759_AddClickySectionFlags`; de lo contrario, Clicky y su
  configuración fallarán.
