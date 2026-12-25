// Photo-studio lighting: a black room with softboxes, turned into an environment map, plus one
// shadow-casting key light.
import * as THREE from 'three';
export type Box = {at: [number, number, number]; size: [number, number]; color?: THREE.ColorRepresentation; power: number};
export const softboxes = (gl: THREE.WebGLRenderer, boxes: Box[], ambient = .02, tint: THREE.ColorRepresentation = 0x8fa4c8) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(tint).multiplyScalar(ambient);
  const grad = `varying vec2 vUv; uniform vec3 c; void main(){ vec2 q = abs(vUv - .5) * 2.; float e = smoothstep(1., .72, q.x) * smoothstep(1., .72, q.y); gl_FragColor = vec4(c * e * (.65 + .35 * vUv.y), 1.); }`;
  for (const b of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...b.size), new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {c: {value: new THREE.Color(b.color ?? 0xffffff).multiplyScalar(b.power)}}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: grad}));
    m.position.set(...b.at); m.lookAt(0, 0, 0); s.add(m);
  }
  const p = new THREE.PMREMGenerator(gl), rt = p.fromScene(s, 0, .1, 100); p.dispose();
  rt.texture.userData.oct = unfold(gl, rt.texture);
  return rt.texture;
};
export const keyLight = (o: {pos: [number, number, number]; target?: [number, number, number]; color?: THREE.ColorRepresentation; power: number; angle?: number; near?: number; far?: number; map?: number}) => {
  const d = new THREE.Vector3(...o.pos).distanceTo(new THREE.Vector3(...(o.target ?? [0, 0, 0])));
  const l = new THREE.SpotLight(o.color ?? 0xffffff, o.power * d * d, 0, o.angle ?? .5, .7, 2);
  l.position.set(...o.pos); l.target.position.set(...(o.target ?? [0, 0, 0])); l.castShadow = true;
  l.shadow.mapSize.setScalar(o.map ?? 2048); l.shadow.camera.near = o.near ?? d * .4; l.shadow.camera.far = o.far ?? d * 1.8; l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 2;
  return l;
};

// The environment unfolded into one flat picture (octahedral map, six roughness levels and one for
// diffuse light). Reading it costs a software renderer a fraction of the cube map; same look.
const T = 256, OCT = `vec2 oct(vec3 d){ d /= abs(d.x) + abs(d.y) + abs(d.z); return (d.z >= 0. ? d.xy : (1. - abs(d.yx)) * vec2(d.x >= 0. ? 1. : -1., d.y >= 0. ? 1. : -1.)) * .5 + .5; }`;
const unfold = (gl: THREE.WebGLRenderer, cube: THREE.Texture) => {
  const rt = new THREE.WebGLRenderTarget(T * 7, T, {type: THREE.HalfFloatType, depthBuffer: false}), s = new THREE.Scene(), m = new THREE.ShaderMaterial({uniforms: {c: {value: cube}}, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform samplerCube c; varying vec2 v; void main(){ float k = floor(v.x * 7.); vec2 e = (fract(v.x * 7.) * vec2(1., 0.) + vec2(0., v.y)) * (${T}. / ${T - 2}.) - 1. / ${T - 2}.; e = e * 2. - 1.; vec3 d = vec3(e, 1. - abs(e.x) - abs(e.y)); if (d.z < 0.) d.xy = (1. - abs(d.yx)) * vec2(d.x >= 0. ? 1. : -1., d.y >= 0. ? 1. : -1.); d = normalize(d); float mx = log2(float(textureSize(c, 0).x)) - 3.; float lod = k > 5.5 ? mx : mx * (k / 5.) * (2. - k / 5.); gl_FragColor = vec4(textureLod(c, d, lod).rgb, 1.); }`});
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const old = gl.getRenderTarget(), tm = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(rt); gl.render(s, new THREE.Camera()); gl.setRenderTarget(old); gl.toneMapping = tm; return rt.texture;
};
const chunk = THREE.ShaderChunk as unknown as Record<string, string>;
if (!chunk.envmap_physical_pars_fragment.includes('ENV_OCT')) { const src = chunk.envmap_physical_pars_fragment;
  chunk.envmap_physical_pars_fragment = `#ifdef ENV_OCT\n uniform sampler2D envOct; ${OCT}
    vec3 octAt(vec3 d, float k){ vec2 u = (oct(d) * ${T - 2}. + 1.) / ${T}.; return texture2D(envOct, vec2((k + u.x) / 7., u.y)).rgb; }
    vec3 getIBLIrradiance(const in vec3 normal){ return PI * octAt(transformNormalByInverseViewMatrix(normal, viewMatrix), 6.) * envMapIntensity; }
    vec3 getIBLRadiance(const in vec3 viewDir, const in vec3 normal, const in float roughness){ vec3 r = normalize(mix(reflect(-viewDir, normal), normal, pow4(roughness))); r = transformDirectionByInverseViewMatrix(r, viewMatrix); float k = min(roughness, 1.) * 5., a = floor(k); return mix(octAt(r, a), octAt(r, min(a + 1., 5.)), k - a) * envMapIntensity; }
  #else\n${src}\n#endif`; }
export const useFlatEnv = (scene: THREE.Scene) => scene.traverse((o) => { const ms = (o as THREE.Mesh).material; for (const m of (Array.isArray(ms) ? ms : ms ? [ms] : []) as THREE.MeshStandardMaterial[]) { if (!m.isMeshStandardMaterial || m.userData.oct) continue; const e = m.envMap ?? scene.environment, t = e?.userData.oct; if (!t) continue; m.userData.oct = true; const f = m.onBeforeCompile, key = f.toString(); m.defines = {...m.defines, ENV_OCT: ''}; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.envOct = {value: t}; }; m.customProgramCacheKey = () => key; m.needsUpdate = true; } });
