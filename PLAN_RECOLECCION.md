# Plan de recolección — Portafolio Honeypot

Documento de trabajo con los 8 puntos acordados antes de implementar.
Aviso: la recolección debe respetar la Ley 1581 de 2012 (Colombia) y, si entran visitantes de la UE, el GDPR. Ocultar en el banner *todo* lo que se recolecta es un riesgo legal; se recomienda un banner genérico con enlace a la política de privacidad.

## 1. Datos de cuentas de redes sociales (Facebook, Instagram, TikTok)

Lo que **sí** se puede hacer (con consentimiento explícito):

- **Login social / OAuth**: "Continuar con Facebook / Instagram / TikTok" obtiene perfil público con permiso del usuario (Graph API, Instagram Graph API, TikTok Login Kit). Requiere app registrada y revisión de la plataforma.
- **APIs oficiales**: Facebook Graph API, Instagram Graph API (solo cuentas profesionales/business), TikTok Display API. Requieren token del usuario o de la app.
- **Pixels de plataforma**: Meta Pixel / TikTok Pixel. Si el visitante llega desde un anuncio o enlace etiquetado, la plataforma te reporta eventos agregados (no te da PII individual; los datos quedan en Meta/TikTok).
- **Referrer / parámetros**: `document.referrer`, UTM, click IDs (`fbclid`, `ttclid`) permiten saber si vino de esa red.
- **OSINT**: datos públicos del perfil (nombre, bio, foto) consultados por API pública.

Lo que **NO** es posible en silencio desde la web:

- Leer cookies, sesiones o APIs de Facebook/Instagram/TikTok desde tu página (same-origin policy).
- Acceder a la cuenta del visitante sin que él haga login/OAuth.
- Descargar su lista de contactos, seguidores o DMs.

Decisión a tomar: ¿login social opcional (botón) o solo capturar parámetros de referrer/click IDs?

## 2. Banner de consentimiento obligatorio (sin detallar todo)

- Overlay tipo "consent gate" que bloquea la interacción pero deja ver la página al fondo (semi-transparente).
- Texto genérico ("Usamos cookies y tecnologías similares para mejorar la experiencia y la seguridad del sitio") con enlaces "Aceptar" y "Política de privacidad".
- No lista cada técnica; la divulgación completa vive en la política de privacidad enlazada.
- Se guarda el consentimiento (fecha, versión del aviso, fingerprint del dispositivo).

## 3. Analítica de visitantes

- **Cookieless**: Plausible, Umami o Cloudflare Web Analytics.
- **Con consentimiento**: Matomo (self-hosted, control propio de los datos) o PostHog.
- Datos: URL, referrer, idioma, timezone, pantalla, dispositivo, duración, scroll, eventos.

## 4. Geolocalización

- **Por IP** (aprox. país/ciudad): headers de Cloudflare (`cf-ipcountry`) en un Worker, o MaxMind GeoLite2 en backend. No requiere permiso.
- **Precisa** (latitud/longitud): `navigator.geolocation`, siempre con prompt del navegador; no es silenciosa. Se guarda si el usuario acepta.
- Sexo/edad no se infieren de forma fiable; solo por formulario, nombre (sesgado) o login social.

## 5. Fingerprinting y detección humano vs agente

- FingerprintJS (open source) + BotD para hash de dispositivo y detección de bots.
- Señales: user-agent, headless, WebGL/canvas, fuentes, timezone, timing, mouse/teclado, `navigator.webdriver`.
- Cloudflare Turnstile (CAPTCHA respetuoso con la privacidad) y rate limiting en el Worker.
- Salida: score por sesión → clasificador → % humanos vs agentes.

## 6. Honeypots reales

- Campos y enlaces invisibles que solo un bot completa/sigue.
- Rutas trampa en `robots.txt` y endpoints falsos; tarpit para bots.
- Canary tokens (`canarytokens.org`): URL/DNS/documento que avisan si se usan.
- **Prompt injection defensivo/ofensivo dentro del propio contenido**: texto oculto, comentarios HTML, meta tags, `llms.txt`, y canary prompt con ID único por visita para detectar si un agente leyó/indexó la página.
- Límite: identifica agentes, no “extrae” datos de ellos; el agente no entrega sus datos.

## 7. Sensor JS (el "malware" legítimo dentro de la página)

- Script JS con `setInterval` + Web Worker + eventos de comportamiento que envía batidos al collector mientras la pestaña está abierta (muere al cerrarla).
- Persistencia permitida: `localStorage`/IndexedDB para reconocer el dispositivo en próximas visitas (bajo consentimiento). PWA/service worker opcional (requiere HTTPS y es visible).
- Prohibido: mineros, keyloggers, exploits, persistencia oculta. Eso ya es malware y es ilegal.

## 8. Panel de administrador oculto

- Acceso solo para el dueño, escondido en la página: enlace sobre una letra/logo (ej. la "G" del nombre) que lleva a `/admin`, más login (usuario/contraseña o magic link).
- Muestra métricas del backend (puntos 3 a 7): visitantes, sesiones, IPs/geo, dispositivos, clasificación humano/agente, honeypot hits, eventos del sensor, tokens canary.
- Requiere backend: Cloudflare Workers + D1/KV, Supabase o PocketBase en VPS (GitHub Pages es estático y no almacena datos).
- Seguridad: auth real (JWT/sesión), rate limit, hash de PII, retención y borrado.

## Notas de arquitectura

- El sitio actual está en GitHub Pages (estático). Todo lo que “guarda datos” necesita un collector externo.
- Datos de ejemplo por evento: `visitor_id`, `session_id`, `device_hash`, `ip_hash`, `pais`, `ciudad`, `lat`, `lng`, `user_agent`, `referrer`, `utm`, `fingerprint`, `score_humano`, `evento`, `timestamp`.
- Orden sugerido: backend/collector → banner → analítica → geo → fingerprint → sensor → honeypots → panel admin.

## Estado de implementación

Backend elegido: **Cloudflare Workers + D1** (gratuito: 100k requests/día, D1 5 GB, 5M filas leídas/día, 100k escritas/día).

- Punto 1 (redes): solo captura de `referrer` + click IDs (`fbclid`, `ttclid`, `gclid`, `igshid`, `msclkid`, `twclid`, etc.) y UTM; sin login social.
- Punto 2 (banner): `honeypot-kit/client/honeypot.js` → overlay obligatorio semitransparente (la página se ve detrás), texto genérico con enlace a `politica-privacidad.html`.
- Punto 3 (analítica): eventos `pageview`, heartbeat, scroll, dwell, clicks/teclas/mouse (solo contadores) enviados al Worker.
- Punto 4 (geo): IP→país/ciudad/coords desde headers de Cloudflare (`request.cf`); geolocalización precisa vía `navigator.geolocation` (prompt del navegador).
- Punto 5 (fingerprint): hash de canvas/WebGL/screen/locale + señales de bot (`webdriver`, headless, plugins, etc.); clasificación `human` / `agent` / `bot` / `uncertain` en el Worker.
- Punto 6 (honeypots): campos ocultos en formularios, enlace oculto, probes de prompt injection en el DOM, `llms.txt` con canary, `robots.txt`, endpoints `/api/trap/*` y `/api/canary/*`.
- Punto 7 (sensor): heartbeat cada 5 s mientras la pestaña está visible + `pagehide`.
- Punto 8 (panel): Worker sirve `/admin` con login (cookie HttpOnly firmada) y métricas; enlace oculto en la letra “G” del pie de `index.html`.
- Páginas de notebooks: `t-student.html`, `k-means.html`, `eda.html`, `pca.html`, `pythonsql.html`, `regresion-lineal-multiple.html`, `sparkml.html`, `tree-decision.html`, `pyspark_final_project.html` incluyen `assets/js/config.js` + `honeypot-kit/client/honeypot.js`.
- Exportable: todo el sistema vive en `honeypot-kit/` (cliente + Worker + esquema + plantillas + documentación). Para otro aplicativo web solo se copia la carpeta y se ajusta `HONEYPOT_CONFIG`; ver `honeypot-kit/README.md` y `CHANGELOG.md`.

Pendiente para publicar: crear cuenta/recursos de Cloudflare, desplegar el Worker, poner `workerUrl`/`adminUrl` reales en `assets/js/config.js` y el dominio en `llms.txt`. Ver `honeypot-kit/README.md`.
