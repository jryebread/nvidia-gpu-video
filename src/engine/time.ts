import words from '../words.json';
export type Word = {w: string; s: number; e: number};
export const WORDS = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
// start (seconds) of the nth time a phrase is said
export const cue = (phrase: string, nth?: number, end = false): number => {
  const p = phrase.split(/\s+/).map(norm), hits: number[] = [];
  for (let i = 0; i + p.length <= WORDS.length; i++) if (p.every((x, j) => norm(WORDS[i + j].w) === x)) hits.push(end ? WORDS[i + p.length - 1].e : WORDS[i].s);
  if (nth === undefined && hits.length > 1) throw new Error(`cue "${phrase}" is said ${hits.length} times; pass nth`);
  const s = hits[nth ?? 0]; if (s === undefined) throw new Error(`cue not found: ${phrase}`); return s;
};
export const cueEnd = (p: string, nth?: number) => cue(p, nth, true);
export const c01 = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (x: number) => { x = c01(x); return x * x * (3 - 2 * x); };
export const io = (x: number, p = 3) => { x = c01(x); return x < .5 ? .5 * (2 * x) ** p : 1 - .5 * (2 - 2 * x) ** p; };
export const out = (x: number, p = 3) => 1 - (1 - c01(x)) ** p;
export const inn = (x: number, p = 3) => c01(x) ** p;
// 0..1 from time a over d seconds
export const pr = (t: number, a: number, d: number, e: (x: number) => number = ss) => e(c01((t - a) / d));
// an arrival with a small damped overshoot; reaches 1 at about 60% of d
export const spring = (t: number, a: number, d = .6, z = .5) => { const x = (t - a) / d; if (x <= 0) return 0; if (x > 3) return 1; const w = 7; return 1 - Math.exp(-w * z * x) * (Math.cos(w * Math.sqrt(1 - z * z) * x) + z / Math.sqrt(1 - z * z) * Math.sin(w * Math.sqrt(1 - z * z) * x)); };
// something dropped: accelerates into contact at a+d, then a tiny settle
export const drop = (t: number, a: number, d: number) => { const x = (t - a) / d; return x <= 0 ? 0 : x < 1 ? x * x : 1; };
export const kick = (t: number, a: number, f = 9, dec = 9) => t < a ? 0 : Math.sin((t - a) * f * 2 * Math.PI) * Math.exp(-(t - a) * dec);
export const pulse = (t: number, a: number, up: number, down: number) => t < a ? 0 : t < a + up ? (t - a) / up : Math.exp(-(t - a - up) / down);
// keyframed values in seconds, monotone-ish smooth between keys
export const keys = <T extends number | number[]>(t: number, ks: [number, T, ((x: number) => number)?][]): T => {
  if (t <= ks[0][0]) return ks[0][1]; const n = ks.length; if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 0; while (t > ks[i + 1][0]) i++;
  const [a, v] = ks[i], [b, w, e] = ks[i + 1], k = (e ?? ss)((t - a) / (b - a));
  return (Array.isArray(v) ? v.map((x, j) => lerp(x, (w as number[])[j], k)) : lerp(v as number, w as number, k)) as T;
};
// smooth camera path: Catmull-Rom through keys in time, so the camera never stops at a key
export const path = (t: number, ks: [number, number[]][]): number[] => {
  const n = ks.length; if (t <= ks[0][0]) return ks[0][1]; if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 0; while (t > ks[i + 1][0]) i++;
  const P = (j: number) => ks[Math.max(0, Math.min(n - 1, j))], [t0, a] = P(i - 1), [t1, b] = P(i), [t2, c] = P(i + 1), [t3, d] = P(i + 2), h = t2 - t1, u = (t - t1) / h;
  return b.map((_, k) => { const m1 = i === 0 ? 0 : (c[k] - a[k]) / (t2 - t0) * h, m2 = i + 2 > n - 1 ? 0 : (d[k] - b[k]) / (t3 - t1) * h; const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m2; });
};
export const wob = (t: number, s: number) => Math.sin(t * 1.1 + s * 5) * .6 + Math.sin(t * 2.3 + s * 9) * .3; // slow camera breathing
