import * as THREE from 'three';
import {board} from './board';
import {fins, pipes, chamberPlate, fan, shroud, backplate, bracket, FANZ} from './cooler';
// the finished card; explode(k) spreads its layers along the stacking axis, k 0..1
export const card = (withBoard = true) => {
  const root = new THREE.Group(), b = withBoard ? board() : null, F = fins(), P = pipes(), C = chamberPlate(), S = shroud(), B = backplate(), K = bracket(), fs = FANZ.map(() => fan());
  C.position.y = .3; const fanG = new THREE.Group(); fs.forEach((f, i) => { f.g.position.set(0, 0, FANZ[i]); f.spin.rotation.y = i; fanG.add(f.g); });
  const L = {back: B, board: new THREE.Group(), plate: C, cool: new THREE.Group(), fans: fanG, shroud: S.g}; if (b) L.board.add(b.root); K.position.set(0, 0, 15.4); L.board.add(K); L.cool.add(F.g, P);
  const y0 = {back: -.55, board: 0, plate: .3, cool: .25, fans: 5.7, shroud: 6}, dy = {back: -9.5, board: -4.6, plate: 1.6, cool: 7, fans: 13.6, shroud: 21};
  Object.values(L).forEach((g) => root.add(g));
  const explode = (k: (n: keyof typeof L) => number) => { for (const n of Object.keys(L) as (keyof typeof L)[]) L[n].position.y = y0[n] + dy[n] * k(n); };
  explode(() => 0);
  return {root, L, b, fins: F, fans: fs, shroud: S, explode, spin: (a: number) => fs.forEach((f, i) => { f.spin.rotation.y = -a + i; })};
};
