// Captions: hand-broken lines, checked word for word against words.json. [brackets] mark the name being taught.
import {WORDS, type Word} from './engine/time';
import {FONT} from './engine/tex';
const LINES = `This is one pixel | on your screen, | this is the GPU | that controls | 8 million of them, | but how do you | build one?
Start with one | tiny calculator, | it works out | the color of | one pixel, | that's a [core,]
but your screen has | 8 million pixels, | and they change | 60 times a second, | so you copy that core | 20,000 times, | that's the [GPU] [chip,]
but now they're all | waiting for data, | it's like | 20,000 painters | sharing one bucket, | so you surround | the chip with memory, | and give every side | its own supply, | that's the [VRAM,]
but the chip runs on | about one volt, | and your wall | would fry it, | so you line up | rows of tiny | power converters, | that's the [VRM,]
but now you've got | a space heater | the size of a cracker, | so you press on | a hollow copper plate, | with liquid inside | that boils the heat away, | that's the [vapor] [chamber,]
but that heat still | needs somewhere to go, | so you add | metal fins, | and fans | to blast it out, | that's the [graphics] [card,]
but even that's too slow | for the best-looking games, | so it cheats, | it draws one pixel, | and AI guesses | the next 15, | that's [DLSS,]
and the top one costs | about 2,000 dollars, | that's [Nvidia,] | all that, | just to light up | something this small.`;
type Chunk = {s: number; e: number; words: (Word & {key: boolean})[]};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
let k = 0; export const CHUNKS: Chunk[] = LINES.split(/[|\n]/).map((l) => l.trim()).filter(Boolean).map((l) => { const ws = l.split(/\s+/).map((w) => { const g = WORDS[k++]; if (!g || norm(g.w) !== norm(w)) throw new Error(`caption mismatch at "${w}" in "${l}", voiceover has "${g?.w}"`); return {...g, w: g.w, key: w.startsWith('[')}; }); return {s: ws[0].s, e: ws[ws.length - 1].e, words: ws}; });
if (k !== WORDS.length) throw new Error(`captions cover ${k} of ${WORDS.length} words`);
CHUNKS.forEach((c, i) => { const n = CHUNKS[i + 1]; c.e = n ? Math.min(n.s, c.e + .45) : c.e + .1; });
// a written correction beside the spoken price: shops ask far more than the list price (December 2026)
const NOTE = {text: 'actually about $7,000 right now', s: WORDS.find((w) => w.w.startsWith('dollars'))!.s + .15, e: WORDS.find((w) => w.w.startsWith('just'))!.s - .1};
const drawNote = (g: CanvasRenderingContext2D, t: number, W: number, H: number) => {
  const a = Math.min(1, Math.max(0, (t - NOTE.s) / .18)) * Math.min(1, Math.max(0, (NOTE.e - t) / .18)); if (a <= 0) return;
  const S = W / 1080, px = 44 * S, y = H * .545 + (1 - a) * 14 * S; g.font = `700 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(NOTE.text).width + 56 * S, h = 82 * S;
  g.globalAlpha = a; g.fillStyle = 'rgba(8,9,11,.84)'; g.beginPath(); g.roundRect((W - w) / 2, y - h / 2, w, h, h / 2); g.fill(); g.lineWidth = 2.5 * S; g.strokeStyle = '#8dff5a'; g.stroke(); g.fillStyle = '#fff'; g.fillText(NOTE.text, W / 2, y + 2 * S); g.globalAlpha = 1;
};
export const drawCaption = (g: CanvasRenderingContext2D, t: number, W: number, H: number) => {
  drawNote(g, t, W, H);
  const c = CHUNKS.find((q) => t >= q.s - .03 && t < q.e - .03); if (!c) return; const S = W / 1080, px = 60 * S; g.font = `800 ${px}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const sp = px * .27, w = c.words.map((q) => g.measureText(q.w.replace(/,$/, '')).width), tot = w.reduce((a, b) => a + b, 0) + sp * (w.length - 1); let x = (W - tot) / 2; const y = H * .628;
  c.words.forEach((q, i) => { const a = Math.min(1, Math.max(0, (t - q.s + .05) / .07)); if (a > 0) { g.globalAlpha = a; const s = q.w.replace(/,$/, ''), dy = (1 - a) * 10 * S; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 16 * S; g.shadowOffsetY = 2 * S; g.lineWidth = 7 * S; g.strokeStyle = 'rgba(0,0,0,.62)'; g.strokeText(s, x, y + dy); g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = q.key ? '#8dff5a' : '#fff'; g.fillText(s, x, y + dy); } x += w[i] + sp; }); g.globalAlpha = 1;
};
