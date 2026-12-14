import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { PerspectiveCamera, Vector3 } from 'three';
const source = stripTypeScriptTypes(readFileSync(new URL('../lib/model-framing.ts',import.meta.url),'utf8'));
const {framingDistance,architecturalHeading} = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for (const [width,height] of [[390,508],[844,238],[1440,632],[2048,625]]) {
 test(`all eight corners fit usable viewport ${width}×${height}`,()=>{
  for (const size of [[210,3,145],[210,12,145],[80,8,35]]) {
   for (const heading of [architecturalHeading(width/height)]) {
   const direction=new Vector3(...heading).normalize();
   const fillY=.98;
   const distance=framingDistance(size,direction.toArray(),width/height,38*Math.PI/180,.98,fillY);
   const camera=new PerspectiveCamera(38,width/height,.01,10000);
   camera.position.copy(direction).multiplyScalar(distance);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   for(const x of [-size[0]/2,size[0]/2])for(const y of [-size[1]/2,size[1]/2])for(const z of [-size[2]/2,size[2]/2]) {
    const p=new Vector3(x,y,z).project(camera);
    assert.ok(Math.abs(p.x)<=.980001);assert.ok(Math.abs(p.y)<=fillY+.000001);assert.ok(p.z<1);
   }
  }}
 });
}

const blocksSource=stripTypeScriptTypes(readFileSync(new URL('../lib/model-blocks.ts',import.meta.url),'utf8'));
const {residenceBlock}=await import('data:text/javascript;base64,'+Buffer.from(blocksSource).toString('base64'));
const map=JSON.parse(readFileSync(new URL('../lib/miraya-floor-map.json',import.meta.url),'utf8'));
test('all apartment floors group by ten real authored blocks; villas remain separate',()=>{
 for(const [floor,total] of [['RDC',74],['R+1',90],['R+2',84]]){
  const homes=Object.entries(map.units).filter(([,floors])=>floors[floor]);
  assert.equal(homes.length,total);
  assert.equal(new Set(homes.map(([id])=>residenceBlock(id))).size,10);
  assert.ok(homes.every(([id])=>residenceBlock(id)));
 }
 assert.equal(residenceBlock('V1'),null);
});
