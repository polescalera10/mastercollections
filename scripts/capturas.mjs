/* Capturas de control: node scripts/capturas.mjs salida.png ancho alto t1,t2,...  */
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
const [out, w, h, ts, scale = '1'] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h, deviceScaleFactor: +scale });
p.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto(process.env.U ?? 'http://localhost:4173/', { waitUntil: 'load' });
await p.waitForFunction(() => document.body.classList.contains('ready') || document.body.classList.contains('no-gl'), { timeout: 40000 }).catch((e) => console.log('no ready'));
await new Promise((r) => setTimeout(r, 1200));
const files = [];
for (const t of ts.split(',')) {
  await p.evaluate((t) => { const z = [...document.querySelectorAll('[data-t0]')].find((e) => t >= +e.dataset.t0 && t <= +e.dataset.t1); const pin = z.querySelector('.panel'), span = pin ? z.offsetHeight - innerHeight : z.offsetHeight; scrollTo({ top: z.offsetTop + (t - z.dataset.t0) / (z.dataset.t1 - z.dataset.t0) * span, behavior: 'instant' }); window.__T = t; }, +t);
  await new Promise((r) => setTimeout(r, 750));
  const f = `${out}.${files.length}.png`; await p.screenshot({ path: f }); files.push(f);
}
console.log('fps', await p.evaluate(() => new Promise((r) => { const a = window.__drawn; setTimeout(() => r(window.__drawn - a), 1000); })));
await b.close();
const n = files.length, cols = n < 3 ? n : +w > +h ? 2 : 4;
if (n > 6) 0;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', n > 1 ? `${files.map((_, i) => `[${i}]`).join('')}xstack=inputs=${n}:fill=black:layout=${files.map((_, i) => `${(i % cols) * w * scale}_${Math.floor(i / cols) * h * scale}`).join('|')}` : "null", out]);
