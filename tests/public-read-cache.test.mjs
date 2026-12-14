import test from 'node:test';
import assert from 'node:assert/strict';
import {readPublicCache,writePublicCache} from '../lib/public-read-cache.ts';
test('public read cache expires within 15 seconds and never stores missing projects',()=>{
 const realNow=Date.now;let now=1000;Date.now=()=>now;
 try{
  const value={available:4};writePublicCache('fixture',value);
  assert.equal(readPublicCache('fixture'),value);
  now+=15000;assert.equal(readPublicCache('fixture'),undefined);
  assert.equal(writePublicCache('missing',null),null);
  assert.equal(readPublicCache('missing'),undefined);
 }finally{Date.now=realNow;}
});
test('public read cache is bounded across many project requests',()=>{
 for(let n=0;n<80;n++)writePublicCache(`bounded-${n}`,n);
 assert.equal(readPublicCache('bounded-0'),undefined);
 assert.equal(readPublicCache('bounded-79'),79);
});
