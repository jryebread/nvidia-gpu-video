// The GPU die: polished silicon with a 128 x 170 grid of cores (21,760) that can light up.
import * as THREE from 'three';
import {box, mesh} from '../engine/geo';
export const COLS = 128, ROWS = 170;
export type DieU = {uTime: {value: number}; uIdle: {value: number}; uFill: {value: THREE.Vector4}; uCol: {value: THREE.Color}; uHeat: {value: number}; uPow: {value: number}; uAlarm: {value: number}};
export const dieMaterial = () => {
  const u: DieU = {uTime: {value: 0}, uIdle: {value: .1}, uFill: {value: new THREE.Vector4()}, uCol: {value: new THREE.Color(.35, 1, .12)}, uHeat: {value: 0}, uPow: {value: 1}, uAlarm: {value: 0}};
  const m = new THREE.MeshStandardMaterial({color: 0x5a6070, metalness: 1, roughness: .13, emissive: 0xffffff});
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vC; uniform float uTime, uIdle, uHeat, uPow, uAlarm; uniform vec4 uFill; uniform vec3 uCol;
      float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
      .replace('#include <emissivemap_fragment>', `
      { vec2 G = vec2(${COLS}., ${ROWS}.), g = vC * G, c = floor(g), f = fract(g) - .5; float w = max(fwidth(g.x), fwidth(g.y));
        vec2 b = abs(fract(vC * vec2(2., 6.)) - .5); float gap = smoothstep(.485, .47, b.x) * smoothstep(.485, .465, b.y) * smoothstep(.012, .02, abs(vC.x - .5));
        vec2 q = abs(f) - .30; float d = max(q.x, q.y); float cell = mix(smoothstep(w * .7 + .02, -w * .7 - .02, d), .42, smoothstep(.45, 1.1, w));
        float hs = h2(c), tw = h2(c + floor(uTime * 9. + hs * 7.) * 13.7);
        // data soaks in from each edge that has its own supply (x: top, y: bottom, z: right, w: left)
        float n = h2(floor(c / 3.)) * .12;
        float e = max(max(smoothstep(0., .1, uFill.x - (1. - vC.y) - n), smoothstep(0., .1, uFill.y - vC.y - n)), max(smoothstep(0., .1, uFill.z - (1. - vC.x) - n), smoothstep(0., .1, uFill.w - vC.x - n)));
        float act = uIdle * (.3 + .7 * step(.82, tw)) + e * (.10 + .34 * hs + .95 * step(.72, tw)) * (.62 + .5 * h2(floor(c / vec2(16., 14.)) + 3.));
        vec3 em = mix(mix(uCol, uCol.brg * vec3(.6, .9, 1.) + vec3(.1, .3, .3), step(.86, hs) * .5), vec3(1., .12, .04), uAlarm) * act * uPow * cell * gap;
        float r = length((vC - .5) * vec2(.95, 1.1)); float T = uHeat * (1.12 - r * 1.05 + (h2(floor(c / 6.)) - .5) * .12);
        em += vec3(3.2, .75, .1) * pow(max(T, 0.), 2.2) * (.62 + .38 * cell * gap) + vec3(1.6, 1.1, .5) * pow(max(T - .55, 0.), 2.) * 2.2;
        totalEmissiveRadiance = em;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.55 + .5 * vec3(.75 + .25 * sin(hs * 6. + vC.x * 5.), .9, 1.1)), cell * gap); }`);
  };
  return {m, u};
};
export const die = (w = 2.4, d = 3.1, h = .08) => {
  const {m, u} = dieMaterial(), side = new THREE.MeshStandardMaterial({color: 0x30343c, metalness: .9, roughness: .3});
  const o = mesh(box(w, h, d), [side, side, m, side, side, side]);
  return {o, u, m};
};
