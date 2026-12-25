// usage: node tools/snap.mjs out/name.jpg t1,t2,... [--w 540] [--n 4] [--cols 4] [--only shot]
import p from 'puppeteer-core'; import {build} from 'esbuild'; import fs from 'fs'; import {execFileSync} from 'child_process';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const ts = a[1].split(',').flatMap((x) => { const m = x.match(/^([\d.]+)-([\d.]+)x(\d+)$/); return m ? Array.from({length: +m[3]}, (_, i) => +m[1] + (m[2] - m[1]) * i / (m[3] - 1)) : [+x]; });
const W = +opt('w', 540), H = Math.round(W * 16 / 9), N = +opt('n', 4), cols = +opt('cols', Math.min(5, ts.length)), js = `out/dev-${process.pid}.js`;
await build({entryPoints: ['tools/studio.ts'], bundle: true, outfile: js, format: 'iife', logLevel: 'error'});
const b = await p.launch({executablePath: process.env.CHROME || '/tmp/chromium', headless: 'shell', protocolTimeout: 600000, args: ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']});
const pg = await b.newPage(); pg.on('console', (m) => { const s = m.text(); if (!/ReadPixels|GPU stall/.test(s)) console.log(s.slice(0, 1500)); }); pg.on('pageerror', (e) => console.log(String(e.stack || e).slice(0, 800)));
await pg.setContent('<style>' + [400, 500, 600, 700, 800].map((w, i) => `@font-face{font-family:Inter;font-weight:${w};src:url(data:font/otf;base64,${fs.readFileSync('public/fonts/Inter-' + ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold'][i] + '.otf').toString('base64')})}`).join('') + '</style><body></body>');
await pg.evaluate((u, sc) => { window.GAME = u; window.SCALE = sc; }, 'data:image/jpeg;base64,' + fs.readFileSync('public/game.jpg').toString('base64'), +opt('scale', 1)); await pg.addScriptTag({path: js}); fs.rmSync(js);
const d = fs.mkdtempSync('/tmp/snap'); let i = 0;
for (const t of ts) { const r = await pg.evaluate((...x) => window.draw(...x), t, W, H, N, 24, opt('only')); console.log(r.info); fs.writeFileSync(`${d}/${String(i++).padStart(3, '0')}.jpg`, Buffer.from(r.img.split(',')[1], 'base64')); }
await b.close();
if (ts.length === 1) fs.copyFileSync(`${d}/000.jpg`, a[0]); else execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${d}/%03d.jpg`, '-vf', `tile=${cols}x${Math.ceil(ts.length / cols)}:padding=6`, '-frames:v', '1', '-q:v', '3', a[0]]);
