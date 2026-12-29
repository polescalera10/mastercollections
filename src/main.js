import { createScene, PARTS, partAt } from './scene.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 900px), (pointer: coarse)').matches;

/* Titulares: cada palabra sube desde su línea */
$$('.panel h2, .hero h1, .final h2').forEach((h) => {
  h.setAttribute('aria-label', h.textContent);
  h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
});
/* ---------- Scroll a T ---------- */
const zones = $$('[data-t0]').map((el) => ({ el, a: +el.dataset.t0, b: +el.dataset.t1, panels: $$('.panel', el), cards: $$('.card', el), step: -1 }));
const smooth = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const columna = $('.columna > div');
const covers = $$('.cover');
const note = $('.note3d'), checks = $$('.checks li'), line = $('.progress i');
function targetT() {
  let t = 0;
  for (const z of zones) {
    const r = z.el.getBoundingClientRect(), pinned = z.panels.length > 0;
    const span = pinned ? r.height - innerHeight : r.height;
    if (r.top <= 0) t = z.a + clamp(-r.top / span) * (z.b - z.a);
  }
  return t;
}
let lastY = 0;
/* Carril de fotos: descansa en cada pieza y gira hacia la siguiente. La tarjeta 0 llega tras el panel de entrada */
function carril(z, t) {
  const near = t > z.a - 0.05 && t < z.b + (z.a === 7 ? 0.02 : 0.12);
  if (near !== z.near) { z.near = near; z.el.classList.toggle('vivo', near); }
  if (!near) return;
  const v = clamp((t - z.a) / (z.b - z.a), 0, 1) * z.panels.length - 0.5, base = Math.floor(v), lead = z.panels.length - z.cards.length, pos = clamp(base + smooth((v - base - 0.18) / 0.64) - lead, lead ? -1 : -0.5, z.cards.length - 1);
  const out = z.a === 7 ? smooth((t - 7.985) / 0.03) : smooth((t - z.b) / 0.12);
  z.cards.forEach((c, i) => {
    const o = i - pos + (pos < 0 ? -pos * (z.a === 7 ? 1.7 : -0.42) : 0), d = Math.abs(o), show = o > -1.6 && o < 3.4;
    if (show !== c.show) { c.show = show; c.style.display = show ? (c.classList.contains('mas') ? 'grid' : 'block') : 'none'; }
    if (!show) return;
    c.style.transform = `translate(-50%,-50%) translate3d(${o * 116}%,${-out * 40}%,${-Math.min(d, 3) * 170}px) rotateY(${clamp(-o * 24, -38, 38)}deg)`;
    c.style.opacity = (o < 0 ? clamp(1 + o * 1.25) : clamp(1.04 - o * 0.3)) * (1 - out);
    c.style.zIndex = 50 - Math.round(d * 10);
  });
}
function ui(t) {
  const light = (t > 0.8 && t < 4.14) || (t > 8.62 && t < 10.12) || (t > 11.6 && t < 13.8);
  document.body.classList.toggle('light', light);
  const over = covers.find((c) => { const r = c.getBoundingClientRect(); return r.top < 50 && r.bottom > 50; });
  document.body.classList.toggle('navdark', over ? true : light);
  if (Math.abs(scrollY - lastY) > 6) { document.body.classList.toggle('navoff', scrollY > innerHeight * 0.6 && scrollY > lastY); lastY = scrollY; }
  for (const z of zones) {
    if (!z.panels.length) continue;
    const n = z.panels.length, u = (t - z.a) / (z.b - z.a);
    const s = u < (z.a === 1 ? -0.02 : 0) || (u >= 1 && z.b !== 13.5) || t > 13.9 ? -1 : clamp(Math.floor(u * n), 0, n - 1);
    if (s !== z.step) { z.step = s; z.el.classList.toggle('activo', s >= 0); z.panels.forEach((p, i) => p.classList.toggle('on', i === s)); }
    if (z.cards.length) carril(z, t);
  }
  columna.style.transform = `translate3d(0,${(1 - clamp((t - 12.93) / 0.57)) * 100}%,0) translateY(${-clamp((t - 12.93) / 0.57) * columnaExtra}px)`;
  const part = partAt(t);
  checks.forEach((c, i) => c.classList.toggle('now', i === part));
  line.style.transform = `scaleX(${clamp(scrollY / (document.documentElement.scrollHeight - innerHeight))})`;
  return part;
}

/* Ir a una pieza, con flechas, teclado, arrastre lateral o rueda horizontal: todo mueve el mismo scroll */
let columnaExtra = 0;
const medir = () => { columnaExtra = Math.max(0, columna.offsetHeight - innerHeight * 0.8); };
medir(); addEventListener('resize', medir); addEventListener('load', medir);
zones.filter((z) => z.cards.length).forEach((z) => {
  const span = () => z.el.offsetHeight - innerHeight, paso = () => span() / z.panels.length;
  const ir = (i) => { const k = clamp(i, 0, z.panels.length - 1); scrollTo({ top: z.el.getBoundingClientRect().top + scrollY + (k + 0.5) * paso(), behavior: reduce.matches ? 'instant' : 'smooth' }); };
  $$('[data-dir]', z.el).forEach((b) => b.addEventListener('click', () => ir(z.step + +b.dataset.dir)));
  addEventListener('keydown', (e) => { if (z.step < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); ir(z.step + (e.key === 'ArrowRight' ? 1 : -1)); });
  const pin = $('.pin', z.el); let drag = null, moved = false;
  const mover = (dx) => scrollBy({ top: dx, behavior: 'instant' });
  pin.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); mover(e.deltaX * paso() / (z.cards[0].offsetWidth || 300)); }, { passive: false });
  pin.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, v: 0 }; moved = false; });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = drag.x - e.clientX; if (!moved && Math.abs(dx) < 6) return;
    moved = true; drag.x = e.clientX; drag.v = dx; mover(dx * paso() / (z.cards[0].offsetWidth * 0.8 || 300));
  });
  addEventListener('pointerup', () => { if (drag && moved) ir(z.step + (Math.abs(drag.v) > 5 ? Math.sign(drag.v) : 0)); drag = null; });
  addEventListener('pointercancel', () => { drag = null; });
  z.cards.forEach((c, i) => c.addEventListener('click', (e) => { if (moved || i !== z.step - (z.panels.length - z.cards.length)) { e.preventDefault(); if (!moved) ir(i + z.panels.length - z.cards.length); moved = false; } }));
});

function start() {
  const canvas = $('#gl');
  let scene;
  try { if (new URLSearchParams(location.search).has('sin3d')) throw new Error('forzado'); scene = createScene(canvas, { small }); } catch (err) { console.warn('Sin WebGL:', err); }
  if (!scene) { document.body.classList.add('no-gl');
    /* Sin 3D: una imagen fija por capítulo */
    const box = $('#poster'); let cur = -1;
    const loop = () => { const t = targetT(), k = Math.floor(t), i = k === 7 ? 6 : k === 11 ? 10 : k >= 14 ? 0 : k; ui(t); if (i !== cur) { cur = i; box.style.backgroundImage = i > 10 ? 'none' : `url(fotogramas/${i}.webp)`; box.style.backgroundColor = i > 10 ? '#f4f2ee' : ''; } requestAnimationFrame(loop); }; loop(); return; }
  if (new URLSearchParams(location.search).has('debug')) window.__scene = scene;
  const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
  fit(); addEventListener('resize', fit);

  /* Primer pase oculto por todos los platós: compila sombreadores antes de mostrar nada */
  [2.5, 3.6, 4.85, 5.76, 10.6, 11.3].forEach((x) => scene.render(x, 0));

  let t = targetT(), last = 0, slow = 0, q = 1, frames = 0;
  const force = new URLSearchParams(location.search).get('t');
  function frame(now) {
    const dt = Math.min(100, now - last); last = now;
    const goal = window.__T ?? (force !== null ? +force : targetT());
    t = reduce.matches || window.__T !== undefined || Math.abs(goal - t) > 2.5 ? goal : t + (goal - t) * (1 - Math.exp(-dt / 150));
    const part = ui(t);
    const hidden = covers.some((c) => { const r = c.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; });
    if (!hidden || window.__T !== undefined) {
      scene.render(t, reduce.matches ? 0 : now / 1000);
      if (part >= 0) {
        const [x, y] = scene.anchor(part), u = (t - 5) * 6 - part;
        note.classList.toggle('flip', x > innerWidth * 0.62 && small); note.style.transform = `translate3d(${x}px,${y}px,0)`;
        if (note.dataset.p !== String(part)) { note.dataset.p = part; $('b', note).textContent = PARTS[part][0]; }
        note.classList.toggle('on', u > 0.22 && u < 0.86);
      } else note.classList.remove('on');
      /* Si el equipo no llega, baja resolución antes que fluidez */
      if (++frames > 40) { slow = slow * 0.95 + dt * 0.05; if (slow > 26 && q > 0.55) { q -= 0.15; scene.setQuality(q); slow = 0; frames = 0; } }
      if (frames === 2) document.body.classList.add('ready');
    }
    window.__drawn = (window.__drawn || 0) + 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
/* Los rótulos se dibujan en lienzo: hace falta la fuente cargada */
Promise.race([Promise.all(['300', '400', '500'].map((w) => document.fonts.load(`${w} 40px Outfit`))), new Promise((r) => setTimeout(r, 2500))]).then(start);
