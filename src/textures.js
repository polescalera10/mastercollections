/* Texturas procedurales: nada de imágenes externas, todo se genera al cargar. */
import * as THREE from 'three';

const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function tex(c, { srgb = false, repeat = 1, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  Array.isArray(repeat) ? t.repeat.set(...repeat) : t.repeat.set(repeat, repeat);
  t.anisotropy = 16;
  return t;
}

/* Mapa de normales a partir de una función de altura periódica */
function normalFrom(size, height, strength) {
  const c = canvas(size), g = c.getContext('2d'), img = g.createImageData(size, size);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x, y);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    img.data[i] = (dx / l * 0.5 + 0.5) * 255;
    img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/* Piel: celdas de Worley, con surco entre granos */
export function leatherNormal() {
  const S = 512, N = 46, cell = S / N, pts = [];
  for (let i = 0; i < N * N; i++) pts.push([rnd(), rnd()]);
  return normalFrom(S, (x, y) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const p = pts[((cy + j + N) % N) * N + ((cx + i + N) % N)];
      const d = Math.hypot((cx + i + p[0]) - x / cell, (cy + j + p[1]) - y / cell);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return Math.min(1, (b - a) * 2.6);
  }, 1.5);
}

/* Ante / tela: grano fino */
export function suedeNormal() {
  const S = 256, n = Float32Array.from({ length: S * S }, rnd);
  return normalFrom(S, (x, y) => n[y * S + x] * 0.6 + n[((y >> 1) * S + (x >> 1))] * 0.4, 0.45);
}

/* Cepillado lineal del acero */
export function brushedNormal() {
  const S = 512, rows = Float32Array.from({ length: S }, rnd), rows2 = Float32Array.from({ length: S }, rnd);
  return normalFrom(S, (x, y) => rows[x] * 0.7 + rows2[(x + (y >> 6)) % S] * 0.3, 0.22);
}

/* Côtes de Genève */
export function genevaNormal() {
  const S = 512, W = 64;
  return normalFrom(S, (x) => { const u = (x % W) / W; return u * 9 + Math.sin(u * 60) * 0.12; }, 0.35);
}

/* Perlado de la platina */
export function perlageNormal() {
  const S = 512, P = 64;
  return normalFrom(S, (x, y) => {
    let v = 0;
    for (const [ox, oy] of [[0, 0], [P / 2, P / 2]]) {
      const dx = ((x + ox) % P) - P / 2, dy = ((y + oy) % P) - P / 2, d = Math.hypot(dx, dy);
      if (d < P * 0.46) v = Math.sin(d * 1.4) * 0.5 + (1 - d / P) * 4;
    }
    return v;
  }, 0.3);
}

/* Azurado: círculos concéntricos del segundero */
export function azurageNormal() {
  const S = 512;
  return normalFrom(S, (x, y) => Math.sin(Math.hypot(x - S / 2, y - S / 2) * 0.42) * 0.9, 0.5);
}

/* Dirección de anisotropía. radial: rayos de sol. circular: torneado */
export function anisoMap(circular = false) {
  const S = 512, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let a = Math.atan2(S / 2 - y, x - S / 2);
    if (circular) a += Math.PI / 2;
    const i = (y * S + x) * 4;
    img.data[i] = (Math.cos(a) * 0.5 + 0.5) * 255;
    img.data[i + 1] = (Math.sin(a) * 0.5 + 0.5) * 255;
    img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/* Cartón kraft: base cálida con fibras cortas */
export function kraftColor() {
  const S = 1024, c = canvas(S), g = c.getContext('2d');
  g.fillStyle = '#ab8c69'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26000; i++) {
    const x = rnd() * S, y = rnd() * S, a = (rnd() - 0.5) * 1.4, l = 3 + rnd() * 16, d = rnd();
    g.strokeStyle = d > 0.5 ? `rgba(222,198,166,${rnd() * 0.2})` : `rgba(92,68,44,${rnd() * 0.16})`;
    g.lineWidth = 0.5 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  /* Ondulado interior apenas marcado */
  for (let x = 0; x < S; x += 16) { g.fillStyle = 'rgba(80,50,24,.035)'; g.fillRect(x, 0, 7, S); }
  return c;
}
export function kraftNormal() {
  const S = 512, n = Float32Array.from({ length: S * S }, rnd);
  return normalFrom(S, (x, y) => n[y * S + (x >> 2)] * 0.5 + Math.sin((x / S) * Math.PI * 2 * 32) * 0.5, 0.45);
}
/* Canto del cartón ondulado */
export function fluteColor() {
  const c = canvas(256, 32), g = c.getContext('2d');
  g.fillStyle = '#8d6a45'; g.fillRect(0, 0, 256, 32);
  g.strokeStyle = '#3b2814'; g.lineWidth = 5;
  g.beginPath(); for (let x = 0; x <= 256; x++) g.lineTo(x, 16 + Math.sin((x / 256) * Math.PI * 16) * 9); g.stroke();
  g.fillStyle = '#c39a6d'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 27, 256, 5);
  return c;
}

const spaced = (g, text, x, y, gap, align = 'center') => {
  g.letterSpacing = `${gap}px`; g.textAlign = align; g.fillText(text, x + (align === 'center' ? gap / 2 : 0), y);
};

export function tapePrint() {
  const c = canvas(2048, 256), g = c.getContext('2d');
  g.fillStyle = '#1d3f78'; g.fillRect(0, 0, 2048, 256);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '400 58px Outfit';
  spaced(g, 'MASTER COLLECTIONS', 1024, 148, 26);
  return c;
}

export function labelPrint(inbound) {
  const c = canvas(1024, 720), g = c.getContext('2d');
  g.fillStyle = '#d6d3cc'; g.fillRect(0, 0, 1024, 720);
  g.fillStyle = '#16181c';
  g.font = '500 44px Outfit'; spaced(g, 'MASTER COLLECTIONS', 60, 100, 10, 'left');
  g.fillRect(60, 136, 904, 3);
  g.font = '300 30px Outfit'; spaced(g, inbound ? 'Destinatario' : 'Origen', 60, 200, 1, 'left'); spaced(g, 'Destino', 520, 200, 1, 'left');
  g.font = '400 50px Outfit'; spaced(g, inbound ? 'Tony' : 'Barcelona', 60, 262, 0, 'left'); spaced(g, inbound ? 'Barcelona' : 'Tu puerta', 520, 262, 0, 'left');
  g.fillRect(60, 310, 904, 3);
  let x = 60; while (x < 950) { const w = 2 + rnd() * 9; g.fillRect(x, 360, w, 210); x += w + 3 + rnd() * 8; }
  g.font = '300 30px Outfit'; spaced(g, 'FRÁGIL · CONTIENE UN RELOJ', 60, 640, 4, 'left');
  return c;
}

export function foil(text, size = 64, gap = 26, w = 2048, h = 256) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = `300 ${size}px Outfit`;
  spaced(g, text, w / 2, h / 2 + size * 0.35, gap);
  return c;
}

/* Impresión de la esfera: minutería y rótulo */
export function dialPrint() {
  const S = 2048, c = canvas(S), g = c.getContext('2d'), m = S / 2;
  g.translate(m, m); g.strokeStyle = g.fillStyle = '#eef2f8';
  for (let i = 0; i < 240; i++) {
    const major = i % 20 === 0, min = i % 4 === 0;
    g.save(); g.rotate((i / 240) * Math.PI * 2);
    g.lineWidth = major ? 9 : min ? 4 : 1.6; g.globalAlpha = min ? 1 : 0.65;
    g.beginPath(); g.moveTo(0, -m * 0.985); g.lineTo(0, -m * (major ? 0.925 : min ? 0.94 : 0.957)); g.stroke(); g.restore();
  }
  g.font = '500 62px Outfit'; spaced(g, 'MASTER', 0, -m * 0.4, 20);
  g.font = '400 38px Outfit'; spaced(g, 'COLLECTIONS', 0, -m * 0.335, 15);
  g.font = '300 27px Outfit'; spaced(g, 'BARCELONA', 0, m * 0.93, 12);
  return c;
}
export function subdialPrint() {
  const S = 512, c = canvas(S), g = c.getContext('2d'), m = S / 2;
  g.translate(m, m); g.strokeStyle = g.fillStyle = '#eef2f8';
  for (let i = 0; i < 60; i++) {
    g.save(); g.rotate((i / 60) * Math.PI * 2); g.lineWidth = i % 5 ? 1.6 : 4;
    g.beginPath(); g.moveTo(0, -m * 0.95); g.lineTo(0, -m * (i % 5 ? 0.88 : 0.83)); g.stroke(); g.restore();
  }
  g.font = '400 44px Outfit';
  [['60', 0, -0.6], ['15', 0.62, 0.06], ['30', 0, 0.72], ['45', -0.62, 0.06]].forEach(([t, x, y]) => { g.textAlign = 'center'; g.fillText(t, x * m, y * m); });
  return c;
}
/* Grabado circular de la tapa */
export function casebackEngraving() {
  const S = 2048, c = canvas(S), g = c.getContext('2d'), m = S / 2;
  g.translate(m, m); g.fillStyle = '#fff'; g.font = '400 84px Outfit';
  const text = 'MASTER COLLECTIONS  ·  BARCELONA  ·  ';
  [...text].forEach((ch, i) => {
    g.save(); g.rotate((i / text.length) * Math.PI * 2); g.textAlign = 'center'; g.fillText(ch, 0, -m * 0.76); g.restore();
  });
  g.font = '300 300px Outfit'; g.textAlign = 'center'; g.fillText('MC', 0, 105);
  return c;
}
