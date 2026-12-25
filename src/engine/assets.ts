import * as THREE from 'three';
export const A = {} as {game: THREE.Texture; img: HTMLImageElement};
export const loadAssets = async (url: string) => { if (A.game) return; const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url; await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.needsUpdate = true; A.game = t; A.img = im; };
