/* Recorre la página con rueda real y mide fluidez y errores */
import puppeteer from 'puppeteer-core';
import { tmpdir } from 'node:os';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 860, deviceScaleFactor: 2 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('requestfailed', (r) => errs.push(r.url()));
const t0 = Date.now(); await p.goto('http://localhost:4173/', { waitUntil: 'load' }); await p.waitForFunction(() => document.body.classList.contains('ready')); console.log('listo ms', Date.now() - t0);
await p.evaluate(() => { window.__f = []; let l = performance.now(); const k = (n) => { __f.push(n - l); l = n; requestAnimationFrame(k); }; requestAnimationFrame(k); });
await p.mouse.move(700, 400); const H = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 300) { await p.mouse.wheel({ deltaY: 300 }); await new Promise((r) => setTimeout(r, 90)); }
console.log(await p.evaluate(() => { const f = __f.slice(5).sort((a, b) => a - b); return { media: +(f.reduce((a, b) => a + b) / f.length).toFixed(1), p95: +f[Math.floor(f.length * 0.95)].toFixed(1), max: +f.at(-1).toFixed(1), final: Math.round(scrollY + innerHeight), alto: document.documentElement.scrollHeight, res: document.querySelector('#gl').width }; }), 'errores', errs);
/* Controles del escaparate */
const ficha = () => p.evaluate(() => document.querySelector('#stock .ficha.on .chap')?.textContent ?? 'entrada'), espera = (n) => new Promise((r) => setTimeout(r, n));
await p.evaluate(() => { const s = document.querySelector('#stock'); scrollTo({ top: s.offsetTop + (s.offsetHeight - innerHeight) * 4.5 / 12, behavior: 'instant' }); }); await espera(900); console.log('inicio', await ficha());
await p.click('#stock [data-dir="1"]'); await espera(1500); console.log('flecha', await ficha());
await p.keyboard.press('ArrowLeft'); await espera(1500); console.log('teclado', await ficha());
await p.mouse.move(1100, 430); await p.mouse.down(); await p.mouse.move(650, 430, { steps: 12 }); await p.mouse.up(); await espera(1500); console.log('arrastre', await ficha(), await p.evaluate(() => location.pathname));
await p.mouse.move(900, 430); await p.mouse.wheel({ deltaX: 500 }); await espera(900); console.log('rueda lateral', await ficha());
await p.click('.skip'); await espera(2500); console.log('saltar', await p.evaluate(() => Math.round(document.querySelector('#envio').getBoundingClientRect().top)));
await p.setViewport({ width: 1440, height: 860 }); await p.goto('http://localhost:4173/?sin3d', { waitUntil: 'load' }); await p.evaluate(() => scrollTo({ top: document.querySelector('#opiniones').offsetTop + 1000, behavior: 'instant' })); await new Promise((r) => setTimeout(r, 1800)); await p.screenshot({ path: `${tmpdir()}/mc-sin3d.png` });
await b.close();
