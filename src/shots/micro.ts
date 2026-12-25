// Inside the chip: one core, the wall of pixels, and the core copied 21,760 times.
import * as THREE from 'three';
import {A} from '../engine/assets';
import {core, bake, KEYPOS} from '../models/core';
import {panel} from '../models/screen';
import {rbox, box, at, mesh, merge, Many} from '../engine/geo';
import {mat, hash, glow} from '../engine/tex';
import {Puffs, word} from '../engine/fx';
import {stage, ENV, cue, cueEnd, pr, io, out, ss, lerp, spring, keys, c01, path, dist, drop, kick, pulse, inn, wob, V} from './common';
import type {Def} from './index';
const T = {start: cue('Start with'), tiny: cue('tiny calculator'), calc: cue('calculator'), works: cue('it works out'), color: cue('color of one pixel'), px: cueEnd('the color of one pixel') - .22, core: cue('a core'), but: cue('but your screen'), eight: cue('8 million', 1), change: cue('they change'), sixty: cue('60 times'), copy: cue('so you copy'), n: cue('20,000 times'), end: cueEnd('20,000 times'), chip: cue('that\'s the GPU chip')};
export const MICRO = T;
export const presses = (t0: number, t1: number, n: number, seed = 0) => Array.from({length: n}, (_, i) => ({t: lerp(t0, t1, i / Math.max(1, n - 1)) + (hash(i, seed) - .5) * .02, k: Math.floor(hash(i, seed + 3) * 12)}));
export const KEYS1 = [...presses(T.calc - .1, T.works - .1, 5, 1), ...presses(T.works + .02, T.px - .1, 13, 2)];
const pressAt = (ps: {t: number; k: number}[], t: number) => (i: number) => ps.reduce((m, p) => p.k === i ? Math.max(m, ss((t - p.t) / .045) * (1 - ss((t - p.t - .07) / .1))) : m, 0);
const RGB: [number, number, number] = [255, 122, 26];

export const coreShot: Def = {name: 'core', a: cue('but how do you build') + 1.47, b: T.but - .06, build: (gl) => {
  const S = stage(gl, {fov: 26, near: .02, far: 60, floor: -.0, floorR: .28, floorC: 0x090b0e, env: ENV.chip, keySize: .35, key: {pos: [1.6, 3.4, -1.3], power: 6.5, angle: .42, target: [0, .1, 0]}});
  const c = core(); S.scene.add(c.root);
  // the pixel it is working on: one glass tile with three stripes
  const tile = new THREE.Group(), p = panel(.52, .52, 1, 1, null); p.u.uC.value.set(0, 0); p.u.uHeroP.value = 0; p.o.position.z = .031; tile.add(p.o, mesh(rbox(.57, .57, .06, .02, 3), mat.std({color: 0x0b0c10, roughness: .22, metalness: .4}))); tile.position.set(0, .74, -.52); S.scene.add(tile);
  const lamp = new THREE.PointLight(0xff7a1a, 0, 0, 2); lamp.position.set(0, .74, -.3); S.scene.add(lamp);
  const beams = [-1, 0, 1].map((i) => { const m = new THREE.MeshBasicMaterial({color: [0xff3018, 0x35ff40, 0x3060ff][i + 1], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0}); const o = new THREE.Mesh(box(.012, .012, 1), m); S.scene.add(o); return {o, m, i}; });
  const dust = new Puffs(40, true); S.scene.add(dust.o);
  return {...S, shutter: .45, update: (t) => {
    const land = drop(t, T.start - .1, .24), y = (1 - land) * .55, hit = T.start + .14; c.root.position.y = y + .012 * kick(t, hit, 5, 9); c.root.rotation.set((1 - land) * .35, (1 - land) * -.5, 0);
    c.press(pressAt(KEYS1, t));
    const roll = (i: number) => { const lock = lerp(T.color - .1, T.px - .02, (i + 1) / 3); return t > lock ? RGB[i] : t < T.works ? 0 : Math.floor(hash(Math.floor(t * 24) + i * 7, 4) * 256); };
    const n = KEYS1.filter((k) => k.t < t && k.t < T.works).length; if (t < T.works - .02) c.show([['73914'.slice(0, Math.max(1, n)) || '0', '#a8ff7c']], 0, 'READY'); else c.show([[String(roll(0)), '#ff5b48'], [String(roll(1)), '#6dff62'], [String(roll(2)), '#6b9bff']], pr(t, T.works, T.px - T.works, (x) => x), 'RED   GREEN   BLUE');
    const lit = [0, 1, 2].map((i) => { const lock = lerp(T.color - .1, T.px - .02, (i + 1) / 3); return pr(t, lock, .1) * RGB[i] / 255 + (t > T.works && t < lock ? .12 * hash(Math.floor(t * 24) + i * 3, 8) : 0); }); const full = pr(t, T.px, .12);
    p.u.uHero.value.setRGB(...(lit.map((v) => v ** 1.3) as [number, number, number])); p.u.uHeroP.value = 1.1 + .5 * full + .8 * pulse(t, T.px, .06, .22); lamp.intensity = .55 * full + .7 * pulse(t, T.px, .06, .25);
    const inA = pr(t, T.works - .28, .4, (x) => out(x, 3)); tile.position.y = lerp(1.7, .76, inA) + .008 * Math.sin(t * 2.4); tile.rotation.set(-.1, .06 * Math.sin(t * 1.1), 0);
    beams.forEach(({o, m, i}) => { const lock = lerp(T.color - .1, T.px - .02, (i + 2) / 3), a = V(i * .25, .115, -.238), b = V(i * .17, tile.position.y - .02, -.47); o.position.copy(a).add(b).multiplyScalar(.5); o.lookAt(b); o.scale.z = a.distanceTo(b); m.opacity = t > T.works ? (t < lock ? .16 + .25 * hash(Math.floor(t * 24), i) : 1.4 * Math.exp(-(t - lock) * 5)) : 0; });
    dust.set((i) => { const d = t - hit; if (d < 0 || d > .7) return null; const a = hash(i) * 6.28, r = .5 + out(d / .7, 2) * (.3 + .5 * hash(i, 1)); return [Math.cos(a) * r, .03 + .1 * hash(i, 2) * d, Math.sin(a) * r, .1 + d * .16, .3, .36, .45, .10 * (1 - d / .7)]; });
    const q = path(t, [[T.start - .3, [1.5, 1.35, 3.0, 0, .16, 0]], [T.calc, [.95, 1.5, 2.5, 0, .1, .0]], [T.works + .3, [.3, 1.62, 3.9, 0, .4, -.2]], [T.px, [-.45, 1.5, 4.05, 0, .42, -.2]], [T.but, [-.7, 1.5, 4.25, 0, .41, -.2]]]);
    S.look(q, q.slice(3)); const f = keys(t, [[T.works - .1, 0], [T.works + .5, 1]]) as number;
    return {focus: lerp(dist(S.camera, 0, .1, .1), dist(S.camera, 0, .4, -.3), f), aperture: lerp(.03, .022, f), exposure: 1.05, aoRadius: .12, bloom: .22, bloomThreshold: 1.05, shiftY: .07};
  }};
}};

export const wallShot: Def = {name: 'wall', a: T.but - .06, b: T.copy - .06, build: (gl) => {
  const S = stage(gl, {fov: 42, near: .02, far: 400, floor: 0, floorR: .16, floorE: .1, floorC: 0x050608, keySize: .3, key: {pos: [1.2, 2.6, 2.2], power: 3.5, angle: .4, target: [0, 0, 0]}, env: ENV.chip, amb: .015});
  const c = core(); S.scene.add(c.root); const W = 30, H = 53.4, p = panel(W, H, 40, 71, A.game); p.o.position.set(0, H / 2 + .3, -58); p.u.uC.value.set(20, 0); p.u.uHeroP.value = 0; S.scene.add(p.o);
  // a portrait crop of the picture
  const im = p.u.map.value!.clone(); im.repeat.set(.316, 1); im.offset.set(.18, 0); im.needsUpdate = true; p.o.geometry.attributes.uv.needsUpdate = true; (p.o.material as THREE.ShaderMaterial).fragmentShader = (p.o.material as THREE.ShaderMaterial).fragmentShader.replace('textureLod(map, w > .6 ? vUv : (c + .5) / uG, max(0., log2(max(tg.x, tg.y)) - .3))', 'textureLod(map, ((c + .5) / uG) * vec2(.316, 1.) + vec2(.18, 0.), 2.5)').replace('float hero = step(dist, .5);', 'float hero = 0.;').replace('gInfo = vec4(.5, .5, 0., 1.); gl_FragColor = vec4(o, 1.);', 'float row = fract(uT * 7.5); float yy = 1. - vUv.y; float bar = exp(-pow((yy - row) * 26., 2.)); o *= 1. + uFlick * (bar * 2.2 - .25); gInfo = vec4(.5, .5, 0., 1.); gl_FragColor = vec4(o, 1.);').replace('on *= 1. - uFlick * step(.5, hh(c + floor(uT * 60.)));', '');
  const gl2 = new THREE.PointLight(0xff9a70, 0, 0, 1.4); gl2.position.set(0, 10, -14); S.scene.add(gl2); const KS = presses(T.but, T.copy, 60, 5);
  return {...S, shutter: .45, update: (t) => {
    const on = pr(t, T.eight - .15, 1.25, (x) => out(x, 2)), flick = pr(t, T.sixty - .1, .2); p.u.uR.value = on * 84; p.u.uP.value = 3.4; p.u.uFlick.value = flick; p.u.uT.value = t - T.sixty; gl2.intensity = on * 12;
    c.press(pressAt(KS, t)); c.show([[t < T.change ? '1' : String(Math.floor(hash(Math.floor(t * 24), 3) * 90000 + 10000)), '#a8ff7c']], hash(Math.floor(t * 24), 1), 'PIXEL'); c.root.rotation.y = .03 * Math.sin(t * 40) * flick; c.root.position.y = .012 * Math.abs(Math.sin(t * 31)) * flick;
    const q = path(t, [[T.but - .06, [.5, 1.25, 2.6, 0, .25, -.3]], [T.eight, [.45, .9, 3.0, 0, .85, -1.6]], [T.change, [.2, .6, 5.2, 0, 4.6, -12]], [T.copy, [-.3, .62, 6.4, 0, 5.6, -12]]]); S.look(q, q.slice(3));
    const f = dist(S.camera, 0, .1, .2); return {focus: f, aperture: .009, exposure: 1.0, aoRadius: .15, bloom: .22, bloomThreshold: 1.05, shiftY: .03};
  }};
}};

// cells in the order they are copied: each doubling adds a ring
const NX = 128, NZ = 170, cells: {x: number; z: number; r: number; t: number}[] = [];
for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = i - 63, z = j - 84, r = Math.max(Math.abs(x) / 64, Math.abs(z) / 85); cells.push({x, z, r, t: 0}); }
cells.sort((a, b) => a.r - b.r || hash(a.x, a.z) - hash(b.x, b.z));
const N = cells.length, D = Math.log2(N), T0 = T.copy + .18, T1 = T.end + .1;
cells.forEach((c, i) => { const k = Math.log2(i + 1), step = Math.floor(k), f = k - step; c.t = i ? T0 + (T1 - T0) * ((step + f * .75) / D) : -9; });
export const DOUBLINGS = Array.from({length: 15}, (_, i) => T0 + (T1 - T0) * i / D);
export const copyShot: Def = {name: 'copy', a: T.copy - .06, b: T.chip - .1, build: (gl) => {
  const S = stage(gl, {fov: 28, near: .1, far: 900, floor: -.02, floorR: .3, keySize: .5, key: {pos: [3, 9, -5], power: 2.2, angle: .55, target: [0, 0, 0]}, amb: .02, env: [{at: [0, 9, -13], size: [16, 3], power: 5}, {at: [-14, 5, 1], size: [3, 14], power: 4, color: 0x9cc4ff}, {at: [13, 6, 3], size: [2.4, 12], power: 3, color: 0xffbf85}]});
  const c = core(); c.show([['21760', '#a8ff7c']], 1, 'CORES'); const top = bake(gl, c.root, S.scene.environment!); S.scene.add(c.root);
  // full copies near the lens, simple ones with the same baked face further out
  const near = cells.slice(0, 240), geos: {g: THREE.BufferGeometry; m: THREE.Material}[] = []; c.root.updateMatrixWorld(true); c.root.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; if ((o as THREE.InstancedMesh).isInstancedMesh) { const im = o as THREE.InstancedMesh, gs = Array.from({length: im.count}, (_, i) => { const M = new THREE.Matrix4(); im.getMatrixAt(i, M); return im.geometry.clone().applyMatrix4(M); }); geos.push({g: merge(gs), m: q.material as THREE.Material}); } else geos.push({g: q.geometry.clone().applyMatrix4(q.matrixWorld), m: q.material as THREE.Material}); });
  S.scene.remove(c.root); const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>(); geos.forEach((q) => byMat.set(q.m, [...(byMat.get(q.m) ?? []), q.g])); const NEAR = [...byMat].map(([m, gs]) => new Many(gs.length > 1 ? merge(gs) : gs[0], m, near.map((q) => ({x: q.x, y: 0, z: q.z})))); NEAR.forEach((m) => S.scene.add(m.m));
  const side = new THREE.MeshBasicMaterial({color: 0x0c0906}), tm = new THREE.MeshBasicMaterial({map: top, color: new THREE.Color(1.35, 1.75, 1.25)}); const bx = at(box(.94, .11, .94), 0, .055, 0), uv = bx.attributes.uv, nr = bx.attributes.normal; for (let i = 0; i < uv.count; i++) if (nr.getY(i) > .5) uv.setXY(i, .5 + bx.attributes.position.getX(i), .5 - bx.attributes.position.getZ(i));
  const far = new Many(bx, [side, side, tm, side, side, side], cells.map((q) => ({x: q.x, y: 0, z: q.z})), false, false); S.scene.add(far.m); const farC = cells;
  const grow = (t: number, a: number) => { const x = (t - a) / .17; return x <= 0 ? 0 : x >= 1.8 ? 1 : 1 - Math.exp(-5 * x) * Math.cos(5.5 * x); };
  return {...S, shutter: .4, update: (t) => {
    const f = (q: {x: number; z: number; t: number}) => { const s = grow(t, q.t); if (s <= 0) return null; const pull = 1 - Math.min(1, s), l = Math.max(1, Math.hypot(q.x, q.z)); return {x: q.x - q.x / l * pull * Math.min(3, l * .5), y: pull * Math.min(1.4, .3 + l * .06), z: q.z - q.z / l * pull * Math.min(3, l * .5), s: Math.max(.01, s)}; };
    const kk = c01((t - T0) / (T1 - T0)), hh = 2.7 * 112 ** ss(kk * .97 + .03), det = hh < 48; NEAR.forEach((m) => { m.m.visible = det; if (det) m.pose((_, i) => f(near[i])); }); far.pose((_, i) => det && i < 240 ? null : f(farC[i])); if (det) c.show([[String(Math.max(1, Math.min(N, cells.findIndex((q) => q.t > t) < 0 ? N : 2 ** Math.floor(Math.log2(Math.max(1, cells.findIndex((q) => q.t > t))))))), '#a8ff7c']], c01((t - T0) / (T1 - T0)), 'CORES'); far.m.count = Math.max(1, farC.findIndex((q) => q.t > t) < 0 ? farC.length : farC.findIndex((q) => q.t > t));
    const k = c01((t - T0) / (T1 - T0)), h = 2.7 * (112) ** ss(k * .97 + .03) ; const yaw = .5 - k * .5, el = lerp(.75, 1.17, ss(k)); S.look([Math.sin(yaw) * Math.cos(el) * h, Math.sin(el) * h, Math.cos(yaw) * Math.cos(el) * h], [0, 0, 0]);
    S.key!.position.set(3 * h / 9, h, -5 * h / 9); S.key!.shadow.camera.near = h * .3; S.key!.shadow.camera.far = h * 2.4; S.key!.intensity = 2.2 * h * h * 1.1; S.key!.shadow.camera.updateProjectionMatrix();
    return {focus: h, aperture: .018 * h * (1 - k * .8), exposure: 1.05, aoRadius: .2, ao: 1 - k, ssr: 1 - k, bloom: .12, bloomThreshold: 1.2, shiftY: .06};
  }};
}};
