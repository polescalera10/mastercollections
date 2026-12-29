/* Genera los fotogramas de reserva (navegadores sin WebGL): node scripts/fotogramas.mjs, con el servidor local en marcha */
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 1600, height: 960 }); await p.goto('http://localhost:4173/', { waitUntil: 'load' });
await p.waitForFunction(() => document.body.classList.contains('ready')); await p.addStyleTag({ content: 'main,footer,.nav,.note3d,.progress{visibility:hidden!important}' });
for (const [i, t] of [[0, 0], [1, 1.6], [2, 2.5], [3, 3.64], [4, 4.85], [5, 5.25], [6, 6.8], [8, 8.4], [9, 9.95], [10, 11]]) {
  await p.evaluate((t) => { window.__T = t; }, t); await new Promise((r) => setTimeout(r, i ? 500 : 2000));
  const f = `${tmpdir()}/mc-${i}.png`; await p.screenshot({ path: f }); execFileSync('cwebp', ['-quiet', '-q', '82', f, '-o', `public/fotogramas/${i}.webp`]);
}
await b.close();
/* Imagen para compartir */
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'public/fotogramas/0.webp', '-vf', 'crop=1600:840:0:60,scale=1200:630', '-q:v', '3', 'public/og.jpg']);
