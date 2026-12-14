import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {panoramaUV} from '../public/panorama-software-worker.js';
const source=stripTypeScriptTypes(fs.readFileSync(new URL('../lib/panorama-view.ts',import.meta.url),'utf8'));
const {projectPanoramaPoint,boundedPanoramaSize}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

test('hotspots project onto their image coordinates across viewports, zoom and camera rotation',()=>{
 for(const [width,height] of [[1001,501],[501,1001],[701,701]]) for(const balanced of [true,false]) for(const yaw of [0,25,359]) for(const pitch of [-55,0,45]) for(const fov of [35,75,100]) {
  const view={yaw,pitch,fov};
  for(const [x,y] of [[100,100],[width/2,height/2],[width-101,height-101]]) {
   const [u,v]=panoramaUV(x,y,width,height,yaw,pitch,fov,balanced);
   const point=projectPanoramaPoint({yaw:(u-.5)*360,pitch:(.5-v)*180},view,width/height,balanced);
   assert.ok(point.visible);
   assert.ok(Math.abs(point.left-(x+.5)/width*100)<1e-7);
   assert.ok(Math.abs(point.top-(y+.5)/height*100)<1e-7);
  }
 }
 assert.equal(projectPanoramaPoint({yaw:180,pitch:0},{yaw:0,pitch:0,fov:70},1,true).visible,false);
});

test('fallback texture sizing preserves proportions and never upscales originals',()=>{
 assert.deepEqual(boundedPanoramaSize(1774,887,4096),{width:1774,height:887});
 assert.deepEqual(boundedPanoramaSize(8192,4096,4096),{width:4096,height:2048});
});
