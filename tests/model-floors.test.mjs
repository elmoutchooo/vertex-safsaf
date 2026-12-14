import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const map = JSON.parse(fs.readFileSync(new URL('../lib/targa-floor-map.json', import.meta.url)));
const load = async path => {
  const bytes = gunzipSync(fs.readFileSync(new URL(path, import.meta.url)));
  return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.length), '')).scene;
};

test('all storeys retain closed building top surfaces and stay inside their bounds', async () => {
  const root = await load('../public/models/targa-complete-floors-v40.glb.gz');
  root.updateMatrixWorld(true);
  for (const [name, [bottom, top]] of Object.entries(map.floors)) {
    const level = root.getObjectByName(name);
    assert.ok(level, name);
    const bounds = new THREE.Box3().setFromObject(level);
    assert.ok(Math.abs(bounds.min.y-bottom)<0.001);
    assert.ok(Math.abs(bounds.max.y-top)<0.001);
    assert.ok(level.children.length < 35, 'bounded draw calls');
    let capArea = 0;
    level.traverse(mesh => {
      if (!mesh.isMesh || mesh.name.startsWith('GLASS')) return;
      const geom = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      const pos = geom.getAttribute('position');
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i=0;i<pos.count;i+=3) {
        a.fromBufferAttribute(pos,i); b.fromBufferAttribute(pos,i+1); c.fromBufferAttribute(pos,i+2);
        if ([a,b,c].every(p=>Math.abs(p.y-top)<0.002)) capArea += b.sub(a).cross(c.sub(a)).length()/2;
      }
    });
    assert.ok(capArea>500, `${name} must retain its closed top, not hollow clipped bodies`);
  }
});

test('all unit anchors follow the numbered architect registration, including both duplex levels', () => {
  const registration=JSON.parse(fs.readFileSync(new URL('../lib/targa-marker-registration.json',import.meta.url)));
  assert.equal(Object.keys(map.units).length,266);
  for(const [floor,count] of Object.entries({RDC:86,MEZZANINE:86,'R+1':90,'R+2':90})) {
    assert.equal(Object.values(map.units).filter(unit=>unit[floor]).length,count);
  }
  // The illustrative GLB HIT labels were superseded by architect-numbered plans.
  // Keep testing the authoritative registration, not the old procedural ordering.
  for(const [number,floors] of Object.entries(map.units))for(const [floor,info] of Object.entries(floors)) {
    const expected=registration.floors[floor==='MEZZANINE'?'RDC':floor][number];
    assert.ok(expected,number);
    assert.deepEqual([info.anchor[0],info.anchor[2]],expected.world,number);
    assert.ok(info.anchor[1]>map.floors[floor][1]);
  }
});
