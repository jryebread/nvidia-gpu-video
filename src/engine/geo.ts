import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * .12, s = 2): THREE.BufferGeometry => new RoundedBoxGeometry(w, h, d, s, r);
export const box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d);
export const cyl = (r0: number, r1: number, h: number, n = 24): THREE.BufferGeometry => new THREE.CylinderGeometry(r0, r1, h, n);
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z);
export const merge = (gs: THREE.BufferGeometry[]) => { const a = gs.map((g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return h; }); return mergeGeometries(a, false)!; };
export const lathe = (pts: [number, number][], n = 32): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const extrude = (sh: THREE.Shape, depth: number, bevel = 0, seg = 2, curve = 12): THREE.BufferGeometry => scaleUv(new THREE.ExtrudeGeometry(sh, {depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: curve}), .1);
export const scaleUv = (g: THREE.BufferGeometry, k: number) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * k, a.getY(i) * k); return g; };
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], cast = true, receive = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = receive; return o; };
export const tube = (pts: THREE.Vector3[], r: number, seg = 64, rad = 10, tension = .5): THREE.BufferGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', tension), seg, r, rad);
// an instanced set whose items are re-posed each frame
const D = new THREE.Object3D();
export type Pose = {x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number};
export class Many {
  m: THREE.InstancedMesh;
  constructor(g: THREE.BufferGeometry, mt: THREE.Material | THREE.Material[], public items: Pose[], cast = true, receive = true) { this.m = new THREE.InstancedMesh(g, mt, items.length); this.m.castShadow = cast; this.m.receiveShadow = receive; this.m.frustumCulled = false; this.pose(); }
  pose(f?: (p: Pose, i: number) => Pose | null) {
    this.items.forEach((p, i) => { const q = f ? f(p, i) : p; if (!q) D.scale.setScalar(0); else { const s = q.s ?? 1; D.position.set(q.x, q.y, q.z); D.rotation.set(q.rx ?? 0, q.ry ?? 0, q.rz ?? 0); D.scale.set(s * (q.sx ?? 1), s * (q.sy ?? 1), s * (q.sz ?? 1)); } D.updateMatrix(); this.m.setMatrixAt(i, D.matrix); });
    this.m.instanceMatrix.needsUpdate = true; return this;
  }
  color(f: (i: number) => THREE.Color) { this.items.forEach((_, i) => this.m.setColorAt(i, f(i))); if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; return this; }
}
