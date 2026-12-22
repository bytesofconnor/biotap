import * as THREE from "three";

export function disposeObject3D(root: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
      }
      material.dispose();
    }
  });
  for (const texture of textures) {
    const image = texture.source?.data as { close?: () => void } | undefined;
    texture.dispose();
    image?.close?.();
  }
  root.removeFromParent();
}
