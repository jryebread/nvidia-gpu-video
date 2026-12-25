import * as THREE from 'three';
import {canvas, ctex, FONT, hash} from './tex';
const GI = 'layout(location = 1) out highp vec4 gInfo;';
// text that belongs to the scene
export const word = (s: string, h: number, color: string, power = 1.6, weight = 700) => { const [c, g] = canvas(1024, 320); g.font = `${weight} 230px ${FONT}`; const w = Math.min(1000, g.measureText(s).width + 30); g.clearRect(0, 0, 1024, 320); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 512, 170, 1000); const t = ctex(c); const m = new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide}); const o = new THREE.Mesh(new THREE.PlaneGeometry(h * 3.2, h), m); o.renderOrder = 6; return {o, m, w: w / 320 * h, base: m.color.clone()}; };
// soft camera-facing sprites (vapour, smoke, dust): x, y, z, size, alpha each frame
export class Puffs {
  o: THREE.Mesh; private g: THREE.InstancedBufferGeometry; private a: Float32Array; private c: Float32Array; m: THREE.ShaderMaterial;
  constructor(public n: number, add = false, hard = 0) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new Float32Array(n * 4); this.c = new Float32Array(n * 4);
    g.setAttribute('p', new THREE.InstancedBufferAttribute(this.a, 4)); g.setAttribute('k', new THREE.InstancedBufferAttribute(this.c, 4)); g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: {hard: {value: hard}},
      vertexShader: 'attribute vec4 p, k; varying vec2 v; varying vec4 vk; varying float s; void main(){ v = position.xy; vk = k; s = fract(p.x * 7.3 + p.w * 3.1); vec4 q = modelViewMatrix * vec4(p.xyz, 1.); q.xy += position.xy * p.w; gl_Position = projectionMatrix * q; if (k.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: `${GI} varying vec2 v; varying vec4 vk; varying float s; uniform float hard;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        void main(){ gInfo = vec4(0.); float r = length(v); float a = hard > .5 ? smoothstep(1., .8, r) : pow(max(0., 1. - r), 1.4) * mix(1., n(v * 2.2 + s * 40.) * .7 + n(v * 5. + s * 90.) * .5, .75); gl_FragColor = vec4(vk.rgb, clamp(a * vk.a, 0., 1.)); }`});
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5;
  }
  set(f: (i: number) => [number, number, number, number, number, number, number, number] | null) { for (let i = 0; i < this.n; i++) { const v = f(i); if (!v) { this.c[i * 4 + 3] = 0; continue; } this.a.set(v.slice(0, 4), i * 4); this.c.set(v.slice(4), i * 4); } (this.g.attributes.p as THREE.BufferAttribute).needsUpdate = true; (this.g.attributes.k as THREE.BufferAttribute).needsUpdate = true; }
}
// glowing line segments that face the camera: sparks, air, wires
export class Streaks {
  o: THREE.Mesh; private P: Float32Array; private Q: Float32Array; private C: Float32Array; private g: THREE.InstancedBufferGeometry;
  constructor(public n: number) { const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.P = new Float32Array(n * 4); this.Q = new Float32Array(n * 3); this.C = new Float32Array(n * 4); g.setAttribute('p', new THREE.InstancedBufferAttribute(this.P, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(this.Q, 3)); g.setAttribute('k', new THREE.InstancedBufferAttribute(this.C, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec4 p, k; attribute vec3 q; varying vec2 v; varying vec4 vk; void main(){ v = position.xy; vk = k; vec4 a = modelViewMatrix * vec4(p.xyz, 1.), b = modelViewMatrix * vec4(q, 1.); vec3 d = b.xyz - a.xyz, c = mix(a.xyz, b.xyz, position.x); vec3 s = normalize(cross(d + vec3(1e-5), c)); c += s * position.y * p.w; gl_Position = projectionMatrix * vec4(c, 1.); if (k.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: `${GI} varying vec2 v; varying vec4 vk; void main(){ gInfo = vec4(0.); gl_FragColor = vec4(vk.rgb, vk.a * smoothstep(1., 0., abs(v.y)) * smoothstep(0., .35, v.x) * smoothstep(1., .9, v.x)); }`});
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 5; }
  set(f: (i: number) => {a: [number, number, number]; b: [number, number, number]; w: number; c: [number, number, number]; o: number} | null) { for (let i = 0; i < this.n; i++) { const v = f(i); if (!v) { this.C[i * 4 + 3] = 0; continue; } this.P.set([...v.a, v.w], i * 4); this.Q.set(v.b, i * 3); this.C.set([...v.c, v.o], i * 4); } for (const k of ['p', 'q', 'k']) (this.g.attributes[k] as THREE.BufferAttribute).needsUpdate = true; }
}
// ballistic sparks thrown at time a from a point
export const spark = (i: number, t: number, a: number, at: number[], v: number, g: number, life = .5, up = .7) => { const d = t - a - hash(i, 9) * .05, L = life * (.35 + hash(i, 5)); if (d < 0 || d > L) return null; const th = hash(i, 1) * 6.283, el = up * (.15 + hash(i, 2)), s = v * (.3 + hash(i, 3)); const p = (q: number): [number, number, number] => [at[0] + Math.cos(th) * s * q, Math.max(.02, at[1] + s * el * q - g * q * q / 2), at[2] + Math.sin(th) * s * q]; const k = 1 - d / L; return {a: p(Math.max(0, d - .028)), b: p(d), k}; };
