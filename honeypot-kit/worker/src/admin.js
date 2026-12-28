export const ADMIN_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Panel</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0a0f1a;color:#e6edf7;font-size:13px}
[hidden]{display:none!important}
.wrap{max-width:1320px;margin:0 auto;padding:18px}
.login{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.login-card{background:#111a2b;border:1px solid #22314a;border-radius:14px;padding:26px;width:100%;max-width:360px;display:flex;flex-direction:column;gap:12px}
.login-card h1{font-size:18px;margin:0 0 4px}
input{background:#0a0f1a;border:1px solid #2a3a55;color:#e6edf7;border-radius:8px;padding:10px 12px;font-size:14px;width:100%}
button{background:#1a2b45;color:#e6edf7;border:1px solid #2c405f;border-radius:8px;padding:8px 12px;font-size:13px;cursor:pointer}
button:hover{background:#243a5c}
button.on{background:#2f6fed;border-color:#2f6fed;color:#fff}
button.danger{background:#3a1c24;border-color:#5c2a35}
.top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:14px}
.brand{font-weight:700;font-size:16px}
.brand span{color:#7b8aa3;font-weight:400}
.actions{display:flex;flex-wrap:wrap;gap:6px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.kpi{background:#111a2b;border:1px solid #1f2d44;border-radius:12px;padding:14px}
.kpi .v{font-size:24px;font-weight:700;overflow:hidden;text-overflow:ellipsis}
.kpi .l{color:#8593aa;font-size:11px;text-transform:uppercase;letter-spacing:.8px;margin-top:4px}
.panel{background:#111a2b;border:1px solid #1f2d44;border-radius:12px;padding:14px;margin-bottom:12px}
.panel h3{margin:0 0 10px;font-size:13px;color:#aebbd0;text-transform:uppercase;letter-spacing:.7px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.grid .panel{margin:0}
.row{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px dashed #1c2940}
.row:last-child{border-bottom:0}
.bar{height:6px;background:#1b2940;border-radius:4px;overflow:hidden;margin-top:3px}
.bar i{display:block;height:100%;background:#3b82f6}
.stack{display:flex;height:22px;border-radius:6px;overflow:hidden;background:#1b2940}
.stack div{height:100%}
.legend{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;color:#a9b6cb}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
.timeline{display:flex;align-items:flex-end;gap:3px;height:120px;overflow-x:auto;padding-top:6px}
.tl-day{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:26px}
.tl-bar{width:20px;background:#3b82f6;border-radius:3px 3px 0 0;min-height:2px}
.tl-lab{font-size:9px;color:#7b8aa3;white-space:nowrap}
.tablewrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:12px}
th,td{text-align:left;padding:5px 7px;border-bottom:1px solid #1c2940;vertical-align:top;white-space:nowrap}
th{color:#8593aa;font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:.6px}
.tag{padding:1px 7px;border-radius:20px;font-size:10px;font-weight:600;display:inline-block}
.tag.human{background:#123322;color:#54d18b}
.tag.agent{background:#2a2140;color:#b99cff}
.tag.bot{background:#3a1c24;color:#ff8798}
.tag.uncertain{background:#3a3115;color:#f0c75e}
.err{color:#ff8798;margin:0;min-height:16px}
.show{display:flex;align-items:center;gap:8px;color:#8593aa;font-size:12px;cursor:pointer}
.show input{width:auto;margin:0}
.muted{color:#7b8aa3}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:11px}
</style>
</head>
<body>
<div id="login" class="login" hidden>
  <form id="login-form" class="login-card">
    <h1>Acceso</h1>
    <p id="login-err" class="err"></p>
    <input id="l-user" name="user" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="Usuario" required>
    <input id="l-pass" name="pass" type="password" autocomplete="current-password" placeholder="Contrasena" required>
    <label class="show"><input type="checkbox" id="l-show"> Mostrar contrasena</label>
    <button type="submit">Entrar</button>
  </form>
</div>
<div id="dash" hidden>
  <div class="wrap">
    <header class="top">
      <div class="brand">Panel <span>&middot; interno</span></div>
      <div class="actions">
        <button data-range="24h">24h</button>
        <button data-range="7d" class="on">7d</button>
        <button data-range="30d">30d</button>
        <button data-range="all">Todo</button>
        <button id="refresh">Actualizar</button>
        <button id="logout" class="danger">Salir</button>
      </div>
    </header>
    <div id="kpis" class="kpis"></div>
    <section class="panel" id="classpanel"></section>
    <div class="grid" id="grid"></div>
    <section class="panel"><h3>Actividad por dia</h3><div id="timeline" class="timeline"></div></section>
    <section class="panel"><h3>Visitantes recientes</h3><div class="tablewrap" id="visitors"></div></section>
    <section class="panel"><h3>Honeypots / canary</h3><div id="traps"></div></section>
    <section class="panel"><h3>Eventos recientes</h3><div class="tablewrap" id="events"></div></section>
  </div>
</div>
<script>
(function(){
  'use strict';
  var state = { range: '7d' };
  function el(id){ return document.getElementById(id); }
  var ESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ESC[c]; }); }
  function fmtTs(ts){ if(!ts) return '—'; var d = new Date(Number(ts)); return d.toLocaleString('es-CO', { hour12: false }); }
  function fmtDur(s){ s = Math.round(Number(s) || 0); if(s < 60) return s + 's'; var m = Math.floor(s / 60); if(m < 60) return m + 'm ' + (s % 60) + 's'; return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; }
  function kpi(label, value){ return '<div class="kpi"><div class="v">' + esc(value == null ? '0' : value) + '</div><div class="l">' + esc(label) + '</div></div>'; }
  function api(path, opts){
    opts = opts || {};
    opts.credentials = 'same-origin';
    return fetch(path, opts).then(function(r){
      if(r.status === 401){ var e = new Error('unauth'); e.unauth = true; e.status = 401; throw e; }
      if(!r.ok){ return r.text().then(function(t){ var er = new Error('HTTP ' + r.status + ' ' + t.slice(0, 120)); er.status = r.status; throw er; }); }
      return r.json();
    });
  }
  function show(id){ el('login').hidden = (id !== 'login'); el('dash').hidden = (id !== 'dash'); }
  function showError(e){ if(e && e.unauth){ show('login'); return; } alert('Error: ' + (e && e.message ? e.message : e)); }
  function boot(){
    api('/api/admin/stats?range=' + encodeURIComponent(state.range)).then(function(data){
      state.data = data;
      show('dash');
      render(data);
    }).catch(showError);
  }
  function barList(title, rows, lab){
    var html = '<div class="panel"><h3>' + esc(title) + '</h3>';
    if(!rows || !rows.length){ return html + '<p class="muted">Sin datos</p></div>'; }
    var max = 1;
    rows.forEach(function(r){ if(Number(r.c) > max) max = Number(r.c); });
    rows.forEach(function(r){
      var pct = Math.round(Number(r.c) / max * 100);
      html += '<div class="row"><span>' + esc(lab ? lab(r) : r.k) + '</span><b>' + esc(r.c) + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div>';
    });
    return html + '</div>';
  }
  function renderTimeline(rows){
    var host = el('timeline');
    if(!rows || !rows.length){ host.innerHTML = '<p class="muted">Sin datos</p>'; return; }
    var max = 1;
    rows.forEach(function(r){ if(Number(r.events) > max) max = Number(r.events); });
    var h = '';
    rows.forEach(function(r){
      var d = new Date(Number(r.day));
      var lab = (d.getMonth() + 1) + '/' + d.getDate();
      var px = Math.max(2, Math.round(Number(r.events) / max * 96));
      h += '<div class="tl-day" title="' + esc(fmtTs(r.day)) + ' - ' + esc(r.events) + ' eventos, ' + esc(r.visitors) + ' visitantes"><div class="tl-bar" style="height:' + px + 'px"></div><div class="tl-lab">' + esc(lab) + '</div></div>';
    });
    host.innerHTML = h;
  }
  function renderClass(rows){
    var host = el('classpanel');
    var map = { human: 0, agent: 0, bot: 0, uncertain: 0 };
    var total = 0;
    (rows || []).forEach(function(r){
      var k = r.classification || 'human';
      if(!(k in map)) k = 'uncertain';
      map[k] += Number(r.c);
      total += Number(r.c);
    });
    if(!total){ host.innerHTML = '<h3>Humanos vs agentes</h3><p class="muted">Sin datos</p>'; return; }
    var colors = { human: '#22c55e', agent: '#a78bfa', bot: '#ef4444', uncertain: '#eab308' };
    var labels = { human: 'Humanos', agent: 'Agentes IA', bot: 'Bots', uncertain: 'Incierto' };
    var order = ['human', 'agent', 'bot', 'uncertain'];
    var bar = '<div class="stack">';
    var legend = '<div class="legend">';
    order.forEach(function(k){
      if(map[k]){
        bar += '<div style="width:' + (map[k] / total * 100) + '%;background:' + colors[k] + '" title="' + labels[k] + '"></div>';
      }
      legend += '<span><i class="dot" style="background:' + colors[k] + '"></i>' + labels[k] + ': ' + Math.round(map[k] / total * 100) + '% (' + map[k] + ')</span>';
    });
    bar += '</div>';
    legend += '</div>';
    host.innerHTML = '<h3>Humanos vs agentes</h3>' + bar + legend;
  }
  function renderGrid(d){
    var h = '';
    h += barList('Paises', d.countries);
    h += barList('Ciudades', d.cities);
    h += barList('Dispositivos', d.devices);
    h += barList('Navegadores', d.browsers);
    h += barList('Sistemas operativos', d.os);
    h += barList('Fuente / red', d.sources);
    h += barList('Referrers', d.referrers);
    h += barList('UTM', d.utm);
    h += barList('Paginas', d.pages);
    var ci = d.click_ids || {};
    var ciRows = Object.keys(ci).filter(function(k){ return Number(ci[k]) > 0; }).map(function(k){ return { k: k, c: ci[k] }; });
    h += barList('Click IDs (FB/IG/TikTok/Google)', ciRows);
    el('grid').innerHTML = h;
  }
  function renderVisitors(rows){
    var host = el('visitors');
    if(!rows || !rows.length){ host.innerHTML = '<p class="muted">Sin datos</p>'; return; }
    var h = '<table><thead><tr><th>Ultimo</th><th>IP</th><th>Pais/Ciudad</th><th>Disp.</th><th>Clasif.</th><th>Score</th><th>Fuente</th><th>Referrer</th><th>UTM</th><th>Click IDs</th><th>Geo (lat,lng)</th></tr></thead><tbody>';
    rows.forEach(function(v){
      var geo = '';
      if(v.geo_lat != null){ geo = Number(v.geo_lat).toFixed(4) + ', ' + Number(v.geo_lon).toFixed(4) + ' (+-' + Math.round(v.geo_acc || 0) + 'm)'; }
      else if(v.ip_lat != null){ geo = Number(v.ip_lat).toFixed(3) + ', ' + Number(v.ip_lon).toFixed(3) + ' (IP)'; }
      var cls = v.classification || 'human';
      h += '<tr>' +
        '<td>' + esc(fmtTs(v.last_seen)) + '</td>' +
        '<td class="mono">' + esc(v.ip) + '</td>' +
        '<td>' + esc((v.country || '—') + ' / ' + (v.city || '—')) + '</td>' +
        '<td>' + esc(v.device_type || '—') + '<br><span class="muted">' + esc((v.browser || '') + ' ' + (v.os || '')) + '</span></td>' +
        '<td><span class="tag ' + esc(cls) + '">' + esc(cls) + '</span></td>' +
        '<td>' + esc(v.bot_score) + '</td>' +
        '<td>' + esc(v.source || '—') + '</td>' +
        '<td class="mono">' + esc(String(v.referrer || '—').slice(0, 60)) + '</td>' +
        '<td>' + esc([v.utm_source, v.utm_medium, v.utm_campaign].filter(Boolean).join(' / ') || '—') + '</td>' +
        '<td class="mono">' + esc(v.click_ids && v.click_ids !== '{}' ? v.click_ids : '—') + '</td>' +
        '<td class="mono">' + esc(geo || '—') + '</td>' +
      '</tr>';
    });
    h += '</tbody></table>';
    host.innerHTML = h;
  }
  function renderTraps(d){
    var host = el('traps');
    var h = '';
    if(d.honeypots && d.honeypots.length){
      h += '<div class="grid" style="margin-bottom:10px">';
      d.honeypots.forEach(function(r){ h += '<div class="row"><span>' + esc(r.trap) + '</span><b>' + esc(r.c) + '</b></div>'; });
      h += '</div>';
    }
    if(!d.traps || !d.traps.length){ host.innerHTML = h + '<p class="muted">Sin impactos</p>'; return; }
    h += '<div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Trampa</th><th>IP</th><th>Pais</th><th>UA</th><th>Datos</th></tr></thead><tbody>';
    d.traps.forEach(function(t){
      h += '<tr><td>' + esc(fmtTs(t.ts)) + '</td><td class="mono">' + esc(t.trap) + '</td><td class="mono">' + esc(t.ip) + '</td><td>' + esc(t.country || '—') + '</td><td class="mono">' + esc(String(t.ua || '').slice(0, 70)) + '</td><td class="mono">' + esc(String(t.data || '').slice(0, 90)) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    host.innerHTML = h;
  }
  function renderEvents(rows){
    var host = el('events');
    if(!rows || !rows.length){ host.innerHTML = '<p class="muted">Sin datos</p>'; return; }
    var h = '<table><thead><tr><th>Fecha</th><th>Tipo</th><th>Pagina</th><th>IP</th><th>Pais</th><th>Datos</th></tr></thead><tbody>';
    rows.forEach(function(e){
      h += '<tr><td>' + esc(fmtTs(e.ts)) + '</td><td>' + esc(e.type) + '</td><td class="mono">' + esc(String(e.page || '—').slice(0, 50)) + '</td><td class="mono">' + esc(e.ip) + '</td><td>' + esc(e.country || '—') + '</td><td class="mono">' + esc(String(e.data || '').slice(0, 130)) + '</td></tr>';
    });
    h += '</tbody></table>';
    host.innerHTML = h;
  }
  function render(d){
    var t = d.totals || {};
    var cls = d.classification || [];
    var humans = 0, automated = 0, totalCls = 0;
    cls.forEach(function(r){
      var c = Number(r.c) || 0;
      totalCls += c;
      if(r.classification === 'human') humans += c; else automated += c;
    });
    el('kpis').innerHTML =
      kpi('Visitantes', t.visitors) +
      kpi('Sesiones', t.sessions) +
      kpi('Paginas vistas', t.pageviews) +
      kpi('Dwell promedio', fmtDur(t.avg_dwell)) +
      kpi('Dwell maximo', fmtDur(t.max_dwell)) +
      kpi('Humanos', totalCls ? Math.round(humans / totalCls * 100) + '%' : '—') +
      kpi('Agentes / bots', totalCls ? Math.round(automated / totalCls * 100) + '%' : '—') +
      kpi('Honeypot / canary', t.traps);
    renderClass(cls);
    renderGrid(d);
    renderTimeline(d.timeline);
    renderVisitors(d.visitors);
    renderTraps(d);
    renderEvents(d.events);
  }
  el('l-show').addEventListener('change', function(){ el('l-pass').type = el('l-show').checked ? 'text' : 'password'; });
  el('login-form').addEventListener('submit', function(ev){
    ev.preventDefault();
    var btn = el('login-form').querySelector('button[type=submit]');
    el('login-err').textContent = '';
    if(btn){ btn.disabled = true; btn.textContent = 'Entrando...'; }
    function reset(){ if(btn){ btn.disabled = false; btn.textContent = 'Entrar'; } }
    api('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: el('l-user').value.trim(), pass: el('l-pass').value.trim() })
    }).then(function(){
      return api('/api/admin/stats?range=' + encodeURIComponent(state.range)).then(function(data){
        reset();
        state.data = data;
        show('dash');
        render(data);
      }).catch(function(){
        reset();
        el('login-err').textContent = 'Sesion iniciada, pero no se pudo leer el panel. Permite cookies para este sitio e intenta de nuevo.';
      });
    }).catch(function(e){
      reset();
      var msg = 'No se pudo conectar. Revisa tu conexion e intenta de nuevo.';
      if(e && e.status === 401) msg = 'Usuario o contrasena incorrectos.';
      else if(e && e.status === 429) msg = 'Demasiados intentos. Espera 1 minuto.';
      else if(e && e.status === 503) msg = 'El panel no tiene contrasena configurada.';
      el('login-err').textContent = msg;
    });
  });
  el('logout').addEventListener('click', function(){
    api('/api/admin/logout', { method: 'POST' }).then(function(){ show('login'); }).catch(function(){ show('login'); });
  });
  el('refresh').addEventListener('click', boot);
  document.querySelectorAll('[data-range]').forEach(function(b){
    b.addEventListener('click', function(){
      state.range = b.getAttribute('data-range');
      document.querySelectorAll('[data-range]').forEach(function(x){ x.classList.toggle('on', x === b); });
      boot();
    });
  });
  setInterval(function(){ if(!el('dash').hidden) boot(); }, 30000);
  boot();
})();
</script>
</body>
</html>`;
