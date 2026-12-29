/* Prueba listado y fichas con la web servida en el 4173. node scripts/prueba-interiores.mjs [carpeta para capturas] */
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const B = process.env.U ?? 'http://localhost:4173/', O = process.argv[2], D = JSON.parse(readFileSync('datos.json')), errs = [];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--hide-scrollbars'] });
const espera = (n) => new Promise((r) => setTimeout(r, n));
async function abre(ruta, w, h) { const p = await b.newPage(); await p.setViewport({ width: w, height: h }); p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => r.status() >= 400 && !ruta.includes('404') && errs.push(`${r.status()} ${r.url()}`)); await p.goto(B + ruta, { waitUntil: 'networkidle2' }); await p.bringToFront(); await espera(300); return p; }
const foto = (p, n, fullPage) => O && p.screenshot({ path: `${O}/i-${n}.png`, fullPage });
for (const [n, w, h] of [['d', 1440, 860], ['m', 390, 844]]) {
  let p = await abre('relojes.html', w, h); await foto(p, `${n}1`);
  await p.select('[name=marca]', 'Seiko'); await p.select('[name=orden]', 'asc'); await espera(200);
  console.log(n, 'Seiko:', await p.$eval('.cuenta', (e) => e.textContent), new URL(p.url()).search, await p.$$eval('.pieza:not([hidden])', (l) => l.map((x) => +x.dataset.p).every((v, i, a) => !i || v >= a[i - 1])));
  await p.select('[name=precio]', '3000-'); await espera(100); console.log(n, 'vacío:', await p.$eval('.vacio', (e) => !e.hidden)); await p.click('.limpiar'); console.log(n, 'limpio:', await p.$eval('.cuenta', (e) => e.textContent));
  await p.evaluate(() => scrollTo(0, 620)); await espera(500); await foto(p, `${n}2`); const o1 = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await p.close();
  p = await abre('rolex-submariner-date-16610.html', w, h); await p.click('[data-dir="1"]'); await espera(700); await p.click('.minis button:nth-child(4)'); await espera(800); console.log(n, 'galería:', await p.$eval('.num', (e) => e.textContent), 'desborde', o1, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await foto(p, `${n}3`); await p.evaluate(() => document.querySelector('.otros').scrollIntoView({ behavior: 'instant' })); await espera(700); await foto(p, `${n}4`); await p.close();
  p = await abre('privacidad.html', w, h); await foto(p, `${n}5`); await p.close(); p = await abre('404.html', w, h); await foto(p, `${n}6`); await p.close();
}
for (const w of D.watches) { const r = await fetch(B + w.url); if (!r.ok) errs.push(w.url); }
console.log('errores', errs); await b.close();
