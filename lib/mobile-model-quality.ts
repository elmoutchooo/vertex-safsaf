import { BufferAttribute, Matrix3, Vector3 } from "three";
import type { Mesh, MeshStandardMaterial, Texture } from "three";

// Native maps use the standard Three material shader; no derivative-based custom
// normal code or floating-point environment convolution is required on iOS.
export function mobileFinishKind(name: string): "stone" | "wood" | null {
  if (/Travertine|Stone_Frame|Paving/.test(name)) return "stone";
  return /Wood/.test(name) ? "wood" : null;
}

export function applyMobileFinish(material: MeshStandardMaterial, texture: Texture | null) {
  if (!texture) return;
  material.map = texture;
  material.color.setHex(0xffffff);
  material.roughness = mobileFinishKind(material.name) === "wood" ? .65 : .82;
  material.metalness = 0;
  material.needsUpdate = true;
}

// Project existing vertices, preserving indices, normals and silhouette. Exported
// merged meshes often have no usable UVs. Hard architectural edges already have
// separate normals, so each face receives the correct planar stone/wood scale.
export function projectMobileFinishUV(mesh: Mesh) {
  const geometry = mesh.geometry;
  if (geometry.userData.mobileFinishUV) return;
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  if (!positions || !normals) return;
  const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  const point = new Vector3(), normal = new Vector3();
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
    normal.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
    const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z);
    uv[i * 2] = (y > .65 ? point.x : x > z ? point.z : point.x) / 1.8;
    uv[i * 2 + 1] = (y > .65 ? point.z : point.y) / 1.8;
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.userData.mobileFinishUV = true;
}

export function modelRestingPixelRatio(deviceRatio: number, mobile: boolean, compatible: boolean, width: number, height: number) {
  if (compatible) return Math.min(deviceRatio, 1.35);
  // Native 3x detail on phone-sized canvases, bounded to avoid oversized buffers
  // on tablets and landscape displays. Rotation uses a lower transient ratio.
  return Math.min(deviceRatio, mobile ? 3 : 2, Math.sqrt(2_800_000 / Math.max(1, width * height)));
}
