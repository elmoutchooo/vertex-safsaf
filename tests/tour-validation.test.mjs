import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source=stripTypeScriptTypes(readFileSync(new URL('../lib/validation.ts',import.meta.url),'utf8'));
const {isSafeAssetUrl,validateTourRooms}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

test('existing bundled panoramas and uploaded replacements can both be saved',()=>{
  for(const url of ['/panoramas/targa-duplex-6-upload-v1/rdc/01-salon.webp','/plans/duplex/type-6.webp','/miraya/gallery/01.webp','/api/media/uploads/example.webp','https://example.com/panorama.jpg'])assert.equal(isSafeAssetUrl(url),true,url);
  for(const url of ['//example.com/x','/panoramas/../admin','/panoramas/%2e%2e/admin','/panoramas/%5cevil','javascript:alert(1)','data:text/html,test'])assert.equal(isSafeAssetUrl(url),false,url);
});
test('saving a tour preserves camera metadata and validates malformed rooms',()=>{
  const rooms=[{name:'RDC · Salon',url:'/panoramas/salon.webp',yaw:27,pitch:-12,fov:65}];
  assert.deepEqual(validateTourRooms(rooms),rooms);
  assert.deepEqual(validateTourRooms([]),[]);
  assert.deepEqual(validateTourRooms([{name:'Room',url:'',yaw:400,pitch:-100,fov:500}]),[{name:'Room',url:'',yaw:360,pitch:-85,fov:110}]);
  for(const invalid of [[null],[{name:'',url:''}],[{name:'Room',url:'javascript:x'}],[{name:'Room',url:'',fov:NaN}],Array(31).fill(rooms[0])])assert.throws(()=>validateTourRooms(invalid));
});
