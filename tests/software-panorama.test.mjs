import test from 'node:test';
import assert from 'node:assert/strict';
import {panoramaUV,renderPanorama} from '../public/panorama-software-worker.js';
test('center, full rotation and poles use spherical coordinates',()=>{
 const uv=(yaw,pitch=0)=>panoramaUV(50,50,101,101,yaw,pitch,80,true);
 assert.deepEqual(uv(0),[.5,.5]);assert.deepEqual(uv(360),uv(0));assert.equal(uv(90)[0],.75);assert.equal(uv(0,90)[1],0);assert.equal(uv(0,-90)[1],1);
});
test('sampling wraps at the seam and retains solid source color',()=>{
 const source=new Uint8ClampedArray(8*4*4);for(let i=0;i<source.length;i+=4)source.set([80,140,210,255],i);
 for(const yaw of [0,180,359]){const out=renderPanorama(source,8,4,9,7,{yaw,pitch:20,fov:90},true);for(let i=0;i<out.length;i+=4)assert.deepEqual([...out.slice(i,i+4)],[80,140,210,255]);}
});
