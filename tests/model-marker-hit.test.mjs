import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = stripTypeScriptTypes(readFileSync(new URL('../lib/model-marker-hit.ts', import.meta.url), 'utf8'));
const { nearestMarker } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const markers = [{ id: 1, x: 100, y: 100, visible: true }, { id: 2, x: 120, y: 100, visible: true }];
test('overlapping targets select the nearest home regardless of DOM order', () => {
 for (const list of [markers, [...markers].reverse()]) {
  assert.equal(nearestMarker(list, 103, 106), 1);
  assert.equal(nearestMarker(list, 118, 100), 2);
 }
});
test('expanded targets work outside the visible dot and ignore hidden floors', () => {
 assert.equal(nearestMarker(markers, 80, 100), 1);
 assert.equal(nearestMarker([...markers, { id: 3, x: 80, y: 100, visible: false }], 80, 100), 1);
 assert.equal(nearestMarker(markers, 50, 100), null);
 assert.equal(nearestMarker([], 100, 100), null);
});
