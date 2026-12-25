// Seeded procedural textures and materials.
import * as THREE from 'three';
export const rng = (seed: number) => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hash = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const cache = new Map<string, unknown>();
const memo = <T,>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', {willReadFrequently: false})!] as const; };
export const ctex = (c: HTMLCanvasElement, srgb = true, rep: [number, number] | null = null) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 1; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
// tiling fractal noise, 0..1; sx/sy stretch it (brushed metal)
export const fbm = (N: number, seed: number, f0: number, oct: number, sx = 1, sy = 1, gain = .55) => {
  const out = new Float32Array(N * N); let a = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const fx = Math.max(1, Math.round(f0 * sx * 2 ** o)), fy = Math.max(1, Math.round(f0 * sy * 2 ** o)), r = rng(seed + o * 101), g = new Float32Array(fx * fy).map(() => r());
    for (let y = 0; y < N; y++) { const v = y / N * fy, j = Math.floor(v), q = v - j, ty = q * q * (3 - 2 * q), j1 = (j + 1) % fy;
      for (let x = 0; x < N; x++) { const u = x / N * fx, i = Math.floor(u), p = u - i, tx = p * p * (3 - 2 * p), i1 = (i + 1) % fx;
        out[y * N + x] += a * ((g[j * fx + i] * (1 - tx) + g[j * fx + i1] * tx) * (1 - ty) + (g[j1 * fx + i] * (1 - tx) + g[j1 * fx + i1] * tx) * ty); } }
    tot += a; a *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
};
export const gray = (d: Float32Array, lo = 0, hi = 1, rep: [number, number] = [1, 1]) => {
  const N = Math.sqrt(d.length), b = new Uint8Array(N * N * 4);
  for (let i = 0; i < d.length; i++) { const v = Math.max(0, Math.min(255, (lo + (hi - lo) * d[i]) * 255)); b[i * 4] = b[i * 4 + 1] = b[i * 4 + 2] = v; b[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(b, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true; return t;
};
const smudge = (rep: number) => { const t = memo('sm', () => gray(fbm(512, 5, 6, 6), .82, 1.14)).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
const fine = (rep: number) => { const t = memo('fi', () => gray(fbm(512, 9, 64, 3), 0, 1)).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
const brushT = (rep: number) => { const t = memo('br', () => gray(fbm(512, 11, 4, 5, .5, 32), 0, 1)).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
type P = THREE.MeshStandardMaterialParameters;
const S = (p: P) => new THREE.MeshStandardMaterial(p);
export const mat = {
  std: S,
  gold: (p: P = {}) => S({color: 0xf0b765, metalness: 1, roughness: .26, roughnessMap: smudge(2), ...p}),
  copper: (p: P = {}) => S({color: 0xe08457, metalness: 1, roughness: .3, roughnessMap: smudge(2), bumpMap: brushT(2), bumpScale: .25, ...p}),
  alu: (p: P = {}) => S({color: 0xd3d7dc, metalness: 1, roughness: .33, roughnessMap: smudge(1), bumpMap: brushT(2), bumpScale: .3, ...p}),
  steel: (p: P = {}) => S({color: 0xaeb4bc, metalness: 1, roughness: .24, roughnessMap: smudge(2), ...p}),
  tin: (p: P = {}) => S({color: 0xc9cdd2, metalness: 1, roughness: .38, roughnessMap: smudge(3), ...p}),
  gunmetal: (p: P = {}) => S({color: 0x4a4e55, metalness: 1, roughness: .42, roughnessMap: smudge(1.5), bumpMap: fine(9), bumpScale: .10, ...p}),
  black: (p: P = {}) => S({color: 0x101114, metalness: 0, roughness: .5, roughnessMap: smudge(1.5), bumpMap: fine(8), bumpScale: .14, ...p}),
  epoxy: (p: P = {}) => S({color: 0x15161a, metalness: 0, roughness: .55, roughnessMap: smudge(1), bumpMap: fine(5), bumpScale: .16, ...p}),
  ferrite: (p: P = {}) => S({color: 0x3d4046, metalness: .25, roughness: .6, roughnessMap: smudge(1), bumpMap: fine(4), bumpScale: .4, ...p}),
  ceramic: (p: P = {}) => S({color: 0xb08a5c, metalness: 0, roughness: .4, ...p}),
  smudge, fine, brushT,
};
export const glow = (c: THREE.ColorRepresentation, power = 1, p: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(power), ...p});
export const FONT = 'Inter, "Liberation Sans", Arial, sans-serif';
