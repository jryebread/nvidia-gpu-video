// dev harness: window.go(name) builds a shot once; window.shot(name, t, W, H, N) draws it
import {Lens} from '../src/engine/lens';
import {SHOTS, shotAt} from '../src/shots';
import {drawCaption} from '../src/captions';
let lens: Lens | null = null, cv: HTMLCanvasElement; const built = new Map<string, any>(); (window as any).built = built;
(window as any).draw = async (t: number, W: number, H: number, N: number, fps = 24, only?: string) => {
  await document.fonts.ready; await Promise.all(['400', '500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 40px Inter`)));
  if (only === 'caption') { const o = document.createElement('canvas'); o.width = W; o.height = H; drawCaption(o.getContext('2d')!, t, W, H); return {img: o.toDataURL('image/png'), info: 'caption'}; }
  if (!lens || lens.W !== W || lens.H !== H) { built.clear(); lens?.gl.dispose(); cv?.remove(); cv = document.createElement('canvas'); document.body.append(cv); lens = new Lens(cv, W, H, (window as any).SCALE ?? 1); }
  const {loadAssets} = await import('../src/engine/assets'); await loadAssets((window as any).GAME);
  const s = only ? SHOTS.find((x) => x.name === only)! : shotAt(t), t0 = performance.now(); if (!built.has(s.name)) { if (built.size > 1) { built.clear(); } built.set(s.name, s.build(lens.gl)); }
  const t1 = performance.now(), sh = built.get(s.name), fr = Math.round(t * fps);
  lens.render({...sh, update: (f: number) => sh.update(f / fps)}, t * fps, N, fr); const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d')!; g.drawImage(cv, 0, 0); if (!(window as any).NOCAP) drawCaption(g, t, W, H); const img = o.toDataURL('image/jpeg', .98);
  return {img, info: `${s.name} ${t.toFixed(2)} build ${(t1 - t0) | 0} draw ${(performance.now() - t1) | 0}ms tris ${(lens.gl.info.render.triangles / 1e6 / N).toFixed(2)}M calls ${lens.gl.info.render.calls}`, reset: lens.gl.info.reset()};
};
