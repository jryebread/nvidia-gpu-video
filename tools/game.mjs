// draws public/game.jpg, the picture on the monitor. usage: node tools/game.mjs [width]
import p from 'puppeteer-core'; import {buildSync} from 'esbuild'; import fs from 'fs'; import {execFileSync} from 'child_process';
const W = +(process.argv[2] || 1920), H = Math.round(W * 9 / 16), S = Math.ceil(H / 8), out = process.argv[3] || 'public/game.jpg';
buildSync({entryPoints: ['tools/game.ts'], bundle: true, outfile: 'out/game.js', format: 'iife', logLevel: 'error'});
const b = await p.launch({executablePath: process.env.CHROME || '/tmp/chromium', headless: 'shell', protocolTimeout: 600000, args: ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const pg = await b.newPage(); pg.on('console', (m) => console.log(m.text().slice(0, 900))); await pg.setContent('<body></body>'); await pg.addScriptTag({path: 'out/game.js'}); const d = fs.mkdtempSync('/tmp/game'); let i = 0;
for (let y = 0; y < H; y += S) { const y1 = Math.min(H, y + S), r = await pg.evaluate((...a) => window.game(...a), W, H, y, y1); fs.writeFileSync(`${d}/${i++}.png`, Buffer.from(r.split(',')[1], 'base64')); }
await b.close(); execFileSync('ffmpeg', ['-y', '-v', 'error', ...Array.from({length: i}, (_, k) => ['-i', `${d}/${k}.png`]).flat(), '-filter_complex', `vstack=inputs=${i}`, '-frames:v', '1', '-update', '1', '-q:v', '2', out]);
