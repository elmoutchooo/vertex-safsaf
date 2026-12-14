import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';import {Miniflare} from 'miniflare';
const read=p=>readFileSync(p,'utf8');
test('R2 media route returns accurate partial, full and unsatisfiable responses', {timeout:30000},async()=>{
 const source=stripTypeScriptTypes(read('lib/media-range.ts')+'\n'+read('app/api/media/[...key]/route.ts').replace(/^import .*;$/gm,'')).replaceAll('export ','');
 const mf=new Miniflare({modules:true,compatibilityDate:'2026-05-20',r2Buckets:['BUCKET'],script:'let env;\n'+source+`\nexport default {async fetch(request,bindings){env=bindings;await env.BUCKET.put('test','0123456789',{httpMetadata:{contentType:'video/mp4'}});return GET(request,{params:Promise.resolve({key:['test']})});}};`});
 try{for(const [range,status,contentRange,body] of [[null,200,null,'0123456789'],['bytes=0-1',206,'bytes 0-1/10','01'],['bytes=-3',206,'bytes 7-9/10','789'],['bytes=8-',206,'bytes 8-9/10','89'],['bytes=8-99',206,'bytes 8-9/10','89'],['bytes=20-30',416,'bytes */10',''],['bytes=-0',416,'bytes */10',''],['nonsense',200,null,'0123456789'],['bytes=3-1',200,null,'0123456789'],['bytes=0-1,4-5',200,null,'0123456789']]){const r=await mf.dispatchFetch('https://test',{headers:range?{range}:{}});assert.equal(r.status,status,range);assert.equal(r.headers.get('content-range'),contentRange);assert.equal(await r.text(),body);}
 const r=await mf.dispatchFetch('https://test',{headers:{range:'bytes=0-1','if-range':'"old-etag"'}});assert.equal(r.status,200);assert.equal(await r.text(),'0123456789');
 }finally{await mf.dispose();}
});
