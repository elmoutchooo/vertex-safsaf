import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const bytes=fs.readFileSync(process.argv[2]);
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const scene=gltf.scenes.find(s=>s.name==='Residence_248_V12_ARCHVIZ');
if(!scene) throw Error('V12 scene required');
scene.updateMatrixWorld(true);
const data=JSON.parse(fs.readFileSync('scripts/data/miraya-layout-v12.json'));
const roofs={RDC:[], 'R+1':[], 'R+2':[]};const seen=new Set();
scene.traverse(mesh=>{
 const m=mesh.name.match(/^BLOC_([ABC])_(\d+)_APT_(\d+)_Floor\d*$/);
 if(!m)return;
 const [,type,block,num]=m;
 const index=data.types[type].findIndex(f=>f.units.some(u=>u.number===Number(num)));
 const floor=['RDC','R+1','R+2'][index];const key=`${type}${block}:${floor}`;
 if(seen.has(key))return;seen.add(key);
 const points=data.types[type][index].outline_v2.map(([x,y])=>{
  const p=new T.Vector3(x,0,-y).applyMatrix4(mesh.matrixWorld);
  return [Number(p.x.toFixed(3)),Number(p.z.toFixed(3))];
 });
 roofs[floor].push({block:`${type}${block}`,outline:points});
});
for(const entries of Object.values(roofs))if(entries.length!==10)throw Error('Missing authored block roofs');
fs.writeFileSync('lib/miraya-roofs.json',JSON.stringify(roofs));
console.log('Roof outlines saved:',fs.statSync('lib/miraya-roofs.json').size,'bytes');
