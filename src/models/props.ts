// The scale gags: paintbrushes round one bucket, the cracker, the price tag.
import * as THREE from 'three';
import {canvas, ctex, mat, fbm, gray, rng, hash, FONT} from '../engine/tex';
import {rbox, box, cyl, at, mesh, merge, lathe, Many, extrude, tube, type Pose} from '../engine/geo';
export const brushGeo = (n: number) => ({ // 8 units tall, bristles up, foot at y = 0
  handle: lathe([[0, 0], [.13, .03], [.2, .25], [.24, .9], [.2, 2.2], [.13, 3.6], [.12, 4.4], [.19, 4.75], [.2, 4.9]], n),
  ferrule: lathe([[.215, 4.8], [.225, 4.85], [.225, 5.05], [.21, 5.08], [.21, 5.2], [.23, 5.23], [.23, 5.4], [.26, 5.9], [.29, 6]], n),
  hair: lathe([[.27, 5.95], [.33, 6.4], [.35, 6.8], [.31, 7.3], [.2, 7.7], [.08, 7.95], [0, 8]], n),
});
export const hairMat = (p: THREE.MeshStandardMaterialParameters = {}) => { const t = mat.brushT(1).clone(); t.rotation = Math.PI / 2; t.repeat.set(1, 3); t.needsUpdate = true; return mat.std({color: 0xffffff, roughness: .8, bumpMap: t, bumpScale: 4, ...p}); };
export const bucket = () => { // radius about 4, rim at y = 6
  const g = new THREE.Group(), pail = lathe([[0, .1], [2.9, .1], [3, 0], [3.05, .12], [3.3, 1.7], [3.36, 1.78], [3.3, 1.86], [3.72, 4.1], [3.79, 4.18], [3.74, 4.26], [4, 5.75], [4.14, 5.85], [4.14, 6.02], [4, 6.06], [3.9, 5.95], [2.95, .3], [0, .3]], 96);
  g.add(mesh(pail, mat.steel({roughness: .34, bumpMap: mat.brushT(1), bumpScale: .5})));
  const pm = mat.std({color: 0x04a6d8, roughness: .08, metalness: 0, emissive: 0x026a90, emissiveIntensity: .35}); const geo = new THREE.CircleGeometry(3.86, 96, 0, Math.PI * 2); const ring = new THREE.RingGeometry(.001, 3.86, 96, 40); geo.dispose(); at(ring, 0, 0, 0, -Math.PI / 2); const paint = mesh(ring, pm, false); paint.position.y = 5.25; g.add(paint);
  const p0 = ring.attributes.position.array.slice(); const ripple = (t: number, amp: number) => { const a = ring.attributes.position; for (let i = 0; i < a.count; i++) { const x = p0[i * 3], z = p0[i * 3 + 2], r = Math.hypot(x, z); a.setY(i, amp * .11 * Math.sin(r * 5.5 - t * 15) * Math.exp(-r * .35)); } a.needsUpdate = true; ring.computeVertexNormals(); };
  const drip = lathe([[0, -.02], [.16, 0], [.19, .5], [.15, 1.2], [.17, 1.6], [0, 1.6]], 16); const dr = [.4, 1.1, 2.1, 3.5, 4.6, 5.4].map((a, i) => { const h = 4.3 - hash(i) * 1.8; const o = mesh(drip, pm); o.position.set(Math.cos(a) * 4.1, h, Math.sin(a) * 4.1); o.scale.set(1.2, (6 - h) / 1.6, .55); o.rotation.y = -a + Math.PI / 2; return o; }); g.add(...dr);
  const w = tube([new THREE.Vector3(-4.15, 5.4, 0), new THREE.Vector3(-3.9, 4, 3), new THREE.Vector3(0, 2.8, 4.75), new THREE.Vector3(3.9, 4, 3), new THREE.Vector3(4.15, 5.4, 0)], .07, 60, 8); g.add(mesh(w, mat.steel()));
  return {g, paint, ripple, pm};
};
export const cracker = () => { // 2.7 cm square, .45 thick
  const g = new THREE.Group(), n = 110, W = 2.75, geo = new THREE.PlaneGeometry(W, W, n, n); at(geo, 0, 0, 0, -Math.PI / 2); const h = fbm(256, 31, 5, 5), p = geo.attributes.position, col: number[] = [];
  const toast = new THREE.Color();
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const u = x / W + .5, v = z / W + .5, e = Math.min(u, 1 - u, v, 1 - v) * W, nx = h[(Math.min(255, v * 255 | 0)) * 256 + Math.min(255, u * 255 | 0)];
    const sc = 1 - .035 * Math.abs(Math.sin((Math.abs(x) > Math.abs(z) ? z : x) * Math.PI / .275)); if (e < .2) { x *= 1 - (1 - sc) * (1 - e / .2); z *= 1 - (1 - sc) * (1 - e / .2); }
    let y = .36 + (nx - .5) * .13; y += .07 * Math.exp(-((e - .3) ** 2) / .012) * .5; y -= .3 * Math.max(0, 1 - e / .09) ** 2;
    let dd = 1; const r = Math.hypot(x, z); dd = Math.min(dd, r / .13); y -= .22 * Math.max(0, 1 - r / .13) ** .6; const c = Math.max(0, 1 - r / .4); y -= c * .06;
    p.setXYZ(i, x, y, z); const b = Math.min(1, Math.max(0, (nx - .5) * 3.4 + .25 + .75 * Math.max(0, 1 - e / .35))); toast.setRGB(.86, .53, .2).lerp(new THREE.Color(.50, .2, .05), b * .8); if (dd < 1) toast.multiplyScalar(.45 + .5 * dd); col.push(toast.r, toast.g, toast.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = mat.std({vertexColors: true, color: 0xffffff, roughness: .72, bumpMap: mat.fine(4), bumpScale: .7}); g.add(mesh(geo, m), mesh(at(rbox(W * .965, .2, W * .965, .08, 2), 0, .12, 0), mat.std({color: 0xc98a45, roughness: .8, bumpMap: mat.fine(3), bumpScale: .7})));
  const r = rng(5), salt: Pose[] = Array.from({length: 46}, () => { const x = (r() - .5) * 2.3, z = (r() - .5) * 2.3, u = x / W + .5, v = z / W + .5; return {x, z, y: .375 + (h[(v * 255 | 0) * 256 + (u * 255 | 0)] - .5) * .13, rx: r() * 3, ry: r() * 3, s: .4 + r() * .45}; }).filter((q) => Math.hypot(q.x, q.z) > .22);
  g.add(new Many(box(.06, .05, .055), mat.std({color: 0xf6ead6, roughness: .35}), salt).m); return {g, m};
};
export const tag = (price: string, small: string) => {
  const g = new THREE.Group(), s = new THREE.Shape(), w = 3.6, h = 5.6, c = .9; s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - c); s.lineTo(w / 2 - c, h / 2); s.lineTo(-w / 2 + c, h / 2); s.lineTo(-w / 2, h / 2 - c); s.closePath(); const o = new THREE.Path(); o.absarc(0, h / 2 - .75, .22, 0, 7, true); s.holes.push(o);
  const body = extrude(s, .07, .012, 1); g.add(mesh(body, mat.std({color: 0x8d877c, roughness: .8, bumpMap: mat.fine(4), bumpScale: .2})));
  const [cv, k] = canvas(576, 700); k.fillStyle = '#f1ead9'; k.fillRect(0, 0, 576, 700); k.fillStyle = '#17181b'; k.textAlign = 'center'; k.font = `800 158px ${FONT}`; k.fillText(price, 288, 380); k.font = `700 84px ${FONT}`; k.fillStyle = '#5a564c'; k.fillText(small, 288, 492); k.strokeStyle = '#17181b'; k.lineWidth = 7; k.strokeRect(60, 545, 456, .1);
  const f = mesh(new THREE.PlaneGeometry(3.4, 4.13), mat.std({map: ctex(cv), color: 0x8a8a8a, roughness: .8, bumpMap: mat.fine(4), bumpScale: .15}), false); f.position.set(0, -.62, .0725); g.add(f);
  const ring = mesh(new THREE.TorusGeometry(.3, .07, 12, 40), mat.gold()); ring.position.set(0, h / 2 - .75, .06); g.add(ring);
  g.children.forEach((q) => { q.position.y -= h / 2 - .75; }); // pivot at the hole
  return g;
};
