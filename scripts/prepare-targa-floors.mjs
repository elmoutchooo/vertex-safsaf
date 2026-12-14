// Prepare complete storeys from the authored V40 geometry. No render-time
// clipping: boundary vertices are capped at the storey slab, keeping the
// original closed building bodies, balconies, glazing and facade detail.
import fs from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(value => { this.result = value; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(value => { this.result = `data:${blob.type};base64,${Buffer.from(value).toString("base64")}`; this.onloadend?.(); }); }
};
const inputPath = process.argv[2] || "assets/historical-models/targa-premium-source-v40.glb.gz";
const outputPath = process.argv[3] || "public/models/targa-complete-floors-v40.glb.gz";
const bytes = gunzipSync(fs.readFileSync(inputPath));
const original = (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "")).scene;
original.updateMatrixWorld(true);
const levels = { RDC: [0, 3.15], MEZZANINE: [3.15, 6.3], "R+1": [6.3, 9.45], "R+2": [9.45, 12.6] };
const levelNames = { RDC: "RDC", MEZZ: "MEZZANINE", "1ER": "R+1", "2EME": "R+2" };
const units = {};
const displays = [];
original.traverse(object => {
  if (!object.isMesh) return;
  const match = object.name.match(/^HIT_([A-Z])-(DPX|1ER|2EME)-(\d+)_(RDC|MEZZ|1ER|2EME)_P\d+$/);
  if (match) {
    const [, block, type, index, part] = match;
    const number = `${{ DPX: "DUP", "1ER": "A1", "2EME": "A2" }[type]}-${block}-${index.padStart(2, "0").replace(/^0(?=\d{2})/, "")}`;
    const key = levelNames[part];
    const box = new THREE.Box3().setFromObject(object);
    const bounds = [box.min.x, box.min.z, box.max.x, box.max.z].map(value => +value.toFixed(4));
    units[number] ??= {};
    units[number][key] ??= { parts: [], anchor: [0, 0, 0] };
    units[number][key].parts.push(bounds);
    return;
  }
  if (/^(HIT_|UNIT_|Site_|Front_Sidewalk|Front_Road|Landscape|Palm_|Pool_|Court_Tiles|V26_|V31_)/i.test(object.name)) return;
  if (/INNER[_\s-]?GLASS/i.test(object.name) || Array.isArray(object.material)) return;
  if (["Landscape", "Palm_Leaf", "Palm_Trunk"].includes(object.material.name)) return;
  const box = new THREE.Box3().setFromObject(object);
  displays.push({ object, box });
});

for (const floors of Object.values(units)) {
  for (const [floor, unit] of Object.entries(floors)) {
    const largest = unit.parts.reduce((a, b) => (a[2]-a[0])*(a[3]-a[1]) > (b[2]-b[0])*(b[3]-b[1]) ? a : b);
    unit.anchor = [(largest[0]+largest[2])/2, levels[floor][1]+0.3, (largest[1]+largest[3])/2].map(value => +value.toFixed(4));
  }
}

const scene = new THREE.Group();
scene.name = "TARGA_COMPLETE_STOREYS";
const counts = {};
for (const [floor, [bottom, top]] of Object.entries(levels)) {
  const layer = new THREE.Group();
  layer.name = floor;
  const batches = new Map();
  for (const { object, box } of displays) {
    // Boundary-only contact belongs to the adjacent storey, not both.
    if (box.max.y <= bottom + 0.002 || box.min.y >= top - 0.002) continue;
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    const positions = geometry.getAttribute("position");
    let capped = false;
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const next = Math.max(bottom, Math.min(top, y));
      if (Math.abs(y - next) > 0.00001) { positions.setY(i, next); capped = true; }
    }
    // Closed source faces are retained, so the isolated floor has a real
    // top and underside instead of hollow shader-cut building volumes.
    if (capped) { positions.needsUpdate = true; geometry.computeVertexNormals(); }
    const glass = /GLASS|VITRE|WINDOW/i.test(object.name) || object.material.transparent || object.material.opacity < 0.98;
    const centre = box.getCenter(new THREE.Vector3());
    const chunk = glass ? `${Math.sign(centre.x)}:${Math.sign(centre.z)}` : "solid";
    const key = `${object.material.uuid}:${chunk}:${Object.keys(geometry.attributes).sort().join(",")}:${Boolean(geometry.index)}`;
    if (!batches.has(key)) batches.set(key, { geometries: [], material: object.material, glass });
    batches.get(key).geometries.push(geometry);
  }
  for (const batch of batches.values()) {
    const geometry = mergeGeometries(batch.geometries, false);
    if (!geometry) throw new Error(`Cannot merge ${floor}`);
    const mesh = new THREE.Mesh(geometry, batch.material);
    mesh.name = `${batch.glass ? "GLASS" : "SOLID"}_${layer.children.length}`;
    layer.add(mesh);
  }
  counts[floor] = layer.children.length;
  scene.add(layer);
}
const glb = Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true }));
const compressed = gzipSync(glb, { level: 9 });
fs.writeFileSync(outputPath, compressed);
const variants = JSON.parse(fs.readFileSync("lib/media-variants.json", "utf8"));
const source = JSON.parse(fs.readFileSync("lib/targa-floor-map.json", "utf8")).source
  || Object.keys(variants.models).find(key => /targa.*web_premium/.test(key));
// Preserve architect-registered marker positions when regenerating display geometry.
// HIT volumes are only render geometry and are not authoritative unit locations.
const registration = JSON.parse(fs.readFileSync("lib/targa-marker-registration.json", "utf8"));
for (const [floor, entries] of Object.entries(registration.floors)) {
  for (const [number, point] of Object.entries(entries)) {
    for (const level of floor === "RDC" ? ["RDC", "MEZZANINE"] : [floor]) {
      const unit = units[number]?.[level];
      if (!unit) throw new Error(`Missing registered unit ${number} / ${level}`);
      unit.anchor[0] = point.world[0];
      unit.anchor[2] = point.world[1];
    }
  }
}
fs.writeFileSync("lib/targa-floor-map.json", JSON.stringify({ source, asset: outputPath.replace(/^public/, ""), floors: levels, units }) + "\n");
console.log(JSON.stringify({ bytes: compressed.length, originalBytes: glb.length, meshes: counts, units: Object.keys(units).length }));
