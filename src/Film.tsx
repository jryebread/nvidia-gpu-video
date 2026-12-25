// The whole film on one canvas: the shot for this frame, rendered by the Lens, then the captions.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Shot} from './engine/lens';
import {Lens} from './engine/lens';
import {loadAssets} from './engine/assets';
import {drawCaption} from './captions';
import {shotAt} from './shots';
export type FilmProps = {samples: number; captions: boolean; audio: boolean}; // samples: renders averaged per frame (8 is good, 24 is clean)
const fonts = async () => { await Promise.all(([['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800]] as const).map(async ([n, weight]) => { const f = new FontFace('Inter', `url(${staticFile(`fonts/Inter-${n}.otf`)})`, {weight: String(weight)}); document.fonts.add(await f.load()); })); };
let ready: Promise<unknown> | null = null;
export const Film: React.FC<FilmProps> = ({samples, captions, audio}) => {
  const fr = useCurrentFrame(), {fps, width: W, height: H} = useVideoConfig(), cv = useRef<HTMLCanvasElement>(null), cap = useRef<HTMLCanvasElement>(null), eng = useRef<{lens: Lens; shots: Map<string, Shot>} | null>(null);
  const [ok, setOk] = useState(false), [load] = useState(() => delayRender('fonts and picture'));
  useLayoutEffect(() => { ready ??= Promise.all([fonts(), loadAssets(staticFile('game.jpg'))]); ready.then(() => { setOk(true); continueRender(load); }); }, [load]);
  useLayoutEffect(() => { if (!ok || !cv.current) return; const h = delayRender(`frame ${fr}`, {timeoutInMilliseconds: 600000}); eng.current ??= {lens: new Lens(cv.current, W, H), shots: new Map()}; const {lens, shots} = eng.current, d = shotAt(fr / fps);
    if (!shots.has(d.name)) { shots.clear(); shots.set(d.name, d.build(lens.gl)); } const s = shots.get(d.name)!; lens.render({...s, update: (f) => s.update(f / fps)}, fr, samples, fr); lens.gl.getContext().finish();
    const g = cap.current!.getContext('2d')!; g.clearRect(0, 0, W, H); if (captions) drawCaption(g, fr / fps, W, H); continueRender(h); }, [ok, fr, fps, W, H, samples, captions]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={cv} width={W} height={H} style={{position: 'absolute', width: '100%', height: '100%'}} /><canvas ref={cap} width={W} height={H} style={{position: 'absolute', width: '100%', height: '100%'}} />{audio ? <Audio src={staticFile('mix.m4a')} /> : null}</AbsoluteFill>;
};
