import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import * as THREE from 'three';
import {architecturalFinish} from '../lib/architectural-finishes.ts';
const source=stripTypeScriptTypes(readFileSync('lib/targa-private-pools.ts','utf8').replace(/^import .*;\n/gm,'')).replaceAll('export ','');
const {createTargaPrivatePools}=new Function('architecturalFinish',source+';return {createTargaPrivatePools};')(architecturalFinish);
test('native mobile pool materials retain geometry and colours without custom GLSL',()=>{
 const desktop=createTargaPrivatePools(THREE),mobile=createTargaPrivatePools(THREE,false);
 const snapshot=root=>{const meshes=[];root.traverse(m=>{if(m.isMesh)meshes.push({name:m.name,position:m.position.toArray(),vertices:m.geometry.attributes.position.count,color:m.material.color.getHexString()});});return meshes;};
 assert.deepEqual(snapshot(mobile),snapshot(desktop));
 const native=new THREE.MeshStandardMaterial();let customDesktop=0;
 mobile.traverse(m=>{if(m.isMesh)assert.equal(m.material.onBeforeCompile,native.onBeforeCompile);});
 desktop.traverse(m=>{if(m.isMesh&&m.material.onBeforeCompile!==native.onBeforeCompile)customDesktop++;});
 assert.ok(customDesktop>0);
 for(const root of [desktop,mobile])root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
});
