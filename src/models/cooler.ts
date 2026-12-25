// Cooler parts in centimetres, in board coordinates (y up from the board). Shroud and fans are an
// original design; the stack (chamber, pipes, fins, axial fans, backplate) is how flagship cards are built.
import * as THREE from 'three';
import {mat, hash, glow} from '../engine/tex';
import {rbox, box, cyl, at, mesh, merge, extrude, Many, tube, lathe, type Pose} from '../engine/geo';
export const CL = 31, CW = 13.2, FANZ = [-9.9, 0, 9.9], FANR = 4.55;
export const fins = () => {
  const items: Pose[] = Array.from({length: 158}, (_, i) => ({x: 0, y: 0, z: (i - 78.5) * .185}));
  const sh = new THREE.Shape(), w = 6.1; sh.moveTo(-w, 1.35); sh.lineTo(-w + .9, .75); sh.lineTo(w - .9, .75); sh.lineTo(w, 1.35); sh.lineTo(w, 4); for (let i = 0; i <= 12; i++) { const a = i / 12; sh.lineTo(w - a * 2 * w, 4 + (i % 2 ? .16 : 0)); } sh.closePath();
  const plate = new THREE.ExtrudeGeometry(sh, {depth: .035, bevelEnabled: false}), lip = merge([at(box(2 * w - .2, .02, .17), 0, 4.02, .1), at(box(.02, 2.2, .17), w, 2.7, .1), at(box(.02, 2.2, .17), -w, 2.7, .1)]);
  const m = mat.alu({roughness: .27, bumpScale: .15}); const A = new Many(merge([plate, lip]), m, items); return {A, m, g: A.m};
};
export const pipes = () => { const gs: THREE.BufferGeometry[] = []; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.75, y = 1.75 + (i % 2) * .95, L = 14.9; gs.push(tube([[x * .62, .72, -3.2], [x * .62, .72, 0], [x * .62, .72, 3.2], [x * .85, 1.05, 5], [x, y, 7], [x, y, L]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), .33, 70, 14)); gs.push(tube([[x * .62, .72, -3], [x * .85, 1.05, -5], [x, y, -7], [x, y, -L]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), .33, 60, 14)); gs.push(at(new THREE.SphereGeometry(.33, 14, 10), x, y, L), at(new THREE.SphereGeometry(.33, 14, 10), x, y, -L)); } return mesh(merge(gs), mat.copper({roughness: .22, bumpScale: .1})); };
export const chamberPlate = (h = .42) => { const g = new THREE.Group(); g.add(mesh(at(rbox(11, h, 11.6, .12, 3), 0, h / 2, 0), mat.copper({roughness: .25, bumpMap: mat.brushT(1), bumpScale: .3}))); return g; };
const blade = (n: number) => { // swept, twisted aerofoil
  const nr = 12, nc = 8, P: number[] = [], I: number[] = []; for (let s = 0; s < 2; s++) for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++) { const u = i / nr, v = j / nc, r = 1.45 + u * 2.85, sweep = .5 * u * u + .08 * u, span = (6.2832 / n) * (1.12 - .1 * u), pitch = .62 - .28 * u, a = sweep + (v - .5) * span, y = (v - .5) * -span * r * pitch * .9 + .16 * Math.sin(v * Math.PI) + (s ? -.045 * Math.sin(Math.PI * Math.min(1, v * 1.02 + .02)) - .01 : 0); P.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  const S = (nr + 1) * (nc + 1); for (let s = 0; s < 2; s++) for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const a = s * S + i * (nc + 1) + j, b = a + nc + 1; s ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
};
export const fan = () => {
  const spin = new THREE.Group(), n = 11, gs: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) gs.push(at(blade(n), 0, 0, 0, 0, i / n * Math.PI * 2, 0));
  const bm = mat.std({color: 0x25282d, roughness: .34, metalness: .3, side: THREE.DoubleSide, roughnessMap: mat.smudge(1)}); spin.add(mesh(merge(gs), bm));
  spin.add(mesh(lathe([[4.28, -.42], [4.36, -.42], [4.36, .4], [4.28, .4], [4.28, -.42]], 90), bm), mesh(lathe([[1.5, -.55], [1.52, .3], [1.46, .42], [1.3, .48], [0, .5]], 60), mat.std({color: 0x22252a, roughness: .3, metalness: .4})));
  spin.add(mesh(lathe([[.95, .492], [1.02, .53], [1.09, .49]], 60), mat.steel()), mesh(at(cyl(.62, .66, .06, 40), 0, .51, 0), mat.gunmetal({roughness: .25})));
  for (let i = 0; i < 3; i++) spin.add(mesh(at(box(.05, .012, .34), Math.sin(i * 2.094) * .8, .505, Math.cos(i * 2.094) * .8, 0, i * 2.094, 0), glow(0x76ff3b, .0 + .8), false));
  const g = new THREE.Group(); g.add(spin); const st: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) st.push(at(box(4.4, .12, .3), 2.4, -.85, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(i * Math.PI / 2 + .5))); st.push(at(cyl(1.4, 1.5, .35, 40), 0, -.8, 0)); g.add(mesh(merge(st), mat.black())); return {g, spin};
};
export const shroud = () => {
  const g = new THREE.Group(), W = CW / 2, L = CL / 2, c = 1.3, s = new THREE.Shape(); // drawn in x, -z
  s.moveTo(-W + c, -L); s.lineTo(W - c * .6, -L); s.lineTo(W, -L + c * .6); s.lineTo(W, L - c); s.lineTo(W - c, L); s.lineTo(-W + c * .6, L); s.lineTo(-W, L - c * .6); s.lineTo(-W, -L + c); s.closePath();
  for (const z of FANZ) { const h = new THREE.Path(); h.absarc(0, -z, FANR, 0, Math.PI * 2, true); s.holes.push(h); }
  const frame = at(extrude(s, .5, .12, 3, 48), 0, 0, 0, -Math.PI / 2); g.add(mesh(frame, mat.gunmetal({color: 0x565b63, roughness: .38})));
  const rings = FANZ.map((z) => at(lathe([[FANR - .02, -1.5], [FANR + .1, -1.5], [FANR + .1, .52], [FANR + .26, .6], [FANR + .3, .5], [FANR + .02, .42], [FANR - .02, .3], [FANR - .02, -1.5]], 96), 0, 0, z)); g.add(mesh(merge(rings), mat.steel({color: 0x8f959d, roughness: .42})));
  // machined blades crossing between the fans, plus one light line
  const acc: THREE.BufferGeometry[] = [], led: THREE.BufferGeometry[] = []; for (const z of [-4.95, 4.95]) for (const x of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(5.7, -1.5); q.lineTo(5.7, 1.5); q.closePath(); acc.push(at(at(extrude(q, .24, .07, 2), 0, 0, 0, -Math.PI / 2), 0, .5, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(x < 0 ? Math.PI : 0)).translate(x * .55, 0, z)); }
  g.add(mesh(merge(acc), mat.gunmetal({color: 0x9298a1, roughness: .26})));
  for (const x of [-1, 1]) led.push(at(rbox(.11, .12, 19.4, .03, 1), x * (W - .5), .52, 0)); const lm = glow(0x6dff3a, 1.25); g.add(mesh(merge(led), lm, false));
  const side: THREE.BufferGeometry[] = []; for (const x of [-1, 1]) { side.push(at(rbox(.25, 1.5, CL - 3.4, .08, 1), x * (W - .14), -.75, 0)); for (let i = 0; i < 8; i++) side.push(at(rbox(.3, .9, 1.3, .06, 1), x * (W - .12), -1.8, (i - 3.5) * 3.4)); } for (const z of [-1, 1]) side.push(at(rbox(CW - 3, 2.6, .28, .08, 1), 0, -1.3, z * (L - .16))); g.add(mesh(merge(side), mat.gunmetal({color: 0x2b2e33})));
  const scr: THREE.BufferGeometry[] = []; for (const z of [-L + 1, -4.95, 4.95, L - 1]) for (const x of [-1, 1]) if (Math.abs(z) > 9) scr.push(at(cyl(.24, .24, .1, 6), x * (W - 1.9), .52, z)); g.add(mesh(merge(scr), mat.steel()));
  return {g, led: lm};
};
export const backplate = () => { const s = new THREE.Shape(), W = CW / 2 - .1, L = CL / 2 - .1; const q = 1.5; s.moveTo(-W + q, -L); s.lineTo(W - q, -L); s.lineTo(W, -L + q); s.lineTo(W, L - q); s.lineTo(W - q, L); s.lineTo(-W + q, L); s.lineTo(-W, L - q); s.lineTo(-W, -L + q); s.closePath(); for (let i = 0; i < 13; i++) { const h = new THREE.Path(), y = 9 + i * .48 - 1; h.moveTo(-4.5, y); h.lineTo(4.5, y + .9); h.lineTo(4.5, y + 1.1); h.lineTo(-4.5, y + .2); h.closePath(); s.holes.push(h); } const g = new THREE.Group(); g.add(mesh(at(extrude(s, .16, .04, 1), 0, 0, 0, -Math.PI / 2), mat.gunmetal({color: 0x3a3d43, roughness: .35}))); return g; };
export const bracket = () => { const s = new THREE.Shape(); s.moveTo(-6.6, -.8); s.lineTo(6.2, -.8); s.lineTo(6.2, 5.6); s.lineTo(-6.6, 5.6); s.closePath(); for (let i = 0; i < 20; i++) { const h = new THREE.Path(), x = -5.6 + i * .56; h.moveTo(x, 2); h.lineTo(x + .3, 2); h.lineTo(x + .3, 5); h.lineTo(x, 5); h.closePath(); s.holes.push(h); } for (const [x, w] of [[-3.9, 1.5], [-1.5, 1.5], [.9, 1.5], [3.3, 1.35]]) { const h = new THREE.Path(); h.moveTo(x - w / 2, .08); h.lineTo(x + w / 2, .08); h.lineTo(x + w / 2, .6); h.lineTo(x - w / 2, .6); h.closePath(); s.holes.push(h); } return mesh(extrude(s, .1, .015, 1), mat.steel({roughness: .3})); };
