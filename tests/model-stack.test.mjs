import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source = stripTypeScriptTypes(readFileSync(new URL('../lib/model-stack.ts', import.meta.url), 'utf8'));
const {stackLayers, floorBase, smoothStep} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const map = name => JSON.parse(readFileSync(new URL(`../lib/${name}-floor-map.json`, import.meta.url)));

test('Miraya retains lower storeys on ascent and restores them on descent, keeping villas separate', () => {
  const {floors} = map('miraya');
  for (const [selected, expected] of [
    ['RDC', ['RDC']], ['R+1', ['RDC', 'R+1']], ['R+2', ['RDC', 'R+1', 'R+2']],
    ['RDC', ['RDC']], ['VILLAS', ['VILLAS']], ['R+2', ['RDC', 'R+1', 'R+2']], ['ROOF', []],
  ]) assert.deepEqual(stackLayers(floors, selected), expected);
});

test('authored storey and marker heights share one datum without collapsing upper floors', () => {
  for (const project of ['miraya', 'targa']) {
    const {floors} = map(project);
    const levels = stackLayers(floors, 'R+2');
    for (let i = 1; i < levels.length; i++) {
      const lower = levels[i - 1], upper = levels[i];
      assert.equal(floorBase(floors, lower), floorBase(floors, upper));
      assert.equal(floors[lower][1] - floorBase(floors, lower), floors[upper][0] - floorBase(floors, upper));
    }
  }
  assert.deepEqual(stackLayers(map('targa').floors, 'R+1'), ['RDC', 'MEZZANINE', 'R+1']);
});

test('assembly eases monotonically with a gentle start and landing', () => {
  assert.equal(smoothStep(0), 0); assert.equal(smoothStep(1), 1);
  let previous = 0;
  for (let i = 1; i <= 100; i++) {
    const value = smoothStep(i / 100);
    assert.ok(value >= previous && value <= 1); previous = value;
  }
  assert.ok(smoothStep(.01) < .00002);
  assert.ok(1 - smoothStep(.99) < .00002);
});
