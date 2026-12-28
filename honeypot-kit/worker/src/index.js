import { ADMIN_HTML } from './admin.js';

const GIF_1X1 = Uint8Array.from(
  atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'),
  (c) => c.charCodeAt(0)
);

const SESSION_TTL = 8 * 60 * 60 * 1000;
const IP_SALT_DEFAULT = 'hp-salt-v1';
const clickKeys = ['fbclid', 'ttclid', 'gclid', 'msclkid', 'igshid', 'twclid', 'li_fat_id', 'yclid', 'mc_cid', 'mc_eid'];
const EVENT_TYPES = new Set(['init', 'pageview', 'heartbeat', 'geo', 'leave', 'honeypot', 'consent', 'custom']);
const loginHits = new Map();

const AI_PATTERN = /(gptbot|chatgpt|openai|claudebot|anthropic|perplexity|ccbot|bytespider|amazonbot|applebot|google-extended|meta-externalagent|cohere|diffbot|ai2bot|youbot|petalbot|bingpreview|facebookexternalhit)/i;
const BOT_PATTERN = /(bot|crawler|spider|headless|phantom|puppeteer|playwright|selenium|curl|wget|python|httpx|requests|node-fetch|axios|go-http-client|scrapy|okhttp|libwww|postman|insomnia|httpclient|googlebot|bingbot|yandex|duckduckbot|baiduspider|slurp|semrush|ahrefs|mj12|dotbot)/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') return preflight(request, env);

    try {
      if (path === '/api/collect' && method === 'POST') return await handleCollect(request, env);
      if (path.startsWith('/api/trap/') && method === 'GET') return await handleTrap(request, env, url, 'trap');
      if (path.startsWith('/api/canary/') && method === 'GET') return await handleTrap(request, env, url, 'canary');
      if (path === '/api/admin/login' && method === 'POST') return await handleLogin(request, env);
      if (path === '/api/admin/logout' && method === 'POST') return await handleLogout(request, env);
      if (path === '/api/admin/stats' && method === 'GET') return await handleStats(request, env, url);
      if (path === '/api/admin/visitors' && method === 'GET') return await handleVisitors(request, env, url);
      if (path === '/api/admin/visitor' && method === 'GET') return await handleVisitor(request, env, url);
      if ((path === '/admin' || path === '/admin/') && method === 'GET') return htmlResponse(ADMIN_HTML);
      if (path === '/' && method === 'GET') return json({ ok: true, service: env.SERVICE_NAME || 'honeypot' });
      return json({ error: 'not_found' }, 404);
    } catch (err) {
      return json({ error: 'server_error', detail: String((err && err.message) || err).slice(0, 200) }, 500);
    }
  }
};

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return '';
  const list = String(env.ALLOWED_ORIGINS || '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.includes('*')) return origin;
  if (list.includes(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return '';
}

function corsHeaders(request, env) {
  const o = allowedOrigin(request, env);
  const h = {
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  };
  if (o) {
    h['Access-Control-Allow-Origin'] = o;
    h['Vary'] = 'Origin';
  }
  return h;
}

function preflight(request, env) {
  const h = corsHeaders(request, env);
  if (!h['Access-Control-Allow-Origin'] && request.headers.get('Origin')) {
    return new Response(null, { status: 403, headers: h });
  }
  return new Response(null, { status: 204, headers: h });
}

function json(data, status, extra) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(
      { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      extra || {}
    )
  });
}

function htmlResponse(s) {
  return new Response(s, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer'
    }
  });
}

function clampStr(v, max) {
  return v == null ? '' : String(v).slice(0, max || 300);
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const p of raw.split(';')) {
    const i = p.indexOf('=');
    if (i < 0) continue;
    if (p.slice(0, i).trim() === name) return p.slice(i + 1).trim();
  }
  return '';
}

async function issueToken(user, env) {
  const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD || '';
  const payload = b64urlEncode(JSON.stringify({ u: user, exp: Date.now() + SESSION_TTL }));
  const sig = await hmacHex(secret, payload);
  return payload + '.' + sig;
}

async function verifyAdmin(request, env) {
  const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD || '';
  if (!secret) return null;
  const token = getCookie(request, 'hp_admin');
  if (!token) return null;
  const idx = token.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = await hmacHex(secret, payload);
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(b64urlDecode(payload));
    if (!data || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data.u || null;
  } catch (e) {
    return null;
  }
}

function clientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    '0.0.0.0'
  );
}

function requestMeta(request) {
  const cf = request.cf || {};
  const ip = clientIp(request);
  const lat = Number(cf.latitude);
  const lon = Number(cf.longitude);
  return {
    ip,
    ua: request.headers.get('User-Agent') || '',
    country: cf.country || request.headers.get('CF-IPCountry') || '',
    region: cf.region || '',
    city: cf.city || '',
    ipLat: Number.isFinite(lat) && cf.latitude !== undefined && cf.latitude !== null ? lat : null,
    ipLon: Number.isFinite(lon) && cf.longitude !== undefined && cf.longitude !== null ? lon : null
  };
}

async function readJson(request) {
  const text = await request.text();
  if (text.length > 131072) throw new Error('payload_too_large');
  if (!text) return {};
  return JSON.parse(text);
}

function parseDevice(ua) {
  ua = ua || '';
  let device = 'desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua)) device = 'tablet';
  else if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) device = 'mobile';
  else if (/android/i.test(ua)) device = 'tablet';

  let browser = 'Otro';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome\//i.test(ua) && !/chromium/i.test(ua)) browser = 'Chrome';
  else if (/firefox\//i.test(ua)) browser = 'Firefox';
  else if (/safari\//i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/curl|wget|python|httpx|node/i.test(ua)) browser = 'Bot';

  let os = 'Otro';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  return { device, browser, os };
}

function classify(ua, signals) {
  ua = ua || '';
  const s = signals && typeof signals === 'object' ? signals : {};
  if (AI_PATTERN.test(ua)) return { classification: 'agent', score: 100, is_bot: 1 };
  if (BOT_PATTERN.test(ua)) return { classification: 'bot', score: 95, is_bot: 1 };

  let score = 0;
  if (s.webdriver) score += 60;
  if (s.headless) score += 50;
  if (s.webglSoftware) score += 20;
  if (!s.language) score += 20;
  if (s.outerZero) score += 20;
  if (s.canvasHash === null || s.canvasHash === undefined || s.canvasHash === '') score += 15;
  if (s.plugins === 0 && !/firefox|safari/i.test(ua)) score += 15;
  if (s.touch === false && /mobi|android|iphone|ipad/i.test(ua)) score += 20;
  if (s.chrome === false && /chrome\//i.test(ua) && !/edg|opr|brave/i.test(ua)) score += 20;

  score = Math.min(100, score);
  let classification = 'human';
  if (score >= 60) classification = 'bot';
  else if (score >= 25) classification = 'uncertain';
  return { classification, score, is_bot: score >= 60 ? 1 : 0 };
}

function detectSource(referrer, params) {
  const ref = referrer || '';
  const p = params || {};
  if (p.fbclid || /facebook|fb\.com|m\.facebook/i.test(ref)) return 'facebook';
  if (p.igshid || /instagram/i.test(ref)) return 'instagram';
  if (p.ttclid || /tiktok/i.test(ref)) return 'tiktok';
  if (p.li_fat_id || /linkedin|lnkd\.in/i.test(ref)) return 'linkedin';
  if (p.twclid || /twitter|x\.com|t\.co/i.test(ref)) return 'twitter/x';
  if (p.gclid || /google\./i.test(ref)) return 'google';
  if (p.msclkid || /bing\./i.test(ref)) return 'bing';
  if (!ref) return 'direct';
  try {
    return new URL(ref).hostname.replace(/^www\./, '');
  } catch (e) {
    return 'other';
  }
}

async function handleCollect(request, env) {
  const cors = corsHeaders(request, env);
  let body;
  try {
    body = await readJson(request);
  } catch (e) {
    return json({ error: 'bad_json' }, 400, cors);
  }
  const vid = clampStr(body.vid, 80) || 'anon';
  const sid = clampStr(body.sid, 80) || 'anon';
  const evs = Array.isArray(body.events) ? body.events.slice(0, 30) : [];
  if (!evs.length) return json({ ok: true, processed: 0 }, 200, cors);

  const meta = requestMeta(request);
  const ipHash = await sha256hex(meta.ip + '|' + (env.IP_SALT || IP_SALT_DEFAULT));
  const db = env.DB;
  const now = Date.now();

  for (const ev of evs) {
    if (!ev || typeof ev !== 'object') continue;
    const type = String(ev.e || '');
    if (!EVENT_TYPES.has(type)) continue;
    const d = ev.d && typeof ev.d === 'object' ? ev.d : {};
    const ts = Number.isFinite(Number(ev.ts)) ? Number(ev.ts) : now;
    try {
      if (type === 'init') await onInit(db, meta, ipHash, vid, sid, ts, d);
      else if (type === 'pageview') await onPageview(db, meta, ipHash, vid, sid, ts, d);
      else if (type === 'heartbeat') await onHeartbeat(db, vid, sid, ts, d);
      else if (type === 'geo') await onGeo(db, vid, sid, d);
      else if (type === 'leave') await onLeave(db, vid, sid, ts, d);
      else if (type === 'honeypot') await onHoneypot(db, meta, ipHash, vid, sid, ts, d);
      else if (type === 'consent') await onConsent(db, meta, vid, sid, ts, d);
      else if (type === 'custom') await onCustom(db, meta, vid, sid, ts, d);
    } catch (err) {
      // un evento invalido no debe tumbar el resto del lote
    }
  }
  return json({ ok: true, processed: evs.length }, 200, cors);
}

async function onCustom(db, meta, vid, sid, ts, d) {
  const name = clampStr(d.name || 'event', 80);
  await db
    .prepare('INSERT INTO events (visitor_id, session_id, type, page, ts, data, ip, country) VALUES (?,?,?,?,?,?,?,?)')
    .bind(vid, sid, 'custom', clampStr(d.page || '', 300), ts, JSON.stringify({ name, data: d.data || {} }).slice(0, 2000), meta.ip, meta.country || '')
    .run();
}

async function onInit(db, meta, ipHash, vid, sid, ts, d) {
  const ua = meta.ua || clampStr(d.ua, 500);
  const signals = d.signals && typeof d.signals === 'object' ? d.signals : {};
  const cl = classify(ua, signals);
  const dev = parseDevice(ua);
  const params = d.params && typeof d.params === 'object' ? d.params : {};
  const clickIds = {};
  for (const k of clickKeys) {
    if (params[k]) clickIds[k] = clampStr(params[k], 400);
  }
  const clickJson = JSON.stringify(clickIds);
  const referrer = clampStr(d.referrer || '', 500);
  const source = detectSource(referrer, params);
  const utmSource = clampStr(params.utm_source || '', 120);
  const utmMedium = clampStr(params.utm_medium || '', 120);
  const utmCampaign = clampStr(params.utm_campaign || '', 160);
  const entry = clampStr(d.page || '/', 300);
  const signalsJson = JSON.stringify(signals).slice(0, 4000);

  await db
    .prepare(
      `INSERT INTO visitors (id, fingerprint, first_seen, last_seen, ip, ip_hash, country, region, city, ip_lat, ip_lon, timezone, language, ua, platform, screen, device_type, browser, os, referrer, source, entry_page, last_page, click_ids, utm_source, utm_medium, utm_campaign, is_bot, bot_score, classification, signals, consent)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET
         fingerprint = COALESCE(excluded.fingerprint, visitors.fingerprint),
         last_seen = excluded.last_seen,
         ip = excluded.ip,
         ip_hash = excluded.ip_hash,
         country = CASE WHEN excluded.country != '' THEN excluded.country ELSE visitors.country END,
         region = CASE WHEN excluded.region != '' THEN excluded.region ELSE visitors.region END,
         city = CASE WHEN excluded.city != '' THEN excluded.city ELSE visitors.city END,
         ip_lat = COALESCE(excluded.ip_lat, visitors.ip_lat),
         ip_lon = COALESCE(excluded.ip_lon, visitors.ip_lon),
         timezone = COALESCE(NULLIF(excluded.timezone, ''), visitors.timezone),
         language = COALESCE(NULLIF(excluded.language, ''), visitors.language),
         ua = excluded.ua,
         platform = excluded.platform,
         screen = excluded.screen,
         device_type = excluded.device_type,
         browser = excluded.browser,
         os = excluded.os,
         referrer = CASE WHEN visitors.referrer IS NULL OR visitors.referrer = '' THEN excluded.referrer ELSE visitors.referrer END,
         source = CASE WHEN visitors.source IS NULL OR visitors.source = '' OR visitors.source = 'direct' THEN excluded.source ELSE visitors.source END,
         entry_page = COALESCE(visitors.entry_page, excluded.entry_page),
         last_page = excluded.last_page,
         click_ids = CASE WHEN excluded.click_ids != '{}' THEN excluded.click_ids ELSE visitors.click_ids END,
         utm_source = COALESCE(NULLIF(excluded.utm_source, ''), visitors.utm_source),
         utm_medium = COALESCE(NULLIF(excluded.utm_medium, ''), visitors.utm_medium),
         utm_campaign = COALESCE(NULLIF(excluded.utm_campaign, ''), visitors.utm_campaign),
         is_bot = excluded.is_bot,
         bot_score = excluded.bot_score,
         classification = excluded.classification,
         signals = excluded.signals,
         consent = 1`
    )
    .bind(
      vid, clampStr(d.fp, 80), ts, ts,
      meta.ip, ipHash,
      meta.country || '', meta.region || '', meta.city || '',
      meta.ipLat, meta.ipLon,
      clampStr(d.tz || '', 80), clampStr(d.lang || '', 60),
      clampStr(ua, 500), clampStr(d.platform || '', 80), clampStr(d.screen || '', 60),
      dev.device, dev.browser, dev.os,
      referrer, source, entry, entry,
      clickJson, utmSource, utmMedium, utmCampaign,
      cl.is_bot, cl.score, cl.classification, signalsJson, 1
    )
    .run();

  const s = await db
    .prepare(
      `INSERT OR IGNORE INTO sessions (id, visitor_id, started_at, last_seen, dwell_seconds, pageviews, max_scroll, events_count, referrer, entry_page, exit_page, classification, is_bot)
       VALUES (?,?,?,?,0,0,0,0,?,?,?,?,?)`
    )
    .bind(sid, vid, ts, ts, referrer, entry, entry, cl.classification, cl.is_bot)
    .run();
  if (s && s.meta && s.meta.changes) {
    await db.prepare('UPDATE visitors SET session_count = COALESCE(session_count, 0) + 1 WHERE id = ?').bind(vid).run();
  }

  await db
    .prepare('INSERT INTO events (visitor_id, session_id, type, page, ts, data, ip, country) VALUES (?,?,?,?,?,?,?,?)')
    .bind(vid, sid, 'init', entry, ts, JSON.stringify({ fp: d.fp || null, signals, ref: referrer, params: clickIds }).slice(0, 3000), meta.ip, meta.country || '')
    .run();
}

async function onPageview(db, meta, ipHash, vid, sid, ts, d) {
  const page = clampStr(d.path || '/', 300);
  const title = clampStr(d.title || '', 200);
  const ref = clampStr(d.ref || '', 500);
  const dev = parseDevice(meta.ua);
  await db
    .prepare('INSERT OR IGNORE INTO visitors (id, first_seen, last_seen, ip, ip_hash, country, city, ua, device_type, browser, os, classification, consent) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)')
    .bind(vid, ts, ts, meta.ip, ipHash, meta.country || '', meta.city || '', clampStr(meta.ua, 500), dev.device, dev.browser, dev.os, 'human')
    .run();
  await db
    .prepare('INSERT OR IGNORE INTO sessions (id, visitor_id, started_at, last_seen, referrer, entry_page) VALUES (?,?,?,?,?,?)')
    .bind(sid, vid, ts, ts, ref, page)
    .run();
  await db.prepare('UPDATE sessions SET last_seen = ?, pageviews = COALESCE(pageviews, 0) + 1, exit_page = ? WHERE id = ?').bind(ts, page, sid).run();
  await db.prepare('UPDATE visitors SET last_seen = ?, last_page = ? WHERE id = ?').bind(ts, page, vid).run();
  await db
    .prepare('INSERT INTO events (visitor_id, session_id, type, page, ts, data, ip, country) VALUES (?,?,?,?,?,?,?,?)')
    .bind(vid, sid, 'pageview', page, ts, JSON.stringify({ title, ref }).slice(0, 1500), meta.ip, meta.country || '')
    .run();
}

async function onHeartbeat(db, vid, sid, ts, d) {
  const dwell = Math.max(0, Math.min(86400, Math.round(Number(d.dwell) || 0)));
  const scroll = Math.max(0, Math.min(100, Math.round(Number(d.scroll) || 0)));
  await db
    .prepare('UPDATE sessions SET last_seen = ?, dwell_seconds = CASE WHEN COALESCE(dwell_seconds,0) < ? THEN ? ELSE dwell_seconds END, max_scroll = CASE WHEN COALESCE(max_scroll,0) < ? THEN ? ELSE max_scroll END WHERE id = ?')
    .bind(ts, dwell, dwell, scroll, scroll, sid)
    .run();
  await db.prepare('UPDATE visitors SET last_seen = ? WHERE id = ?').bind(ts, vid).run();
}

async function onGeo(db, vid, sid, d) {
  const lat = Number(d.lat);
  const lon = Number(d.lng);
  const acc = Number(d.acc);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
  await db
    .prepare('UPDATE visitors SET geo_lat = ?, geo_lon = ?, geo_acc = ? WHERE id = ?')
    .bind(lat, lon, Number.isFinite(acc) ? acc : null, vid)
    .run();
  await db.prepare('UPDATE sessions SET geo_lat = ?, geo_lon = ? WHERE id = ?').bind(lat, lon, sid).run();
}

async function onLeave(db, vid, sid, ts, d) {
  const dwell = Math.max(0, Math.min(86400, Math.round(Number(d.dwell) || 0)));
  const page = clampStr(d.page || '', 300);
  await db
    .prepare("UPDATE sessions SET dwell_seconds = CASE WHEN COALESCE(dwell_seconds,0) < ? THEN ? ELSE dwell_seconds END, exit_page = CASE WHEN ? <> '' THEN ? ELSE exit_page END, last_seen = ? WHERE id = ?")
    .bind(dwell, dwell, page, page, ts, sid)
    .run();
}

async function onHoneypot(db, meta, ipHash, vid, sid, ts, d) {
  const trap = clampStr(d.trap || 'unknown', 120);
  await db
    .prepare('INSERT INTO traps (trap, visitor_id, session_id, ip, ip_hash, ua, country, city, ts, data) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .bind(trap, vid, sid, meta.ip, ipHash, clampStr(meta.ua, 500), meta.country || '', meta.city || '', ts, JSON.stringify(d).slice(0, 2000))
    .run();
}

async function onConsent(db, meta, vid, sid, ts, d) {
  await db
    .prepare('INSERT INTO consents (visitor_id, session_id, ts, version, ip, ua) VALUES (?,?,?,?,?,?)')
    .bind(vid, sid, ts, clampStr(d.version || 'v1', 40), meta.ip, clampStr(meta.ua, 500))
    .run();
  await db.prepare('UPDATE visitors SET consent = 1 WHERE id = ?').bind(vid).run();
}

async function handleTrap(request, env, url, kind) {
  const prefix = kind === 'canary' ? '/api/canary/' : '/api/trap/';
  let raw = '';
  try {
    raw = decodeURIComponent(url.pathname.slice(prefix.length));
  } catch (e) {
    raw = url.pathname.slice(prefix.length);
  }
  const trap = kind + ':' + (raw || 'unknown').slice(0, 120);
  const meta = requestMeta(request);
  const ipHash = await sha256hex(meta.ip + '|' + (env.IP_SALT || IP_SALT_DEFAULT));
  if (raw === 'slow') await new Promise((r) => setTimeout(r, 4000));
  try {
    await env.DB
      .prepare('INSERT INTO traps (trap, visitor_id, session_id, ip, ip_hash, ua, country, city, ts, data) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(
        trap, '', '', meta.ip, ipHash, clampStr(meta.ua, 500), meta.country || '', meta.city || '', Date.now(),
        JSON.stringify({ path: url.pathname, qs: url.search.slice(0, 500), ref: clampStr(request.headers.get('Referer') || '', 400) }).slice(0, 2000)
      )
      .run();
  } catch (e) {
    // ignore
  }
  return new Response(GIF_1X1, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

async function handleLogin(request, env) {
  const ip = clientIp(request);
  const now = Date.now();
  const rec = loginHits.get(ip) || { n: 0, t: now };
  if (now - rec.t > 60000) {
    rec.n = 0;
    rec.t = now;
  }
  if (rec.n >= 10) return json({ error: 'rate_limited' }, 429);
  rec.n += 1;
  loginHits.set(ip, rec);

  let body;
  try {
    body = await readJson(request);
  } catch (e) {
    return json({ error: 'bad_json' }, 400);
  }
  const adminUser = env.ADMIN_USER || 'admin';
  const adminPass = env.ADMIN_PASSWORD || '';
  if (!adminPass) return json({ error: 'admin_not_configured' }, 503);

  const okUser = safeEqual(await sha256hex(String(body.user || '')), await sha256hex(adminUser));
  const okPass = safeEqual(await sha256hex(String(body.pass || '')), await sha256hex(adminPass));
  if (!okUser || !okPass) return json({ error: 'invalid_credentials' }, 401);

  const token = await issueToken(adminUser, env);
  const secure = new URL(request.url).protocol === 'https:' ? ' Secure;' : '';
  const cookie = 'hp_admin=' + token + '; HttpOnly;' + secure + ' SameSite=Lax; Path=/; Max-Age=' + Math.floor(SESSION_TTL / 1000);
  return json({ ok: true, user: adminUser }, 200, { 'Set-Cookie': cookie });
}

async function handleLogout(request, env) {
  const secure = new URL(request.url).protocol === 'https:' ? ' Secure;' : '';
  const cookie = 'hp_admin=; HttpOnly;' + secure + ' SameSite=Lax; Path=/; Max-Age=0';
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
}

function rangeSince(range) {
  const now = Date.now();
  if (range === '24h') return now - 86400000;
  if (range === '30d') return now - 30 * 86400000;
  if (range === 'all') return 0;
  return now - 7 * 86400000;
}

async function handleStats(request, env, url) {
  const user = await verifyAdmin(request, env);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const range = url.searchParams.get('range') || '7d';
  const since = rangeSince(range);
  const db = env.DB;
  const q = (sql) => db.prepare(sql).bind(since).all().then((r) => r.results || []);
  const q1 = (sql) => db.prepare(sql).bind(since).first();

  const [
    visitorsC, sessionsRow, pageviewsC, eventsC, clsRows,
    countries, cities, devices, browsers, osRows, sources, refs, utmRows, clickRow,
    pages, timeline, honeypots, traps, visitors, events, geoRows
  ] = await Promise.all([
    q1('SELECT COUNT(*) c FROM visitors WHERE last_seen >= ?'),
    q1('SELECT COUNT(*) c, COALESCE(AVG(dwell_seconds),0) avg_dwell, COALESCE(MAX(dwell_seconds),0) max_dwell FROM sessions WHERE started_at >= ?'),
    q1("SELECT COUNT(*) c FROM events WHERE type = 'pageview' AND ts >= ?"),
    q1('SELECT COUNT(*) c FROM events WHERE ts >= ?'),
    q("SELECT COALESCE(classification,'human') classification, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY classification"),
    q("SELECT COALESCE(NULLIF(country,''),'Desconocido') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY country ORDER BY c DESC LIMIT 20"),
    q("SELECT COALESCE(NULLIF(city,''),'-') || ', ' || COALESCE(NULLIF(country,''),'?') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY city, country ORDER BY c DESC LIMIT 20"),
    q("SELECT COALESCE(NULLIF(device_type,''),'unknown') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY k ORDER BY c DESC"),
    q("SELECT COALESCE(NULLIF(browser,''),'unknown') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY k ORDER BY c DESC"),
    q("SELECT COALESCE(NULLIF(os,''),'unknown') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY k ORDER BY c DESC"),
    q("SELECT COALESCE(NULLIF(source,''),'direct') k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY k ORDER BY c DESC"),
    q("SELECT CASE WHEN referrer IS NULL OR referrer = '' THEN '(directo)' ELSE referrer END k, COUNT(*) c FROM visitors WHERE last_seen >= ? GROUP BY k ORDER BY c DESC LIMIT 15"),
    q("SELECT COALESCE(NULLIF(utm_source,''),'(none)') || ' / ' || COALESCE(NULLIF(utm_medium,''),'-') || ' / ' || COALESCE(NULLIF(utm_campaign,''),'-') k, COUNT(*) c FROM visitors WHERE last_seen >= ? AND COALESCE(utm_source,'') != '' GROUP BY k ORDER BY c DESC LIMIT 15"),
    q1("SELECT SUM(CASE WHEN json_extract(click_ids,'$.fbclid') IS NOT NULL THEN 1 ELSE 0 END) fbclid, SUM(CASE WHEN json_extract(click_ids,'$.ttclid') IS NOT NULL THEN 1 ELSE 0 END) ttclid, SUM(CASE WHEN json_extract(click_ids,'$.gclid') IS NOT NULL THEN 1 ELSE 0 END) gclid, SUM(CASE WHEN json_extract(click_ids,'$.igshid') IS NOT NULL THEN 1 ELSE 0 END) igshid, SUM(CASE WHEN json_extract(click_ids,'$.msclkid') IS NOT NULL THEN 1 ELSE 0 END) msclkid, SUM(CASE WHEN json_extract(click_ids,'$.twclid') IS NOT NULL THEN 1 ELSE 0 END) twclid, SUM(CASE WHEN json_extract(click_ids,'$.li_fat_id') IS NOT NULL THEN 1 ELSE 0 END) li_fat_id, SUM(CASE WHEN json_extract(click_ids,'$.yclid') IS NOT NULL THEN 1 ELSE 0 END) yclid FROM visitors WHERE last_seen >= ?"),
    q("SELECT COALESCE(NULLIF(page,''),'/') k, COUNT(*) c FROM events WHERE type = 'pageview' AND ts >= ? GROUP BY k ORDER BY c DESC LIMIT 20"),
    q("SELECT CAST(ts / 86400000 AS INTEGER) * 86400000 day, COUNT(DISTINCT visitor_id) visitors, COUNT(*) events FROM events WHERE ts >= ? GROUP BY day ORDER BY day ASC LIMIT 90"),
    q("SELECT trap k, COUNT(*) c FROM traps WHERE ts >= ? GROUP BY trap ORDER BY c DESC LIMIT 30"),
    q("SELECT id, trap, visitor_id, session_id, ip, ua, country, city, ts, data FROM traps WHERE ts >= ? ORDER BY ts DESC LIMIT 60"),
    q("SELECT id, last_seen, first_seen, ip, country, city, device_type, browser, os, classification, bot_score, source, referrer, utm_source, utm_medium, utm_campaign, click_ids, geo_lat, geo_lon, geo_acc, ip_lat, ip_lon, session_count, fingerprint FROM visitors WHERE last_seen >= ? ORDER BY last_seen DESC LIMIT 100"),
    q("SELECT id, visitor_id, session_id, type, page, ts, data, ip, country FROM events WHERE ts >= ? ORDER BY ts DESC LIMIT 80"),
    q("SELECT id AS visitor_id, ip, country, city, ip_lat, ip_lon, geo_lat, geo_lon, geo_acc, classification, last_seen FROM visitors WHERE last_seen >= ? AND (geo_lat IS NOT NULL OR ip_lat IS NOT NULL) ORDER BY last_seen DESC LIMIT 200")
  ]);

  const click_ids = {};
  if (clickRow) {
    for (const k of Object.keys(clickRow)) click_ids[k] = Number(clickRow[k] || 0);
  }
  const trapsTotal = (honeypots || []).reduce((a, r) => a + Number(r.c || 0), 0);

  return json({
    range,
    since,
    now: Date.now(),
    totals: {
      visitors: Number(visitorsC ? visitorsC.c : 0),
      sessions: Number(sessionsRow ? sessionsRow.c : 0),
      pageviews: Number(pageviewsC ? pageviewsC.c : 0),
      events: Number(eventsC ? eventsC.c : 0),
      avg_dwell: Number(sessionsRow ? sessionsRow.avg_dwell : 0),
      max_dwell: Number(sessionsRow ? sessionsRow.max_dwell : 0),
      traps: trapsTotal
    },
    classification: clsRows,
    countries, cities, devices, browsers, os: osRows, sources,
    referrers: refs, utm: utmRows, click_ids, pages, timeline,
    honeypots, traps, visitors, events, geo_points: geoRows
  });
}

async function handleVisitors(request, env, url) {
  if (!(await verifyAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 200));
  const res = await env.DB
    .prepare('SELECT id, first_seen, last_seen, ip, country, city, device_type, browser, os, classification, bot_score, source, referrer, utm_source, utm_medium, utm_campaign, click_ids, geo_lat, geo_lon, geo_acc, ip_lat, ip_lon, session_count, fingerprint, signals FROM visitors ORDER BY last_seen DESC LIMIT ?')
    .bind(limit)
    .all();
  return json({ visitors: res.results || [] });
}

async function handleVisitor(request, env, url) {
  if (!(await verifyAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  const id = url.searchParams.get('id') || '';
  if (!id) return json({ error: 'missing_id' }, 400);
  const db = env.DB;
  const [v, sessions, events, traps] = await Promise.all([
    db.prepare('SELECT * FROM visitors WHERE id = ?').bind(id).first(),
    db.prepare('SELECT * FROM sessions WHERE visitor_id = ? ORDER BY started_at DESC LIMIT 50').bind(id).all(),
    db.prepare('SELECT id, type, page, ts, data, ip, country FROM events WHERE visitor_id = ? ORDER BY ts DESC LIMIT 200').bind(id).all(),
    db.prepare('SELECT * FROM traps WHERE visitor_id = ? ORDER BY ts DESC LIMIT 100').bind(id).all()
  ]);
  if (!v) return json({ error: 'not_found' }, 404);
  return json({ visitor: v, sessions: sessions.results || [], events: events.results || [], traps: traps.results || [] });
}
