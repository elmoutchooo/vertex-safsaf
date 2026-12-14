// Extract only the explicitly authored V8 villa scene. Keep all 248 residence units intact.
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bakeModelTransform} from './bake-model-transform.mjs';
globalThis.FileReader ??= class {readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}};
const b=fs.readFileSync(process.argv[2]);
const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const source=gltf.scenes.find(s=>s.name==='Villas_14_V8_WEB');
if(!source)throw Error('V8 villa scene required');source.updateMatrixWorld(true);
const map=JSON.parse(fs.readFileSync('lib/miraya-floor-map.json'));
const plans=JSON.parse(fs.readFileSync('lib/miraya-unit-plans.json'));
const round=n=>+n.toFixed(4);
const groups=new Map();let inputMeshes=0;
source.traverse(mesh=>{
 if(!mesh.isMesh||/HIT|INVISIBLE/.test(mesh.name+' '+mesh.material.name))return;
 const glass=/glazing|guards/i.test(mesh.name+' '+mesh.material.name);
 const villa=mesh.name.match(/^V\d+/)?.[0]||'SITE';
 const mat=mesh.material.clone();
 if(glass){mat.transparent=true;mat.opacity=.38;mat.depthWrite=false;mat.metalness=.1;mat.roughness=.22;}
 const key=mesh.material.uuid+(glass?villa:'');
 if(!groups.has(key))groups.set(key,{material:mat,geometries:[],glass});else mat.dispose();
 const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
 for(const attr of Object.keys(geo.attributes))if(!['position','normal'].includes(attr))geo.deleteAttribute(attr);
 if(!geo.attributes.normal)geo.computeVertexNormals();bakeModelTransform(geo,mesh.matrixWorld);
 groups.get(key).geometries.push(geo);inputMeshes++;
});
const root=new T.Group();root.name='VILLAS';
for(const [key,g] of groups){
 const geometry=mergeGeometries(g.geometries);if(!geometry)throw Error('Cannot merge villa meshes');
 const mesh=new T.Mesh(geometry,g.material);mesh.name=(g.glass?'GLASS_':'SOLID_')+root.children.length;
 root.add(mesh);g.geometries.forEach(g=>g.dispose());
}
const bounds=new T.Box3().setFromObject(root);
map.floors.VILLAS=[Math.min(0,Math.floor(bounds.min.y*1000)/1000),Math.ceil(bounds.max.y*1000)/1000];
for(let i=1;i<=14;i++){
 const prefix=`V${String(i).padStart(2,'0')}`;
 const origin=source.getObjectByName(prefix+'_Origin');if(!origin)throw Error('Missing '+prefix);
 const roof=source.getObjectByName(prefix+'_Roof_inaccessible');if(!roof)throw Error('Missing villa roof');
 const box=new T.Box3().setFromObject(roof);const p=box.getCenter(new T.Vector3());
 map.units[`V${i}`]={VILLAS:{parts:[[box.min.x,box.min.z,box.max.x,box.max.z].map(round)],anchor:[round(p.x),round(box.max.y+.35),round(p.z)]}};
 const key=`miraya-villa-${i}`;
 plans.types[key]={...plans.types[key],planSrc:`/plans/miraya/${key}-v8.svg`,schematic:true,provenance:'Villas_14_V8_WEB · projected authored floors and walls'};
 // Project each villa's actual local floor/wall geometry into two readable level sheets.
 const inverse=origin.matrixWorld.clone().invert();let drawings=[];
 for(const level of [0,1]){
  const triangles=[];const extent=new T.Box2();
  for(const suffix of ['Floor','Walls','Frames']){
   const mesh=source.getObjectByName(`${prefix}_${level}_${suffix}`);if(!mesh)continue;
   const geo=mesh.geometry,positions=geo.attributes.position,index=geo.index;
   const matrix=inverse.clone().multiply(mesh.matrixWorld);
   for(let k=0;k<(index?index.count:positions.count);k+=3){
    const pts=[0,1,2].map(o=>new T.Vector3().fromBufferAttribute(positions,index?index.getX(k+o):k+o).applyMatrix4(matrix));
    const normal=new T.Vector3().subVectors(pts[1],pts[0]).cross(new T.Vector3().subVectors(pts[2],pts[0]));
    if(normal.y<=.000001)continue;
    const poly=pts.map(p=>new T.Vector2(p.x,p.z));poly.forEach(p=>extent.expandByPoint(p));
    triangles.push({pts:poly,color:suffix==='Floor'?'#e6ddcd':suffix==='Walls'?'#423a30':'#507d85'});
   }
  }
  if(extent.isEmpty())throw Error('Missing floor drawing '+prefix+'/'+level);
  const size=extent.getSize(new T.Vector2()),center=extent.getCenter(new T.Vector2());const scale=Math.min(480/size.x,530/size.y);
  const x=level?875:305,y=425;
  drawings.push(`<text x="${x}" y="175" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#6e604e">${level?'R+1':'RDC'}</text><g transform="translate(${x-center.x*scale},${y-center.y*scale}) scale(${scale})">${triangles.map(t=>`<polygon points="${t.pts.map(p=>`${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' ')}" fill="${t.color}"/>`).join('')}</g>`);
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1191" height="842" viewBox="0 0 1191 842"><rect width="1191" height="842" fill="#fcf9f3"/><text x="50" y="50" font-family="sans-serif" font-size="13" letter-spacing="4" fill="#98743e">ALTARYS · MIRAYA</text><text x="50" y="108" font-family="serif" font-size="38" fill="#322b22">Villa V${i}</text><path d="M50 130H1141M595 165V720M50 757H1141" stroke="#d9cdbb"/>${drawings.join('')}<text x="50" y="790" font-family="sans-serif" font-size="13" fill="#766b5b">Vue 2D issue de la maquette V8 · Sans échelle · À confirmer sur le plan architecte</text></svg>`;
 fs.writeFileSync('public'+plans.types[key].planSrc,svg);
}
const asset='/models/miraya-villas-v8-balanced.glb.gz';
const scene=new T.Scene();scene.add(root);
const output=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true});const compressed=gzipSync(Buffer.from(output),{level:9});
fs.writeFileSync('public'+asset,compressed);map.assets.VILLAS=asset;
fs.writeFileSync('lib/miraya-floor-map.json',JSON.stringify(map)+'\n');fs.writeFileSync('lib/miraya-unit-plans.json',JSON.stringify(plans)+'\n');
console.log(JSON.stringify({sourceScene:source.name,inputMeshes,drawCalls:root.children.length,bytes:compressed.length,height:map.floors.VILLAS,villas:14,plans:14}));
