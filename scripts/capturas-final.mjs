/* Capturas con scroll real, por fracción final de la página: node scripts/capturas-final.mjs salida ancho alto */
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
const [out, w, h] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h }); p.on('pageerror', (e) => console.log(e.message)); await p.goto('http://localhost:4173/', { waitUntil: 'load' });
await p.waitForFunction(() => document.body.classList.contains('ready'));
const ys = await p.evaluate(() => { const c = document.querySelector('.cover'), T = c.offsetTop, H = c.offsetHeight, v = innerHeight, D = document.documentElement.scrollHeight; return [T - v * 0.75, T - v * 0.3, T, T + H - v, T + H - v * 0.45, T + H + v * 0.1, D - v * 1.3, D - v]; });
const f = [];
for (const y of ys) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await new Promise((r) => setTimeout(r, 1100)); f.push(`${out}.${f.length}.png`); await p.screenshot({ path: f.at(-1) }); }
console.log('desborde', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'alto', await p.evaluate(() => document.documentElement.scrollHeight));
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...f.flatMap((x) => ['-i', x]), '-filter_complex', `${f.map((_, i) => `[${i}]`).join('')}xstack=inputs=8:layout=${f.map((_, i) => `${(i % 4) * w}_${Math.floor(i / 4) * h}`).join('|')},scale='min(2000,iw)':-1`, out]);
