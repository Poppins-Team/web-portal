/* ==========================================================================
   Poppins · Landing comercial · comportamiento
   initLanding(root, options) → destroy()
   Sin dependencias. Todo el DOM que toca vive dentro de `root`.
   ========================================================================== */

const INTRO_KEY = 'pp:landing:intro:v1';
const EASE = 'cubic-bezier(.22,1,.36,1)';

const DEFAULT_ROUTES = {
  register: '/empresa/registro',
  login: '/empresa/login',
  terms: null,
  privacy: null,
  appStore: null,
  playStore: null,
};

const SOON = {
  terms: 'Los términos de uso se publicarán pronto.',
  privacy: 'La política de privacidad se publicará pronto.',
  appStore: 'La app llegará pronto a la App Store.',
  playStore: 'El APK de Android estará disponible pronto.',
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const prefersReduced = () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** ¿Debe reproducirse la intro de pincelada? (úsalo en el primer render para evitar parpadeos) */
export function shouldPlayIntro(options) {
  const o = options || {};
  const mode = o.intro || 'once';
  if (mode === 'never' || typeof window === 'undefined') return false;
  if (typeof Path2D === 'undefined') return false;
  if (prefersReduced()) return false;
  const h = window.location && window.location.hash;
  if (h && h !== '#' && h !== '#top') return false;
  if (mode === 'always') return true;
  try { return window.sessionStorage.getItem(o.introKey || INTRO_KEY) !== '1'; } catch (e) { return true; }
}

/* ==========================================================================
   Intro · pincelada en canvas
   Tres losas (durazno / coral / vino) rotadas, con borde irregular y vetas de
   pincel seco. Por frame solo se traslada una Path2D ya construida.
   ========================================================================== */
function createBrushIntro(introEl, hooks) {
  const canvas = introEl.querySelector('.pp-intro__canvas');
  const ctx = canvas.getContext('2d');
  const THETA = (-32 * Math.PI) / 180;
  const T = { enterDur: 850, logoIn: 750, logoOut: 1700, exit: 2050, exitDur: 850, ready: 2570 };
  const LAYERS = [
    { color: '#F4A06A', seed: 11, enter: 0, exit: 200 },
    { color: '#D04258', seed: 23, enter: 110, exit: 100 },
    { color: '#600119', seed: 37, enter: 220, exit: 0 },
  ];
  const END = T.exit + 200 + T.exitDur + 40;

  let W = 0, H = 0, D = 0, R = 0, Ls = 0, Hs = 0, reach = 0, dpr = 1;
  let slabs = [];
  let raf = 0, clock = 0, last = 0, done = false;
  const flags = { logo: false, logoOut: false, exit: false, ready: false };

  function makeSlab(seed) {
    const rnd = mulberry32(seed);
    const phase = rnd() * 6.28;
    const freq = 0.0025 + rnd() * 0.002;
    const half = Ls / 2, vHalf = Hs / 2;

    function edge(sign) {
      const pts = [];
      let v = -vHalf;
      while (v < vHalf) {
        const w = 8 + rnd() * 34;
        let r = R * Math.pow(rnd(), 1.35);
        r = r * 0.7 + R * 0.3 * (0.5 + 0.5 * Math.sin(v * freq + phase));
        r = clamp(r, 0, R);
        const j = (rnd() - 0.5) * 14;
        pts.push([sign * (half - r), v], [sign * (half - r - j), Math.min(v + w, vHalf)]);
        v += w;
      }
      return pts;
    }

    const body = new Path2D();
    const lead = edge(1), trail = edge(-1);
    body.moveTo(lead[0][0], lead[0][1]);
    for (let i = 1; i < lead.length; i++) body.lineTo(lead[i][0], lead[i][1]);
    for (let i = trail.length - 1; i >= 0; i--) body.lineTo(trail[i][0], trail[i][1]);
    body.closePath();

    // Vetas de pincel seco: huecos finos dentro del cuerpo (relleno evenodd)
    const maxLen = Math.min(720, Ls * 0.25);
    for (let i = 0; i < 18; i++) {
      const len = 70 + rnd() * maxLen;
      const th = 1.4 + rnd() * 5;
      const v = (rnd() - 0.5) * D * 0.95;
      const gap = 24 + rnd() * 60;
      if (rnd() < 0.5) body.rect(half - R - gap - len, v, len, th);
      else body.rect(-half + R + gap, v, len, th);
    }

    // Hebras sueltas por delante y por detrás del borde
    const flecks = new Path2D();
    for (let i = 0; i < 30; i++) {
      const v = (rnd() - 0.5) * D;
      const th = 1.2 + rnd() * 4.5;
      const front = rnd() < 0.62;
      const u0 = front ? half - R * (0.2 + rnd() * 0.8) : -half + R * (0.2 + rnd() * 0.8);
      const u1 = front ? half + 30 + rnd() * R * 0.55 : -half - 30 - rnd() * R * 0.55;
      flecks.moveTo(u0, v); flecks.lineTo(u1, v + th / 2); flecks.lineTo(u0, v + th); flecks.closePath();
    }
    return { body, flecks };
  }

  function build() {
    const vw = window.innerWidth, vh = window.innerHeight;
    // Resolución interna acotada: es movimiento rápido y el relleno de píxeles es lo que más pesa (sobre todo en Firefox)
    dpr = clamp(Math.sqrt(1.4e6 / (vw * vh)), 0.5, 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    W = vw; H = vh;
    D = Math.hypot(W, H);
    R = Math.min(520, D * 0.28);
    Ls = D + 2 * R + 120;
    Hs = D + 80;
    reach = 40 + R * 0.6;
    slabs = LAYERS.map((l) => makeSlab(l.seed));
  }

  function draw(t) {
    const pStart = -(Ls / 2 + D / 2 + reach);
    const pEnd = Ls / 2 + D / 2 + reach;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < LAYERS.length; i++) {
      const L = LAYERS[i];
      let p;
      if (t < T.exit) p = lerp(pStart, 0, easeInOut(clamp((t - L.enter) / T.enterDur, 0, 1)));
      else p = lerp(0, pEnd, easeInOut(clamp((t - T.exit - L.exit) / T.exitDur, 0, 1)));
      if (p <= pStart + 1 || p >= pEnd - 1) continue;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(THETA);
      ctx.translate(p, 0);
      ctx.fillStyle = L.color;
      ctx.fill(slabs[i].body, 'evenodd');
      ctx.fill(slabs[i].flecks);
      ctx.restore();
    }
  }

  function frame(now) {
    if (done) return;
    // Reloj propio con dt acotado: si la pestaña estuvo oculta no se salta la animación
    const dt = last ? Math.min(now - last, 64) : 0;
    last = now;
    clock += dt;
    const t = clock;
    draw(t);
    if (!flags.logo && t >= T.logoIn) { flags.logo = true; introEl.classList.add('is-logo'); }
    if (!flags.logoOut && t >= T.logoOut) { flags.logoOut = true; introEl.classList.add('is-logo-out'); }
    if (!flags.exit && t >= T.exit) { flags.exit = true; introEl.style.background = 'transparent'; }
    if (!flags.ready && t >= T.ready) { flags.ready = true; hooks.ready(); }
    if (t >= END) return finish(false);
    raf = requestAnimationFrame(frame);
  }

  function finish(fast) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    const end = () => { hooks.done(); };
    if (fast) {
      hooks.ready();
      introEl.style.transition = 'opacity .45s ease';
      introEl.style.opacity = '0';
      setTimeout(end, 480);
    } else {
      hooks.ready();
      end();
    }
  }

  let rt = 0;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(() => { if (!done) build(); }, 120);
  }

  build();
  window.addEventListener('resize', onResize);
  raf = requestAnimationFrame(frame);

  return {
    skip() { finish(true); },
    destroy() {
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      window.removeEventListener('resize', onResize);
      canvas.width = canvas.height = 0;
    },
  };
}

/* ==========================================================================
   initLanding
   ========================================================================== */
export function initLanding(root, options) {
  const o = options || {};
  const routes = Object.assign({}, DEFAULT_ROUTES, o.routes || {});
  const reduced = prefersReduced();
  const cleanups = [];
  const timers = [];
  const on = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    cleanups.push(() => target.removeEventListener(type, fn, opts));
  };
  const $ = (sel, ctx) => (ctx || root).querySelector(sel);
  const $$ = (sel, ctx) => Array.prototype.slice.call((ctx || root).querySelectorAll(sel));
  const every = (fn, ms) => { const id = setInterval(fn, ms); timers.push(() => clearInterval(id)); return id; };

  let io = null;
  let pauseIO = null;
  let rafScroll = 0;
  let intro = null;
  let isReady = false;
  let destroyed = false;
  let toastT = 0;
  const lockState = { overflow: '', gutter: '', locked: false };
  const inertEls = [];

  root.classList.add('js');

  try {
    /* ---------- rutas / enlaces ---------- */
    $$('[data-route]').forEach((a) => {
      const target = routes[a.dataset.route];
      if (target) a.setAttribute('href', target);
    });

    const toastEl = $('.toast');
    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('is-show');
      clearTimeout(toastT);
      toastT = setTimeout(() => toastEl.classList.remove('is-show'), 3200);
    }

    function handleRoute(e, a) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      const key = a.dataset.route;
      const target = routes[key];
      if (!target) { e.preventDefault(); toast(SOON[key] || 'Disponible pronto.'); return; }
      const ev = new CustomEvent('pp-landing:route', { bubbles: true, cancelable: true, detail: { route: key, href: target } });
      if (!root.dispatchEvent(ev)) { e.preventDefault(); return; }
      if (typeof o.navigate === 'function' && target.charAt(0) === '/') { e.preventDefault(); o.navigate(target); }
    }

    /* ---------- scroll suave a anclas ---------- */
    function scrollToY(y) {
      window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
    }
    function scrollToEl(el, extra) {
      const top = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop);
      scrollToY(el.id === 'top' ? 0 : top - (o.scrollOffset != null ? o.scrollOffset : 0) - (extra || 0));
    }

    /* ---------- menú móvil ---------- */
    const burger = $('.nav__burger');
    function setMenu(open) {
      root.classList.toggle('menu-open', open);
      if (burger) {
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      }
    }
    if (burger) on(burger, 'click', () => setMenu(!root.classList.contains('menu-open')));
    on(document, 'keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });
    on(document, 'click', (e) => {
      if (root.classList.contains('menu-open') && !e.target.closest('.nav')) setMenu(false);
    });
    on(window, 'resize', () => { if (window.innerWidth > 980) setMenu(false); });

    /* ---------- FAQ animado ---------- */
    const faqItems = $$('[data-faq] details');
    const faqAnim = new WeakMap();
    function setFaq(d, open) {
      const body = $('.faq__body', d);
      const prev = faqAnim.get(d);
      if (prev) prev.cancel();
      if (reduced || !body || !body.animate) { d.open = open; return; }
      if (open) {
        d.open = true;
        const a = body.animate({ height: ['0px', body.scrollHeight + 'px'] }, { duration: 420, easing: EASE });
        faqAnim.set(d, a);
        a.onfinish = a.oncancel = () => faqAnim.delete(d);
      } else {
        const a = body.animate({ height: [body.offsetHeight + 'px', '0px'] }, { duration: 320, easing: EASE, fill: 'forwards' });
        faqAnim.set(d, a);
        a.onfinish = () => { d.open = false; a.cancel(); faqAnim.delete(d); };
      }
    }
    faqItems.forEach((d) => {
      const s = $('summary', d);
      if (!s) return;
      on(s, 'click', (e) => {
        e.preventDefault();
        const willOpen = !d.open;
        if (willOpen) faqItems.forEach((x) => { if (x !== d && x.open) setFaq(x, false); });
        setFaq(d, willOpen);
      });
    });

    /* ---------- clicks delegados ---------- */
    on(root, 'click', (e) => {
      const a = e.target.closest ? e.target.closest('a') : null;
      if (!a || !root.contains(a)) return;

      if (a.dataset.openFaq) {
        const d = $('#faq-' + a.dataset.openFaq);
        if (d) {
          e.preventDefault();
          // Alto que van a perder los ítems abiertos que están por encima: el scroll debe apuntar al diseño final
          let collapsing = 0;
          faqItems.forEach((x) => {
            if (x !== d && x.open) {
              if (x.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) collapsing += ($('.faq__body', x) || { offsetHeight: 0 }).offsetHeight;
              setFaq(x, false);
            }
          });
          if (!d.open) setFaq(d, true);
          const sec = d.closest('section');
          const list = d.parentElement;
          const side = sec && $('.faq__side', sec);
          // Escritorio (columnas lado a lado): mismo nivel que el enlace «Preguntas» del menú, con la respuesta abierta
          if (sec && side && list && list.getBoundingClientRect().top - side.getBoundingClientRect().top < 60) {
            scrollToEl(sec, 0); // mismo punto que el enlace «Preguntas» del menú
          } else {
            const top = d.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - collapsing;
            scrollToY(top - 140);
          }
        }
        return;
      }
      if (a.dataset.route) { handleRoute(e, a); return; }

      const href = a.getAttribute('href');
      if (href && href.length > 1 && href.charAt(0) === '#') {
        const id = href.slice(1);
        const target = root.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(id) : id));
        if (target) {
          e.preventDefault();
          setMenu(false);
          // Secciones sin padding superior (p. ej. «Cómo funciona»): se deja el mismo aire que las demás bajo la barra fija
          let extra = 0;
          if (id !== 'top') {
            const pt = parseFloat(window.getComputedStyle(target).paddingTop) || 0;
            extra = Math.max(0, 128 - pt);
          }
          scrollToEl(target, extra);
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          try { target.focus({ preventScroll: true }); } catch (err) { /* noop */ }
        }
      }
    });

    const totop = $('.totop');
    if (totop) on(totop, 'click', () => scrollToY(0));

    /* ---------- revelado al hacer scroll ---------- */
    $$('[data-stagger]').forEach((g) => {
      $$(':scope > [data-reveal]', g).forEach((el, i) => el.style.setProperty('--i', String(i)));
    });
    const revealEls = $$('[data-reveal]');
    const scopeEls = $$('[data-reveal-scope]');

    function reveal(el) {
      el.classList.add('is-in');
      const p = el.parentElement;
      if (p && p.hasAttribute('data-stagger')) {
        const top = el.getBoundingClientRect().top;
        $$(':scope > [data-reveal]', p).forEach((s) => {
          if (!s.classList.contains('is-in') && Math.abs(s.getBoundingClientRect().top - top) < 60) {
            s.classList.add('is-in');
            if (io) io.unobserve(s);
          }
        });
      }
    }

    if ('IntersectionObserver' in window && !reduced) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const px = en.intersectionRect.height;
          if (en.intersectionRatio < 0.1 && px < 120) return;
          reveal(en.target);
          io.unobserve(en.target);
        });
      }, { threshold: [0, 0.1, 0.2], rootMargin: '0px 0px -6% 0px' });
      revealEls.concat(scopeEls).forEach((el) => io.observe(el));
    } else {
      revealEls.concat(scopeEls).forEach((el) => el.classList.add('is-in'));
    }

    /* ---------- scroll: progreso, nav, parallax, spy ----------
       Todo se calcula con posiciones cacheadas (sin leer layout en cada frame):
       las lecturas ocurren solo al cargar/redimensionar y las escrituras son transform/opacity. */
    const progress = $('.progress span');
    const par = $$('[data-parallax]').map((el) => ({ el, f: parseFloat(el.dataset.parallax) || 0.05, parent: el.parentElement, top: 0, h: 0, lim: 0, last: NaN }));
    const spyLinks = $$('.nav__links [data-spy]');
    const spySecs = spyLinks.map((a) => root.querySelector('#' + a.dataset.spy));
    const ctaSec = $('#cta');
    let spyCur = -2, stuckState = null, topState = null;
    let vh = window.innerHeight, docH = 0, spyTops = [], ctaTop = 1e9, measureRaf = 0;

    function docTop(el) { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
    function measure() {
      measureRaf = 0;
      vh = window.innerHeight;
      docH = document.documentElement.scrollHeight;
      par.forEach((it) => {
        it.top = docTop(it.parent); it.h = it.parent.offsetHeight;
        it.lim = Math.max(0, (it.el.offsetHeight - it.h) / 2); it.last = NaN;
      });
      spyTops = spySecs.map((s) => (s ? docTop(s) : 1e9));
      ctaTop = ctaSec ? docTop(ctaSec) : 1e9;
      onScroll();
    }
    const scheduleMeasure = () => { if (!measureRaf) measureRaf = requestAnimationFrame(measure); };

    function update() {
      rafScroll = 0;
      const y = window.pageYOffset || document.documentElement.scrollTop || 0;
      const max = docH - vh;
      if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4) + ')';
      const stuck = y > 24;
      if (stuck !== stuckState) { stuckState = stuck; root.classList.toggle('is-stuck', stuck); }
      const showTop = y > vh * 0.8;
      if (totop && showTop !== topState) { topState = showTop; totop.classList.toggle('is-show', showTop); }

      if (!reduced) {
        const margin = vh / 2 + 160;
        for (let i = 0; i < par.length; i++) {
          const it = par[i];
          const c = it.top + it.h / 2 - y - vh / 2;       // distancia del centro del bloque al centro de la ventana
          if (c > margin + it.h / 2 || c < -(margin + it.h / 2)) continue;
          const shift = clamp(-c * it.f, -it.lim, it.lim);
          if (Math.abs(shift - it.last) < 0.5) continue;
          it.last = shift;
          it.el.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
        }
      }

      let cur = -1;
      for (let i = 0; i < spyTops.length; i++) if (spyTops[i] - y <= vh * 0.38) cur = i;
      if (ctaTop - y <= vh * 0.5) cur = -1;
      if (cur !== spyCur) {
        spyCur = cur;
        spyLinks.forEach((a, i) => {
          a.classList.toggle('is-active', i === cur);
          if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      }
    }
    const onScroll = () => { if (!rafScroll) rafScroll = requestAnimationFrame(update); };
    on(window, 'scroll', onScroll, { passive: true });
    on(window, 'resize', scheduleMeasure, { passive: true });
    on(window, 'load', scheduleMeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!destroyed) scheduleMeasure(); });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(scheduleMeasure);
      ro.observe(root);
      cleanups.push(() => ro.disconnect());
    }
    measure();

    /* ---------- pausar animaciones infinitas fuera de pantalla ---------- */
    if ('IntersectionObserver' in window) {
      pauseIO = new IntersectionObserver((entries) => {
        entries.forEach((en) => en.target.classList.toggle('is-paused', !en.isIntersecting));
      }, { rootMargin: '120px 0px' });
      ['.hero', '.tracking', '.biz', '.final', '.sec--glow'].forEach((sel) => { $$(sel).forEach((el) => pauseIO.observe(el)); });
    }

    /* ---------- panel de empresa: interruptores ---------- */
    $$('.switch').forEach((sw) => {
      on(sw, 'click', () => {
        const row = sw.closest('.panel__row');
        const chip = $('[data-chip]', row);
        const next = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(next));
        row.classList.toggle('is-active', next);
        if (chip) {
          chip.textContent = next ? row.dataset.price : 'Pausado';
          chip.classList.toggle('chip--off', !next);
          if (!reduced) { chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); }
        }
      });
    });

    /* ---------- precios: resumen en vivo ---------- */
    const fmt = (n) => 'RD$ ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const sum = {
      name: $('[data-sum-name]'), time: $('[data-sum-time]'),
      base: $('[data-sum-base]'), tax: $('[data-sum-tax]'), total: $('[data-sum-total]'),
    };
    function flash(el) {
      if (!el || reduced || !el.animate) return;
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
    }
    $$('[data-options] input[type=radio]').forEach((r) => {
      on(r, 'change', () => {
        if (!r.checked) return;
        const base = Number(r.value);
        const tax = Math.round(base * 0.18 * 100) / 100;
        if (sum.name) sum.name.textContent = r.dataset.name;
        if (sum.time) sum.time.textContent = r.dataset.time;
        if (sum.base) sum.base.textContent = fmt(base);
        if (sum.tax) sum.tax.textContent = fmt(tax);
        if (sum.total) sum.total.textContent = fmt(base + tax);
        [sum.name, sum.time, sum.base, sum.tax, sum.total].forEach(flash);
      });
    });

    /* ---------- bucles de la demo (tras la intro) ---------- */
    const etaEls = {
      hero: $$('[data-eta]'), bar: $$('[data-eta-bar]'),
      phone: $$('[data-eta-phone]'), map: $$('[data-eta-map]'),
    };
    let eta = 12;
    function renderEta() {
      etaEls.hero.forEach((el) => { el.textContent = String(eta); });
      etaEls.phone.forEach((el) => { el.textContent = eta + ' min'; });
      etaEls.map.forEach((el) => { el.textContent = eta + ' min'; });
      etaEls.bar.forEach((el) => el.style.setProperty('--s', (1 - (eta * (32 / 12)) / 100).toFixed(3)));
    }
    const rows = $$('.compare__row');
    let ci = 0;
    function startLoops() {
      if (reduced) return;
      const heroEl = $('.hero');
      const idle = () => document.hidden || (heroEl && heroEl.classList.contains('is-paused'));
      every(() => {
        if (idle()) return;
        eta = eta <= 4 ? 12 : eta - 1;
        renderEta();
      }, 3200);
      if (rows.length > 1) {
        every(() => {
          if (idle()) return;
          rows[ci].classList.remove('is-on');
          ci = (ci + 1) % rows.length;
          rows[ci].classList.add('is-on');
        }, 3600);
      }
    }

    /* ---------- intro y estado "ready" ---------- */
    function ready() {
      if (isReady || destroyed) return;
      isReady = true;
      root.classList.add('is-ready');
      startLoops();
      if (typeof o.onReady === 'function') o.onReady();
    }

    function lock(on_) {
      const html = document.documentElement;
      if (on_ && !lockState.locked) {
        lockState.overflow = html.style.overflow;
        lockState.gutter = html.style.scrollbarGutter;
        html.style.scrollbarGutter = 'stable';
        html.style.overflow = 'hidden';
        lockState.locked = true;
        ['.nav', 'main', '.footer', '.totop', '.progress'].forEach((sel) => {
          const el = root.querySelector(':scope > ' + sel);
          if (el) { el.setAttribute('inert', ''); inertEls.push(el); }
        });
      } else if (!on_ && lockState.locked) {
        html.style.overflow = lockState.overflow;
        html.style.scrollbarGutter = lockState.gutter;
        lockState.locked = false;
        while (inertEls.length) inertEls.pop().removeAttribute('inert');
      }
    }

    const introEl = $('.pp-intro');
    const playIntro = !!introEl && shouldPlayIntro(o);

    if (playIntro) {
      root.classList.add('is-intro');
      lock(true);
      const clean = () => {
        root.classList.remove('is-intro');
        introEl.style.display = 'none';
        lock(false);
        try { window.sessionStorage.setItem(o.introKey || INTRO_KEY, '1'); } catch (e) { /* noop */ }
      };
      intro = createBrushIntro(introEl, { ready, done: () => { if (intro) intro.destroy(); clean(); } });
      // Seguro: si algo falla, nunca dejamos la página cubierta
      const fs = setTimeout(() => { ready(); if (intro) intro.skip(); }, 7000);
      timers.push(() => clearTimeout(fs));
    } else {
      if (introEl) introEl.style.display = 'none';
      const id = setTimeout(ready, reduced ? 0 : 140);
      timers.push(() => clearTimeout(id));
    }
  } catch (err) {
    // Degradación elegante: contenido visible, sin animaciones
    if (typeof console !== 'undefined') console.error('[landing]', err);
    root.classList.remove('js', 'is-intro');
    root.classList.add('is-ready');
    const html = document.documentElement;
    html.style.overflow = lockState.overflow;
    const intro0 = root.querySelector('.pp-intro');
    if (intro0) intro0.style.display = 'none';
  }

  return function destroy() {
    destroyed = true;
    if (intro) intro.destroy();
    if (io) io.disconnect();
    if (pauseIO) pauseIO.disconnect();
    if (rafScroll) cancelAnimationFrame(rafScroll);
    clearTimeout(toastT);
    timers.forEach((f) => f());
    cleanups.forEach((f) => f());
    const html = document.documentElement;
    if (lockState.locked) {
      html.style.overflow = lockState.overflow;
      html.style.scrollbarGutter = lockState.gutter;
      lockState.locked = false;
    }
    while (inertEls.length) inertEls.pop().removeAttribute('inert');
    const introEl = root.querySelector('.pp-intro');
    if (introEl) introEl.removeAttribute('style');
    if (introEl) introEl.classList.remove('is-logo', 'is-logo-out');
    root.classList.remove('is-ready', 'is-intro', 'is-stuck', 'menu-open');
  };
}
