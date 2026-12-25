// Renders frames to disk without Remotion, for machines with no graphics card. Resumable: finished
// frames are skipped, and several copies can run at once (each claims a block of frames).
// usage: node tools/render.mjs DIR [--w 1080] [--n 8] [--from 0] [--to 66.5] [--step 1] [--cap 0|1|only]
import p from 'puppeteer-core'; import {build} from 'esbuild'; import fs from 'fs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, dir = a[0], FPS = 24, W = +opt('w', 1080), H = Math.round(W * 16 / 9), N = +opt('n', 8), step = +opt('step', 1), cap = opt('cap', '0'), F0 = Math.round(+opt('from', 0) * FPS), F1 = Math.round(+opt('to', 66.5) * FPS), B = 24 * step;
fs.mkdirSync(`${dir}/lock`, {recursive: true}); const js = `${dir}/lock/b-${process.pid}.js`, ext = cap === 'only' ? 'png' : 'jpg';
await build({entryPoints: ['tools/studio.ts'], bundle: true, outfile: js, format: 'iife', logLevel: 'error'});
const open = async () => { const b = await p.launch({executablePath: process.env.CHROME || '/tmp/chromium', headless: 'shell', protocolTimeout: 900000, args: ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}); const pg = await b.newPage(); pg.on('pageerror', (e) => console.log(String(e.stack || e).slice(0, 600)));
  await pg.setContent('<style>' + [400, 500, 600, 700, 800].map((w, i) => `@font-face{font-family:Inter;font-weight:${w};src:url(data:font/otf;base64,${fs.readFileSync('public/fonts/Inter-' + ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold'][i] + '.otf').toString('base64')})}`).join('') + '</style><body></body>');
  await pg.evaluate((u, c, sc) => { window.GAME = u; window.SCALE = sc; window.NOCAP = c === '0'; }, 'data:image/jpeg;base64,' + fs.readFileSync('public/game.jpg').toString('base64'), cap, +opt('scale', 1)); await pg.addScriptTag({path: js}); return {b, pg}; };
let {b, pg} = await open(), done = 0; const t0 = Date.now();
for (let f = F0; f < F1; f += B) { const fr = []; for (let q = f; q < Math.min(F1, f + B); q += step) if (!fs.existsSync(`${dir}/${String(q).padStart(5, '0')}.${ext}`)) fr.push(q); if (!fr.length) continue; try { fs.mkdirSync(`${dir}/lock/${f}`); } catch { continue; }
  for (const q of fr) { let r; try { r = await pg.evaluate((...x) => window.draw(...x), q / FPS, W, H, N, FPS, cap === 'only' ? 'caption' : undefined); } catch (e) { console.log('retry', q, String(e).slice(0, 200)); await b.close().catch(() => {}); ({b, pg} = await open()); r = await pg.evaluate((...x) => window.draw(...x), q / FPS, W, H, N, FPS, cap === 'only' ? 'caption' : undefined); }
    const o = `${dir}/${String(q).padStart(5, '0')}.${ext}`; fs.writeFileSync(o + '.tmp', Buffer.from(r.img.split(',')[1], 'base64')); fs.renameSync(o + '.tmp', o); done++; if (done % 24 === 0) console.log(`${q} ${((Date.now() - t0) / done / 1000).toFixed(2)}s/frame ${r.info}`); }
  fs.rmdirSync(`${dir}/lock/${f}`); }
await b.close(); fs.rmSync(js, {force: true}); console.log('done', done);
