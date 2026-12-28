# Honeypot Kit — recolector y panel de administracion portable

Kit autonomo para convertir cualquier aplicacion web en un punto de recoleccion y deteccion de visitantes (humanos vs agentes/bots), con honeypots, canary tokens, sensor de actividad, fingerprint, geolocalizacion, analitica y panel de administrador privado.

> Aviso legal: recolectar IPs, geolocalizacion, fingerprint y datos de comportamiento requiere aviso de privacidad, consentimiento y una base legal (GDPR si hay visitantes en la UE; Ley 1581/2012 en Colombia). Revisa la politica con un asesor antes de publicarlo. Este kit no ejecuta malware persidente ni accede a datos fuera de la pagina.

## Contenido

```
honeypot-kit/
├── client/
│   ├── honeypot.js                  # cliente: banner, analitica, geo, fingerprint, sensor, honeypots
│   ├── honeypot.config.example.js   # plantilla de configuracion
│   └── embed-example.html           # ejemplo minimo de integracion
├── worker/
│   ├── src/index.js                 # Cloudflare Worker: API publica + API admin
│   ├── src/admin.js                 # HTML/JS del panel de administrador
│   ├── schema.sql                   # esquema D1
│   ├── wrangler.toml                # config activa del portafolio Gergash
│   ├── wrangler.toml.example        # plantilla para otro proyecto
│   └── .gitignore
└── README.md
```

## Backend gratuito

**Cloudflare Workers + D1** (plan Free, sin tarjeta):

- Workers: 100.000 requests/dia.
- D1: 5 GB de almacenamiento, 5 millones de filas leidas/dia, 100.000 filas escritas/dia, 10 bases.

Alternativas con plan gratuito: Supabase (500 MB, se pausa por inactividad), Neon + Vercel/Netlify Functions. El Worker de este kit esta listo para Cloudflare sin cambios.

## 1. Desplegar el Worker

Requisitos: cuenta gratuita de Cloudflare y Node 18+.

```powershell
cd honeypot-kit/worker
npx --yes wrangler@4 login
npx --yes wrangler@4 d1 create mi-honeypot-db
```

Copia el `database_id` que imprime el comando y:

1. Copia `wrangler.toml.example` a `wrangler.toml` (si partes de este kit en otro proyecto).
2. Reemplaza `name`, `database_name`, `database_id`, `SERVICE_NAME` y `ALLOWED_ORIGINS` (tu dominio real; `*` solo para pruebas).

```powershell
npx --yes wrangler@4 d1 execute mi-honeypot-db --file=schema.sql --remote
npx --yes wrangler@4 secret put ADMIN_USER
npx --yes wrangler@4 secret put ADMIN_PASSWORD
npx --yes wrangler@4 secret put SESSION_SECRET
# opcional: npx --yes wrangler@4 secret put IP_SALT
npx --yes wrangler@4 deploy
```

El deploy imprime la URL, por ejemplo `https://mi-honeypot.TU-SUBDOMINIO.workers.dev`.

## 2. Integrar el cliente en cualquier aplicacion web

### HTML estatico / servidor renderizado (PHP, Django, Rails, Laravel...)

Al final del `<body>` de todas las plantillas:

```html
<script src="/honeypot-kit/client/honeypot.config.js"></script>
<script src="/honeypot-kit/client/honeypot.js"></script>
```

### SPA (React, Vue, Angular, Next.js, Nuxt, Svelte...)

Carga los scripts una sola vez en `index.html` y, en cada cambio de ruta, avisa al kit:

```js
window.Honeypot.trackPageview(location.pathname, document.title);
```

Si los formularios se renderizan despues de la carga inicial, el kit los detecta solo (MutationObserver); tambien puedes forzar `window.Honeypot.refresh()`.

### Frameworks con SSR: eventos de negocio

```js
window.Honeypot.event('signup_click', { plan: 'pro' });
```

### Variables de configuracion (`window.HONEYPOT_CONFIG`)

| Campo | Default | Descripcion |
|---|---|---|
| `workerUrl` | — (obligatorio) | URL del Worker desplegado. Si esta vacia o contiene `REEMPLAZA`/`TU-WORKER`, el cliente queda inactivo: no muestra banner, no inyecta honeypots y no envia datos. |
| `adminUrl` | `workerUrl + '/admin'` | URL del panel. |
| `policyUrl` | `politica-privacidad.html` | Enlace de la politica mostrada en el banner. |
| `storagePrefix` | `hp` | Prefijo de `localStorage`/`sessionStorage` (`hp_vid`, `hp_sid`, `hp_consent`). Cambialo si otro script usa el mismo prefijo. |
| `consentVersion` | `v1` | Version del aviso; al cambiarla se vuelve a pedir consentimiento. |
| `adminLinkSelector` | `#hp-admin-link` | Elemento visible al que se le asigna el enlace del panel. |
| `adminLinkAuto` | `false` | Si es `true` y no existe el selector, inyecta un enlace invisible en la esquina inferior derecha. |
| `bannerText` | texto generico | HTML del texto del banner. El enlace a `policyUrl` se agrega al final. |
| `acceptLabel` | `Aceptar` | Texto del boton. |
| `heartbeatMs` | `5000` | Intervalo del sensor mientras la pestana esta visible. |
| `features.analytics` | `true` | Envio de eventos (si es `false` no responde ni envia nada). |
| `features.banner` | `true` | Muestra el banner obligatorio. Si es `false` inicia sin consentimiento. |
| `features.geolocation` | `true` | Solicita geolocalizacion precisa via `navigator.geolocation` (prompt del navegador). |
| `features.fingerprint` | `true` | Calcula canvas/WebGL/screen/locale y score de bot. |
| `features.sensor` | `true` | Heartbeats de dwell/scroll/interaccion y `pageleave`. |
| `features.honeypots` | `true` | Inyecta campos/enlaces trampa en formularios y DOM. |
| `features.probe` | `true` | Texto de prompt-injection para agentes/crawlers. |

Ejemplo minimo:

```html
<script>
  window.HONEYPOT_CONFIG = {
    workerUrl: "https://mi-honeypot.TU-SUBDOMINIO.workers.dev",
    adminUrl: "https://mi-honeypot.TU-SUBDOMINIO.workers.dev/admin",
    policyUrl: "/politica-privacidad.html",
    storagePrefix: "miproyecto",
    adminLinkAuto: true
  };
</script>
<script src="/honeypot-kit/client/honeypot.js"></script>
```

## 3. API publica del cliente

```js
window.Honeypot.version        // version del consentimiento
window.Honeypot.configured     // true si workerUrl es valido
window.Honeypot.ids()          // { visitorId, sessionId }
window.Honeypot.trackPageview() // evento pageview (SPA)
window.Honeypot.event(name, data) // evento custom -> tabla events (type='custom')
window.Honeypot.refresh()      // re-escanea formularios/enlaces/probe
```

## 4. Endpoints del Worker

| Metodo | Ruta | Uso |
|---|---|---|
| `POST` | `/api/collect` | Lote de eventos del cliente (`init`, `pageview`, `heartbeat`, `geo`, `leave`, `honeypot`, `consent`, `custom`). CORS por `ALLOWED_ORIGINS`. |
| `GET` | `/api/trap/:id` | Registra impacto de honeypot y devuelve GIF 1x1. `slow` responde tras 4 s. |
| `GET` | `/api/canary/:token` | Igual que trap, para URLs canary. |
| `GET` | `/admin` | Panel de administrador (login). |
| `POST` | `/api/admin/login` | Body JSON `{ user, pass }`. Cookie HttpOnly firmada (8 h), rate limit 10/min/IP. |
| `POST` | `/api/admin/logout` | Cierra sesion. |
| `GET` | `/api/admin/stats?range=24h\|7d\|30d\|all` | Metricas agregadas, visitantes, eventos, trampas. Requiere cookie. |
| `GET` | `/api/admin/visitors?limit=N` | Lista de visitantes. |
| `GET` | `/api/admin/visitor?id=VID` | Detalle de un visitante (sesiones, eventos, trampas). |

## 5. Panel de administrador

- URL: `https://TU-WORKER.workers.dev/admin`.
- Enlace oculto: por defecto el elemento `#hp-admin-link` (en el portafolio, la letra **G** del pie). Con `adminLinkAuto: true` se inyecta uno invisible.
- Login: usuario `ADMIN_USER`, contrasena `ADMIN_PASSWORD` (secretos del Worker).
- Muestra: visitantes, sesiones, paginas vistas, dwell promedio/maximo, % humanos vs agentes/bots/incierto, paises, ciudades, dispositivos, navegadores, SO, fuentes (redes/click IDs), referrers, UTM, paginas, click IDs, timeline, visitantes recientes con IP/geo/score, impactos de honeypot/canary y eventos recientes.

## 6. Modelo de datos (D1)

- `visitors`: id, fingerprint, ip/ip_hash, pais/ciudad, ip_lat/ip_lon, geo_lat/geo_lon/geo_acc, timezone, language, ua, plataforma, screen, device_type, browser, os, referrer, source, entry_page, last_page, click_ids (JSON), utm_*, bot_score, classification, signals (JSON), consent, session_count.
- `sessions`: id, visitor_id, started_at, last_seen, dwell_seconds, pageviews, max_scroll, referrer, entry_page, exit_page, classification, geo.
- `events`: visitor_id, session_id, type, page, ts, data (JSON), ip, country.
- `traps`: trap, visitor_id, session_id, ip, ip_hash, ua, country, city, ts, data.
- `consents`: visitor_id, session_id, ts, version, ip, ua.

## 7. Seguridad y privacidad

- Cambia `ADMIN_PASSWORD` y `SESSION_SECRET` por valores largos y unicos. Nunca los pongas en `wrangler.toml` ni en el repo.
- Restringe `ALLOWED_ORIGINS` a tu dominio real en produccion.
- El Worker no guarda contrasenas ni datos de formularios; los campos trampa solo registran el nombre de la trampa.
- Geolocalizacion precisa siempre muestra prompt del navegador; la aproximada (pais/ciudad/coords) sale de headers de Cloudflare.
- El cliente no puede leer cookies/cuentas de otras redes; solo captura `document.referrer`, click IDs y UTM de la URL.
- Conserva y elimina datos segun tu politica; define retencion en D1.
- Si usas Content-Security-Policy, agrega tu Worker en `connect-src` y permite el estilo inline del banner (`style-src 'unsafe-inline'` o nonce).

## 8. Limites y rendimiento

- Cada heartbeat (5 s visibles) hace ~2 escrituras D1. Con mucho trafico sube `heartbeatMs` (ej. 15000) o desactiva `features.sensor`.
- `events` y `visitors` crecen con el trafico; purga periodicamente con `DELETE` en D1 o programa un cron.
- Los porcentajes humano/agente se calculan solo sobre visitantes que ejecutaron JS (los bots que solo tocan traps aparecen en la seccion de honeypots).

## 9. Probar en local

```powershell
cd honeypot-kit/worker
# crea .dev.vars con ADMIN_USER=admin, ADMIN_PASSWORD=..., SESSION_SECRET=...
npx --yes wrangler@4 d1 execute mi-honeypot-db --file=schema.sql --local
npx --yes wrangler@4 dev --port 8787 --ip 127.0.0.1
```

Apunta `workerUrl` a `http://127.0.0.1:8787`, sirve tu sitio (por ejemplo `python -m http.server 8788`) y abre el navegador.

## 10. Exportar a otro proyecto (checklist)

1. Copia la carpeta `honeypot-kit/` completa (o solo `client/` + `worker/`).
2. En el nuevo proyecto: `cd worker`, copia `wrangler.toml.example` → `wrangler.toml`, completa nombre/base/`ALLOWED_ORIGINS`, crea D1, aplica `schema.sql`, carga secretos y `deploy`.
3. Crea `honeypot.config.js` con `HONEYPOT_CONFIG` (o incrusta el objeto en tu HTML) apuntando al nuevo Worker y con `storagePrefix` propio.
4. Incluye `honeypot.js` en todas las paginas y, si es SPA, llama `Honeypot.trackPageview()` en cada ruta.
5. Agrega tu `politica-privacidad.html` y apunta `policyUrl`.
6. Opcional: agrega `llms.txt`/`robots.txt` con tu URL canary y un probe estatico con `data-hp-canary`.
7. Verifica `GET https://TU-WORKER/` y `/admin`.

## 11. Troubleshooting

- **No llegan datos**: revisa que `workerUrl` no contenga `REEMPLAZA`/`TU-WORKER`, que `ALLOWED_ORIGINS` incluya tu dominio y que el bloqueador de anuncios no bloquee `workers.dev`.
- **401 al entrar al panel**: no hay cookie valida o expiro la sesion (8 h); vuelve a iniciar sesion.
- **503 admin_not_configured**: falta el secreto `ADMIN_PASSWORD`.
- **Geo vacia**: navegador sin permiso de ubicacion o peticion sin headers de Cloudflare (solo ocurre fuera de Cloudflare).
- **Bot score 100 en Chrome automatizado**: es esperado si `navigator.webdriver` es `true` (Playwright/Selenium).
