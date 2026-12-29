/* Actualiza datos.json (stock y opiniones) leyendo mastercollectionsclub.com. Uso: npm run stock */
import { writeFileSync } from 'node:fs';
const B = 'https://www.mastercollectionsclub.com/';
const s = await (await fetch(B)).text();
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const u = (t) => t.replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, e) => ent[e] ?? m).replace(/[ \n]+/g, ' ').trim();
const one = (t, re) => t.match(re)?.[1] ?? '';
const seen = new Set();
const watches = [...s.matchAll(/<article[^>]*>([\s\S]*?)<\/article>/g)].map(([, a]) => {
  const img = one(a, /<img[^>]*src="((?:fotos|img)\/[^"]+)"/), name = one(a, /<h3[^>]*>([\s\S]*?)<\/h3>/);
  if (!img || !name || seen.has(img)) return null; seen.add(img);
  const pr = u(a).match(/\d[\d.]*\s*€/g) ?? [];
  return { img: B + img, name: u(name), ref: u(one(a, /<p[^>]*>([\s\S]*?)<\/p>/)), url: B + one(a, /href="([^"]+\.html)"/), price: pr[0] ?? '', was: pr[1] ?? '', used: a.includes('>Usado<') };
}).filter(Boolean);
const msgs = [...s.matchAll(/<figure[^>]*>([\s\S]*?)<\/figure>/g)].map(([, f]) => {
  const q = one(f, /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/); if (!q) return null;
  const ps = [...q.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => u(m[1])), lines = ps.length ? ps : [u(q)], k = lines.join(' ');
  if (seen.has(k)) return null; seen.add(k);
  const img = one(f, /<img[^>]*src="([^"]+)"/), cap = one(f, /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/), name = one(cap, /<span[^>]*>([\s\S]*?)<\/span>/);
  return { img: img && B + img, lines, name: u(name), who: u(name ? cap.replace(/<span[\s\S]*?<\/span>/, '') : cap) };
}).filter(Boolean);
const note = u(one(s, /(Selección de \d+ de las \d+ valoraciones recibidas\.)/));
if (watches.length < 3 || msgs.length < 3) throw new Error('La web ha cambiado de formato: no se guarda nada.');
writeFileSync('datos.json', JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), watches, msgs, note, wallapop: one(s, /href="(https:\/\/[^"]*wallapop[^"]*)"/) }, null, 1));
console.log(watches.length, 'relojes,', msgs.length, 'opiniones.', note);
