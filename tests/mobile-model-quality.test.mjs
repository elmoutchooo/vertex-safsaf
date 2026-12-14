import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { applyMobileFinish, projectMobileFinishUV, modelRestingPixelRatio } from '../lib/mobile-model-quality.ts';

test('phone detail uses native resolution within the render-buffer budget', () => {
  assert.equal(modelRestingPixelRatio(3,true,false,390,508),3);
  for (const [w,h] of [[844,390],[1024,1366],[2048,1536]]) {
    const ratio=modelRestingPixelRatio(3,true,false,w,h);
    assert.ok(w*h*ratio*ratio<=2_800_001);
  }
  assert.equal(modelRestingPixelRatio(3,true,true,390,508),1.35);
});

test('native texture projection preserves geometry and produces finite world-scale UVs', () => {
  const material=new THREE.MeshStandardMaterial({name:'Travertine',color:'#b09a7a'});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.8,1.8),material);
  mesh.position.set(4,2,-3);mesh.updateMatrixWorld(true);
  const positions=Array.from(mesh.geometry.attributes.position.array);
  const indices=Array.from(mesh.geometry.index.array);
  projectMobileFinishUV(mesh);
  assert.deepEqual(Array.from(mesh.geometry.attributes.position.array),positions);
  assert.deepEqual(Array.from(mesh.geometry.index.array),indices);
  const uv=mesh.geometry.attributes.uv;
  assert.ok(Array.from(uv.array).every(Number.isFinite));
  for (let face=0;face<6;face++) {
    const values=Array.from({length:4},(_,i)=>uv.getX(face*4+i));
    assert.ok(Math.abs(Math.max(...values)-Math.min(...values)-1)<1e-5);
  }
  const hook=material.onBeforeCompile;
  const texture=new THREE.Texture();
  applyMobileFinish(material,texture);
  assert.equal(material.map,texture);
  assert.equal(material.onBeforeCompile,hook);
  assert.equal(material.color.getHexString(),'ffffff');
  projectMobileFinishUV(mesh);assert.equal(mesh.geometry.attributes.uv,uv);
  mesh.geometry.dispose();material.dispose();texture.dispose();
});
