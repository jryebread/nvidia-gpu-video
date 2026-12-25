// The film camera. Each frame is the average of N full renders ("samples") in linear light. Every
// sample moves time inside the shutter (motion blur), the eye across the aperture (real depth of
// field), the key light across its softbox (soft shadows) and the pixel grid (anti-aliasing).
// Each sample also gets screen-space ambient occlusion and one screen-space reflection ray per
// pixel, jittered by roughness, so the average is a glossy reflection of the actual scene.
// Then bloom, tone map (once), vignette and grain. Everything is a pure function of the frame.
import * as THREE from 'three';
import {useFlatEnv} from './studio';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

// Every built-in material also writes normal, reflectivity and roughness to a second target.
const G = THREE.ShaderChunk as unknown as Record<string, string>;
if (!G.dithering_pars_fragment.includes('gInfo')) {
  G.dithering_pars_fragment += '\nlayout(location = 1) out highp vec4 gInfo;\n';
  G.opaque_fragment += `
  #if defined(STANDARD)
    #ifdef OPAQUE
      { vec3 gf = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor); gInfo = vec4(normal.xy * .5 + .5, clamp(max(gf.r, max(gf.g, gf.b)), 0., 1.), roughnessFactor); }
    #else
      gInfo = vec4(0.);
    #endif
  #elif defined(OPAQUE)
    gInfo = vec4(.5, .5, 0., 1.);
  #else
    gInfo = vec4(0.);
  #endif`;
}
// Custom ShaderMaterials add this and set gInfo themselves (vec4(0) when transparent).
export const GINFO = 'layout(location = 1) out highp vec4 gInfo;';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export type Look = {
  focus: number;        // world distance in focus
  aperture?: number;    // lens radius in world units (0 = pinhole)
  exposure?: number;
  ao?: number; aoRadius?: number;       // strength, world radius
  ssr?: number;                          // reflection strength
  bloom?: number; bloomThreshold?: number; bloomRadius?: number;
  vignette?: number;
  shiftY?: number;      // moves the picture up (+) by this fraction of its height
  fade?: number;        // 0..1 to black
};
export type Stage = {scene: THREE.Scene; camera: THREE.PerspectiveCamera; key?: THREE.SpotLight | THREE.DirectionalLight; keySize?: number};
export type Shot = Stage & {update: (t: number) => Look; shutter?: number; samples?: number};

const GATHER = `
  uniform sampler2D tC, tI, tD; uniform mat4 P, Pi; uniform vec2 px; uniform float seed, ao, aoR, ssr; varying vec2 vUv;
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec3 vpos(vec2 uv){ float d = texture2D(tD, uv).r; vec4 q = Pi * vec4(uv * 2. - 1., d * 2. - 1., 1.); return q.xyz / q.w; }
  void main(){
    vec4 c = texture2D(tC, vUv); float d = texture2D(tD, vUv).r;
    vec3 col = min(c.rgb, vec3(24.)); if (any(isnan(col))) col = vec3(0.);
    if (d < 1.) {
      vec4 inf = texture2D(tI, vUv); vec3 p = vpos(vUv);
      vec3 n; n.xy = inf.xy * 2. - 1.; n.z = sqrt(max(0.02, 1. - dot(n.xy, n.xy))); n = normalize(n);
      float r1 = ign(gl_FragCoord.xy + seed * 5.588238), r2 = ign(gl_FragCoord.yx + 37. + seed * 7.2387);
      if (ao > 0. && inf.b > 0.) {
        float occ = 0.; float R = aoR * P[1][1] / -p.z * .5; R = min(R, .18);
        for (int i = 0; i < 5; i++) {
          float a = (float(i) + r1) * 2.39996 + r2 * 6.2831, q = (float(i) + r2) / 5.;
          vec2 o = vec2(cos(a) * px.y / px.x * 0. + cos(a), sin(a)) * R * q; o.x *= px.x / px.y;
          vec3 v = vpos(vUv + o) - p; float l = length(v) + 1e-5;
          occ += max(0., dot(n, v / l) - .08) * smoothstep(aoR * 1.6, aoR * .3, l);
        }
        col *= mix(vec3(1.), vec3(max(0., 1. - occ * .42)), ao);
      }
      float rough = inf.a;
      if (ssr > 0. && rough < .62 && inf.b > .02) {
        vec3 v = normalize(p);
        // jitter the normal by roughness (one ray per sample; the samples average to a lobe)
        float a = r1 * 6.2831, rr = rough * rough * sqrt(r2) * .9;
        vec3 t = normalize(cross(n, abs(n.y) < .9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.))), b = cross(n, t);
        vec3 h = normalize(n + (t * cos(a) + b * sin(a)) * rr), r = reflect(v, h);
        if (r.z < .75) {
          float len = -p.z * .75, st = len / 14.; vec3 q = p + n * -p.z * .002; float hit = 0.; vec2 huv;
          float s = st * (.15 + r1 * .85);
          for (int i = 0; i < 14; i++) {
            vec3 e = q + r * s; vec4 k = P * vec4(e, 1.); vec2 uv = k.xy / k.w * .5 + .5;
            if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. || e.z > -.001) break;
            float z = vpos(uv).z, dz = z - e.z;
            if (dz > 0. && dz < st * 1.6 + s * .12) { hit = 1.; huv = uv; break; }
            s += st;
          }
          if (hit > 0.) {
            vec2 ed = smoothstep(vec2(0.), vec2(.08), huv) * smoothstep(vec2(1.), vec2(.92), huv);
            float F = inf.b + (max(1. - rough, inf.b) - inf.b) * pow(1. - max(0., dot(-v, h)), 5.);
            vec3 hc = min(texture2D(tC, huv).rgb, vec3(12.));
            float m = max(c.r, max(c.g, c.b)); vec3 tint = inf.b > .3 && m > .001 ? mix(vec3(1.), c.rgb / m, .75) : vec3(1.);
            float k = ssr * hit * ed.x * ed.y * smoothstep(.62, .35, rough) * F;
            col = col * (1. - k * .6) + hc * tint * k;
          }
        }
      }
    }
    gl_FragColor = vec4(col, 1.);
  }`;
// finishes each sample's share of the lens blur, so few samples still give smooth discs
const DOF = `
  uniform sampler2D tC, tD; uniform mat4 Pi; uniform vec2 px, jit; uniform float seed, inv, ap, focus, scale; varying vec2 vUv;
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float vz(vec2 uv){ float d = texture2D(tD, uv).r; vec4 q = Pi * vec4(0., 0., d * 2. - 1., 1.); return -q.z / q.w; }
  float coc(float z){ return ap * abs(z - focus) / z * scale; }  // fraction of frame height
  void main(){
    // the texel whose jittered centre lies nearest this output pixel, weighted by how near
    vec2 P = vUv * px, tc = floor(P - jit) + .5, dd = (tc + jit - P) * inv, uv = clamp(tc / px, vec2(0.), vec2(1.)); float W = inv > 1.01 ? .12 + exp(-dot(dd, dd) * 1.9) : 1.;
    vec3 c = texture2D(tC, uv).rgb; float w = 1.;
    if (ap > 0.) {
      float z = vz(uv), r = min(coc(z), .03);
      if (r * px.y > .8 * inv * .5 + .3) {
        float a0 = fract(ign(gl_FragCoord.xy + seed * 5.588238) ) * 6.2831;
        for (int i = 0; i < 7; i++) {
          float a = a0 + float(i) * 2.39996, q = sqrt((float(i) + .7) / 7.) * r; vec2 o = vec2(cos(a) * px.y / px.x, sin(a)) * q;
          float zz = vz(uv + o); float cw = zz < z ? smoothstep(q * .5, q, coc(zz)) : 1.;
          c += texture2D(tC, uv + o).rgb * cw; w += cw;
        }
      }
    }
    c /= w; W /= 1. + .3 * max(c.r, max(c.g, c.b)); // very bright samples count a little less, which keeps glints from sparkling
    gl_FragColor = vec4(c * W, W);
  }`;
const OUT = `
  uniform sampler2D t; uniform vec2 px; uniform float vig, grain, seed, fade; varying vec2 vUv;
  float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec3 c = texture2D(t, vUv).rgb;
    vec2 q = (vUv - .5) * vec2(1., .9); c *= mix(1., smoothstep(.85, .2, length(q)), vig); c *= 1. - fade;
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float g = h(gl_FragCoord.xy + seed * 17.13) + h(gl_FragCoord.xy + seed * 31.7 + 91.) - 1.;
    gl_FragColor.rgb += g * grain;
  }`;

export class Lens {
  gl: THREE.WebGLRenderer; W: number; H: number; w: number; h: number;
  private s: THREE.WebGLRenderTarget; private g: THREE.WebGLRenderTarget; private acc: THREE.WebGLRenderTarget; private sum: THREE.WebGLRenderTarget; private mN: THREE.ShaderMaterial;
  private mG: THREE.ShaderMaterial; private mD: THREE.ShaderMaterial; private mO: THREE.ShaderMaterial;
  private quad: THREE.Mesh; private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private bloom: UnrealBloomPass;
  // scale < 1 renders each sample smaller; the jittered samples together rebuild the full picture
  constructor(canvas: HTMLCanvasElement, W: number, H: number, public scale = 1) {
    this.W = W; this.H = H; const w = this.w = Math.round(W * scale), h = this.h = Math.round(H * scale);
    const gl = this.gl = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
    gl.setPixelRatio(1); gl.setSize(W, H, false);
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.info.autoReset = false;
    const hf = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
    this.s = new THREE.WebGLRenderTarget(w, h, {...hf, count: 2, samples: 0});
    this.s.textures[1].type = THREE.UnsignedByteType; this.s.textures[1].minFilter = this.s.textures[1].magFilter = THREE.NearestFilter;
    this.s.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.g = new THREE.WebGLRenderTarget(w, h, {...hf, depthBuffer: false});
    this.sum = new THREE.WebGLRenderTarget(W, H, {...hf, type: THREE.FloatType, depthBuffer: false}); this.acc = new THREE.WebGLRenderTarget(W, H, {...hf, depthBuffer: false});
    const u = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, {value}]));
    const mk = (fragmentShader: string, uniforms: Record<string, {value: unknown}>, o = {}) => new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o});
    const px = new THREE.Vector2(W, H), lp = new THREE.Vector2(w, h);
    this.mG = mk(GATHER, u({tC: this.s.textures[0], tI: this.s.textures[1], tD: this.s.depthTexture, P: new THREE.Matrix4(), Pi: new THREE.Matrix4(), px: lp, seed: 0, ao: 1, aoR: 1, ssr: 1}), {toneMapped: false});
    this.mD = mk(DOF, u({tC: this.g.texture, tD: this.s.depthTexture, Pi: new THREE.Matrix4(), px: lp, jit: new THREE.Vector2(), inv: 1 / scale, seed: 0, ap: 0, focus: 1, scale: 1}), {toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true});
    this.mN = mk('uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); gl_FragColor = vec4(c.rgb / max(c.a, 1e-4), 1.); }', u({t: this.sum.texture}), {toneMapped: false});
    this.mO = mk(OUT, u({t: this.acc.texture, px, vig: .5, grain: .012, seed: 0, fade: 0}));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mG); this.quad.frustumCulled = false; this.qs.add(this.quad);
    this.bloom = new UnrealBloomPass(px.clone().multiplyScalar(.5), .4, .6, 1);
  }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) {
    const a = this.gl.autoClear; this.gl.autoClear = false; this.quad.material = m; this.gl.setRenderTarget(t); this.gl.render(this.qs, this.qc); this.gl.autoClear = a;
  }
  render(shot: Shot, t: number, N: number, frame: number) {
    const gl = this.gl, {scene, camera, key} = shot, W = this.W, H = this.H, shutter = shot.shutter ?? .45;
    const e = {r: new THREE.Vector3(), u: new THREE.Vector3(), f: new THREE.Vector3()};
    gl.setRenderTarget(this.sum); gl.setClearColor(0, 0); gl.clear(true, false, false);
    if (!scene.userData.flat) { scene.userData.flat = true; useFlatEnv(scene); } let L!: Look;
    for (let i = 0; i < N; i++) {
      const hx = halton(i + 1, 2), hy = halton(i + 1, 3), a = (i + .5) * 2.39996, q = Math.sqrt((i + .5) / N);
      // time samples run through the shutter in a shuffled order, so blur and lens position don't line up
      L = shot.update(t + shutter * (N === 1 ? 0 : (((i * 5 + 2) % N) + .5) / N - .5));
      // the near plane follows the focus distance: close-ups need it tiny, wide shots need depth precision for thin layers
      camera.userData.near ??= camera.near; camera.near = Math.max(camera.userData.near, L.focus * .06);
      camera.aspect = W / H; camera.updateMatrixWorld(true);
      const w = this.w, h = this.h; let jx = N === 1 ? 0 : hx - .5, jy = N === 1 ? 0 : hy - .5;
      // small samples: every group of four covers the same four spots inside a texel, so each output pixel gets an equal share
      if (w < W && N % 4 === 0) { const s = i >> 2; jx = ((i & 1) + halton(s + 1, 2)) / 2 - .5; jy = (((i >> 1) & 1) + halton(s + 1, 3)) / 2 - .5; }
      camera.setViewOffset(w, h, jx, jy + (L.shiftY ?? 0) * h, w, h); camera.updateProjectionMatrix();
      const ap = L.aperture ?? 0;
      if (ap > 0 && N > 1) {
        const lx = Math.cos(a) * q * ap, ly = Math.sin(a) * q * ap, P = camera.projectionMatrix.elements;
        camera.matrixWorld.extractBasis(e.r, e.u, e.f);
        P[8] -= P[0] * lx / L.focus; P[9] -= P[5] * ly / L.focus; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false;
        camera.matrixWorld.elements[12] += e.r.x * lx + e.u.x * ly; camera.matrixWorld.elements[13] += e.r.y * lx + e.u.y * ly; camera.matrixWorld.elements[14] += e.r.z * lx + e.u.z * ly;
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      }
      let kp: THREE.Vector3 | null = null;
      if (key) {
        kp = key.position.clone();
        const sz = shot.keySize ?? 0;
        if (N > 1 && sz) { const d = new THREE.Vector3().subVectors(key.target.position, kp).normalize(), s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, .01)).normalize(), v = new THREE.Vector3().crossVectors(s, d); key.position.addScaledVector(s, Math.cos(a + 1) * q * sz).addScaledVector(v, Math.sin(a + 1) * q * sz); }
        gl.shadowMap.needsUpdate = true;
      }
      gl.setRenderTarget(this.s); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, camera);
      if (key && kp) key.position.copy(kp);
      camera.matrixAutoUpdate = true; camera.matrixWorldAutoUpdate = true;
      const g = this.mG.uniforms, d = this.mD.uniforms;
      (g.P.value as THREE.Matrix4).copy(camera.projectionMatrix); (g.Pi.value as THREE.Matrix4).copy(camera.projectionMatrixInverse);
      g.seed.value = i; g.ao.value = L.ao ?? 1; g.aoR.value = L.aoRadius ?? 1; g.ssr.value = L.ssr ?? 1; this.pass(this.mG, this.g);
      (d.Pi.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); d.seed.value = i + .5; (d.jit.value as THREE.Vector2).set(jx, -jy); d.ap.value = ap / Math.sqrt(N) * 1.1; d.focus.value = L.focus; d.scale.value = camera.projectionMatrix.elements[5] / 2 / L.focus; this.pass(this.mD, this.sum);
      camera.clearViewOffset();
    }
    this.pass(this.mN, this.acc);
    this.bloom.strength = L.bloom ?? .35; this.bloom.threshold = L.bloomThreshold ?? 1; this.bloom.radius = L.bloomRadius ?? .6;
    if (this.bloom.strength > 0) this.bloom.render(gl, null as never, this.acc, 0, false);
    gl.toneMappingExposure = L.exposure ?? 1;
    const o = this.mO.uniforms; o.vig.value = L.vignette ?? .55; o.seed.value = frame % 97; o.fade.value = L.fade ?? 0; this.pass(this.mO, null);
  }
}
