import fs from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {SimplifyModifier} from 'three/addons/modifiers/SimplifyModifier.js';
globalThis.FileReader ??= class {readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}};
const input=gunzipSync(fs.readFileSync('assets/historical-models/miraya-residence-v12-colors.glb.gz'));
const {scene}=await new GLTFLoader().parseAsync(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),'');
let before=0,after=0;
scene.traverse(m=>{
 if(!m.isMesh||!/_Shrub_(deep|light|olive)$/.test(m.material.name))return;
 const g=m.geometry;
 before+=(g.index?.count||g.attributes.position.count)/3*(m.count||1);
 // Smooth shrub silhouettes at overview scale; preserve every authored instance.
 const simplified=new SimplifyModifier().modify(g,Math.floor(g.attributes.position.count*.65));
 m.geometry=simplified;
 after+=(simplified.index?.count||simplified.attributes.position.count)/3*(m.count||1);
});
const output=await new GLTFExporter().parseAsync(scene,{binary:true});
const path='/models/miraya-residence-v12-garden.glb.gz';
fs.writeFileSync('public'+path,gzipSync(Buffer.from(output),{level:9}));
const variants=JSON.parse(fs.readFileSync('lib/media-variants.json'));
const map=JSON.parse(fs.readFileSync('lib/miraya-floor-map.json'));
variants.models[map.source].optimized=variants.models[map.source].compressed=path;
fs.writeFileSync('lib/media-variants.json',JSON.stringify(variants,null,2)+'\n');
console.log({before,after,path});
