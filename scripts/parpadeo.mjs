/* Mide parpadeo: 12 fotogramas seguidos en un T fijo; compara cada uno con la media de sus vecinos.
   node scripts/parpadeo.mjs carpeta t1,t2 */
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
const [O, ts] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 760 }); await p.goto('http://localhost:4173/', { waitUntil: 'load' });
await p.waitForFunction(() => document.body.classList.contains('ready')); await p.addStyleTag({ content: 'main,footer,.nav,.note3d,.progress{visibility:hidden!important}#gl{transition:none!important}' });
for (const t of ts.split(',')) {
  await p.evaluate((t) => { window.__T = +t; }, t); await new Promise((r) => setTimeout(r, 900));
  for (let i = 0; i < 12; i++) await p.screenshot({ path: `${O}/fl${String(i).padStart(2, '0')}.png` });
  execFileSync('python3', ['-c', `
import subprocess,sys
W,H=1280,760
fr=[subprocess.run(['ffmpeg','-loglevel','error','-i',f'${O}/fl{i:02d}.png','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout for i in range(12)]
acc=bytearray(W*H);n=0
for k in range(1,11):
    a,b,c=fr[k-1],fr[k],fr[k+1]
    for i in range(0,W*H):
        d=abs(2*b[i]-a[i]-c[i])
        if d>acc[i]: acc[i]=min(255,d)
hot=[i for i in range(W*H) if acc[i]>14]
print('T ${t}: pixeles inestables',len(hot),'max',max(acc))
from collections import Counter
print('  zonas (x,y)*80:',Counter(((i%W)//80,(i//W)//80) for i in hot).most_common(6))
open('${O}/heat.raw','wb').write(bytes(min(255,v*6) for v in acc))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','gray','-s',f'{W}x{H}','-i','${O}/heat.raw','${O}/heat-${t}.png'])
`], { stdio: 'inherit' });
}
await b.close();
