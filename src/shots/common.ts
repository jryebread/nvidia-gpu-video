import * as THREE from 'three';
import {softboxes, keyLight, type Box} from '../engine/studio';
import type {Shot, Look} from '../engine/lens';
export {cue, cueEnd, c01, lerp, ss, io, out, inn, pr, spring, drop, kick, pulse, keys, path, wob} from '../engine/time';
export {hash} from '../engine/tex';
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HIGH: Box = {at: [0, 13, -7.5], size: [18, 4], power: 7};
export const ENV = {
  // for low cameras: the back box sits high, so polished silicon doesn't mirror it
  chip: [HIGH, {at: [-14, 5, 1], size: [3, 14], power: 6.5, color: 0x9cc4ff}, {at: [13, 6, 3], size: [2.4, 12], power: 4.5, color: 0xffbf85}, {at: [1, 15, 5], size: [6, 3], power: 1.6}] as Box[],
  dusk: [{...HIGH, power: 4, color: 0xdfe9ff}, {at: [-15, 4, 0], size: [2, 12], power: 6, color: 0x7fb0ff}, {at: [14, 5, -2], size: [1.6, 10], power: 4, color: 0xffa860}] as Box[],
  // cool window left, warm strip right, long overhead box behind the subject for rim light
  product: [{at: [0, 4.6, -14], size: [20, 3], power: 6.5}, {at: [-7, 12, -5], size: [3, 7], power: 3}, {at: [-14, 5, 1], size: [3, 14], power: 6.5, color: 0x9cc4ff}, {at: [13, 6, 3], size: [2.4, 12], power: 4.5, color: 0xffbf85}, {at: [1, 15, 4], size: [6, 3], power: 1.6}] as Box[],
  moody: [{at: [0, 4.2, -14], size: [16, 2.2], power: 8, color: 0xdfe9ff}, {at: [-15, 4, 0], size: [2, 12], power: 6, color: 0x7fb0ff}, {at: [14, 5, -2], size: [1.6, 10], power: 4, color: 0xffa860}] as Box[],
};
export const stage = (gl: THREE.WebGLRenderer, o: {env?: Box[]; amb?: number; fov?: number; near?: number; far?: number; key?: Parameters<typeof keyLight>[0]; keySize?: number; floor?: number | null; floorR?: number; floorC?: number; floorE?: number}) => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 28, 9 / 16, o.near ?? .1, o.far ?? 400);
  scene.environment = softboxes(gl, o.env ?? ENV.product, o.amb ?? .02);
  let key: THREE.SpotLight | undefined; if (o.key) { key = keyLight(o.key); scene.add(key, key.target); }
  if (o.floor !== undefined && o.floor !== null) { const f = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({color: o.floorC ?? 0x07080a, roughness: o.floorR ?? .34, metalness: 0})); f.material.envMap = scene.environment; f.material.envMapIntensity = o.floorE ?? .3; f.rotation.x = -Math.PI / 2; f.position.y = o.floor; f.receiveShadow = true; scene.add(f); }
  const look = (p: number[], q: number[], roll = 0) => { camera.position.set(p[0], p[1], p[2]); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(q[0], q[1], q[2]); return camera.position.distanceTo(V(q[0], q[1], q[2])); };
  return {scene, camera, key, keySize: o.keySize, look};
};
export type Built = Shot; export type {Look};
export const dist = (c: THREE.Camera, x: number, y: number, z: number) => { const d = new THREE.Vector3(); c.getWorldDirection(d); return d.dot(V(x, y, z).sub(c.position)); };
export const black = (k: number) => k; 
