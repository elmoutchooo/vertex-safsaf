import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mirayaMaterialColors } from '../scripts/miraya-materials.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url)));
const map=read('lib/miraya-floor-map.json'),plans=read('lib/miraya-unit-plans.json');
const source=read('scripts/data/miraya-layout-v12.json');
test('missing Blender procedural colors are restored without changing geometry or existing PBR values',()=>{
  for(const name of ['residence','rdc','r1','r2']){
    const readGLB=suffix=>{
      const bytes=gunzipSync(fs.readFileSync(new URL(`../${suffix ? (name === "residence" ? "assets/historical-models" : "public/models") : "scripts/data/model-baselines"}/miraya-${name}-v12${suffix}.glb.gz`,import.meta.url)));
      const size=bytes.readUInt32LE(12);
      return {json:JSON.parse(bytes.subarray(20,20+size)),binary:bytes.subarray(20+size)};
    };
    const before=readGLB(''),after=readGLB('-colors');
    assert.deepEqual(after.binary,before.binary,'Geometry and GPU instance transforms must remain byte-identical');
    const expected=structuredClone(before.json);
    let repaired=0;
    for(const material of expected.materials){
      const rgb=mirayaMaterialColors[material.name.replace(/^Residence_248_V12_ARCHVIZ_/,'')];
      if(rgb){material.pbrMetallicRoughness??={};material.pbrMetallicRoughness.baseColorFactor=[...rgb,1];repaired++;}
    }
    assert.equal(repaired,name==='residence'?10:3);
    assert.deepEqual(after.json,expected,'Only the missing material colors should change');
  }
});
const inside=([x,y],p)=>{
  let result=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])result=!result;
  return result;
};
const load=async url=>{
  const file=new URL(url === '/models/miraya-residence-v12-colors.glb.gz' ? '../assets/historical-models/miraya-residence-v12-colors.glb.gz' : '../public'+url,import.meta.url),bytes=gunzipSync(fs.readFileSync(file));
  const root=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')).scene;
  root.updateMatrixWorld(true);return root;
};
test('248 V12 apartments and 14 separate villas have one fixed, unique anchor each',()=>{
  assert.equal(Object.keys(map.units).length,262);
  for(const [floor,count] of Object.entries({RDC:74,'R+1':90,'R+2':84,VILLAS:14})){
    const entries=Object.entries(map.units).filter(([,u])=>u[floor]);assert.equal(entries.length,count);
    const anchors=new Set();
    for(const [number,levels] of entries){
      assert.equal(Object.keys(levels).length,1,number);
      const u=levels[floor],key=[u.anchor[0],u.anchor[2]].join(',');
      assert.ok(!anchors.has(key),number);anchors.add(key);
      if(u.polygons)assert.ok(u.polygons.some(p=>inside([u.anchor[0],u.anchor[2]],p)),number);
    }
  }
});
test('unit plans share only corresponding authored block layouts, never surface-only guesses',()=>{
  const counts={};
  for(const [number,key] of Object.entries(plans.units)){
    const plan=plans.types[key];assert.ok(plan,number);counts[key]=(counts[key]||0)+1;
    if(plan.kind==='apartment'){
      const [,type,block,position]=number.match(/^([ABC])(\d+)-[ABC](\d+)$/);
      const f=source.types[type].find(f=>f.units.some(u=>u.number===Number(position)));
      assert.equal(plan.surface,f.units.find(u=>u.number===Number(position)).area);
      assert.ok(fs.statSync(new URL('../public'+plan.planSrc,import.meta.url)).size>1000);
      assert.equal(plan.schematic,true);
    }else{
      assert.equal(plan.schematic,true);
      assert.match(plan.provenance,/Villas_14_V8_WEB/);
      assert.ok(fs.statSync(new URL('../public'+plan.planSrc,import.meta.url)).size>1000);
    }
  }
  assert.equal(Object.keys(counts).length,88);
  for(const [key,n] of Object.entries(counts))assert.equal(n,key.startsWith('miraya-a-')?6:key.startsWith('miraya-villa-')?1:2);
  assert.notEqual(plans.units['A1-A09'],plans.units['B1-B10']);
  assert.equal(plans.units['A1-A09'],plans.units['A6-A09']);
});
test('independent storeys load with bounded draw calls, correct heights, and geometry under anchors',async()=>{
  for(const [floor,url] of Object.entries(map.assets)){
    assert.ok(fs.statSync(new URL(url === '/models/miraya-residence-v12-colors.glb.gz' ? '../assets/historical-models/miraya-residence-v12-colors.glb.gz' : '../public'+url,import.meta.url)).size<(floor==='VILLAS'?4_000_000:2_000_000),url);
    const root=await load(url),layer=root.getObjectByName(floor);assert.ok(layer,floor);
    const box=new T.Box3().setFromObject(layer);
    const [bottom,top]=map.floors[floor];
    assert.ok(box.min.y>=bottom-.003,`${floor} bottom ${box.min.y}`);
    assert.ok(box.max.y<=top+.003,`${floor} top ${box.max.y}`);
    let draws=0;layer.traverse(n=>{if(n.isMesh)draws++;});assert.ok(draws<55);
    const ray=new T.Raycaster();
    for(const [number,levels] of Object.entries(map.units))if(levels[floor]){
      const a=levels[floor].anchor;
      ray.set(new T.Vector3(a[0],top+3,a[2]),new T.Vector3(0,-1,0));
      assert.ok(ray.intersectObject(layer,true).length>0,`${floor}/${number}: anchor must be over actual geometry`);
    }
  }
  const root=await load('/models/miraya-residence-v12-colors.glb.gz');let count=0,instances=0;
  root.traverse(n=>{if(n.isMesh)count++;if(n.isInstancedMesh)instances+=n.count;});
  assert.ok(count<120);assert.ok(instances>200);
  assert.ok(fs.statSync(new URL('../assets/historical-models/miraya-residence-v12-colors.glb.gz',import.meta.url)).size<8_000_000);
});
