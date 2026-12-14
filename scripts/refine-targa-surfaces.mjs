// Reproducible geometry refinement and short-range occlusion bake.
// Exact authored unit HIT volumes are preserved; only display solids are rounded.
import fs from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
globalThis.FileReader ??= class {readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}readAsDataURL(b){b.arrayBuffer().then(v=>{this.result=`data:${b.type};base64,${Buffer.from(v).toString('base64')}`;this.onloadend?.();});}};
const bytes=gunzipSync(fs.readFileSync('assets/historical-models/targa-premium-source-v40.glb.gz'));
const root=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
root.updateMatrixWorld(true);
const meshes=[];root.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)&&!/^HIT_|^UNIT_/.test(m.name))meshes.push(m);});
const boxes=[];
for(const [id,m] of meshes.entries()){
 if(m.material.transparent||/Glass|Water|Leaf|Safety|Shadow/i.test(m.material.name)||m.geometry.attributes.position.count!==24)continue;
 // Only axis-aligned authored solids become occluders: rotated bounding boxes would over-darken gaps.
 const e=m.matrixWorld.elements;if([e[1],e[2],e[4],e[6],e[8],e[9]].some(v=>Math.abs(v)>.001))continue;
 const b=new THREE.Box3().setFromObject(m);boxes.push({id,min:b.min.toArray(),max:b.max.toArray()});
}
function tree(items){
 const min=[0,1,2].map(a=>Math.min(...items.map(b=>b.min[a]))),max=[0,1,2].map(a=>Math.max(...items.map(b=>b.max[a])));
 if(items.length<=8)return {min,max,items};
 const axis=[0,1,2].sort((a,b)=>(max[b]-min[b])-(max[a]-min[a]))[0];items.sort((a,b)=>a.min[axis]+a.max[axis]-b.min[axis]-b.max[axis]);
 const half=Math.floor(items.length/2);return {min,max,left:tree(items.slice(0,half)),right:tree(items.slice(half))};
}
const bvh=tree(boxes),reach=1.15;
function intersects(b,o,d){let near=0,far=reach;for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-8){if(o[a]<b.min[a]||o[a]>b.max[a])return false;continue;}let t1=(b.min[a]-o[a])/d[a],t2=(b.max[a]-o[a])/d[a];if(t1>t2)[t1,t2]=[t2,t1];near=Math.max(near,t1);far=Math.min(far,t2);if(near>far)return false;}return true;}
function blocked(node,o,d,id){if(!intersects(node,o,d))return false;if(node.items)return node.items.some(b=>b.id!==id&&intersects(b,o,d));return blocked(node.left,o,d,id)||blocked(node.right,o,d,id);}
let rounded=0,vertices=0;const point=new THREE.Vector3(),normal=new THREE.Vector3(),tangent=new THREE.Vector3(),bitangent=new THREE.Vector3();
for(const [id,m] of meshes.entries()){
 let g=m.geometry.clone();
 if(g.attributes.position.count===24&&/Wall_Warm|Facade_White_Stone|Stone_Frame|Travertine|Wood_Walnut|Fabric_Sand/.test(m.material.name)){
  g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
  // Verify a cuboid instead of rounding arbitrary 24-vertex objects.
  const p=g.attributes.position;let cuboid=true;for(let i=0;i<p.count;i++)for(let a=0;a<3;a++){const v=p.array[i*3+a];if(Math.min(Math.abs(v-b.min.getComponent(a)),Math.abs(v-b.max.getComponent(a)))>.0001)cuboid=false;}
  if(cuboid&&Math.min(s.x,s.y,s.z)>.045){g.dispose();g=new RoundedBoxGeometry(s.x,s.y,s.z,1,Math.min(.025,Math.min(s.x,s.y,s.z)*.12));g.translate(c.x,c.y,c.z);rounded++;}
 }
 const p=g.attributes.position,n=g.attributes.normal,col=new Float32Array(p.count*3);const normalMatrix=new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
 const cache=new Map();const transparent=m.material.transparent||/Glass|Water|Leaf|Light|Safety/i.test(m.material.name);
 for(let i=0;i<p.count;i++){
  let amount=1;
  if(!transparent){
   point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
   const key=[point.x,point.y,point.z,normal.x,normal.y,normal.z].map(v=>Math.round(v*1000)).join(',');
   if(cache.has(key))amount=cache.get(key);else{
    tangent.set(Math.abs(normal.y)<.9?0:1,Math.abs(normal.y)<.9?1:0,0).cross(normal).normalize();bitangent.crossVectors(normal,tangent);
    const origin=point.clone().addScaledVector(normal,.035).toArray();let hits=0;
    for(let ray=0;ray<8;ray++){const a=ray*2.399963,z=.3+.65*((ray+.5)/8),r=Math.sqrt(1-z*z);const dir=normal.clone().multiplyScalar(z).addScaledVector(tangent,Math.cos(a)*r).addScaledVector(bitangent,Math.sin(a)*r);if(blocked(bvh,origin,dir.toArray(),id))hits++;}
    amount=1-.3*hits/8;cache.set(key,amount);
   }
  }
  col.set([amount,amount,amount],i*3);
 }
 g.setAttribute('color',new THREE.BufferAttribute(col,3));m.geometry=g;m.material.vertexColors=true;vertices+=p.count;
 if(id%700===0)console.log(`Prepared ${id}/${meshes.length} meshes`);
}
const glb=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true}));
fs.mkdirSync('.sites-runtime/refinement',{recursive:true});
fs.writeFileSync('.sites-runtime/refinement/targa-refined-source.glb',glb);
fs.writeFileSync('.sites-runtime/refinement/targa-refined-source.glb.gz',gzipSync(glb,{level:9}));
console.log(JSON.stringify({rounded,vertices,occluders:boxes.length,bytes:glb.length}));
