// A vapour chamber cut open along the front so you can see it work: copper shell, sintered wick,
// posts, a film of water that boils over the hot chip, vapour that spreads and condenses.
import * as THREE from 'three';
import {mat, hash, rng} from '../engine/tex';
import {rbox, box, cyl, at, mesh, merge, Many, type Pose} from '../engine/geo';
import {Puffs} from '../engine/fx';
import {c01, ss, lerp} from '../engine/time';
export const CH = {w: 9.6, d: 5.2, h: 1.5, wall: .13, wick: .12}; // height exaggerated about 4x so the inside reads
export const chamber = () => {
  const {w, d, h, wall, wick} = CH, g = new THREE.Group(), cu = mat.copper({roughness: .2, bumpScale: .12}), cutM = mat.copper({color: 0xffa070, roughness: .34});
  const shell = (z: number, s: number) => merge([at(rbox(w, wall, d, .03, 2), 0, wall / 2, z), at(rbox(w, wall, d, .03, 2), 0, h - wall / 2, z), at(rbox(wall, h, d, .03, 2), -w / 2 + wall / 2, h / 2, z), at(rbox(wall, h, d, .03, 2), w / 2 - wall / 2, h / 2, z), at(rbox(w, h, wall, .03, 2), 0, h / 2, z + s * (d / 2 - wall / 2))]);
  const back = new THREE.Group(), front = new THREE.Group(); g.add(back, front); back.add(mesh(shell(-d / 2, -1), cu));
  back.add(mesh(merge([at(box(w - .02, wall * .8, .012), 0, wall / 2, .002), at(box(w - .02, wall * .8, .012), 0, h - wall / 2, .002), at(box(wall * .8, h - .04, .012), -w / 2 + wall / 2, h / 2, .002), at(box(wall * .8, h - .04, .012), w / 2 - wall / 2, h / 2, .002)]), cutM, false));
  front.add(mesh(shell(d / 2, 1), cu)); for (const x of [-1, 1]) front.add(mesh(at(cyl(.09, .09, .5, 16), x * (w / 2 - .5), h / 2, d + .02, Math.PI / 2), cu));
  // sintered powder: thousands of fused grains on floor and ceiling
  const r = rng(3), gr: Pose[] = []; for (let i = 0; i < 5200; i++) { const top = i % 5 > 2, front2 = r() < .45, x = (r() - .5) * (w - .34), z = front2 ? -(r() ** 2) * .7 - .02 : -r() * (d - .3); gr.push({x, z, y: top ? h - wall - r() * wick * .7 : wall + r() * wick, s: .55 + r() * .75}); }
  const grains = new Many(new THREE.IcosahedronGeometry(.06, 1), mat.copper({color: 0xc97048, roughness: .42, bumpMap: null}), gr, false); back.add(grains.m);
  back.add(mesh(merge([at(box(w - .3, wick * .7, d - .2), 0, wall + wick * .3, -d / 2), at(box(w - .3, wick * .5, d - .2), 0, h - wall - wick * .2, -d / 2)]), mat.copper({color: 0x7c3f26, roughness: .7}), false));
  const posts: Pose[] = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) posts.push({x: (i - 3) * 1.3, y: h / 2, z: -.55 - j * 1.25}); back.add(new Many(at(cyl(.13, .13, h - wall * 2, 20), 0, 0, 0), cu, posts).m);
  const uW = {uT: {value: 0}, uB: {value: 0}, uA: {value: 0}};
  const wm = new THREE.MeshStandardMaterial({color: 0x1583b8, roughness: .05, metalness: 0, transparent: true, opacity: .72, emissive: 0x0a5f90, emissiveIntensity: .5}); wm.onBeforeCompile = (s) => { Object.assign(s.uniforms, uW); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uB; float wv(vec2 p){ float b = uB * exp(-p.x * p.x * .32); return .012 * sin(p.x * 5. - uT * 3.) + .01 * sin(p.y * 7. + uT * 2.3) + b * (.045 * sin(p.x * 13. + uT * 21.) * sin(p.y * 11. - uT * 17.) + .03 * sin(p.x * 23. - uT * 29.)); }').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(-(wv(position.xz + vec2(.03, 0.)) - wv(position.xz)) / .03, 1., -(wv(position.xz + vec2(0., .03)) - wv(position.xz)) / .03));').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += wv(position.xz);'); };
  const wg = at(new THREE.PlaneGeometry(w - .28, d - .16, 150, 60), 0, 0, 0, -Math.PI / 2); wg.translate(0, wall + wick + .1, -d / 2 + .02); const water = mesh(wg, wm, false); water.renderOrder = 2; back.add(water);
  const face = mesh(at(new THREE.PlaneGeometry(w - .28, wick + .09), 0, wall + (wick + .09) / 2, .004), new THREE.MeshStandardMaterial({color: 0x1a8fc4, transparent: true, opacity: .5, roughness: .1, emissive: 0x0a5f90, emissiveIntensity: .4}), false); face.renderOrder = 3; back.add(face);
  const bub = new Many(new THREE.SphereGeometry(1, 16, 12), mat.std({color: 0xcdeeff, roughness: .06, metalness: .1, transparent: true, opacity: .55, emissive: 0x2a6f90, emissiveIntensity: .35}), Array.from({length: 90}, () => ({x: 0, y: 0, z: 0})), false, false); bub.m.renderOrder = 4; back.add(bub.m);
  const dropI = Array.from({length: 150}, (_, i) => ({x: (hash(i, 1) - .5) * (w - .5), y: h - wall - wick * .75, z: i % 2 ? -hash(i, 2) * .6 - .05 : -hash(i, 2) * (d - .4)})); const drops = new Many(new THREE.SphereGeometry(.055, 12, 10), mat.std({color: 0x9fe0ff, roughness: .04, metalness: .1, emissive: 0x1a7fae, emissiveIntensity: .5}), dropI, false); back.add(drops.m);
  const vap = new Puffs(260); back.add(vap.o);
  const lamp = new THREE.PointLight(0xff7a2a, 0, 0, 1.6); lamp.position.set(0, .45, -.9); back.add(lamp); const cool = [-1, 1].map((s) => { const l = new THREE.PointLight(0x6fc4ff, 5, 0, 1.8); l.position.set(s * 3.4, h * .62, -.7); back.add(l); return l; });
  // fill: water 0..1, boil 0..1
  const update = (t: number, fill: number, boil: number) => {
    uW.uT.value = t; uW.uB.value = boil; water.scale.y = 1; water.position.y = (fill - 1) * .16; wm.opacity = .72 * fill; (face.material as THREE.Material).opacity = .5 * fill; water.visible = face.visible = fill > .01; lamp.intensity = 1.1 * boil * (.9 + .1 * Math.sin(t * 23)); cool.forEach((l) => { l.intensity = 1.6 + 2.4 * fill; });
    const y0 = wall + wick; bub.pose((_, i) => { const T = .3 + hash(i, 3) * .3, p = ((t / T + hash(i, 1)) % 1 + 1) % 1, k = Math.floor(t / T + hash(i, 1)); if (hash(i, 7) > boil * 1.05 || boil <= 0) return null; const a = hash(i + k * 13, 4) * 2 - 1, x = a * Math.abs(a) * 1.9, z = -.06 - (hash(i + k * 7, 5) ** 2) * 2.6, s = (.035 + .10 * hash(i + k, 6)) * Math.sqrt(p) * (p > .9 ? (1 - p) * 10 : 1); return {x, y: y0 - .02 + p * p * .2, z, s}; });
    drops.pose((q, i) => { const T = 1 + hash(i, 5), p = ((t / T + hash(i, 6)) % 1 + 1) % 1; if (boil < .15) return null; const s = boil * (p < .7 ? p / .7 : 1), fall = p > .8 ? ((p - .8) / .2) ** 2 * (h - wall * 2 - wick * 2) : 0; return {...q, y: q.y - .02 * s - fall, sx: fall ? .7 : 1.25, sy: fall ? 1.5 : .75, sz: fall ? .7 : 1.25, s: Math.max(.01, s * (.6 + .7 * hash(i, 8)))}; });
    vap.set((i) => { const T = 1.1 + hash(i, 1) * .7, p = ((t / T + hash(i, 2)) % 1 + 1) % 1; if (hash(i, 3) > boil) return null; const side = hash(i, 4) < .5 ? -1 : 1, x0 = (hash(i, 5) - .5) * 1.9, up = ss(p * 3.2), out = ss((p - .16) / .84), x = x0 + side * out * (1 + 3.3 * hash(i, 6)), y = lerp(y0 + .1, h - wall - wick - .16 - .12 * hash(i, 7), up) + .04 * Math.sin(p * 9 + i), z = -.12 - hash(i, 8) * 1.5; const warm = 1 - out; return [x, y, z, .13 + .24 * p, .62 + .5 * warm, .74 + .1 * warm, .95 - .2 * warm, .34 * Math.sin(Math.PI * Math.min(1, p * 1.02)) ** .8]; });
  };
  update(0, 0, 0); return {g, back, front, update, cu};
};
