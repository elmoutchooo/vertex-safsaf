import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';import {DatabaseSync} from 'node:sqlite';
const read=p=>readFileSync(p,'utf8');const url=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s)).toString('base64');
const jsonUrl=url(read('lib/bounded-json.ts'));const {readBoundedJson}=await import(jsonUrl);
test('JSON byte limit rejects dishonest, absent headers and handles UTF-8 chunks',async()=>{
 for(const headers of [{},{'content-length':'1'}])await assert.rejects(readBoundedJson(new Request('https://test',{method:'POST',headers,body:JSON.stringify({text:'x'.repeat(30001)})}),30000),e=>e.status===413);
 const bytes=new TextEncoder().encode(JSON.stringify({text:'سلام'}));let index=0;
 const body=new ReadableStream({pull(c){if(index===bytes.length)c.close();else c.enqueue(bytes.slice(index,index+=1));}});
 assert.deepEqual(await readBoundedJson(new Request('https://test',{method:'POST',body,duplex:'half'}),bytes.length),{text:'سلام'});
 await assert.rejects(readBoundedJson(new Request('https://test',{method:'POST',body:'{bad'}),30000),e=>e.status===400);
});
test('chat route rejects oversized input before generating an answer',async()=>{
 const source=read('app/api/chat/route.ts').replace(/^import .*;$/gm,'');
 const POST=new Function('readBoundedJson',stripTypeScriptTypes(source).replaceAll('export async function','async function')+';knowledgeAnswer=async()=>"answer";aiConciergeAnswer=async()=>null;return POST;')(readBoundedJson);
 for(const [text,status] of [['Hello',200],['x'.repeat(30001),413]])assert.equal((await POST(new Request('https://test',{method:'POST',body:JSON.stringify({messages:[{role:'user',content:text}]})}))).status,status);
});
test('lead limit is atomic across instances, expires and separates IPs',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(read('drizzle/0021_stiff_emma_frost.sql'));
 globalThis.__publicEnv={ALTARYS_ADMIN_SESSION_SECRET:'test-secret',DB:{prepare(sql){let values=[];return {bind(...v){values=v;return this;},async run(){return db.prepare(sql).run(...values);},async first(){return db.prepare(sql).get(...values)||null;}};}}};
 const source=read('lib/public-request-limit.ts').replace('import { env } from "cloudflare:workers";','const env=globalThis.__publicEnv;');const a=await import(url(source)),b=await import(url(source+'\n// second instance'));
 const req=ip=>new Request('https://test',{headers:{'cf-connecting-ip':ip}});
 const results=await Promise.all(Array.from({length:15},(_,i)=>(i%2?a:b).reserveLeadRequest(req('192.0.2.1'),1000)));
 assert.equal(results.filter(Boolean).length,5);assert.equal(await b.reserveLeadRequest(req('192.0.2.1'),60999),false);assert.equal(await b.reserveLeadRequest(req('192.0.2.1'),61000),true);assert.equal(await a.reserveLeadRequest(req('192.0.2.2'),61000),true);db.close();
});
