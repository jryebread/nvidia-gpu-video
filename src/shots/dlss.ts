// DLSS: pixels drawn one by one are too slow, so one is drawn and fifteen are guessed.
import * as THREE from 'three';
import {A} from '../engine/assets';
import {rbox} from '../engine/geo';
import {mat, hash} from '../engine/tex';
import {Streaks} from '../engine/fx';
import {stage, cue, cueEnd, pr, io, out, ss, lerp, spring, keys, c01, path, dist, kick, pulse, inn} from './common';
import type {Def} from './index';
const T = {a: cue('but even thats'), slow: cue('too slow'), games: cue('games'), so: cue('so it cheats'), cheats: cue('cheats'), draws: cue('it draws'), one: cue('one pixel', 2), ai: cue('and AI'), guess: cue('guesses'), next: cue('the next 15'), n15: cue('15'), dlss: cue("that's DLSS"), d2: cue('DLSS'), end: cue('and the top one')};
export const DLSS = T;
const NX = 36, NY = 64, BX = 16, BY = 32; // the 4 x 4 block in close-up starts here
export const guessAt = (i: number, j: number) => T.guess + .02 + (Math.hypot(i, j) / 4.3) * (T.n15 - T.guess + .1);
export const dlssShot: Def = {name: 'dlss', a: T.a - .05, b: T.end - .06, build: (gl) => {
  const S = stage(gl, {fov: 26, near: .1, far: 400, keySize: 6, key: {pos: [-22, 26, 46], power: .9, angle: .7}, env: [{at: [0, 9, -10], size: [14, 3], power: 8}, {at: [-13, 3, 5], size: [2.4, 13], power: 8, color: 0xa8ccff}, {at: [12, 3, 6], size: [2, 12], power: 6.5, color: 0xffb884}, {at: [0, 10, 11], size: [9, 2.5], power: 2.4}], amb: .02});
  const n = NX * NY, g = rbox(.94, .94, .5, .09, 3), geo = new THREE.InstancedBufferGeometry(); geo.index = g.index; for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, g.attributes[k]);
  const cell = new Float32Array(n * 2), col = new Float32Array(n * 3), st = new Float32Array(n * 3); const c = document.createElement('canvas'); c.width = NX; c.height = NY; const cg = c.getContext('2d')!; const sx = .14, sw = .3164; cg.imageSmoothingQuality = 'high'; cg.drawImage(A.img, A.img.width * sx, 0, A.img.width * sw, A.img.height, 0, 0, NX, NY); const px = cg.getImageData(0, 0, NX, NY).data, C = new THREE.Color();
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, q = ((NY - 1 - j) * NX + i) * 4; cell.set([i, j], k * 2); C.setRGB(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255, THREE.SRGBColorSpace); const m = Math.max(C.r, C.g, C.b); col.set([C.r * 1.25, C.g * 1.25, C.b * 1.25], k * 3); }
  geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2)); geo.setAttribute('tint', new THREE.InstancedBufferAttribute(col, 3)); const sa = new THREE.InstancedBufferAttribute(st, 3); geo.setAttribute('st', sa); geo.instanceCount = n;
  const u = {uImg: {value: A.game}, uSharp: {value: 0}, uT: {value: 0}, uPic: {value: .52}, uG2: {value: 0}};
  const m = mat.std({color: 0x2b303b, roughness: .2, metalness: .1}); m.userData.moves = true; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    // st: x lit 0..1, y noise 0..1, z flip angle
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 cell; attribute vec3 tint, st; varying vec2 vL, vCell; varying vec3 vT, vS; varying float vF;\nuniform float uG2; mat2 rr(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; objectNormal.yz = rr(st.z) * objectNormal.yz; vF = step(.9, normal.z);').replace('#include <begin_vertex>', `vec3 transformed = position; transformed.yz = rr(st.z) * transformed.yz; vL = position.xy / .94 + .5; vCell = cell; vT = tint; vS = st; transformed.xy *= 1. + .075 * uG2; transformed.xy += cell - vec2(${NX / 2 - .5}, ${NY / 2 - .5}); transformed.z += sin(st.z) * .5;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL, vCell; varying vec3 vT, vS; varying float vF; uniform sampler2D uImg; uniform float uSharp, uT, uPic; float hz(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }')
      .replace('#include <emissivemap_fragment>', `{ vec2 uv = (vCell + vL) / vec2(${NX}., ${NY}.); vec2 tg = fwidth(uv) * vec2(textureSize(uImg, 0)) * vec2(${sw}, 1.); vec3 hi = textureLod(uImg, vec2(${sx} + uv.x * ${sw}, uv.y), max(0., log2(max(tg.x, tg.y)))).rgb * 1.25; float sh = smoothstep(0., 1., uSharp * 2.2 - length((uv - vec2(.5, .52)) * vec2(.56, 1.)) * 1.7);
        vec3 pic = mix(vT, hi, sh); vec2 q = floor(vL * 5.); float nz = hz(q + vCell * 7. + floor(uT * 20.)); vec3 guess = mix(vec3(.04, .32, .16), vec3(.16, 1.15, .5), nz) * step(.35, nz) * .5;
        guess = mix(guess * 1.3, vT * (.1 + 1.5 * nz), .55); vec3 e = mix(pic * vS.x, guess, vS.y); float edge = smoothstep(.5, .43, max(abs(vL.x - .5), abs(vL.y - .5))); totalEmissiveRadiance = e * uPic * mix(mix(.25, .9, sh), 1., edge) * mix(mix(.12, .92, sh), 1., vF); }`); };
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; S.scene.add(o); const L = new THREE.PointLight(0xffffff, 0, 0, 1.6); S.scene.add(L); const wires = new Streaks(45); S.scene.add(wires.o);
  const hc = [BX, BY + 3], hx = hc[0] - NX / 2 + .5, hy = hc[1] - NY / 2 + .5, hk = hc[1] * NX + hc[0]; const hcol = new THREE.Color(col[hk * 3], col[hk * 3 + 1], col[hk * 3 + 2]); L.color.copy(hcol).multiplyScalar(1.6); const cx = BX - NX / 2 + 2, cy = BY - NY / 2 + 2; // block centre
  const slowN = (t: number) => Math.floor(Math.max(0, (t - T.a + .1)) * 150);
  return {...S, shutter: .42, update: (t) => {
    const clear = pr(t, T.so - .02, .4), boom = T.dlss - .05; u.uT.value = t; u.uSharp.value = pr(t, T.d2 + .1, .75, (x) => x); u.uG2.value = pr(t, T.d2 + .1, .7);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, order = (NY - 1 - j) * NX + i; let lit = 0, nz = 0, fl = 0; const h = hash(k, 2);
      if (t < T.so + .5) { const s = slowN(t); lit = order < s ? 1 : 0; if (order === s - 1 || order === s - 2) lit = 1.9; const d = clear - h * .5; lit *= 1 - ss(d * 2); fl = Math.PI * 2 * ss(d * 2) * (lit > 0 || order < s ? 1 : 0); }
      const bi = i - BX, bj = BY + 3 - j, inB = bi >= 0 && bi < 4 && bj >= 0 && bj < 4;
      if (t >= T.so + .4 && inB) { if (bi === 0 && bj === 0) { const s = pr(t, T.one - .02, .12); lit = s * (1 + .9 * pulse(t, T.one, .05, .25)); fl = Math.PI * 2 * pr(t, T.one - .16, .3, (x) => out(x, 2)); } else { const g0 = guessAt(bi, bj), wake = pr(t, T.ai + .05 + Math.hypot(bi, bj) * .06, .2); nz = wake * (1 - pr(t, g0, .14)); lit = pr(t, g0, .14) * (1 + .6 * pulse(t, g0 + .08, .04, .2)); fl = Math.PI * 2 * pr(t, g0 - .1, .32, (x) => out(x, 2)); } }
      if (!inB && t >= boom) { const cxj = (Math.floor(i / 4) - BX / 4) * 4, cyj = (Math.floor(j / 4) - BY / 4) * 4, r = Math.hypot(cxj, cyj), li = i % 4, lj = 3 - (j % 4), g0 = boom + r * .019 + (li === 0 && lj === 0 ? 0 : .16 + Math.hypot(li, lj) * .035); lit = pr(t, g0, .1) * (1 + .4 * pulse(t, g0 + .06, .03, .15)); nz = li === 0 && lj === 0 ? 0 : pr(t, boom + r * .019 + .04, .06) * (1 - pr(t, g0, .1)); fl = Math.PI * 2 * pr(t, g0 - .1, .32, (x) => out(x, 2)); }
      if (t > T.cheats - .2 && t < T.draws + .5 && !(inB && t > T.one - .2)) { const w0 = T.cheats - .16 + Math.hypot(i - BX - 1.5, bj - 1.5) * .016, a = pr(t, w0, .42, (x) => io(x, 2)); fl += Math.PI * 2 * a; nz = Math.max(nz, .5 * Math.sin(Math.PI * a)); }
      st[k * 3] = lit; st[k * 3 + 1] = nz; st[k * 3 + 2] = fl; }
    sa.needsUpdate = true; const p1 = pr(t, T.one, .12) * (1 - pr(t, T.dlss, .4)); L.position.set(hx, hy, 1.1); L.intensity = 2.2 * p1;
    wires.set((i) => { const tgt = 1 + (i % 15), bi = tgt % 4, bj = Math.floor(tgt / 4), g0 = guessAt(bi, bj), a = T.ai + .02 + (i / 45) * .3; const p = ((t * 1.9 + hash(i)) % 1 + 1) % 1; if (t < a || t > g0 + .1) return null; const x = hx + bi, y = hy - bj, arc = (s: number): [number, number, number] => [lerp(hx, x, s), lerp(hy, y, s), .34 + Math.sin(s * Math.PI) * (.35 + .12 * Math.hypot(bi, bj))]; const s0 = Math.max(0, p * 1.25 - .25), s1 = Math.min(1, p * 1.25); return {a: arc(s0), b: arc(s1), w: .035, c: [.7, 2.4, .35], o: .9 * ss((t - a) / .15)}; });
    const q = path(t, [[T.a - .1, [-9, 27, 44, -1, 26, 0]], [T.games, [4, 22, 66, 0, 20.5, 0]], [T.so + .1, [5, 10, 46, cx, cy + 7, 0]], [T.draws, [cx + 3.4, cy + 3.6, 23.5, cx, cy, 0]], [T.guess, [cx - .8, cy + 2, 22, cx, cy - .1, 0]], [T.n15 + .3, [cx - 3.8, cy - .3, 22.5, cx, cy, 0]], [T.dlss - .05, [cx - 3.4, cy + .6, 24, cx, cy, 0]], [T.d2 + .75, [-2, 4, 104, 0, 1.4, 0]], [T.end, [1.5, 3, 118, 0, 1.4, 0]]]); S.look(q, q.slice(3));
    return {focus: keys(t, [[T.games, dist(S.camera, 0, lerp(28, 22, c01((t - T.a) / 2.2)), 0)], [T.so + .3, dist(S.camera, cx, cy, .2)]]) as number, aperture: lerp(.4, .12, pr(t, T.so, .6)), exposure: 1.05, aoRadius: .5, bloom: .2, bloomThreshold: 1.1, shiftY: .06};
  }};
}};
