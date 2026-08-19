/* Narrative experience engine: scene hero, scroll-driven story, i18n, contact. */

var SITE_CONFIG = {
  calendlyUrl: '',
  cvUrl: 'assets/img/CV_GeronimoSaldana_DataEngineer.pdf',
  email: 'gerosaldana2004@gmail.com',
  caseRepos: {
    c0: 'https://github.com/Gergash/Malcom',
    c1: 'https://github.com/Gergash/Experimentos-y-Data-Science/tree/master/n8n_projects',
    c2: 'https://github.com/Gergash/Experimentos-y-Data-Science/blob/master/n8n_projects/WhatsApp%20Bot%20Power%20Ups%20SAS%20-%20Chatwoot%20Integration%205.json'
  }
};

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Language: EN-first, persisted, applied through the shared dictionary
     ------------------------------------------------------------------ */
  var STORAGE_KEY = 'geri_lang';

  function primaryCtaUrl(lang) {
    if (SITE_CONFIG.calendlyUrl) return SITE_CONFIG.calendlyUrl;
    var subject = lang === 'es'
      ? 'Automatizar procesos documentales — 20 min'
      : '20-min call — automate document workflows';
    return 'mailto:' + SITE_CONFIG.email + '?subject=' + encodeURIComponent(subject);
  }

  function updateCtas(lang) {
    var url = primaryCtaUrl(lang);
    document.querySelectorAll('.cta-primary').forEach(function (el) {
      el.href = url;
      if (SITE_CONFIG.calendlyUrl) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    });
    document.querySelectorAll('.cta-cv').forEach(function (el) {
      el.href = SITE_CONFIG.cvUrl;
    });
    var c0 = document.querySelector('.case-repo-link[data-case="c0"]');
    var c1 = document.querySelector('.case-repo-link[data-case="c1"]');
    var c2 = document.querySelector('.case-repo-link[data-case="c2"]');
    if (c0) c0.href = SITE_CONFIG.caseRepos.c0;
    if (c1) c1.href = SITE_CONFIG.caseRepos.c1;
    if (c2) c2.href = SITE_CONFIG.caseRepos.c2;
  }

  function setLang(lang) {
    if (lang !== 'en' && lang !== 'es') lang = 'en';
    window.GSE_currentLang = lang;
    document.documentElement.lang = lang;
    document.body.classList.remove('lang-en', 'lang-es');
    document.body.classList.add('lang-' + lang);
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}

    document.querySelectorAll('.nav__lang button').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-lang') === lang);
    });

    if (window.GSE_applyI18n) window.GSE_applyI18n(lang);
    updateCtas(lang);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.nav__lang button');
    if (btn) setLang(btn.getAttribute('data-lang'));
  });

  var saved = 'en';
  try { saved = localStorage.getItem(STORAGE_KEY) || 'en'; } catch (e) {}
  setLang(saved === 'es' ? 'es' : 'en');

  /* ------------------------------------------------------------------
     Nav contrast + scroll progress bar
     ------------------------------------------------------------------ */
  var nav = document.querySelector('.nav');
  var progress = document.querySelector('.progress');

  function onScrollChrome() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 40);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScrollChrome, { passive: true });
  onScrollChrome();

  /* ------------------------------------------------------------------
     Hero: gentle parallax exit — the scene hands over to the story
     ------------------------------------------------------------------ */
  var heroContent = document.querySelector('.hero-x__content');
  if (heroContent && !reduceMotion) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var vh = window.innerHeight;
      if (y > vh) return;
      var t = y / vh;
      heroContent.style.transform = 'translateY(' + (t * 60) + 'px)';
      heroContent.style.opacity = String(1 - t * 1.15);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     Hero canvas: ambient particle field — signals forming connections
     ------------------------------------------------------------------ */
  var canvas = document.getElementById('hero-canvas');
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var dots = [];
    var mouse = { x: -9999, y: -9999 };
    var W, H, DPR;

    function sizeCanvas() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function seedDots() {
      dots = [];
      var count = Math.min(110, Math.floor((W * H) / 16000));
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 0.6
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, W, H);
      var linkDist = 130;

      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx;
        d.y += d.vy;

        var dxm = d.x - mouse.x;
        var dym = d.y - mouse.y;
        var dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 140 && dm > 0.1) {
          d.x += (dxm / dm) * 0.5;
          d.y += (dym / dm) * 0.5;
        }

        if (d.x < -20) d.x = W + 20;
        if (d.x > W + 20) d.x = -20;
        if (d.y < -20) d.y = H + 20;
        if (d.y > H + 20) d.y = -20;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(151, 161, 178, 0.55)';
        ctx.fill();

        for (var j = i + 1; j < dots.length; j++) {
          var o = dots[j];
          var dx = d.x - o.x;
          var dy = d.y - o.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < linkDist) {
            var a = (1 - dist / linkDist) * 0.16;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(o.x, o.y);
            ctx.strokeStyle = 'rgba(74, 176, 67, ' + a + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(tick);
    }

    sizeCanvas();
    seedDots();
    tick();

    window.addEventListener('resize', function () { sizeCanvas(); seedDots(); });
    window.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });
    window.addEventListener('mouseleave', function () { mouse.x = -9999; mouse.y = -9999; });
  }

  /* ------------------------------------------------------------------
     Reveals: staggered entrance tied to the viewport
     ------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll('[data-xr]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------
     Cases: each scrolled step lights its node in the sticky flow
     ------------------------------------------------------------------ */
  document.querySelectorAll('.case-x').forEach(function (caseEl) {
    var nodes = caseEl.querySelectorAll('.flow-x__node');
    var steps = caseEl.querySelectorAll('.step-x');
    if (!nodes.length || !steps.length || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-live'); });
      return;
    }
    var stepIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var active = (entry.target.getAttribute('data-activate') || '').split(',');
        nodes.forEach(function (n, idx) {
          n.classList.toggle('is-live', active.indexOf(String(idx)) !== -1);
        });
      });
    }, { threshold: 0.6 });
    steps.forEach(function (s) { stepIO.observe(s); });
  });

  /* ------------------------------------------------------------------
     Metric counters: numbers earn attention only once, on arrival
     ------------------------------------------------------------------ */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduceMotion) { el.textContent = prefix + target + suffix; return; }
    var start = null;
    var dur = 1400;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ------------------------------------------------------------------
     Contact form — EmailJS
     ------------------------------------------------------------------ */
  var PUBLIC_KEY = 'khqhZui3FxrKedP88';
  var SERVICE_ID = 'service_mkokojr';
  var TEMPLATE_ID = 'template_k63lfgd';

  if (window.emailjs) {
    emailjs.init({ publicKey: PUBLIC_KEY });
    var form = document.getElementById('contact-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = document.getElementById('submit-btn');
        var status = document.getElementById('form-status');
        var lang = window.GSE_currentLang || 'en';

        btn.disabled = true;
        btn.textContent = window.GSE_t(lang, 'contact.sending');
        status.textContent = '';

        var params = {
          from_name: document.getElementById('from_name').value,
          reply_to: document.getElementById('reply_to').value,
          message: document.getElementById('message').value
        };

        emailjs.send(SERVICE_ID, TEMPLATE_ID, params)
          .then(function () {
            status.style.color = '#4ab043';
            status.textContent = window.GSE_t(lang, 'contact.sent');
            btn.textContent = window.GSE_t(lang, 'contact.sentBtn');
            form.reset();
          })
          .catch(function () {
            status.style.color = '#e5534b';
            status.textContent = window.GSE_t(lang, 'contact.error');
            btn.disabled = false;
            btn.textContent = window.GSE_t(lang, 'contact.submit');
          });
      });
    }
  }
})();
