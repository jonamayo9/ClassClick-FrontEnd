# Serving público con Nginx

`classclick.conf` es una configuración de referencia para verificar localmente
el sitio estático generado en `dist` y documentar el comportamiento esperado en
producción.

## Qué resuelve

- Sirve las 32 páginas públicas prerenderizadas como HTML real.
- Mantiene las rutas internas de la SPA (`/admin`, `/student`, `/fitness/:slug`,
  `/natatorios/:slug`, etc.) usando `index.html` como shell.
- Devuelve **404 real** para URLs públicas inexistentes.
- Aplica redirects 301 para URLs anteriores.
- Comprime con gzip y diferencia caché de assets, HTML y archivos volátiles.
- Agrega cabeceras básicas de seguridad.

## Qué no reemplaza

- El proxy `/api/` existente debe conservarse en el server block de producción.
- La terminación TLS, certificados, HSTS y DNS no forman parte de este archivo.
- No se deben copiar secretos ni upstreams reales a este repositorio.

## Prueba local

Desde `ClassClick-FrontEnd`:

```powershell
npm run build
node scripts/nginx-public-check.mjs
```

El script levanta un contenedor `nginx:alpine`, monta `dist` y este archivo, y
verifica páginas, redirects, 404, cabeceras, compresión y sitemap. No modifica
producción.

## Producción

1. Copiar el contenido de `dist` al web root.
2. Incluir este bloque en el server block TLS existente.
3. Conservar el `location /api/` y los upstreams actuales.
4. Validar `nginx -t` y recargar.
5. Ejecutar `node scripts/nginx-public-check.mjs` contra el dominio real con
   `PUBLIC_BASE_URL=https://classclick.com.ar` cuando se autorice.
