import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {Miniflare} from 'miniflare';

// Exercise the actual Workers FixedLengthStream and R2 binding, rather than a
// Node polyfill, including cancellation and cleanup after incorrect lengths.
const source=stripTypeScriptTypes(readFileSync('lib/media-upload.ts','utf8')).replace(/^export /gm,'');
const script=source+`\nexport default {async fetch(request,env){
 const url=new URL(request.url),size=Number(url.searchParams.get('size')),actual=Number(url.searchParams.get('actual'));
 let emitted=0;
 const body=new ReadableStream({pull(controller){if(emitted>=actual){controller.close();return;}const bytes=Math.min(1024*1024,actual-emitted);emitted+=bytes;controller.enqueue(new Uint8Array(bytes));}});
 try{const received=await storeMediaUpload(env.BUCKET,'test',body,size,{});const object=await env.BUCKET.head('test');await env.BUCKET.delete('test');return Response.json({received,stored:object.size});}
 catch(error){const stored=await env.BUCKET.head('test');return Response.json({stored:Boolean(stored)}, {status:error instanceof Response?error.status:500});}
}};`;
test('streamed uploads enforce exact size and the 95MiB limit with R2', {timeout:60000},async()=>{
 const mf=new Miniflare({modules:true,script,compatibilityDate:'2026-05-20',r2Buckets:['BUCKET']});
 try {
  const run=(size,actual)=>mf.dispatchFetch(`https://upload.test/?size=${size}&actual=${actual}`);
  let r=await run(12345,12345);assert.equal(r.status,200);assert.deepEqual(await r.json(),{received:12345,stored:12345});
  r=await run(95*1024*1024,95*1024*1024);assert.equal(r.status,200);assert.equal((await r.json()).stored,95*1024*1024);
  for(const [size,actual,status] of [[1,96*1024*1024,400],[12345,12346,400],[12345,12,400],[95*1024*1024,96*1024*1024,413],[96*1024*1024,1,413],[0,1,400],[1.5,1,400]]){
   r=await run(size,actual);assert.equal(r.status,status,`${size}/${actual}`);assert.equal((await r.json()).stored,false);
  }
 } finally {await mf.dispose();}
});
