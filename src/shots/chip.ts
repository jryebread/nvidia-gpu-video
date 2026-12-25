// The chip on its package, the wait for data, the brushes round one bucket, and the memory.
import * as THREE from 'three';
import {board, flows, MEM} from '../models/board';
import {brushGeo, hairMat, bucket} from '../models/props';
import {Many, mesh, merge} from '../engine/geo';
import {mat, hash, rng} from '../engine/tex';
import {Puffs, Streaks, spark} from '../engine/fx';
import {stage, ENV, cue, cueEnd, pr, io, out, ss, lerp, spring, keys, c01, path, dist, drop, kick, pulse, V} from './common';
import type {Def} from './index';
const T = {chip: cue("that's the GPU chip"), gpu: cue('GPU chip'), wait: cue('but now theyre all'), data: cue('data'), like: cue("it's like"), paint: cue('painters'), share: cue('sharing one'), bucket: cue('bucket'), sur: cue('so you surround'), mem: cue('memory'), give: cue('and give every'), own: cue('own supply'), vram: cue("that's the VRAM"), v2: cue('VRAM')};
export const CHIP = T;
export const LAND = T.gpu + .02;
export const chipShot: Def = {name: 'chip', a: T.chip - .1, b: T.wait - .07, build: (gl) => {
  const S = stage(gl, {fov: 24, near: .1, far: 200, floor: 0, floorR: .2, floorE: .06, floorC: 0x050608, keySize: 1, key: {pos: [5, 13, -6], power: 5, angle: .4}, env: ENV.chip});
  const b = board(), P = b.pack; S.scene.add(P); const d = b.die; P.remove(d.o); S.scene.add(d.o); const dust = new Puffs(50, true); S.scene.add(dust.o);
  return {...S, shutter: .45, update: (t) => {
    const a = pr(t, T.chip - .02, LAND - T.chip + .02, (x) => x * x), flip = pr(t, T.chip - .06, LAND - T.chip - .02, (x) => io(x, 2)), sq = kick(t, LAND, 7, 12);
    d.o.position.set(0, lerp(3.4, .25, a) , 0); d.o.rotation.set(lerp(-Math.PI * 1, 0, flip), 0, 0); P.position.y = -.02 * Math.max(0, sq); d.o.position.y -= t > LAND ? .02 * Math.max(0, sq) : 0;
    d.u.uTime.value = t; d.u.uIdle.value = .32 + .5 * pulse(t, LAND, .04, .35); d.u.uPow.value = 1.1;
    dust.set((i) => { const q = t - LAND; if (q < 0 || q > .8) return null; const an = hash(i) * 6.28, r = 1.6 + out(q / .8, 2) * (1 + 1.6 * hash(i, 1)); return [Math.cos(an) * r * .9, .25 + .2 * hash(i, 2) * q, Math.sin(an) * r * 1.1, .25 + .5 * q, .3, .4, .5, .10 * (1 - q / .8)]; });
    const q = path(t, [[T.chip - .1, [.6, 9.5, 11, 0, .9, 0]], [LAND, [2.6, 7.6, 12.8, 0, .35, 0]], [T.wait, [5.6, 5.8, 12.6, 0, .1, 0]]]); S.look(q, q.slice(3)); const sh = .02 * kick(t, LAND, 13, 10); S.camera.position.y += sh;
    return {focus: dist(S.camera, 0, .25, .6), aperture: .11, exposure: 1.05, aoRadius: .35, bloom: .2, bloomThreshold: 1.05, shiftY: .07};
  }};
}};
export const waitShot: Def = {name: 'wait', a: T.wait - .07, b: T.like - .05, build: (gl) => {
  const S = stage(gl, {fov: 24, near: .1, far: 200, keySize: 1, key: {pos: [6, 14, -7], power: 4.2, angle: .6}, env: ENV.dusk});
  const b = board(), f = flows(); S.scene.add(b.root, f.o); b.mem.forEach((m) => { m.m.visible = false; }); Object.values(b.vrm).flat().forEach((m) => { m.m.visible = false; }); f.u.uPow.value = 2.4;
  return {...S, shutter: .45, update: (t) => {
    b.die.u.uTime.value = t * .35; b.die.u.uIdle.value = .10 + .16 * (.5 + .5 * Math.sin((t - T.wait) * 7.5)); f.u.uTime.value = 0; const u = b.die.u.uFill.value; u.set(0, 0, 0, 0);
    const q = path(t, [[T.wait - .1, [-3.4, 3.2, 7.4, .1, 0, .5]], [T.like, [-1.7, 2.5, 6.2, .1, .1, .2]]]); S.look(q, q.slice(3));
    return {focus: dist(S.camera, 0, .25, 1), aperture: .09, exposure: 1, aoRadius: .3, bloom: .2, bloomThreshold: 1, shiftY: .06};
  }};
}};
const BN = 2600;
export const brushShot: Def = {name: 'brush', a: T.like - .05, b: T.sur - .06, build: (gl) => {
  const S = stage(gl, {fov: 30, near: .5, far: 500, floor: 0, floorR: .45, floorC: 0x15171c, keySize: 9, key: {pos: [26, 62, -34], power: 7, angle: .55, color: 0xfff0dc}, env: [{at: [0, 9, -12], size: [18, 5], power: 7}, {at: [-13, 6, 3], size: [4, 14], power: 5, color: 0xa8ccff}, {at: [12, 6, 6], size: [3, 10], power: 4, color: 0xffc48c}, {at: [0, 14, 5], size: [8, 5], power: 2.6}], amb: .05});
  const B = bucket(); S.scene.add(B.g); const r = rng(12), items: {x: number; y: number; z: number; r: number; a: number; s: number}[] = [];
  for (let i = 0; items.length < BN; i++) { const R = 6.3 + Math.sqrt(items.length) * .98 + r() * .5, a = i * 2.39996 + r() * .05; items.push({x: Math.cos(a) * R, y: 0, z: Math.sin(a) * R, r: R, a, s: .92 + r() * .16}); }
  const wood = [0x8e1f1a, 0xb87a34, 0x1c3a5e, 0x23573a, 0xc9b28a, 0x2a2a2e].map((c) => new THREE.Color(c)); const lod = [items.filter((q) => q.r < 17), items.filter((q) => q.r >= 17)], dry = new THREE.Color(0xd8c39a);
  const sets = lod.map((it, k) => { const g = brushGeo(k ? 7 : 22); return {it, h: new Many(g.handle, mat.std({color: 0xffffff, roughness: .22, metalness: 0}), it, true).color((i) => wood[Math.floor(hash(i, k + 2) * 6)]), f: new Many(g.ferrule, mat.steel({color: 0xd6b26a, roughness: .5}), it, k === 0), b: new Many(g.hair, hairMat(), it, k === 0).color((i) => dry.clone().multiplyScalar(.7 + .4 * hash(i, 6)))}; });
  sets.forEach((s) => S.scene.add(s.h.m, s.f.m, s.b.m));
  const g1 = brushGeo(32), hero = new THREE.Group(), hm = hairMat({color: 0xd8c39a}); hero.add(mesh(g1.handle, mat.std({color: 0xa5231c, roughness: .18})), mesh(g1.ferrule, mat.steel({color: 0xe0bb70, roughness: .22})), mesh(g1.hair, hm)); S.scene.add(hero);
  const dp = new Many(new THREE.SphereGeometry(.09, 12, 10), B.pm, Array.from({length: 26}, () => ({x: 0, y: 0, z: 0}))); S.scene.add(dp.m); const dip = T.share - .02;
  return {...S, shutter: .4, update: (t) => {
    B.ripple(t, .25 + 1.6 * pulse(t, dip, .06, .5));
    const f = (q: typeof items[0], i: number) => { const w = 2.6 + hash(i, 4) * 1.6, ph = hash(i, 5), hop = Math.abs(Math.sin((t * w + ph) * Math.PI)) ** 1.4 * (.18 + .5 * hash(i, 8)) * (q.r < 40 ? 1 : .8), lean = .16 + .05 * Math.sin(t * 5 + ph * 9); return {x: q.x, y: hop, z: q.z, rx: -Math.sin(q.a) * lean, rz: Math.cos(q.a) * lean, s: q.s}; };
    sets.forEach((s) => [s.h, s.f, s.b].forEach((m) => m.pose((_, i) => f(s.it[i], i + (s === sets[0] ? 0 : 999)))));
    // one brush gets its turn: over the rim, into the paint, and out blue
    const go = pr(t, T.like + .05, dip - T.like - .05, (x) => io(x, 2.2)), up = pr(t, dip + .28, .75, (x) => io(x, 2)); hero.position.set(lerp(9, .4, go), lerp(15, 11.6, go) + Math.sin(go * Math.PI) * 3 + up * 3.4, lerp(5, .3, go)); hero.rotation.set(Math.PI - .12 - up * .2, 0, lerp(.7, -.14, go) + up * .3); hm.color.set(0xd8c39a).lerp(new THREE.Color(0x05a5dc), ss((t - dip) / .14)); hm.roughness = lerp(.8, .22, ss((t - dip) / .14));
    dp.pose((_, i) => { const a0 = dip + .5 + hash(i) * .8, d = t - a0; if (d < 0) return null; const y = hero.position.y - 8 - 40 * d * d; return y < 5.3 ? null : {x: .9 + (hash(i, 1) - .5) * .5, y, z: .3 + (hash(i, 2) - .5) * .5, s: .8 + hash(i, 3), sy: 1.5}; });
    const q = path(t, [[T.like - .05, [7, 24, 25, 0, 4.6, 0]], [T.share, [3, 30, 40, 0, 4, -1]], [T.sur, [-6, 47, 66, 0, 3, -3]]]); S.look(q, q.slice(3));
    return {focus: dist(S.camera, 0, 6, 3), aperture: .55, exposure: 1.0, aoRadius: 1.6, ssr: .6, bloom: .14, bloomThreshold: 1.15, shiftY: .05};
  }};
}};
export const memHit = (i: number) => lerp(T.sur + .3, T.mem + .42, ([0, 2, 4, 6, 8, 1, 3, 5, 7, 9, 10, 12, 14, 15, 11, 13].indexOf(i)) / 15);
export const SUPPLY = [T.give + .1, T.give + .48, T.give + .86, T.own + .12]; // top, right, bottom, left
export const vramShot: Def = {name: 'vram', a: T.sur - .06, b: cue('but the chip runs') - .07, build: (gl) => {
  const S = stage(gl, {fov: 24, near: .1, far: 200, keySize: 1.4, key: {pos: [7, 19, -9], power: 3.4, angle: .62}, env: ENV.product});
  const b = board(), f = flows(); S.scene.add(b.root, f.o); Object.values(b.vrm).flat().forEach((m) => { m.m.visible = false; }); const dust = new Puffs(16 * 7, true); S.scene.add(dust.o);
  return {...S, shutter: .45, update: (t) => {
    b.mem.forEach((m) => m.pose((p, i) => { const h = memHit(i), a = pr(t, h - .26, .26, (x) => x * x); if (t < h - .26) return null; const M = MEM[i], o = (1 - a); return {...p, y: p.y + o * 4.4 + .02 * Math.max(0, kick(t, h, 8, 14)), x: p.x + Math.sign(M.x) * (M.rot ? o * 1.6 : 0), z: p.z + Math.sign(M.z) * (M.rot ? 0 : o * 1.6), rx: M.rot ? 0 : Math.sign(M.z) * o * .7, rz: M.rot ? -Math.sign(M.x) * o * .7 : 0}; }));
    dust.set((j) => { const i = Math.floor(j / 7), h = memHit(i), q = t - h; if (q < 0 || q > .5) return null; const an = hash(j) * 6.28, r = .7 + out(q / .5, 2) * .7; return [MEM[i].x + Math.cos(an) * r, .05 + .2 * q, MEM[i].z + Math.sin(an) * r, .14 + .3 * q, .3, .4, .5, .14 * (1 - q / .5)]; });
    const g = SUPPLY.map((s) => pr(t, s, .42, (x) => out(x, 1.5))), fill = SUPPLY.map((s) => pr(t, s + .3, .85, (x) => out(x, 1.6)) * .66); f.u.uOn.value.set(g[0], g[2], g[1], g[3]); f.u.uTime.value = t; b.die.u.uFill.value.set(fill[0], fill[2], fill[1], fill[3]); b.die.u.uTime.value = t; b.die.u.uIdle.value = .12; b.die.u.uPow.value = .85;
    const q = path(t, [[T.sur - .06, [4.6, 13.5, 16, 0, 0, .3]], [T.mem, [1.6, 15, 14.5, 0, 0, .1]], [T.own, [-2.6, 14, 14.4, 0, 0, .1]], [T.vram, [-4.0, 11.2, 11.0, -.1, 0, 1.4]], [T.vram + 1.3, [-3.0, 10.4, 8.6, -.2, 0, 2.5]]]); S.look(q, q.slice(3));
    return {focus: keys(t, [[T.vram - .5, dist(S.camera, 0, 0, 1)], [T.vram + .1, dist(S.camera, 0, .1, 4.2)]]) as number, aperture: .12, exposure: 1.05, aoRadius: .4, bloom: .2, bloomThreshold: 1.05, shiftY: .06};
  }};
}};
