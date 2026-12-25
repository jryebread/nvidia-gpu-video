// A 4K panel you can fly into: one shader that is a photo from afar and red/green/blue stripes up close.
import * as THREE from 'three';
import {mat} from '../engine/tex';
import {rbox, box, at, mesh, merge} from '../engine/geo';
export const PITCH = 70 / 3840; // cm per pixel on a 31.5-inch 4K monitor
export const panel = (w: number, h: number, cols: number, rows: number, map: THREE.Texture | null) => {
  const u = {map: {value: map}, uG: {value: new THREE.Vector2(cols, rows)}, uC: {value: new THREE.Vector2(Math.floor(cols / 2), Math.floor(rows / 2))}, uHero: {value: new THREE.Color(1, 1, 1)}, uHeroP: {value: 1}, uR: {value: 0}, uP: {value: 1}, uSheen: {value: .02}, uT: {value: 0}, uFlick: {value: 0}, uDim: {value: 1}};
  const m = new THREE.ShaderMaterial({uniforms: u, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `layout(location = 1) out highp vec4 gInfo; varying vec2 vUv; varying vec3 vN, vP; uniform sampler2D map; uniform vec2 uG, uC; uniform vec3 uHero; uniform float uHeroP, uR, uP, uSheen, uT, uFlick, uDim;
      float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 n = normalize(vN); vec2 g = vUv * uG, c = floor(g), f = fract(g); float w = max(fwidth(g.x), fwidth(g.y));
        vec2 tg = fwidth(vUv) * vec2(textureSize(map, 0)); vec3 img = textureLod(map, w > .6 ? vUv : (c + .5) / uG, max(0., log2(max(tg.x, tg.y)) - .3)).rgb; img *= img * .35 + .75;
        float dist = length((c - uC) * vec2(1.)); float hero = step(dist, .5);
        float on = smoothstep(uR, uR * .72 - 1., dist + hh(c) * uR * .22) * uP; on *= 1. - uFlick * step(.5, hh(c + floor(uT * 60.)));
        vec3 col = mix(img * on, uHero * uHeroP, hero);
        // three rounded stripes in a black matrix
        float k = f.x * 3., i = floor(k); vec2 q = vec2((fract(k) - .5) / 3., f.y - .5), hs = vec2(.118, .415), r = vec2(.045);
        vec2 dd = abs(q) - hs + r; float d = length(max(dd, 0.)) + min(max(dd.x, dd.y), 0.) - r.x; float aa = max(w, .004);
        float ins = smoothstep(aa * .6, -aa * .6, d); vec3 ch = i < .5 ? vec3(1.2, .006, .004) : i < 1.5 ? vec3(.004, .72, .012) : vec3(.008, .05, 1.5);
        float lv = dot(col, i < .5 ? vec3(1., 0., 0.) : i < 1.5 ? vec3(0., 1., 0.) : vec3(0., 0., 1.));
        float edge = smoothstep(0., -.05, d); vec2 cell = q / hs;
        float dome = .55 + .75 * exp(-dot(cell * vec2(.9, .55), cell * vec2(.9, .55)) * 1.4);
        float weave = .9 + .1 * sin(q.y * 190.) * smoothstep(.02, .004, w);
        vec3 sub = ch * lv * .95 * dome * weave * mix(.55, 1., edge) * ins;
        // glass: a soft highlight on each dark stripe, light spilling from lit neighbours
        vec2 bev = normalize(q + 1e-4) * smoothstep(-.05, 0., d) * ins; float hl = max(0., dot(bev, normalize(vec2(-.5, .8))));
        vec3 dark = vec3(.010, .012, .016) + ch * .012 * ins + vec3(.10, .12, .15) * hl * .55 + vec3(.05) * smoothstep(.02, 0., abs(d)) * .35;
        vec2 sp = g - (uC + .5); float sd = length(max(abs(sp) - vec2(.32, .4), 0.)); dark += uHero * uHeroP * (.045 * exp(-sd * 3.) + .006 * exp(-sd * .8)) * (.35 + ins + hl);
        vec3 micro = sub + dark * smoothstep(.7, .1, w);
        // stripes finer than the sampling would shimmer, so they give way to a soft pixel grid, then to the plain picture
        vec2 gr = .5 + .5 * cos(f * 6.28318); vec3 far = col * .8 * mix(uDim, 1., smoothstep(.2, 1.1, w)) * (1. - .5 * smoothstep(.42, .2, w) * (1. - (1. - gr.x) * (1. - gr.y))); vec3 o = mix(micro, far, smoothstep(.09, .24, w));
        float fr = pow(1. - abs(dot(n, normalize(-vP))), 4.); o += vec3(.35, .42, .55) * (uSheen * .2 + fr * uSheen * 3.);
        gInfo = vec4(.5, .5, 0., 1.); gl_FragColor = vec4(o, 1.);
      }`});
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); return {o, u};
};
export const monitor = (map: THREE.Texture) => {
  const g = new THREE.Group(), p = panel(70, 39.375, 3840, 2160, map); p.u.uDim.value = .4; g.add(p.o);
  const body = mat.black({color: 0x0c0d0f, roughness: .42});
  g.add(mesh(merge([at(box(71.6, .7, 1.6), 0, 20.05, -.35), at(box(71.6, 1.6, 1.6), 0, -20.5, -.35), at(box(.8, 41, 1.6), 35.4, -.2, -.35), at(box(.8, 41, 1.6), -35.4, -.2, -.35), at(rbox(71.6, 41.7, 1.4, .5, 2), 0, -.45, -1.5)]), body));
  g.add(mesh(merge([at(rbox(7, 26, 1.6, .6), 0, -20, -3.6), at(rbox(30, 1, 20, .4), 0, -32.5, -4)]), mat.gunmetal()));
  return {g, ...p};
};
