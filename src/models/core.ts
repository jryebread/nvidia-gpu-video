// One "core": a tiny calculator. A cell is 1 x 1 unit; the same model tiles into the chip.
import * as THREE from 'three';
import {canvas, ctex, mat, FONT} from '../engine/tex';
import {rbox, box, at, mesh, merge, Many, type Pose} from '../engine/geo';
const KEYS = ['7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+'];
export const KEYPOS = KEYS.map((_, i) => ({x: (i % 4 - 1.5) * .185, z: .06 + Math.floor(i / 4) * .15}));
const atlas = () => { const [c, g] = canvas(1024, 768); KEYS.forEach((k, i) => { const x = i % 4 * 256, y = Math.floor(i / 4) * 256, op = i % 4 === 3; g.fillStyle = op ? '#e2a04c' : '#caa36a'; g.fillRect(x, y, 256, 256); g.fillStyle = '#20160a'; g.font = `700 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, x + 128, y + 138); }); return ctex(c); };
export const core = () => {
  const root = new THREE.Group();
  root.add(mesh(at(rbox(.93, .1, .93, .022, 3), 0, .05, 0), mat.std({color: 0x1a1d24, metalness: .55, roughness: .32, roughnessMap: mat.smudge(1), bumpMap: mat.fine(2), bumpScale: .3})));
  // gold contacts on all four sides and inlaid tracks
  const pins: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) for (let s = 0; s < 4; s++) { const u = (i - 4) * .092, a = s * Math.PI / 2; const p = at(rbox(.046, .034, .07, .008, 1), u, .028, .478); p.applyMatrix4(new THREE.Matrix4().makeRotationY(a)); pins.push(p); }
  for (const [w, d, x, z] of [[.8, .006, 0, -.425], [.8, .006, 0, .44], [.006, .86, -.425, .008], [.006, .86, .425, .008], [.8, .005, 0, -.035]]) pins.push(at(box(w, .004, d), x, .1005, z));
  root.add(mesh(merge(pins), mat.gold({roughness: .22})));
  // display: recessed frame, lit glass
  root.add(mesh(merge([at(rbox(.8, .03, .03, .008, 1), 0, .108, -.4), at(rbox(.8, .03, .03, .008, 1), 0, .108, -.075), at(rbox(.03, .03, .35, .008, 1), -.385, .108, -.238), at(rbox(.03, .03, .35, .008, 1), .385, .108, -.238)]), mat.steel({roughness: .3})));
  const [dc, dg] = canvas(1024, 416), tex = ctex(dc); tex.generateMipmaps = true;
  const scr = new THREE.MeshBasicMaterial({map: tex, color: new THREE.Color(1.25, 1.25, 1.25)}); // unlit, so the digits never wash out
  const glass = mesh(at(new THREE.PlaneGeometry(.75, .305), 0, .106, -.238, -Math.PI / 2), scr, false); root.add(glass);
  let last = ''; const show = (rows: [string, string][], bar = 0, sub = 'COLOR OF PIXEL 1') => { const k = JSON.stringify([rows, bar.toFixed(2), sub]); if (k === last) return; last = k;
    dg.fillStyle = '#041007'; dg.fillRect(0, 0, 1024, 416); dg.textAlign = 'center'; dg.textBaseline = 'alphabetic';
    rows.forEach(([s, col], i) => { const x = 1024 / rows.length * (i + .5); dg.fillStyle = col; dg.font = `700 ${rows.length > 1 ? 150 : 170}px ${FONT}`; dg.fillText(s, x, 245); });
    dg.fillStyle = '#8fd48a'; dg.font = `600 44px ${FONT}`; dg.fillText(sub, 512, 78); dg.fillStyle = '#123018'; dg.fillRect(80, 325, 864, 26); dg.fillStyle = '#8dff5a'; dg.fillRect(80, 325, 864 * bar, 26); tex.needsUpdate = true; };
  show([['0', '#8dff5a']], 0);
  // keys
  const kg = rbox(.15, .05, .115, .014, 2), kp: Pose[] = KEYPOS.map((k) => ({x: k.x, y: .118, z: k.z})); const keys = new Many(kg, mat.gold({color: 0xe0ae6a, roughness: .3}), kp); root.add(keys.m);
  const tops = new THREE.Group(), at2 = atlas(); KEYPOS.forEach((k, i) => { const p = at(new THREE.PlaneGeometry(.125, .095), 0, .0258, 0, -Math.PI / 2), uv = p.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, (uv.getX(j) + i % 4) / 4, (uv.getY(j) + 2 - Math.floor(i / 4)) / 3); const o = mesh(p, mat.std({map: at2, metalness: .8, roughness: .35}), false); o.position.set(k.x, .118, k.z); tops.add(o); }); root.add(tops);
  const press = (f: (i: number) => number) => { keys.pose((p, i) => ({...p, y: p.y - f(i) * .022})); tops.children.forEach((o, i) => { o.position.y = .118 - f(i) * .022; }); };
  return {root, show, press, scr};
};
// top view of the real model, baked once, for the thousands of distant copies
export const bake = (gl: THREE.WebGLRenderer, c: THREE.Group, env: THREE.Texture) => {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 1.2; const l = new THREE.DirectionalLight(0xffffff, 1.2); l.position.set(-1, 2, -1); s.add(c, l);
  const cam = new THREE.OrthographicCamera(-.5, .5, .5, -.5, .1, 10); cam.position.y = 3; cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(256, 256, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2}); const tm = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(rt); gl.setClearColor(0x030405, 1); gl.clear(); gl.render(s, cam); gl.setRenderTarget(null); gl.toneMapping = tm; s.remove(c); return rt.texture;
};
