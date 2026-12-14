import type * as Three from "three";
import { architecturalFinish } from "./architectural-finishes";

// Owner's site plan, image(20260928-170412).png, supplied 2026-09-28.
// Three pools behind Bloc F: first transverse, then two longitudinal.
// Illustrative footprints registered to the existing model, not surveyed dimensions.
export const targaPrivatePoolFootprints = [
  { unit: "DUP-F-05", x: -49.0, z: -41.05, width: 4.0, depth: 2.0 },
  { unit: "DUP-F-06", x: -42.62, z: -40.55, width: 2.0, depth: 3.6 },
  { unit: "DUP-F-07", x: -37.8, z: -40.45, width: 2.0, depth: 3.6 },
] as const;

export function createTargaPrivatePools(THREE: typeof Three, proceduralMaterials = true) {
  const group = new THREE.Group();
  group.name = "Targa_Bloc_F_private_pools";
  const stone = new THREE.MeshStandardMaterial({ color: "#d7cbb6", roughness: .76 });
  const lining = new THREE.MeshStandardMaterial({ color: "#167b8d", roughness: .44 });
  const water = new THREE.MeshPhysicalMaterial({
    color: "#2695aa", roughness: .16, metalness: .12,
    clearcoat: 1, clearcoatRoughness: .12,
  });
  if (proceduralMaterials) {
    architecturalFinish(stone, "stone");
    architecturalFinish(water, "water");
  }
  const block = (parent: Three.Group, w: number, h: number, d: number, x: number, y: number, z: number, material: Three.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  for (const pool of targaPrivatePoolFootprints) {
    const basin = new THREE.Group();
    basin.name = `Private_pool_${pool.unit}`;
    basin.userData.unitNumber = pool.unit;
    basin.position.set(pool.x, 0, pool.z);
    const { width: w, depth: d } = pool;
    // Keep the inset surface above the authored ground, avoiding coplanar lawn.
    block(basin, w, .10, d, 0, .10, 0, lining);
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(w - .08, d - .08), water);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = .16;
    surface.receiveShadow = true;
    basin.add(surface);
    const rim = .22;
    for (const side of [-1, 1]) {
      block(basin, w + rim * 2, .16, rim, 0, .18, side * (d + rim) / 2, stone);
      block(basin, rim, .16, d, side * (w + rim) / 2, .18, 0, stone);
    }
    group.add(basin);
  }
  return group;
}
