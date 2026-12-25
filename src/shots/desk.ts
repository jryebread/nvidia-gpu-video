// The opening and the ending share one set: the monitor, the card in front of it, and one pixel.
import * as THREE from 'three';
import {A} from '../engine/assets';
import {monitor, PITCH} from '../models/screen';
import {card} from '../models/card';
import {tag} from '../models/props';
import {tube, mesh} from '../engine/geo';
import {mat} from '../engine/tex';
import {stage, cue, cueEnd, pr, io, out, ss, lerp, kick, keys, spring, hash, c01, dist, pulse} from './common';
import type {Def} from './index';
export const END = 66.5;
const T = {gpu: cue('this is the GPU'), but: cue('but how do you build'), build: cue('build one'), tag: cue('top one'), cost: cue('costs about'), nv: cue("that's Nvidia"), all: cue('all that'), just: cue('just to light up'), small: cue('something this small')};
export const DESK = T;
const HC = [1410, 1235]; const CX = (HC[0] + .5 - 1920) * PITCH, CY = (HC[1] + .5 - 1080) * PITCH; // centre of the hero pixel
const set = (gl: THREE.WebGLRenderer) => {
  const S = stage(gl, {fov: 26, near: .004, far: 900, amb: .035, env: [{at: [0, 12, -9], size: [18, 3], power: 5}, {at: [-13, 4, 4], size: [3, 14], power: 6, color: 0xa8ccff}, {at: [13, 5, 3], size: [2.4, 13], power: 5, color: 0xffb884}, {at: [3, 9, 13], size: [9, 4], power: 2.4}, {at: [-5, -3, 14], size: [2, 9], power: 1.2}], floor: -33, floorR: .3, floorC: 0x0b0c0f, keySize: 9, key: {pos: [-46, 58, 80], target: [2, -12, 24], power: 7.5, angle: .42, near: 40, far: 170, color: 0xfff2e2}});
  const M = monitor(A.game); M.u.uC.value.set(HC[0], HC[1]); S.scene.add(M.g); const wall = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), new THREE.ShaderMaterial({vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'layout(location = 1) out highp vec4 gInfo; varying vec2 v; void main(){ gInfo = vec4(.5, .5, 0., 1.); vec2 q = (v - vec2(.5, .47)) * vec2(9., 5.); gl_FragColor = vec4(vec3(.05, .045, .09) * exp(-dot(q, q) * .55) + vec3(.004, .005, .008), 1.); }'})); wall.position.z = -60; S.scene.add(wall);
  // light thrown forward by the screen
  const spill = new THREE.PointLight(0xff9a7a, 0, 0, 2); spill.position.set(-4, 4, 9); S.scene.add(spill);
  const C = card(), piv = new THREE.Group(); piv.add(C.root); C.root.position.y = -3; S.scene.add(piv); C.b!.die.u.uFill.value.set(1, 1, 1, 1); C.b!.die.u.uPow.value = .5;
  return {S, M, C, piv, spill};
};
// distance from the glass, moving evenly in powers of ten so the pull-back never stalls
const NEAR = .075, FAR = 118;
const dive = (k: number) => NEAR * (FAR / NEAR) ** k;
const G = {x: 0, y: -8.5, z: 24}; // the card
const camera = (o: ReturnType<typeof set>, k: number, sx: number, sy: number, back = 0) => { // k 0 = pixel, 1 = wide
  const d = dive(k), w = ss(c01((k - .7) / .3)), px = lerp(CX, sx, w), py = lerp(CY, sy, w); return o.S.look([px + lerp(.004, 0, w) , py + lerp(.006, 4, w) + back * .22, d + back], [lerp(CX, G.x, w), lerp(CY, G.y + 3, w), 0 + lerp(0, G.z, w)]);
};
export const hook: Def = {name: 'hook', a: 0, b: T.but + 1.47, build: (gl) => {
  const o = set(gl), {S, M, C, piv, spill} = o;
  return {...S, shutter: .4, update: (t) => {
    const k = keys(t, [[-1, 0], [0, 0], [1.55, .03, (x) => x], [3.05, 1, (x) => io(x, 2.6)]]) as number, ex = pr(t, T.but + .02, .95, (x) => io(x, 3));
    const k2 = k + (t > 3.05 ? 0 : 0); camera(o, k2, -13 + (t - 3) * 7, -2 - (t - 3) * 1.2, ex * 50 - 9 * ss((t - 3) / 1.8) * (1 - ex));
    M.u.uR.value = t < 1.45 ? 0 : 2 + (4600 * out(c01((t - 1.45) / 1.6), 1.2) ** 3.2); M.u.uHeroP.value = 1.15 + .12 * Math.sin(t * 5); const wave = pr(t, 3.42, 1.0, (x) => out(x, 1.6)); if (t > 3.08) { M.u.uP.value = 1; M.u.uR.value = 40 + 4600 * wave ** 1.6; } else M.u.uP.value = .8 * (1 - pr(t, 2.82, .26)); M.u.uSheen.value = .02; const led = 1.25 * (.35 + .65 * pr(t, 3.3, .15)) + 2.2 * pulse(t, 3.4, .06, .3); C.shroud.led.color.set(0x6dff3a).multiplyScalar(led);
    spill.intensity = 900 * (t < 3.08 ? pr(t, 2.2, .5) * (1 - pr(t, 2.82, .26)) : wave);
    // card: standing, then tips flat while its layers come apart
    const rise = pr(t, 2.0, 1.1, (x) => out(x, 3)); piv.position.set(lerp(9, G.x, rise), G.y - (1 - rise) * 10 + ex * 0, G.z + ex * -4);
    piv.rotation.set(0, 0, 0); piv.rotateY(lerp(-1.3, -.55 + (t - 3) * .30, rise) + ex * .15); piv.rotateX(lerp(Math.PI / 2, .42, ex)); piv.rotateY(ex * -.62);
    C.explode((n) => ({back: .95, board: 1, plate: 1, cool: 1, fans: 1, shroud: 1}[n]) * pr(t, T.but + .12 + ({shroud: 0, fans: .05, cool: .1, plate: .16, board: .2, back: .22}[n]), .8, (x) => out(x, 3)) * .92);
    C.spin(t * 9); const f = t < 2.7 ? dive(k2) * 1 : dist(S.camera, piv.position.x, piv.position.y, G.z + 5 - ex * 4);
    return {focus: lerp(dive(k2), f, ss((t - 2.3) / .5)), aperture: lerp(dive(k2) * .012, .9, ss((t - 2.2) / .6)) * (1 - ex * .55), exposure: 1.05, aoRadius: 1.4 * c01(k), ao: ss((k - .7) * 5), ssr: ss((k - .7) * 5), bloom: lerp(.22, .24, c01(k * 1.5)), bloomThreshold: 1.1, shiftY: lerp(.09, .06, k)};
  }};
}};
export const pay: Def = {name: 'pay', a: cue('and the top one') - .06, b: END + 1, build: (gl) => {
  const o = set(gl), {S, M, C, piv, spill} = o, tg = tag('$1,999', 'list price'), hang = new THREE.Group(); S.scene.add(hang); hang.add(tg); const cord = mesh(tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(.15, 2.2, 0), new THREE.Vector3(0, 5, -.3)], .055, 24, 8), mat.std({color: 0xc9b48a, roughness: .9})); hang.add(cord);
  return {...S, shutter: .4, update: (t) => {
    const t0 = T.tag, k = keys(t, [[0, 1], [T.just - .42, 1], [T.small + .72, 0, (x) => io(x, 2.3)], [99, 0]]) as number, a = t - t0; camera(o, k, lerp(16, -12, ss(a / 4.2)), 1, 0);
    if (k > .9) { const z = lerp(106, 98, ss((t - t0 + .4) / 4.2)); const w = c01((k - .9) * 10); S.camera.position.z = lerp(S.camera.position.z, z, w); }
    M.u.uR.value = 2 + 4600 * (1 - pr(t, T.just + .55, 1.2, (x) => io(x, 2))) ** 3.2; if (t > T.just + 1.74) M.u.uR.value = 0; M.u.uP.value = .8; M.u.uHeroP.value = 1.15 + .12 * Math.sin((t - END) * 5); spill.intensity = 900 * c01(k * 4 - 3);
    const away = pr(t, T.all + .1, 1.0, (x) => io(x, 2.4)); piv.position.set(G.x + away * 24, G.y - away * 3, G.z); piv.rotation.set(0, 0, 0); piv.rotateY(-.72 + a * .21 - away * .5); piv.rotateX(Math.PI / 2); C.spin(t * 14); C.shroud.led.color.set(0x6dff3a).multiplyScalar(1.25 + 2.4 * pulse(t, T.nv + .2, .08, .4));
    const sw = spring(t, T.tag + .1, .55, .35), dn = pr(t, T.tag - .15, .45, (x) => out(x, 2.6)); hang.position.set(2.0 + away * 24, lerp(24, 3.2, dn) - away * 3, G.z + 10.4); hang.rotation.set(.04 * Math.sin(a * 4), -.12, (1 - sw) * -.75 + .07 * Math.sin(a * 5.2) * Math.exp(-a * .6)); hang.scale.setScalar(1.45);
    const f = k > .97 ? dist(S.camera, 0, G.y, G.z + 8) : dive(k), mixk = ss((k - .9) / .08); return {focus: lerp(dive(k), f, mixk), aperture: lerp(dive(k) * .012, .8, mixk), exposure: 1.05, aoRadius: 1.4 * c01(k), ao: ss((k - .7) * 5), ssr: ss((k - .7) * 5), bloom: lerp(.22, .24, c01(k * 1.5)), bloomThreshold: 1.1, shiftY: lerp(.09, .06, k)};
  }};
}};
