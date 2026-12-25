// The circuit board, in centimetres. Layout follows published RTX 5090 board photos: 16 GDDR7 chips
// around the package (5 + 5 + 4 + 2), 19 core and 8 memory power phases, one 16-pin 12 V input.
import * as THREE from 'three';
import {canvas, ctex, mat, rng, FONT, hash} from '../engine/tex';
import {rbox, box, cyl, merge, at, mesh, Many, lathe, type Pose} from '../engine/geo';
import {die} from './die';
export const BW = 12.4, BD = 25, Y = 0;
const PX = 150;
export type Side = 'top' | 'bottom' | 'right' | 'left';
export const MEM: {x: number; z: number; side: Side; rot: number}[] = [
  ...[-2, -1, 0, 1, 2].map((i) => ({x: i * 1.36, z: -4.45, side: 'top' as Side, rot: 0})),
  ...[-2, -1, 0, 1, 2].map((i) => ({x: i * 1.36, z: 4.45, side: 'bottom' as Side, rot: 0})),
  ...[-1.5, -.5, .5, 1.5].map((i) => ({x: 4.1, z: i * 1.38, side: 'right' as Side, rot: 1})),
  ...[-.5, .5].map((i) => ({x: -4.1, z: i * 1.5, side: 'left' as Side, rot: 1})),
];
// phases: x, z of the inductor; dir = away from the chip
export const PHASES = [...Array.from({length: 10}, (_, i) => ({x: (i - 4.5) * 1.12, z: -6.25, dir: -1, core: true})), ...Array.from({length: 9}, (_, i) => ({x: (i - 4) * 1.12, z: 6.25, dir: 1, core: true})),
  ...[-1.5, -.5, .5, 1.5].flatMap((i) => [{x: i * 1.12 - 1.3, z: -9.7, dir: -1, core: false}, {x: i * 1.12 + 1.2, z: 9.7, dir: 1, core: false}])];

type Pt = [number, number];
const route = (a: Pt, b: Pt, first: 'z' | 'x', k: number): Pt[] => { // straight, 45 degrees, straight
  const [x0, z0] = a, [x1, z1] = b;
  if (first === 'z') { const s = Math.sign(z1 - z0), dx = Math.abs(x1 - x0), m = z0 + (z1 - z0 - s * dx) * k; return [a, [x0, m], [x1, m + s * dx], b]; }
  const s = Math.sign(x1 - x0), dz = Math.abs(z1 - z0), m = x0 + (x1 - x0 - s * dz) * k; return [a, [m, z0], [m + s * dz, z1], b];
};
export const TRACES: {side: Side; pts: Pt[]; mem: number}[] = [];
MEM.forEach((m, k) => { const n = 11; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5);
  const v = m.side === 'top' || m.side === 'bottom', s = m.side === 'top' || m.side === 'left' ? -1 : 1;
  const from: Pt = v ? [m.x * .8 + u * .92, s * 2.9] : [s * 2.6, m.z * .86 + u * 1.02], to: Pt = v ? [m.x + u * 1.02, s * 3.95] : [s * 3.6, m.z + u * 1.02];
  TRACES.push({side: m.side, mem: k, pts: route(from, to, v ? 'z' : 'x', .5)}); } });

const drawBoard = (mode: 'c' | 'orm' | 'b') => {
  const [cv, g] = canvas(BW * PX, BD * PX), X = (x: number) => (x + BW / 2) * PX, Z = (z: number) => (z + BD / 2) * PX, r = rng(4);
  const P = {c: {base: '#0b1210', plane: '#0d1614', tr: '#1c302a', pad: '#c79a55', silk: '#c9d2cf', via: '#24372f', hole: '#020303', tin: '#a9aeb3'},
    orm: {base: 'rgb(0,96,0)', plane: 'rgb(0,104,0)', tr: 'rgb(0,84,20)', pad: 'rgb(0,66,255)', silk: 'rgb(0,170,0)', via: 'rgb(0,80,60)', hole: 'rgb(0,220,0)', tin: 'rgb(0,90,255)'},
    b: {base: '#606060', plane: '#6a6a6a', tr: '#a8a8a8', pad: '#8c8c8c', silk: '#8c8c8c', via: '#8a8a8a', hole: '#000', tin: '#b0b0b0'}}[mode];
  g.fillStyle = P.base; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = P.plane; // copper pours under the mask
  for (let i = 0; i < 46; i++) { const x = r() * BW - BW / 2, z = r() * BD - BD / 2, w = .8 + r() * 3, h = .6 + r() * 2.4; g.beginPath(); g.moveTo(X(x) + 20, Z(z)); g.lineTo(X(x + w), Z(z)); g.lineTo(X(x + w), Z(z + h) - 20); g.lineTo(X(x + w) - 20, Z(z + h)); g.lineTo(X(x), Z(z + h)); g.lineTo(X(x), Z(z) + 20); g.fill(); }
  g.strokeStyle = P.tr; g.lineJoin = 'round'; g.lineCap = 'round';
  const line = (pts: Pt[], w: number) => { g.lineWidth = w * PX; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); };
  TRACES.forEach((t) => line(t.pts, .036));
  // length-matching squiggles between package and memory
  MEM.forEach((m, k) => { const v = m.side === 'top' || m.side === 'bottom', s = m.side === 'top' || m.side === 'left' ? -1 : 1; for (let j = 0; j < 3; j++) { const pts: Pt[] = []; for (let i = 0; i <= 26; i++) { const a = (i / 26 - .5) * 1.05, b = 3.55 + j * .11 + (i % 2 ? .035 : -.035); pts.push(v ? [m.x + a, s * (b - .3)] : [s * (b - .55), m.z + a]); } if (k % 2 === j % 2) line(pts, .02); } });
  // signal bundles running along the board
  for (let b = 0; b < 12; b++) { const x0 = (r() - .5) * 11, z0 = (r() - .5) * 23, sx = r() < .5 ? -1 : 1, sz = r() < .5 ? -1 : 1, L1 = .6 + r() * 3, d = .4 + r() * 1.4, L2 = 1 + r() * 4; for (let i = 0; i < 9; i++) { const o = i * .07; line([[x0 + o, z0 + sx * sz * o * 0], [x0 + o, z0 + sz * (L1 + sx * o * .41)], [x0 + o + sx * d, z0 + sz * (L1 + d + sx * o * .41)], [x0 + o + sx * d, z0 + sz * (L1 + d + L2)]], .026); } }
  // short bundle from the slot fingers to the package
  for (let i = 0; i < 26; i++) line(route([-6.1, 2.2 + i * .22], [-2.7, 1.9 + i * .042], 'x', .55 - i * .008), .03);
  const dot = (x: number, z: number, a: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), a * PX, 0, 7); g.fill(); };
  for (let i = 0; i < 2600; i++) { const x = (r() - .5) * 12.1, z = (r() - .5) * 24.6; dot(x, z, .034, P.via); dot(x, z, .013, P.hole); }
  for (let i = 0; i < 40; i++) { const x = (r() - .5) * 11, z = (r() - .5) * 23, n = 4 + r() * 8; for (let a = 0; a < n; a++) for (let b = 0; b < 3; b++) { dot(x + a * .1, z + b * .1, .034, P.via); dot(x + a * .1, z + b * .1, .013, P.hole); } }
  const pad = (x: number, z: number, w: number, h: number, c = P.pad) => { g.fillStyle = c; g.fillRect(X(x - w / 2), Z(z - h / 2), w * PX, h * PX); };
  const silk = (x: number, z: number, w: number, h: number) => { g.strokeStyle = P.silk; g.lineWidth = 2.2; g.strokeRect(X(x - w / 2), Z(z - h / 2), w * PX, h * PX); };
  const txt = (s: string, x: number, z: number, px: number, rot = 0) => { g.save(); g.translate(X(x), Z(z)); g.rotate(rot); g.fillStyle = P.silk; g.font = `500 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
  // bare landing pads: memory balls, inductor and power-stage lands
  MEM.forEach((m, k) => { const w = m.rot ? 1.4 : 1.2, h = m.rot ? 1.2 : 1.4; silk(m.x, m.z, w + .1, h + .1); for (let a = 0; a < 10; a++) for (let b = 0; b < 12; b++) if (b < 5 || b > 6) dot(m.x + (a - 4.5) * (m.rot ? .125 : .105), m.z + (b - 5.5) * (m.rot ? .09 : .105), .027, P.pad); txt('M' + (k + 1), m.x + (m.rot ? 0 : -.0), m.z + h / 2 + .13, 13); });
  PHASES.forEach((p, i) => { pad(p.x - .3, p.z, .22, .7); pad(p.x + .3, p.z, .22, .7); silk(p.x, p.z, 1.0, 1.0); pad(p.x, p.z + p.dir * .95, .42, .42); for (let q = -2; q <= 2; q++) { pad(p.x + q * .1, p.z + p.dir * .95 - .3, .05, .08); pad(p.x + q * .1, p.z + p.dir * .95 + .3, .05, .08); } if (p.core) { dot(p.x - .15, p.z + p.dir * 1.85, .07, P.pad); dot(p.x + .15, p.z + p.dir * 1.85, .07, P.pad); g.strokeStyle = P.silk; g.lineWidth = 2.2; g.beginPath(); g.arc(X(p.x), Z(p.z + p.dir * 1.85), .4 * PX, 0, 7); g.stroke(); } txt('L' + (i + 1), p.x + .36, p.z - p.dir * .6, 12); });
  silk(0, 0, 5.75, 6.45);
  for (const [x, z] of [[-3.3, -3.75], [3.3, -3.75], [-3.3, 3.75], [3.3, 3.75], [-5.6, -11.9], [5.6, -7.9], [-5.6, 11.9], [5.6, 11.5], [-5.6, -7.6]] as Pt[]) { dot(x, z, .33, P.tin); dot(x, z, .17, P.hole); }
  // slot fingers
  for (let i = 0; i < 41; i++) if (i < 6 || i > 7) pad(-5.85, 1.2 + i * .2, .62, .13);
  for (let i = 0; i < 70; i++) { const x = (r() - .5) * 11, z = (r() - .5) * 23; pad(x - .07, z, .06, .09, P.tin); pad(x + .07, z, .06, .09, P.tin); txt((r() < .5 ? 'C' : 'R') + ((r() * 900) | 0), x, z + .12, 11); }
  txt('PG144  A03', -4.4, -10.4, 22); txt('12V-2x6', 4.6, -9.4, 18, 0); txt('GDDR7 32GB 512-BIT', 3.6, 8.9 + .0, 14, 0);
  return ctex(cv, mode === 'c');
};

const label = (w: number, h: number, px: number, f: (g: CanvasRenderingContext2D, W: number, H: number) => void) => { const [c, g] = canvas(w * px, h * px); f(g, c.width, c.height); return ctex(c); };
export const chipTop = (bg: string, ink: string, lines: [string, number][], dot = true) => label(1.2, 1.4, 160, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.textAlign = 'left'; let y = H * .3; for (const [t, s] of lines) { g.font = `500 ${s}px ${FONT}`; g.fillText(t, W * .12, y); y += s * 1.5; } if (dot) { g.beginPath(); g.arc(W * .13, H * .1, 7, 0, 7); g.fill(); } });

export const board = () => {
  const root = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({map: drawBoard('c'), roughnessMap: drawBoard('orm'), roughness: 1, metalness: 1, bumpMap: drawBoard('b'), bumpScale: 1.6}); top.metalnessMap = top.roughnessMap;
  const edge = mat.std({color: 0x3a3a26, roughness: .7});
  const pcb = mesh(at(box(BW, .16, BD), 0, -.08, 0), [edge, edge, top, mat.std({color: 0x0a1110, roughness: .4}), edge, edge]); root.add(pcb);
  const tab = mesh(at(box(.55, .16, 8.4), -BW / 2 - .27, -.08, 5.25), [edge, edge, mat.gold({roughness: .3}), edge, edge, edge]); root.add(tab);

  // package
  const pack = new THREE.Group(); root.add(pack);
  const [sc, sg] = canvas(900, 1010); sg.fillStyle = '#10201a'; sg.fillRect(0, 0, 900, 1010); const r = rng(8);
  sg.strokeStyle = '#1a3128'; sg.lineWidth = 2; for (let i = 0; i < 260; i++) { const a = r() * 6.28, c = Math.cos(a), s = Math.sin(a); sg.beginPath(); sg.moveTo(450 + c * 215, 505 + s * 270); sg.lineTo(450 + c * 330, 505 + s * 385); sg.lineTo(450 + c * 620, 505 + s * 560 + (r() - .5) * 60); sg.stroke(); }
  sg.fillStyle = '#c9a05c'; for (const [x, y] of [[24, 24], [858, 24], [24, 968], [858, 968]]) sg.fillRect(x, y, 18, 18); sg.beginPath(); sg.moveTo(20, 60); sg.lineTo(20, 100); sg.lineTo(60, 60); sg.fill();
  const sub = mesh(at(rbox(5.6, .13, 6.3, .02, 1), 0, .065 + .03, 0), mat.std({map: ctex(sc), roughness: .36, metalness: .1})); pack.add(sub);
  // UVs of a rounded box repeat per face, so the art goes on a thin top sheet
  (sub.material as THREE.MeshStandardMaterial).map = null; (sub.material as THREE.MeshStandardMaterial).color.set(0x10201a);
  const sheet = mesh(at(new THREE.PlaneGeometry(5.52, 6.22), 0, .162, 0, -Math.PI / 2), mat.std({map: ctex(sc), roughness: .34, metalness: .1}), false); pack.add(sheet);
  const fill = mesh(at(merge([at(new THREE.CylinderGeometry(1, 1.06, 1, 4, 1), 0, 0, 0, 0, Math.PI / 4)]), 0, 0, 0), mat.std({color: 0x0b0b0b, roughness: .62})); fill.scale.set(2.52 / 1.414 , .05, 3.22 / 1.414); fill.position.y = .185; pack.add(fill);
  const d = die(); d.o.position.y = .16 + .05 + .04; pack.add(d.o);
  const capItems: Pose[] = []; for (let i = 0; i < 17; i++) for (const s of [-1, 1]) capItems.push({x: (i - 8) * .22, y: .19, z: s * 1.95, ry: Math.PI / 2}, {x: (i - 8) * .22, y: .19, z: s * 2.13, ry: Math.PI / 2}); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) capItems.push({x: s * 1.62, y: .19, z: (i - 7.5) * .2}, {x: s * 1.8, y: .19, z: (i - 7.5) * .2});
  const mlccBody = box(.1, .05, .06), mlccEnd = merge([at(box(.022, .054, .064), -.05, 0, 0), at(box(.022, .054, .064), .05, 0, 0)]);
  pack.add(new Many(mlccBody, mat.ceramic({color: 0x8d6b47}), capItems, false).m, new Many(mlccEnd, mat.tin(), capItems, false).m);

  // memory
  const memG = rbox(1.2, .085, 1.4, .012, 1), memS = box(1.2, .03, 1.4), memT = at(new THREE.PlaneGeometry(1.17, 1.37), 0, .0875 + .03 + .0015, 0, -Math.PI / 2);
  const memTop = mat.std({map: chipTop('#17181c', '#8f949c', [['GDDR7', 26], ['16Gb  28Gbps', 17], ['K4V 2541', 17], ['KOREA', 13]]), roughness: .5, bumpMap: mat.fine(5), bumpScale: .16});
  const memItems: Pose[] = MEM.map((m) => ({x: m.x, y: .03, z: m.z, ry: m.rot ? Math.PI / 2 : 0}));
  const mem = [new Many(at(memG, 0, .045 + .03, 0), mat.epoxy({color: 0x17181c}), memItems), new Many(at(memS, 0, .015, 0), mat.std({color: 0x14281f, roughness: .5}), memItems), new Many(memT, memTop, memItems, false)];
  mem.forEach((m) => root.add(m.m));

  // power phases: inductor, power stage, bulk capacitor, ceramics
  const indG = merge([rbox(.9, .5, .9, .05, 2)]), indItems: Pose[] = PHASES.map((p) => ({x: p.x, y: .27, z: p.z, s: p.core ? 1 : .82}));
  const indTop = mat.std({color: 0xffffff, map: label(1, 1, 160, (g, W, H) => { g.fillStyle = '#43464c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${hash(i) < .5 ? '20,20,24' : '120,124,130'},.25)`; g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2, 2); } g.fillStyle = '#c4c8ce'; g.font = `600 44px ${FONT}`; g.textAlign = 'center'; g.fillText('R10', W / 2, H * .6); }), roughness: .55, metalness: .2});
  const clips = merge([at(box(.16, .02, .62), -.3, .252, 0), at(box(.16, .02, .62), .3, .252, 0), at(box(.02, .5, .5), -.455, 0, 0), at(box(.02, .5, .5), .455, 0, 0)]);
  const mosItems: Pose[] = PHASES.map((p) => ({x: p.x, y: .055, z: p.z + p.dir * .95, ry: p.dir > 0 ? Math.PI : 0}));
  const mosT = mat.std({map: label(1, 1, 128, (g, W, H) => { g.fillStyle = '#141518'; g.fillRect(0, 0, W, H); g.fillStyle = '#b9bdc4'; g.fillRect(W * .2, H * .2, W * .6, H * .42); g.fillStyle = '#7c8088'; g.font = `500 14px ${FONT}`; g.textAlign = 'center'; g.fillText('SPS 90A', W / 2, H * .84); g.beginPath(); g.arc(12, 12, 4, 0, 7); g.fill(); }), roughness: .4, metalness: .35});
  const core = PHASES.filter((p) => p.core), capI: Pose[] = core.map((p) => ({x: p.x, y: 0, z: p.z + p.dir * 1.85}));
  const canG = lathe([[0, .04], [.33, .04], [.33, .1], [.305, .13], [.305, .62], [.28, .68], [.24, .7], [0, .7]], 28), baseG = at(rbox(.7, .08, .7, .03, 1), 0, .04, 0);
  const canTop = at(new THREE.CircleGeometry(.25, 28), 0, .7015, 0, -Math.PI / 2);
  const canTopM = mat.std({map: label(1, 1, 128, (g, W, H) => { g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, W, H); g.fillStyle = '#31508c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * .27); g.lineTo(0, H * .27); g.fill(); g.fillStyle = '#26282c'; g.font = `600 22px ${FONT}`; g.textAlign = 'center'; g.fillText('560', W / 2, H * .55); g.fillText('2.5V', W / 2, H * .75); }), roughness: .35, metalness: .7});
  const cerItems: Pose[] = PHASES.flatMap((p) => [-.36, -.18, 0, .18, .36].map((o) => ({x: p.x + o, y: .06, z: p.z + p.dir * (p.core ? 1.36 : 1.42), ry: Math.PI / 2, s: 1.35})));
  const vrm = {ind: [new Many(indG, mat.ferrite(), indItems), new Many(at(new THREE.PlaneGeometry(.4, .4), 0, .2525, 0, -Math.PI / 2), indTop, indItems, false), new Many(clips, mat.tin(), indItems)],
    mos: [new Many(rbox(.62, .09, .56, .01, 1), mat.epoxy(), mosItems), new Many(at(new THREE.PlaneGeometry(.6, .54), 0, .0465, 0, -Math.PI / 2), mosT, mosItems, false)],
    can: [new Many(canG, mat.alu({roughness: .3}), capI), new Many(baseG, mat.black(), capI), new Many(canTop, canTopM, capI, false)],
    cer: [new Many(mlccBody, mat.ceramic({color: 0x9a7650}), cerItems), new Many(mlccEnd, mat.tin(), cerItems)]};
  Object.values(vrm).flat().forEach((m) => root.add(m.m));

  // small parts everywhere else
  const R = rng(21), clear = (x: number, z: number) => !(Math.abs(x) < 3.1 && Math.abs(z) < 3.4) && !MEM.some((m) => Math.abs(x - m.x) < .95 && Math.abs(z - m.z) < .95) && !PHASES.some((p) => Math.abs(x - p.x) < .68 && (z - p.z) * p.dir > -.65 && (z - p.z) * p.dir < 2.4) && !(x > 3.4 && z < -9.3) && !(x < -5.2 && z > .8 && z < 9.8) && z < 10.6 && !(Math.abs(Math.abs(x) - 3.3) < .5 && Math.abs(Math.abs(z) - 3.75) < .5);
  const small: Pose[] = [], res: Pose[] = [];
  for (let k = 0; k < 240; k++) { const x = (R() - .5) * 11.4, z = (R() - .5) * 23.6, n = 1 + (R() * 5 | 0), v = R() < .5; for (let i = 0; i < n; i++) { const a = x + (v ? i * .13 : 0), b = z + (v ? 0 : i * .13); if (clear(a, b)) (R() < .6 ? small : res).push({x: a, y: .035, z: b, ry: v ? Math.PI / 2 : 0, s: .8 + (n < 3 ? .5 : 0)}); } }
  root.add(new Many(mlccBody, mat.ceramic(), small, false).m, new Many(mlccEnd, mat.tin(), small, false).m, new Many(mlccBody, mat.black(), res, false).m, new Many(mlccEnd, mat.tin(), res, false).m);
  // controller and BIOS chips with leads
  const ic = (x: number, z: number, w: number, dd: number, name: string) => { const g = new THREE.Group(); g.add(mesh(at(rbox(w, .12, dd, .015, 1), 0, .09, 0), mat.epoxy())); const n = Math.round(w / .1) - 1, L: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) L.push(at(box(.045, .02, .12), (i - (n - 1) / 2) * .1, .015, s * (dd / 2 + .05))); g.add(mesh(merge(L), mat.tin(), false)); const t = mesh(at(new THREE.PlaneGeometry(w * .95, dd * .95), 0, .1515, 0, -Math.PI / 2), mat.std({map: label(w, dd, 180, (c, W, H) => { c.fillStyle = '#16171a'; c.fillRect(0, 0, W, H); c.fillStyle = '#8b9098'; c.font = `500 ${H * .2}px ${FONT}`; c.fillText(name, W * .12, H * .48); c.fillText('2544 A1', W * .12, H * .75); }), roughness: .5}), false); g.add(t); g.position.set(x, 0, z); root.add(g); };
  ic(-4.6, -4.6, .9, .9, 'PWM 24P'); ic(-4.7, 4.4, .7, .5, 'W25Q'); ic(4.9, -3.9, .55, .5, 'MP29'); ic(4.8, 4.3, .8, .6, 'INA32'); ic(-4.9, -2.7, .6, .5, 'CLK'); ic(5.2, 9.4, .5, .4, 'TMP');
  // 16-pin 12 V input
  const con = new THREE.Group(), hs: THREE.BufferGeometry[] = [at(rbox(1.1, .95, 2.2, .05, 1), 0, .475, 0)]; con.add(mesh(merge(hs), mat.black({color: 0x17181b})));
  const holes: THREE.BufferGeometry[] = [], pins: THREE.BufferGeometry[] = []; for (let i = 0; i < 6; i++) for (const y of [.3, .62]) { holes.push(at(rbox(.02, .25, .25, .04, 1), .551, y, (i - 2.5) * .31)); pins.push(at(box(.02, .1, .1), .564, y, (i - 2.5) * .31)); } con.add(mesh(merge(holes), mat.std({color: 0x020203, roughness: .9})), mesh(merge(pins), mat.gold())); con.position.set(5.5, 0, -10.9); root.add(con);
  // display outputs and bracket
  const io = new THREE.Group(); [[-3.9, 1.65], [-1.5, 1.65], [.9, 1.65], [3.3, 1.5]].forEach(([x, w], i) => { io.add(mesh(at(rbox(w, .62, 1.7, .06, 1), x, .33, 11.55), mat.steel({roughness: .34}))); io.add(mesh(at(rbox(w * .8, .36, .1, .05, 1), x, .33, 12.4), mat.std({color: i === 3 ? 0x101010 : 0x08090a, roughness: .8}))); }); root.add(io);
  return {root, pcb, pack, die: d, mem, memItems, vrm, phases: PHASES, con, sheet};
};
// ribbons of light that run along the memory traces: uHead per side
export const flows = () => {
  const pos: number[] = [], uv: number[] = [], sd: number[] = [], S = {top: 0, bottom: 1, right: 2, left: 3};
  TRACES.forEach((t, k) => { let L = 0; const len = [0]; for (let i = 1; i < t.pts.length; i++) { L += Math.hypot(t.pts[i][0] - t.pts[i - 1][0], t.pts[i][1] - t.pts[i - 1][1]); len.push(L); }
    for (let i = 1; i < t.pts.length; i++) { const [a, b] = [t.pts[i - 1], t.pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * .03, nz = dx / l * .03, u0 = 1 - len[i - 1] / L, u1 = 1 - len[i] / L;
      const q = (p: Pt, s: number, u: number) => { pos.push(p[0] + nx * s, .012, p[1] + nz * s); uv.push(u, s); sd.push(S[t.side], k); };
      q(a, -1, u0); q(b, -1, u1); q(b, 1, u1); q(a, -1, u0); q(b, 1, u1); q(a, 1, u0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 2));
  const u = {uOn: {value: new THREE.Vector4()}, uTime: {value: 0}, uCol: {value: new THREE.Color(.05, .75, 1)}, uPow: {value: 3}};
  const m = new THREE.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec2 sd; varying vec2 vUv, vS; void main(){ vUv = uv; vS = sd; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `layout(location = 1) out highp vec4 gInfo; varying vec2 vUv, vS; uniform vec4 uOn; uniform float uTime, uPow; uniform vec3 uCol;
      void main(){ gInfo = vec4(0.); float on = vS.x < .5 ? uOn.x : vS.x < 1.5 ? uOn.y : vS.x < 2.5 ? uOn.z : uOn.w; float head = smoothstep(0., .05, on * 1.1 - vUv.x);
        float p = fract(vUv.x * 1.6 - uTime * 2.6 + fract(sin(vS.y * 12.9) * 437.)); float k = smoothstep(1., .1, abs(vUv.y)) * head * (.22 + 1.5 * pow(p, 5.)); gl_FragColor = vec4(uCol * uPow * k, 1.); }`});
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; return {o, u};
};
