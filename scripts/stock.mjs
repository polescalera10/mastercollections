/* Trae stock, fichas, fotos y opiniones de la web actual a este repo: datos.json y public/fotos, public/img.
   Uso: npm run stock [origen]. Si algo no cuadra se detiene sin tocar datos.json. */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const B = process.argv[2] ?? 'https://www.mastercollectionsclub.com/';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function traer(ruta, intento = 0) {
  try { const r = await fetch(B + ruta); if (!r.ok) throw new Error(`${r.status} ${ruta}`); return r; } catch (e) { if (intento > 3) throw e; await espera(600 * 2 ** intento); return traer(ruta, intento + 1); }
}
/* El servidor corta si se le pide todo a la vez: de cuatro en cuatro */
async function tandas(lista, f) { const cola = [...lista.entries()], out = []; await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = cola.shift());) out[x[0]] = await f(x[1]); })); return out; }

const ent = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const u = (t) => t.replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, e) => ent[e] ?? m).replace(/[ \n]+/g, ' ').trim();
const one = (t, re) => t.match(re)?.[1] ?? '';
const s = await (await traer('')).text(), seen = new Set();

let watches = [...s.matchAll(/<article[^>]*>([\s\S]*?)<\/article>/g)].map(([, a]) => {
  const img = one(a, /<img[^>]*src="((?:fotos|img)\/[\w.-]+)"/), name = u(one(a, /<h3[^>]*>([\s\S]*?)<\/h3>/)), url = one(a, /href="([\w-]+\.html)"/);
  if (!img || !name || !url || seen.has(url)) return null; seen.add(url);
  const pr = u(a).match(/\d[\d.]*\s*€/g) ?? [];
  return { img, name, ref: u(one(a, /<p[^>]*>([\s\S]*?)<\/p>/)), url, price: pr[0] ?? '', was: pr[1] ?? '', used: a.includes('>Usado<') };
}).filter(Boolean);
watches = await tandas(watches, async (w) => {
  const p = (await (await traer(w.url)).text()).split('<template')[0], sec = p.slice(p.indexOf('<section id="reloj"'), p.indexOf('<footer'));
  const fotos = [...new Set([...sec.matchAll(/<img[^>]*src="((?:fotos|img)\/[\w.-]+)"/g)].map((m) => m[1]))];
  const specs = [...sec.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [u(m[1]), u(m[2])]);
  if (!fotos.length || !specs.length) throw new Error(`Ficha sin fotos o sin datos: ${w.url}`);
  return { ...w, fotos, specs, avisoSerie: /número de serie está tapado/.test(sec) };
});
const msgs = [...s.matchAll(/<figure[^>]*>([\s\S]*?)<\/figure>/g)].map(([, f]) => {
  const q = one(f, /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/); if (!q) return null;
  const ps = [...q.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => u(m[1])), lines = ps.length ? ps : [u(q)], k = lines.join(' ');
  if (seen.has(k)) return null; seen.add(k);
  const cap = one(f, /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/), name = one(cap, /<span[^>]*>([\s\S]*?)<\/span>/);
  return { img: one(f, /<img[^>]*src="([^"]+)"/), lines, name: u(name), who: u(name ? cap.replace(/<span[\s\S]*?<\/span>/, '') : cap) };
}).filter(Boolean);
if (watches.length < 3 || msgs.length < 3) throw new Error('La web de origen ha cambiado de formato: no se guarda nada.');

/* Imágenes: solo las que faltan. Las que ya no usa ninguna ficha se retiran de public/fotos */
const usadas = [...new Set([...watches.flatMap((w) => [w.img, ...w.fotos]), ...msgs.map((m) => m.img).filter(Boolean), 'img/logo-completo-claro.webp', 'img/icono.png'])];
mkdirSync('public/fotos', { recursive: true }); mkdirSync('public/img', { recursive: true });
let nuevas = 0;
await tandas(usadas.filter((f) => !existsSync(`public/${f}`)), async (f) => {
  const b = Buffer.from(await (await traer(f)).arrayBuffer());
  const ok = f.endsWith('.webp') ? b.toString('latin1', 8, 12) === 'WEBP' : f.endsWith('.png') ? b.toString('latin1', 1, 4) === 'PNG' : b[0] === 0xff && b[1] === 0xd8;
  if (!ok) throw new Error(`No es una imagen: ${f}`);
  writeFileSync(`public/${f}`, b); nuevas++;
});
const viejas = readdirSync('public/fotos').filter((f) => !usadas.includes(`fotos/${f}`)); viejas.forEach((f) => rmSync(`public/fotos/${f}`));

writeFileSync('datos.json', `${JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), watches, msgs, note: u(one(s, /(Selección de \d+ de las \d+ valoraciones recibidas\.)/)), wallapop: one(s, /href="(https:\/\/[^"]*wallapop[^"]*)"/) }, null, 1)}\n`);
console.log(`${watches.length} relojes, ${msgs.length} opiniones, ${nuevas} fotos nuevas, ${viejas.length} retiradas.`);
