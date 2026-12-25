// Power: a wall-socket wave far too big for the chip, and the rows of converters that tame it.
import * as THREE from 'three';
import {board, flows, PHASES} from '../models/board';
import {Puffs, Streaks, spark, word} from '../engine/fx';
import {hash} from '../engine/tex';
import {stage, ENV, cue, pr, io, out, ss, lerp, spring, keys, c01, path, dist, kick, pulse} from './common';
import type {Def} from './index';
const T = {a: cue('but the chip runs'), one: cue('one volt'), volt: cue('volt'), wall: cue('and your wall'), fry: cue('fry it'), so: cue('so you line'), rows: cue('rows of'), tiny: cue('tiny power'), conv: cue('converters'), vrm: cue("that's the VRM"), end: cue("but now you've got")};
export const POWER = T;
export const HITT = T.fry + .06, POP = (i: number) => T.so + .25 + (PHASES[i].core ? 0 : .62) + (Math.abs(PHASES[i].x) / 5.6) * .5 + (PHASES[i].dir > 0 ? .12 : 0), TAMED = T.conv + .1;
// a travelling sine ribbon: x across, y amplitude, z along the board
class Wave { o: THREE.Mesh; u = {uT: {value: 0}, uAmp: {value: 1}, uA: {value: 0}, uB: {value: 1}, uF: {value: 1}, uC: {value: new THREE.Color(1, .42, .06)}, uP: {value: 1}, uW: {value: .1}, uSpd: {value: 1}};
  constructor(x: number, z0: number, z1: number, y0: number) { const g = new THREE.PlaneGeometry(1, 1, 260, 1); const m = new THREE.ShaderMaterial({uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT, uAmp, uA, uB, uF, uW, uSpd; varying vec2 v; void main(){ float s = position.x + .5; float env = smoothstep(uA - .001, uA + .06, s) * smoothstep(uB + .001, uB - .05, s); v = vec2(s, position.y * 2.); float z = mix(${z0.toFixed(3)}, ${z1.toFixed(3)}, s); float ph = s * uF * 6.2831 - uT * uSpd; float y = ${x.toFixed(3)} + uAmp * env * sin(ph); vec4 q = modelViewMatrix * vec4(y, ${y0.toFixed(3)}, z, 1.); float ds = .004; float y2 = ${x.toFixed(3)} + uAmp * env * sin(ph + ds * uF * 6.2831); vec4 q2 = modelViewMatrix * vec4(y2, ${y0.toFixed(3)}, mix(${z0.toFixed(3)}, ${z1.toFixed(3)}, s + ds), 1.); vec3 sd = normalize(cross(q2.xyz - q.xyz, q.xyz)); q.xyz += sd * position.y * 2. * uW; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `layout(location = 1) out highp vec4 gInfo; varying vec2 v; uniform float uA, uB, uP; uniform vec3 uC; void main(){ gInfo = vec4(0.); if (v.x < uA || v.x > uB) discard; float a = abs(v.y); float k = pow(1. - a, 3.) * .55 + smoothstep(.26, .10, a) * 1.6; float hd = exp(-pow((v.x - uB) * 14., 2.)); gl_FragColor = vec4((uC * k + vec3(1., .85, .6) * smoothstep(.14, .02, a) * 1.6) * uP * (1. + hd * 2.), 1.); }`});
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 4; } }
export const powerShot: Def = {name: 'power', a: T.a - .07, b: T.end - .05, build: (gl) => {
  const S = stage(gl, {fov: 26, near: .1, far: 200, keySize: 1.4, key: {pos: [8, 17, 5], power: 4, angle: .62, target: [0, 0, -3]}, env: ENV.moody, amb: .025});
  const b = board(), f = flows(); S.scene.add(b.root, f.o); f.u.uOn.value.set(1, 1, 1, 1); f.u.uPow.value = 1.6; b.die.u.uFill.value.set(1, 1, 1, 1);
  const big = [0, 0, 0].map((x, i) => { const w = new Wave(x, -14, -1.3, .8 + i * .15); w.u.uF.value = 3.6; w.u.uW.value = i === 1 ? .21 : .055; w.u.uSpd.value = 15; S.scene.add(w.o); return w; });
  const thin = PHASES.filter((p) => p.core).map((p) => { const w = new Wave(p.x * .6, p.z - p.dir * .4, p.dir * 1.6, .33); w.u.uF.value = 2.2; w.u.uW.value = .035; w.u.uAmp.value = .07; w.u.uSpd.value = 6; w.u.uC.value.setRGB(1, .55, .12); S.scene.add(w.o); return w; });
  const L = new THREE.PointLight(0xff7a18, 0, 0, 1.7); S.scene.add(L); const sp = new Streaks(150), sm = new Puffs(46); S.scene.add(sp.o, sm.o);
  const t120 = word('120 V', 1.7, '#ffb347', 1.7, 800), t1 = word('1 V', 1.15, '#ffd28a', 1.6, 800); S.scene.add(t120.o, t1.o); const parts = b.vrm;
  return {...S, shutter: .42, update: (t) => {
    const come = pr(t, T.wall - .02, HITT - T.wall + .02, (x) => x * x * (2 - x)), back = pr(t, T.so - .28, .5, (x) => io(x, 2)), again = pr(t, T.tiny + .12, .55, (x) => x * x), head = lerp(come, .0, back);
    // the wall's wave: reaches the chip once, then is stopped at the converters
    const reach = t < T.so - .28 ? head : t < T.tiny + .12 ? lerp(1, .22, back) : lerp(.22, .40, again); big.forEach((w, i) => { w.u.uT.value = t + (i - 1) * .022; w.u.uA.value = 0; w.u.uB.value = Math.max(.001, reach); w.u.uAmp.value = (i === 1 ? 1.75 : 1.95) * lerp(1, .8, back) * (1 + .1 * Math.sin(t * 31 + i)); w.u.uP.value = (t < T.wall - .02 ? 0 : 1.15) * (t > TAMED + .8 ? .75 : 1); });
    const al = pulse(t, HITT, .03, .3) * (t < T.so + .3 ? 1 : 0), heat = t > HITT && t < T.so + .4 ? 1 - ss((t - T.so + .1) / .4) : 0;
    b.die.u.uTime.value = t; f.u.uTime.value = t; b.die.u.uAlarm.value = heat; b.die.u.uPow.value = (t > HITT && t < TAMED ? .35 + heat * 1.4 * (.5 + .5 * Math.sign(Math.sin(t * 70))) : .9); f.u.uPow.value = t > HITT && t < TAMED ? .15 : 1.6;
    const z = lerp(-13.5, -1.3, reach); L.position.set(.6, 1.5, z - .2); L.intensity = t < T.wall ? 0 : 9 + 26 * al;
    sp.set((i) => { const s = spark(i, t, HITT + (i % 3) * .05, [0, .35, -1.0], 17, 34, .7, 1.1); return s && {a: s.a, b: s.b, w: .022, c: [3.5, 1.7 * s.k + .3, .5 * s.k], o: s.k}; });
    sm.set((i) => { const a0 = HITT + .06 + hash(i) * .6, q = t - a0; if (q < 0 || q > 1.1) return null; return [(hash(i, 1) - .5) * 1.9 + q * .3, .35 + q * 1.8, (hash(i, 2) - .5) * 2.4, .35 + q * .9, .16, .15, .15, .30 * Math.sin(Math.PI * q / 1.1)]; });
    // converters: inductors, then power stages, then capacitors
    const rise = (i: number, d: number) => spring(t, POP(i) + d, .34, .5); const cores = PHASES.map((p, i) => i).filter((i) => PHASES[i].core);
    const up = (d: number, idx: (i: number) => number) => (p: any, i: number) => { const k = rise(idx(i), d); if (k <= .001) return null; const h = Math.max(0, 1 - k); return {...p, y: p.y + h * 2.2 + Math.min(0, 1 - k) * .1, ry: (p.ry ?? 0) + h * .9, s: (p.s ?? 1) * Math.min(1, .35 + k * .65)}; };
    parts.ind.forEach((m) => m.pose(up(0, (i) => i))); parts.mos.forEach((m) => m.pose(up(.12, (i) => i))); parts.can.forEach((m) => m.pose(up(.24, (i) => cores[i]))); parts.cer.forEach((m) => m.pose(up(.3, (i) => Math.floor(i / 5))));
    thin.forEach((w, i) => { w.u.uT.value = t + i * .2; w.u.uB.value = pr(t, TAMED + (i % 10) * .012, .4); w.u.uP.value = t > TAMED ? .8 : 0; });
    const near1 = pr(t, T.one - .1, .25) * (1 - pr(t, T.wall - .1, .3)), b2 = pr(t, TAMED + .15, .3); t1.m.color.copy(t1.base).multiplyScalar(Math.max(near1, b2)); t1.m.opacity = Math.max(near1, b2); t1.o.position.set(0, 1.0 + .04 * Math.sin(t * 2), near1 > 0 ? -.3 : -2.4); t1.o.scale.setScalar(near1 > 0 ? .85 : .75); 
    const v = pr(t, T.wall + .05, .2) * (1 - pr(t, HITT + .05, .12)), v2 = pr(t, T.tiny + .3, .25) * (1 - pr(t, T.vrm + .1, .3)); t120.m.color.copy(t120.base).multiplyScalar(Math.max(v, v2)); t120.m.opacity = Math.max(v, v2); t120.o.position.set(0, 2.4, v2 > 0 ? -10.4 : Math.min(-6.2, z - 1.6)); t120.o.scale.setScalar(v2 > 0 ? .8 : .85);
    const q = path(t, [[T.a - .1, [2.4, 5.2, 7.4, 0, .2, -.2]], [T.volt, [1.4, 8.2, 9.6, 0, .4, -1.6]], [HITT, [-.8, 13.4, 9.6, 0, .4, -4.4]], [T.so + .1, [-1.6, 14.2, 8.2, 0, .3, -5.2]], [T.tiny + .3, [-1.6, 12.2, 6.6, 0, .3, -6.0]], [T.vrm, [.8, 6.4, 3.4, .1, .2, -6.3]], [T.end, [3.4, 2.7, -.6, .2, .25, -7.0]]]); S.look(q, q.slice(3)); [t1, t120].forEach((w) => w.o.quaternion.copy(S.camera.quaternion));
    const j = al * .05; S.camera.position.x += j * Math.sin(t * 90); S.camera.position.y += j * Math.sin(t * 77 + 1); S.camera.rotation.z += j * .1 * Math.sin(t * 61);
    return {focus: keys(t, [[T.wall, dist(S.camera, 0, .3, .5)], [HITT, dist(S.camera, 0, .3, -1)], [T.rows, dist(S.camera, 0, .3, -5.6)], [T.vrm, dist(S.camera, 0, .3, -6.2)]]) as number, aperture: keys(t, [[T.volt, .07], [HITT, .05], [T.vrm, .06]]) as number, exposure: 1.05 + al * .12, aoRadius: .4, bloom: .2, bloomThreshold: 1.1, bloomRadius: .5, shiftY: .06};
  }};
}};
