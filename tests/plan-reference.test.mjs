import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const reference=JSON.parse(fs.readFileSync(new URL('../lib/targa-plan-reference.json',import.meta.url)));
const inventory=JSON.parse(fs.readFileSync(new URL('../lib/targa-floor-map.json',import.meta.url)));
const module=stripTypeScriptTypes(fs.readFileSync(new URL('../lib/plan-markers.ts',import.meta.url),'utf8'));
const {arrangePlanMarkers}=await import('data:text/javascript;base64,'+Buffer.from(module).toString('base64'));
test('all 266 references retain an exact numbered source label and match existing unit IDs',()=>{
 const seen=new Set();
 for(const [floor,count]of Object.entries({RDC:86,MEZZANINE:0,'R+1':90,'R+2':90})) {
  const plan=reference.floors[floor];assert.equal(Object.keys(plan.pins).length,count);
  for(const [number,[x,y]]of Object.entries(plan.pins)) {
   assert.ok(inventory.units[number]);assert.ok(!seen.has(number));seen.add(number);
   const source=plan.sourceLabels.find(s=>s.number===number);assert.ok(source);
   assert.equal(Number(source.text),Number(number.split('-')[2]));
   assert.ok(Math.abs(x-((source.bbox[0]+source.bbox[2])/2-330))<.001);
   assert.ok(Math.abs(y-((source.bbox[1]+source.bbox[3])/2-330))<.001);
   assert.ok(x>0&&x<plan.width&&y>0&&y<plan.height);
  }
 }
 assert.equal(seen.size,266);
});
test('overlapping labels remain separate while leader endpoints retain the true source position',()=>{
 const input=[{id:1,x:100,y:100},{id:2,x:105,y:102},{id:3,x:100,y:100}];
 const result=arrangePlanMarkers(input,400,400);
 for(let i=0;i<result.length;i++) {
  assert.equal(result[i].anchorX,input[i].x);assert.equal(result[i].anchorY,input[i].y);
  for(let j=i+1;j<result.length;j++)assert.ok(Math.hypot(result[i].x-result[j].x,result[i].y-result[j].y)>=27);
 }
});
