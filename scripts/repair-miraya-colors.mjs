// Repair only the glTF JSON material factors; retain binary geometry verbatim.
import fs from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { mirayaMaterialColors } from './miraya-materials.mjs';
const assets = ['residence', 'rdc', 'r1', 'r2'];
const report = [];
for (const name of assets) {
  const oldPath = `/models/miraya-${name}-v12.glb.gz`;
  const newPath = `/models/miraya-${name}-v12-colors.glb.gz`;
  const source = gunzipSync(fs.readFileSync(`scripts/data/model-baselines${oldPath.replace("/models", "")}`));
  const jsonLength = source.readUInt32LE(12);
  const model = JSON.parse(source.subarray(20, 20+jsonLength));
  const binary = source.subarray(20+jsonLength);
  const repaired = [];
  for (const material of model.materials) {
    const key = material.name.replace(/^Residence_248_V12_ARCHVIZ_/, '');
    const rgb = mirayaMaterialColors[key];
    if (!rgb) continue;
    material.pbrMetallicRoughness ??= {};
    material.pbrMetallicRoughness.baseColorFactor = [...rgb, 1];
    repaired.push(key);
  }
  const json = Buffer.from(JSON.stringify(model));
  const padded = Buffer.alloc(Math.ceil(json.length/4)*4, 32); json.copy(padded);
  const header = Buffer.from(source.subarray(0,20));
  header.writeUInt32LE(20+padded.length+binary.length,8);
  header.writeUInt32LE(padded.length,12);
  fs.writeFileSync(`public${newPath}`, gzipSync(Buffer.concat([header,padded,binary]),{level:9}));
  report.push({asset:newPath,repaired,binarySHA256:createHash('sha256').update(binary).digest('hex')});
}
const map=JSON.parse(fs.readFileSync('lib/miraya-floor-map.json'));
for(const floor of ['RDC','R+1','R+2'])map.assets[floor]=map.assets[floor].replace('-v12.glb.gz','-v12-colors.glb.gz');
fs.writeFileSync('lib/miraya-floor-map.json',JSON.stringify(map)+'\n');
const variants=JSON.parse(fs.readFileSync('lib/media-variants.json'));
const variant=variants.models[map.source];
variant.compressed=variant.optimized='/models/miraya-residence-v12-colors.glb.gz';
fs.writeFileSync('lib/media-variants.json',JSON.stringify(variants,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
