import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=stripTypeScriptTypes(readFileSync(new URL('../lib/model-selection-view.ts',import.meta.url),'utf8'));
const {createSelectionReturn}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

test('closing after multiple apartment selections restores the original floor/block view',()=>{
  const navigation=createSelectionReturn();
  const camera={position:[40,30,50],target:[8,2,9]};
  navigation.remember(camera);
  // Orbit/zoom mutates the live camera; the bookmark must remain independent.
  camera.position[0]=12;camera.target[1]=7;
  navigation.remember(camera);
  navigation.remember({position:[4,8,6],target:[1,1,1]});
  assert.deepEqual(navigation.clear(true),{position:[40,30,50],target:[8,2,9]});
  assert.equal(navigation.clear(true),null);
});

test('floor changes and reset discard the old selection return point',()=>{
  const navigation=createSelectionReturn();
  navigation.remember({position:[10,20,30],target:[1,2,3]});
  assert.equal(navigation.clear(),null);
  assert.equal(navigation.clear(true),null);
  const nextFloor={position:[50,60,70],target:[4,5,6]};
  navigation.remember(nextFloor);
  assert.deepEqual(navigation.clear(true),nextFloor);
});
