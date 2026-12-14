import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, statSync} from 'node:fs';
import {mirayaExterior} from '../lib/miraya-exterior.ts';
test('all seven scenes have available images and reversible navigation',()=>{const data=mirayaExterior('fr');assert.equal(data.scenes.length,7);for(const scene of data.scenes){assert.ok(existsSync('public'+scene.panoramaUrl));assert.ok(statSync('public'+scene.panoramaUrl).size>10000,'Panorama must not be empty: '+scene.panoramaUrl);for(const point of scene.hotspots){const next=data.scenes.find(s=>s.id===point.targetSceneId);assert.ok(next);assert.ok(next.hotspots.some(h=>h.targetSceneId===scene.id));}}});
test('English scene names and hotspot labels stay consistent',()=>{const data=mirayaExterior('en');for(const scene of data.scenes)for(const point of scene.hotspots)assert.equal(point.label,data.scenes.find(s=>s.id===point.targetSceneId).name);});
