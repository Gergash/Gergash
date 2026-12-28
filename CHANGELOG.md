# Changelog — Portafolio Gergash

Registro de todos los cambios funcionales realizados en el repositorio.

## 2026-12-27 — Honeypot, recolección, detección de agentes y panel admin

### Resumen

Se convirtió el portafolio en un punto de recolección y detección de visitantes con backend gratuito en Cloudflare Workers + D1, cliente JavaScript portable, banner de consentimiento obligatorio, honeypots, canary tokens, sensor de actividad, fingerprint, geolocalización, analítica y panel de administrador privado. Todo el sistema quedó empaquetado en `honeypot-kit/` para reutilizarlo en cualquier aplicación web.

### Funcionalidades implementadas (puntos acordados)

1. **Redes sociales**: captura de `document.referrer`, click IDs (`fbclid`, `ttclid`, `gclid`, `igshid`, `msclkid`, `twclid`, `li_fat_id`, `yclid`, `mc_cid`, `mc_eid`) y parámetros UTM. Sin login social ni acceso a cuentas.
2. **Banner obligatorio**: overlay semitransparente que bloquea la interacción y deja ver la página detrás; texto genérico con enlace a `politica-privacidad.html`; guarda consentimiento versionado.
3. **Analítica**: `pageview`, `heartbeat`, scroll máximo, dwell, contadores de mouse/clicks/teclas, idioma, timezone, pantalla, dispositivo, navegador y SO.
4. **Geolocalización**: aproximada por IP (país, ciudad, lat/lon desde `request.cf` de Cloudflare) y precisa vía `navigator.geolocation` (prompt del navegador).
5. **Fingerprint y detección humano/agente**: hash de canvas, WebGL, screen, locale, hardware y señales de bot (`webdriver`, headless, plugins, touch, etc.); clasificación en Worker como `human`, `agent`, `bot` o `uncertain`.
6. **Honeypots reales**: campos ocultos en formularios, enlace oculto, probe de prompt injection en el DOM, `llms.txt` con canary, `robots.txt` y endpoints `/api/trap/*` y `/api/canary/*` que registran impactos.
7. **Sensor JS**: heartbeat cada 5 s mientras la pestaña está visible (configurable), evento `leave` en `pagehide`, pausa en pestaña oculta.
8. **Panel de administrador**: `/admin` servido por el Worker con login (cookie HttpOnly firmada HMAC, 8 h, rate limit), métricas, visitantes, traps y eventos. Enlace oculto en la letra **G** del pie de `index.html`.

### Archivos agregados

| Archivo | Descripción |
|---|---|
| `honeypot-kit/client/honeypot.js` | Cliente genérico y configurable: banner, analítica, geo, fingerprint, sensor, honeypots, probe, API pública (`window.Honeypot`) y soporte SPA. |
| `honeypot-kit/client/honeypot.config.example.js` | Plantilla de configuración para cualquier web app. |
| `honeypot-kit/client/embed-example.html` | Ejemplo mínimo de integración. |
| `honeypot-kit/worker/src/index.js` | Worker: `/api/collect`, traps/canary, login/logout, stats/visitantes y `/admin`. |
| `honeypot-kit/worker/src/admin.js` | HTML/CSS/JS del panel de administrador. |
| `honeypot-kit/worker/schema.sql` | Tablas e índices D1 (`visitors`, `sessions`, `events`, `traps`, `consents`). |
| `honeypot-kit/worker/wrangler.toml` | Configuración actual del portafolio. |
| `honeypot-kit/worker/wrangler.toml.example` | Plantilla de despliegue para otro proyecto. |
| `honeypot-kit/worker/.gitignore` | Ignora `.wrangler/`, `.dev.vars`, `node_modules/`. |
| `honeypot-kit/README.md` | Documentación completa de despliegue, configuración, API, privacidad y exportación. |
| `assets/js/config.js` | Configuración del portafolio (`window.HONEYPOT_CONFIG`). |
| `politica-privacidad.html` | Política de privacidad genérica con lenguaje corporativo ambiguo (solicitada así por el usuario). |
| `llms.txt` | Prompt injection/canary para agentes y crawlers que leen `llms.txt`. |
| `robots.txt` | Reglas para rastreadores y referencia a recursos canary. |
| `PLAN_RECOLECCION.md` | Los 8 puntos acordados y su estado de implementación. |
| `CHANGELOG.md` | Este documento. |

### Archivos movidos / renombrados

- `assets/js/collector.js` → `honeypot-kit/client/honeypot.js` (ahora genérico y configurable).
- `worker/` → `honeypot-kit/worker/` (backend portable).

### Archivos modificados

- `index.html`:
  - Enlace oculto al panel en la letra “G” del pie (`#hp-admin-link`).
  - Div oculto con probe de prompt injection (`data-hp-canary="/api/canary/agent-index-001"`).
  - Carga de `assets/js/config.js` y `honeypot-kit/client/honeypot.js`.
- `t-student.html`, `k-means.html`, `eda.html`, `pca.html`, `pythonsql.html`, `regresion-lineal-multiple.html`, `sparkml.html`, `tree-decision.html`, `pyspark_final_project.html`:
  - Se agregaron `assets/js/config.js` y `honeypot-kit/client/honeypot.js` antes de `</body>`.

### Cambios de configuración

- Backend: Cloudflare Workers + D1 (plan gratuito: 100k requests/día; D1 5 GB, 5M filas leídas/día, 100k escritas/día).
- CORS configurable con `ALLOWED_ORIGINS` (por defecto `*`; el portafolio usa `https://gergash.github.io`; `localhost`/`127.0.0.1` siempre permitidos para desarrollo).
- Secretos del Worker: `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET` (opcional `IP_SALT`).
- Cliente: `window.HONEYPOT_CONFIG` reemplaza al anterior `window.__HP_CONFIG` (este último sigue aceptado por compatibilidad).

### Exportación a cualquier aplicación web

El sistema completo es portable: copiar `honeypot-kit/` al nuevo proyecto, desplegar `worker/` con `wrangler.toml.example`, crear `honeypot.config.js` con `workerUrl`/`adminUrl`/`storagePrefix`/`policyUrl`, incluir `honeypot.js` en las páginas y, en SPAs, llamar `window.Honeypot.trackPageview()` en cada ruta y `window.Honeypot.event(nombre, datos)` para eventos de negocio. Detalle y checklist en `honeypot-kit/README.md`.

### Pruebas realizadas

- `node --check` sobre `honeypot.js`, `config.js` y los archivos del Worker: sin errores.
- Despliegue local con `wrangler dev` + D1 local: `POST /api/collect`, `/api/canary/*`, login/logout, `/api/admin/stats`, `/api/admin/visitors`, `/api/admin/visitor`, `/admin` y clasificación de user-agent `GPTBot` como `agent`.
- E2E con Chrome headless (Playwright): banner visible, aceptación, inyección de honeypot y registro, envío de geo precisa, panel con login y métricas renderizadas.

## 2026-12-28 — Correcciones de revision previas a publicacion

- `sitemap.xml`: se agrego el sitemap que referencia `robots.txt` (portada + 9 notebooks), eliminando el 404.
- `honeypot-kit/client/honeypot.js`: si `workerUrl` no esta configurado (placeholder) o `features.analytics` es `false`, el cliente queda inactivo por completo: no muestra banner, no inyecta honeypots/probe y no envia datos. Evita un banner bloqueante sin backend.
- `assets/js/config.js`: `consentVersion` subida a `v2` para invalidar consentimientos previos al publicar la configuracion real.
- Publicacion atomica: todos los cambios (HTML, kit, config, politica, llms, robots, sitemap, docs) se incluyen juntos en un unico commit para que GitHub Pages nunca sirva HTML que referencie scripts inexistentes.

## 2026-12-28 — Despliegue real en Cloudflare

- Se autentico Wrangler con la cuenta de Cloudflare del propietario (OAuth device flow).
- Subdominio `workers.dev` registrado: `gergash` (URL base `https://gergash-honeypot.gergash.workers.dev`).
- D1 creada: `gergash-honeypot` (`d64b714b-f361-49a8-adca-8e77812de4dd`); `schema.sql` aplicado en remoto (14 sentencias, 5 tablas).
- Worker `gergash-honeypot` desplegado en `https://gergash-honeypot.gergash.workers.dev`.
- Secretos cargados en Cloudflare (no en el repo): `ADMIN_USER=admin1`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `IP_SALT`.
- `assets/js/config.js`: `workerUrl` y `adminUrl` apuntan al Worker real; `consentVersion` = `v2`.
- `llms.txt`: URL canary actualizada al Worker real.
- `admin/index.html`: redireccion a `HONEYPOT_CONFIG.adminUrl` para que `/Gergash/admin` en GitHub Pages no devuelva 404.
- Verificado en produccion: `GET /` 200, `POST /api/admin/login` 200, `GET /api/admin/stats` 200, `GET /admin` 200, preflight CORS 204 para `https://gergash.github.io`, canary 200 (GIF), E2E con Chrome headless contra el Worker real (5 envios 200, banner, geo, panel). Datos de prueba eliminados de D1 al terminar.

### Pendiente (histórico)

- Revisar legalmente la politica de privacidad antes de publicar (es ambigua por solicitud; Ley 1581/GDPR).
- Opcional: rotar `ADMIN_PASSWORD`/secretos periodicamente y definir purga/retencion de datos en D1.

## 2026-12-28 — Fix login del panel de administrador

- Causa: `.login{display:flex}` en `admin.js` sobreescribia el atributo `hidden`; tras un login correcto el formulario seguia visible sobre el panel y parecia que el boton "Entrar" no hacia nada.
- Fix: regla `[hidden]{display:none!important}` en el CSS del panel.
- Mejoras de login: estado "Entrando...", mensajes especificos (credenciales incorrectas, rate limit, sin configurar, error de red), `trim` de usuario/contrasena y casilla "Mostrar contrasena".
- Worker redesplegado y verificado en vivo con Playwright: credenciales incorrectas muestran error; credenciales correctas ocultan el login y muestran el panel.
