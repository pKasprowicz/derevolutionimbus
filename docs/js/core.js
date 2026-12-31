/* De revolutionimbus: page chrome, formula renderer, simulation framework, drawing helpers. */
(function () {
'use strict';
const C = window.C = {};

C.PAGES = [
  ['Orbital mechanics', [
    ['history', 'From spheres to ellipses', 'How people worked out that the Earth moves.'],
    ['kepler', 'Kepler and the ellipse', 'The three laws, anomalies and Kepler’s equation.'],
    ['gravity', 'Gravity and two bodies', 'Newton, energy, conic sections and the cannonball.'],
    ['elements', 'Orbital elements', 'Six numbers that pin down an orbit, in 3D.'],
    ['maneuvers', 'Manoeuvres and transfers', 'Rocket equation, Hohmann, launch windows, gravity assists.'],
    ['earth-orbits', 'Satellites around Earth', 'LEO to GEO, Sun-synchronous, Molniya, ground tracks.'],
    ['three-body', 'Three bodies and beyond', 'Lagrange points, resonances, Roche limit, chaos.'],
    ['solar-system', 'The Solar System live', 'An orrery computed from real orbital elements.']]],
  ['The sky and life on Earth', [
    ['celestial-sphere', 'The celestial sphere', 'Coordinates, star trails and sidereal time.'],
    ['sun-path', 'The Sun across your sky', 'Sun path dome, day length, analemma, sundials, twilight.'],
    ['seasons', 'Seasons and climate', 'Axial tilt, insolation and Milankovitch cycles.'],
    ['time', 'Time and calendars', 'Solar and sidereal days, equation of time, leap years, precession.'],
    ['moon', 'The Moon', 'Phases, motion, libration, supermoons.'],
    ['eclipses', 'Eclipses', 'Shadow geometry, saros and eclipses to come.'],
    ['tides', 'Tides', 'Why there are two bulges, springs and neaps.'],
    ['planets', 'Watching the planets', 'Retrograde loops, conjunctions, elongations, transits.'],
    ['small-bodies', 'Meteors, comets, aurora', 'Showers, tails, space weather and faint glows.'],
    ['atmosphere', 'Light in the atmosphere', 'Blue sky, red sunsets, rainbows, halos, green flash.']]],
  ['Reference', [
    ['glossary', 'Glossary and constants', 'Terms, numbers, formulas and sources.']]]
];

const flat = [];
C.PAGES.forEach(g => g[1].forEach(p => flat.push(p)));

/* ---------- formulas: a small TeX subset rendered as MathML ---------- */
const GREEK = { alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ε', varepsilon:'ε', zeta:'ζ', eta:'η', theta:'θ', iota:'ι', kappa:'κ', lambda:'λ', mu:'μ', nu:'ν', xi:'ξ', pi:'π', rho:'ρ', sigma:'σ', tau:'τ', phi:'φ', varphi:'φ', chi:'χ', psi:'ψ', omega:'ω', Gamma:'Γ', Delta:'Δ', Theta:'Θ', Lambda:'Λ', Pi:'Π', Sigma:'Σ', Phi:'Φ', Psi:'Ψ', Omega:'Ω' };
const SYM = { cdot:'⋅', times:'×', approx:'≈', le:'≤', ge:'≥', ne:'≠', pm:'±', mp:'∓', infty:'∞', to:'→', Rightarrow:'⇒', propto:'∝', equiv:'≡', sim:'∼', ll:'≪', gg:'≫', partial:'∂', nabla:'∇', circ:'∘', odot:'☉', oplus:'⊕', sum:'∑', int:'∫', prime:'′', ldots:'…', Upsilon:'ϒ', aries:'♈' };
const FUN = ['sin','cos','tan','arcsin','arccos','arctan','sinh','cosh','tanh','ln','log','exp','max','min'];
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

C.tex = function (src, block) {
  const tok = src.match(/\\[a-zA-Z]+|\\.|\d+(?:\.\d+)?|\s+|./g) || [];
  let i = 0;
  const skip = () => { while (i < tok.length && /^\s+$/.test(tok[i])) i++; };
  function rawGroup() {
    skip(); if (tok[i] !== '{') return tok[i++] || '';
    let d = 0, s = '';
    do { const t = tok[i++]; if (t === '{') { if (d++) s += t; } else if (t === '}') { if (--d) s += t; } else s += t; } while (d && i < tok.length);
    return s;
  }
  function atom() {
    skip();
    const t = tok[i++];
    if (t === undefined) return '<mrow></mrow>';
    if (t === '{') { const r = row('}'); i++; return '<mrow>' + r + '</mrow>'; }
    if (t === '\\frac') { const a = atom(), b = atom(); return '<mfrac>' + a + b + '</mfrac>'; }
    if (t === '\\sqrt') return '<msqrt>' + atom() + '</msqrt>';
    if (t === '\\vec') return '<mover accent="true">' + atom() + '<mo>→</mo></mover>';
    if (t === '\\hat') return '<mover accent="true">' + atom() + '<mo>^</mo></mover>';
    if (t === '\\dot') return '<mover accent="true">' + atom() + '<mo>˙</mo></mover>';
    if (t === '\\ddot') return '<mover accent="true">' + atom() + '<mo>¨</mo></mover>';
    if (t === '\\bar') return '<mover accent="true">' + atom() + '<mo>¯</mo></mover>';
    if (t === '\\text') return '<mtext>' + esc(rawGroup()) + '</mtext>';
    if (t === '\\left' || t === '\\right') return atom();
    if (t === '\\,') return '<mspace width="0.17em"/>';
    if (t === '\\quad') return '<mspace width="1em"/>';
    if (t === '\\qquad') return '<mspace width="2em"/>';
    if (t[0] === '\\') {
      const n = t.slice(1);
      if (GREEK[n]) return '<mi>' + GREEK[n] + '</mi>';
      if (SYM[n]) return '<mo>' + SYM[n] + '</mo>';
      if (FUN.includes(n)) return '<mi>' + n + '</mi>';
      return '<mo>' + esc(n) + '</mo>';
    }
    if (/^\d/.test(t)) return '<mn>' + t + '</mn>';
    if (/^[a-zA-Z]$/.test(t)) return '<mi>' + t + '</mi>';
    return '<mo>' + esc(t === '-' ? '−' : t) + '</mo>';
  }
  function row(end) {
    let out = '';
    for (;;) {
      skip();
      if (i >= tok.length || tok[i] === end) return out;
      let base = (tok[i] === '^' || tok[i] === '_') ? '<mrow></mrow>' : atom();
      let sub = null, sup = null;
      for (;;) {
        skip();
        if (tok[i] === '_') { i++; sub = atom(); }
        else if (tok[i] === '^') { i++; sup = atom(); }
        else break;
      }
      if (sub && sup) base = '<msubsup>' + base + sub + sup + '</msubsup>';
      else if (sub) base = '<msub>' + base + sub + '</msub>';
      else if (sup) base = '<msup>' + base + sup + '</msup>';
      out += base;
    }
  }
  return '<math' + (block ? ' display="block"' : '') + '><mrow>' + row() + '</mrow></math>';
};

/* ---------- page chrome ---------- */
C.page = function (id) {
  const run = () => {
    const main = document.querySelector('main');
    const root = document.body.dataset.root || '';
    const link = p => root + (p === 'index' ? 'index.html' : p + '.html');
    const head = document.createElement('header');
    head.className = 'top';
    head.innerHTML = '<a class="brand" href="' + link('index') + '">De revolutionimbus</a><button>Chapters</button>';
    const side = document.createElement('nav');
    side.className = 'side';
    side.innerHTML = C.PAGES.map(g => '<h4>' + g[0] + '</h4>' + g[1].map(p =>
      '<a href="' + link(p[0]) + '"' + (p[0] === id ? ' class="here" aria-current="page"' : '') + '>' + p[1] + '</a>').join('')).join('');
    const wrap = document.createElement('div');
    wrap.className = 'layout';
    document.body.insertBefore(head, main);
    document.body.insertBefore(wrap, main);
    wrap.append(side, main);
    head.querySelector('button').onclick = () => side.classList.toggle('open');

    main.querySelectorAll('.eq').forEach(e => { e.innerHTML = C.tex(e.textContent.trim(), true); });
    main.querySelectorAll('.m').forEach(e => { e.innerHTML = C.tex(e.textContent.trim(), false); });

    const h2 = [...main.querySelectorAll('h2')];
    if (h2.length > 2 && id !== 'index') {
      const toc = document.createElement('div');
      toc.className = 'toc';
      h2.forEach((h, n) => { if (!h.id) h.id = 's' + (n + 1); toc.insertAdjacentHTML('beforeend', '<a href="#' + h.id + '">' + h.textContent + '</a>'); });
      h2[0].before(toc);
    }
    const k = flat.findIndex(p => p[0] === id);
    if (k >= 0) {
      const prev = flat[k - 1], next = flat[k + 1];
      main.insertAdjacentHTML('beforeend', '<div class="pager"><span>' +
        (prev ? '<a href="' + link(prev[0]) + '">← ' + prev[1] + '</a>' : '') + '</span><span>' +
        (next ? '<a href="' + link(next[0]) + '">' + next[1] + ' →</a>' : '') + '</span></div>');
    }
    main.insertAdjacentHTML('beforeend', '<footer>All diagrams, simulations and text were made for this compendium. No third-party images or code. Simulations are teaching models, not navigation or ephemeris software.</footer>');
    C.pending.forEach(f => f());
    C.pending = [];
    C.ready = true;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
};
C.pending = [];
C.ready = false;
C.onReady = f => { if (C.ready) f(); else C.pending.push(f); };

/* ---------- numbers ---------- */
C.TAU = Math.PI * 2;
C.D = Math.PI / 180;
C.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
C.mod = (x, m) => ((x % m) + m) % m;
C.fmt = (x, d = 0) => Number(x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
C.hm = h => { let m = Math.round(C.mod(h, 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
C.dur = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
C.MONTHS = MONTHS;
/* day of a non-leap year (1..365) -> "21 Jun" */
C.doyLabel = d => { const t = new Date(Date.UTC(2027, 0, Math.round(d))); return t.getUTCDate() + ' ' + MONTHS[t.getUTCMonth()]; };

/* ---------- simulation framework ---------- */
C.col = { bg:'#0a0e1a', fg:'#e6ebf7', dim:'#8d98b5', grid:'#263252', sun:'#ffd44d', earth:'#4f9dff', moon:'#c9ccd6', red:'#ff6b6b', green:'#5fd39a', blue:'#66b3ff', orange:'#ffa04d', purple:'#c29bff', pink:'#ff8fc7' };

C.sim = function (id, o) { C.onReady(() => build(id, o)); };

function build(id, o) {
  const host = document.getElementById(id);
  if (!host) return;
  host.classList.add('sim');
  const cap = host.innerHTML;
  host.innerHTML = '';
  const cv = document.createElement('canvas');
  const ctl = document.createElement('div'); ctl.className = 'ctl';
  const out = document.createElement('div'); out.className = 'out';
  host.append(cv, ctl, out);
  if (cap.trim()) host.insertAdjacentHTML('beforeend', '<div class="cap">' + cap + '</div>');
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', o.label || host.textContent.trim().slice(0, 200));
  const ctx = cv.getContext('2d');
  const s = { ctx, p: {}, state: {}, t: 0, dt: 0, w: 0, h: 0, playing: false, canvas: cv };
  let lastOut = null;
  s.out = html => { if (html !== lastOut) { out.innerHTML = html; lastOut = html; } };
  const inputs = {};
  let dead = false, visible = false, raf = 0, prev = 0, queued = false;

  function paint() {
    if (dead || !s.w) return;
    try {
      ctx.save();
      ctx.clearRect(0, 0, s.w, s.h);
      o.draw(s);
      ctx.restore();
    } catch (e) {
      dead = true;
      host.insertAdjacentHTML('beforeend', '<div class="err">This simulation failed: ' + esc(String(e.message)) + '</div>');
      console.error(id, e);
    }
  }
  s.redraw = () => { if (!s.playing && !queued) { queued = true; requestAnimationFrame(() => { queued = false; s.dt = 0; paint(); }); } };
  function frame(now) {
    raf = 0;
    if (!s.playing || !visible) return;
    s.dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016;
    prev = now;
    s.t += s.dt;
    paint();
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { prev = 0; if (!raf && s.playing && visible) raf = requestAnimationFrame(frame); };

  let playBtn;
  s.play = on => { s.playing = on; if (playBtn) playBtn.textContent = on ? '❚❚ Pause' : '▶ Play'; if (on) kick(); else s.redraw(); };
  if (o.animate) {
    playBtn = document.createElement('button');
    playBtn.onclick = () => s.play(!s.playing);
    ctl.append(playBtn);
  }
  const show = c => {
    const v = s.p[c.id];
    if (inputs[c.id].o) inputs[c.id].o.textContent = c.fmt ? c.fmt(v) : C.fmt(v, c.step && c.step < 1 ? Math.min(4, Math.ceil(-Math.log10(c.step))) : 0) + (c.unit || '');
  };
  s.set = (name, v) => {
    const c = (o.controls || []).find(k => k.id === name);
    s.p[name] = v;
    const el = inputs[name] && inputs[name].el;
    if (el) { if (c.type === 'check') el.checked = v; else el.value = v; show(c); }
  };
  (o.controls || []).forEach(c => {
    if (c.type === 'button') {
      const b = document.createElement('button');
      b.textContent = c.label;
      b.onclick = () => { c.onClick(s); s.redraw(); };
      ctl.append(b);
      return;
    }
    const lab = document.createElement('label');
    let el, output = null;
    if (c.type === 'select') {
      el = document.createElement('select');
      c.options.forEach(op => el.add(new Option(op[1], op[0])));
      s.p[c.id] = c.value !== undefined ? c.value : c.options[0][0];
      el.value = s.p[c.id];
      lab.append(c.label + ' ', el);
    } else if (c.type === 'check') {
      el = document.createElement('input'); el.type = 'checkbox';
      el.checked = !!c.value; s.p[c.id] = !!c.value;
      lab.append(el, ' ' + c.label);
    } else {
      el = document.createElement('input'); el.type = 'range';
      el.min = c.min; el.max = c.max; el.step = c.step || 1; el.value = c.value;
      s.p[c.id] = +c.value;
      output = document.createElement('output');
      lab.append(c.label + ' ', el, output);
    }
    inputs[c.id] = { el, o: output };
    if (output) show(c);
    el.addEventListener('input', () => {
      s.p[c.id] = c.type === 'check' ? el.checked : c.type === 'select' ? el.value : +el.value;
      if (output) show(c);
      if (o.changed) o.changed(s, c.id);
      s.redraw();
    });
    ctl.append(lab);
  });
  if (!ctl.children.length) ctl.remove();

  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (o.drag || o.click) {
    if (o.drag) cv.classList.add('drag');
    let last = null;
    cv.addEventListener('pointerdown', e => {
      last = at(e); cv.setPointerCapture(e.pointerId);
      if (o.click) { o.click(s, last[0], last[1]); s.redraw(); }
    });
    cv.addEventListener('pointermove', e => {
      if (!last || !o.drag) return;
      const p = at(e);
      o.drag(s, p[0] - last[0], p[1] - last[1], p[0], p[1]);
      last = p; s.redraw();
    });
    const up = () => { last = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function size() {
    const w = cv.clientWidth || host.clientWidth;
    if (!w) return;
    let h = o.height || 420;
    if (w < 560) h = Math.round(o.narrow || Math.max(260, Math.min(h, w * 1.1)));
    const r = window.devicePixelRatio || 1;
    cv.style.height = h + 'px';
    cv.width = Math.round(w * r); cv.height = Math.round(h * r);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    s.w = w; s.h = h;
    paint();
  }
  if (o.init) o.init(s);
  s.redrawNow = paint;
  size();
  new ResizeObserver(() => { if (cv.clientWidth !== s.w) size(); }).observe(cv);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { kick(); s.redraw(); } }, { rootMargin: '100px' }).observe(cv);
  if (o.animate) s.play(o.autoplay !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------- drawing helpers ---------- */
C.line = (g, x1, y1, x2, y2, color, width = 1, dash) => {
  g.beginPath(); g.setLineDash(dash || []); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.setLineDash([]);
};
C.dot = (g, x, y, r, color) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, C.TAU); g.fillStyle = color; g.fill(); };
C.ring = (g, x, y, r, color, width = 1, dash) => {
  g.beginPath(); g.setLineDash(dash || []); g.arc(x, y, Math.max(0, r), 0, C.TAU);
  g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.setLineDash([]);
};
C.text = (g, str, x, y, color = C.col.fg, size = 12, align = 'left') => {
  g.font = size + 'px system-ui, sans-serif'; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, x, y);
};
C.arrow = (g, x1, y1, x2, y2, color, width = 2) => {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.min(9, Math.hypot(x2 - x1, y2 - y1));
  C.line(g, x1, y1, x2 - Math.cos(a) * L * 0.6, y2 - Math.sin(a) * L * 0.6, color, width);
  g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45));
  g.lineTo(x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45));
  g.closePath(); g.fillStyle = color; g.fill();
};
C.poly = (g, pts, color, width = 1.5, close, fill, dash) => {
  if (!pts.length) return;
  g.beginPath(); g.setLineDash(dash || []);
  let pen = false;
  for (const p of pts) {
    if (!p) { pen = false; continue; }
    if (pen) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
    pen = true;
  }
  if (close) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (color) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
  g.setLineDash([]);
};
C.sunGlow = (g, x, y, r) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 3);
  gr.addColorStop(0, '#fff8d0'); gr.addColorStop(0.3, '#ffd44d'); gr.addColorStop(0.36, 'rgba(255,190,40,.45)'); gr.addColorStop(1, 'rgba(255,170,30,0)');
  C.dot(g, x, y, r * 3, gr);
};
/* deterministic star field */
C.stars = (g, w, h, n = 120, seed = 7) => {
  let a = seed;
  const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, m = rnd(); C.dot(g, x, y, m * m * 1.3 + 0.2, 'rgba(220,230,255,' + (0.25 + m * 0.5) + ')'); }
};

/* line chart. o: {x,y,w,h,xmin,xmax,ymin,ymax,series:[{pts,color,label,width,dash}],xlabel,ylabel,xticks,yticks,xfmt,yfmt,logx,logy} */
C.plot = (g, o) => {
  const tx = o.logx ? Math.log10 : v => v, ty = o.logy ? Math.log10 : v => v;
  const X = v => o.x + (tx(v) - tx(o.xmin)) / (tx(o.xmax) - tx(o.xmin)) * o.w;
  const Y = v => o.y + o.h - (ty(v) - ty(o.ymin)) / (ty(o.ymax) - ty(o.ymin)) * o.h;
  const ticks = (a, b, n, log) => {
    const r = [];
    if (log) { for (let e = Math.ceil(Math.log10(a)); e <= Math.floor(Math.log10(b)); e++) r.push(10 ** e); return r; }
    const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find(m => m * p >= raw) * p;
    for (let v = Math.ceil(a / st) * st; v <= b + st * 1e-6; v += st) r.push(+v.toFixed(8));
    return r;
  };
  const short = v => Math.abs(v) >= 10000 ? C.fmt(v / 1000) + 'k' : String(+v.toPrecision(4));
  (o.xticks || ticks(o.xmin, o.xmax, Math.max(3, Math.floor(o.w / 80)), o.logx)).forEach(v => {
    C.line(g, X(v), o.y, X(v), o.y + o.h, C.col.grid);
    C.text(g, (o.xfmt || short)(v), X(v), o.y + o.h + 11, C.col.dim, 11, 'center');
  });
  (o.yticks || ticks(o.ymin, o.ymax, 5, o.logy)).forEach(v => {
    C.line(g, o.x, Y(v), o.x + o.w, Y(v), C.col.grid);
    C.text(g, (o.yfmt || short)(v), o.x - 6, Y(v), C.col.dim, 11, 'right');
  });
  g.strokeStyle = C.col.dim; g.lineWidth = 1; g.strokeRect(o.x, o.y, o.w, o.h);
  if (o.xlabel) C.text(g, o.xlabel, o.x + o.w / 2, o.y + o.h + 27, C.col.fg, 12, 'center');
  if (o.ylabel) C.text(g, o.ylabel, o.x - 30, o.y - 11, C.col.fg, 12, 'left');
  g.save(); g.beginPath(); g.rect(o.x, o.y - 1, o.w, o.h + 2); g.clip();
  o.series.forEach(se => C.poly(g, se.pts.map(p => p && isFinite(p[1]) ? [X(p[0]), Y(p[1])] : null), se.color, se.width || 2, false, null, se.dash));
  g.restore();
  let ly = o.y + 12;
  o.series.filter(se => se.label).forEach(se => {
    C.line(g, o.x + 8, ly, o.x + 26, ly, se.color, 3);
    C.text(g, se.label, o.x + 31, ly, C.col.fg, 11); ly += 15;
  });
  return { X, Y };
};

/* orthographic camera: z is up, yaw turns about z, pitch is the camera elevation */
C.view = (yaw, pitch, cx = 0, cy = 0, scale = 1) => {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return p => {
    const x1 = p[0] * cyw - p[1] * syw, y1 = p[0] * syw + p[1] * cyw;
    return [cx + x1 * scale, cy - (p[2] * cp + y1 * sp) * scale, y1 * cp - p[2] * sp];
  };
};
/* draw a 3D polyline, fading the parts behind the centre */
C.line3 = (g, proj, pts, color, width = 1.5, backAlpha = 0.25) => {
  const q = pts.map(proj);
  for (const front of [false, true]) {
    g.save(); g.globalAlpha = front ? 1 : backAlpha;
    const seg = [];
    for (let i = 1; i < q.length; i++) {
      if (((q[i][2] + q[i - 1][2]) <= 0) === front) seg.push(q[i - 1], q[i], null);
    }
    C.poly(g, seg, color, width);
    g.restore();
  }
};

/* ---------- a hand-drawn, deliberately coarse world map ([lon, lat]) ---------- */
const LAND = [
 [[-168,66],[-156,71],[-125,70],[-95,69],[-82,73],[-62,66],[-78,62],[-93,58],[-82,52],[-78,62],[-70,61],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-84,30],[-90,29],[-97,26],[-97,20],[-91,19],[-87,21],[-88,16],[-83,15],[-83,9],[-77,8],[-85,10],[-92,15],[-105,20],[-112,29],[-117,32],[-124,40],[-124,48],[-135,57],[-150,61],[-165,54],[-158,58],[-166,60]],
 [[-77,8],[-72,12],[-61,10],[-50,0],[-35,-6],[-39,-15],[-48,-25],[-58,-35],[-65,-42],[-68,-55],[-75,-50],[-72,-35],[-70,-18],[-81,-6],[-80,2]],
 [[-55,60],[-43,60],[-22,70],[-18,77],[-30,83],[-60,82],[-73,78],[-58,75],[-52,68]],
 [[-17,15],[-13,28],[-6,36],[10,37],[20,31],[33,31],[37,22],[43,12],[51,12],[40,-3],[40,-15],[33,-26],[20,-35],[14,-23],[9,-2],[9,4],[-8,4]],
 [[-10,36],[-9,43],[-2,43],[-5,48],[2,51],[8,54],[8,57],[11,55],[19,55],[24,59],[30,60],[22,60],[22,65],[17,61],[18,57],[13,55],[5,59],[5,62],[14,68],[26,71],[40,67],[44,68],[68,69],[73,73],[105,78],[113,74],[130,71],[160,70],[180,69],[180,65],[170,60],[163,59],[157,51],[156,61],[143,59],[135,55],[141,52],[130,42],[126,34],[122,40],[118,39],[122,31],[110,21],[108,11],[105,9],[100,13],[104,1],[98,8],[95,16],[90,22],[80,15],[78,8],[73,17],[67,25],[57,25],[48,30],[56,26],[60,22],[52,17],[43,13],[39,21],[33,29],[36,36],[27,37],[26,40],[23,36],[19,42],[13,45],[18,40],[16,38],[10,44],[3,43],[-2,37]],
 [[-5,50],[1,51],[-2,56],[-3,58],[-6,57],[-3,54],[-5,52]],
 [[-10,52],[-6,52],[-6,55],[-10,54]],
 [[-24,64],[-14,65],[-16,66],[-22,66]],
 [[114,-22],[122,-17],[131,-12],[137,-12],[136,-16],[142,-11],[146,-19],[153,-27],[150,-37],[141,-38],[132,-32],[115,-35]],
 [[95,5],[106,-6],[101,-4]], [[109,2],[119,5],[116,-4],[110,-3]], [[131,-1],[141,-3],[151,-10],[138,-8]], [[105,-7],[114,-8],[106,-6]],
 [[130,31],[136,34],[141,36],[141,41],[145,44],[141,45],[139,37],[133,35]],
 [[120,18],[126,7],[122,6]], [[44,-25],[44,-16],[50,-13],[47,-25]],
 [[173,-34],[178,-38],[175,-41],[173,-39]], [[172,-41],[174,-42],[167,-46]],
 [[-180,-78],[-120,-73],[-75,-72],[-60,-63],[-60,-75],[-30,-78],[0,-70],[60,-66],[110,-66],[170,-72],[180,-78],[180,-90],[-180,-90]]
];
let mapData = null, mapCanvas = null;
C.map = () => {
  if (mapCanvas) return mapCanvas;
  const c = document.createElement('canvas'); c.width = 720; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = '#1b4a86'; g.fillRect(0, 0, 720, 360);
  g.fillStyle = '#4d8a58';
  const X = lon => (lon + 180) * 2, Y = lat => (90 - lat) * 2;
  LAND.forEach(poly => { g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath(); g.fill(); });
  g.fillStyle = '#e8eef5'; g.fillRect(0, 345, 720, 15);
  mapData = g.getImageData(0, 0, 720, 360).data;
  return (mapCanvas = c);
};
/* Orthographic globe seen from above (lat0, lon0). sun = unit vector in Earth-fixed axes, or null. north = screen tilt in radians. */
const globeCache = document.createElement('canvas');
C.globe = (g, cx, cy, R, o = {}) => {
  C.map();
  const N = Math.min(300, Math.max(16, Math.round(R * 2)));
  globeCache.width = globeCache.height = N;
  const gc = globeCache.getContext('2d');
  const img = gc.createImageData(N, N), d = img.data;
  const lat0 = (o.lat0 || 0) * C.D, lon0 = (o.lon0 || 0) * C.D, rot = o.north || 0;
  const s0 = Math.sin(lat0), c0 = Math.cos(lat0), cr = Math.cos(rot), sr = Math.sin(rot);
  const fwd = [c0 * Math.cos(lon0), c0 * Math.sin(lon0), s0];
  const right = [-Math.sin(lon0), Math.cos(lon0), 0];
  const up = [-s0 * Math.cos(lon0), -s0 * Math.sin(lon0), c0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N * 2 - 1, v = 1 - (j + 0.5) / N * 2;
    const x = u * cr - v * sr, y = u * sr + v * cr;
    const r2 = x * x + y * y;
    if (r2 > 1) continue;
    const z = Math.sqrt(1 - r2);
    const px = x * right[0] + y * up[0] + z * fwd[0];
    const py = x * right[1] + y * up[1] + z * fwd[1];
    const pz = x * right[2] + y * up[2] + z * fwd[2];
    const lat = Math.asin(C.clamp(pz, -1, 1)), lon = Math.atan2(py, px);
    const mx = Math.min(719, Math.floor((lon / C.D + 180) * 2)), my = Math.min(359, Math.floor((90 - lat / C.D) * 2));
    const k = (my * 720 + mx) * 4, q = (j * N + i) * 4;
    let light = 0.55 + 0.45 * z;
    if (o.sun) { const mu = px * o.sun[0] + py * o.sun[1] + pz * o.sun[2]; light = 0.16 + 0.92 * C.clamp((mu + 0.08) * 2.2, 0, 1) * (0.55 + 0.45 * Math.max(0, mu)); }
    d[q] = mapData[k] * light; d[q + 1] = mapData[k + 1] * light; d[q + 2] = mapData[k + 2] * light;
    d[q + 3] = 255 * C.clamp((1 - Math.sqrt(r2)) * R, 0, 1);
  }
  gc.putImageData(img, 0, 0);
  g.drawImage(globeCache, cx - R, cy - R, 2 * R, 2 * R);
};
})();
