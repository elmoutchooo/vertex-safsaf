import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

globalThis.FileReader ??= class NodeFileReader {
  result = null;
  onloadend = null;
  onerror = null;
  readAsArrayBuffer(blob) {
    blob.arrayBuffer()
      .then((result) => {
        this.result = result;
        this.onloadend?.({ target: this });
      })
      .catch((error) => this.onerror?.(error));
  }
  readAsDataURL(blob) {
    blob.arrayBuffer()
      .then((result) => {
        this.result = `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(result).toString("base64")}`;
        this.onloadend?.({ target: this });
      })
      .catch((error) => this.onerror?.(error));
  }
};
globalThis.ProgressEvent ??= class ProgressEvent {
  constructor(type, init = {}) {
    this.type = type;
    Object.assign(this, init);
  }
};

const sourcePath = process.argv[2];
const outputPath = process.argv[3];
if (!sourcePath || !outputPath) {
  throw new Error("Usage: node scripts/optimize-targa-glb.mjs SOURCE.glb OUTPUT.glb");
}

const normalizeFloor = (value) => {
  const floor = value.trim().toUpperCase().replace(/\s+/g, "");
  if (/R\+?2|2E|SECOND/.test(floor)) return "R+2";
  if (/R\+?1|1E|FIRST/.test(floor)) return "R+1";
  if (/MEZZ|MEZ/.test(floor)) return "MEZZANINE";
  if (/RDC|GROUND|REZ/.test(floor)) return "RDC";
  return "STATIC";
};
const hierarchyName = (object, root) => {
  const names = [];
  let current = object;
  while (current && current !== root) {
    if (current.name) names.push(current.name);
    current = current.parent;
  }
  return names.join(" ");
};
const objectLayer = (name) => {
  if (/(^|[^a-z])(roof|toiture|terrasse|rooftop)([^a-z]|$)/i.test(name)) return "ROOF";
  return normalizeFloor(name);
};
const glassChunk = (name) => {
  const block = name.match(/(?:^|\s)([A-Z])_(?:[NSEW])_/i)?.[1]?.toUpperCase() || "X";
  const floor = name.match(/_F(\d+)_/i)?.[1] || "X";
  const side = name.match(/_([NSEW])_F\d+_/i)?.[1]?.toUpperCase() || "X";
  return `${block}_${side}_F${floor}`;
};

const bytes = fs.readFileSync(sourcePath);
const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const loader = new GLTFLoader();
const gltf = await new Promise((resolve, reject) => loader.parse(arrayBuffer, "", resolve, reject));
const source = gltf.scene;
source.updateMatrixWorld(true);

const groups = new Map();
let inputMeshes = 0;
let removedInnerGlass = 0;
let removedHitMeshes = 0;
source.traverse((object) => {
  if (!object.isMesh || !object.geometry || Array.isArray(object.material) || object.isSkinnedMesh) return;
  inputMeshes += 1;
  const name = hierarchyName(object, source);
  if (/^(HIT_|UNIT_)/i.test(object.name)) {
    removedHitMeshes += 1;
    return;
  }
  if (/INNER[_\s-]?GLASS|GLASS[_\s-]?INNER/i.test(name)) {
    removedInnerGlass += 1;
    return;
  }
  const material = object.material;
  const transparent = /GLASS|VITRE|WINDOW/i.test(name)
    || material.transparent
    || material.opacity < 0.98
    || (material.transmission || 0) > 0;
  const layer = objectLayer(name);
  const attributes = Object.keys(object.geometry.attributes).sort().join(",");
  const chunk = transparent ? glassChunk(name) : "SOLID";
  const signature = `${material.uuid}|${layer}|${chunk}|${attributes}|${object.geometry.index ? "i" : "n"}`;
  const geometry = object.geometry.clone();
  geometry.applyMatrix4(object.matrixWorld);
  const group = groups.get(signature);
  if (group) group.geometries.push(geometry);
  else groups.set(signature, { geometries: [geometry], material, layer, chunk, transparent });
});

const optimized = new THREE.Group();
optimized.name = "TARGA_ISLAND_MOBILE";
let index = 0;
for (const group of groups.values()) {
  const geometry = group.geometries.length === 1
    ? group.geometries[0]
    : mergeGeometries(group.geometries, false);
  if (!geometry) continue;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, group.material);
  mesh.name = `ALTARYS_${group.layer}_${group.transparent ? `OUTER_GLASS_${group.chunk}` : `SOLID_${index}`}`;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  optimized.add(mesh);
  index += 1;
}

const exporter = new GLTFExporter();
const result = await exporter.parseAsync(optimized, {
  binary: true,
  onlyVisible: true,
  trs: false,
  maxTextureSize: 1024,
});
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, Buffer.from(result));
console.log(JSON.stringify({
  inputBytes: bytes.length,
  outputBytes: fs.statSync(outputPath).size,
  inputMeshes,
  outputMeshes: optimized.children.length,
  removedInnerGlass,
  removedHitMeshes,
}, null, 2));
