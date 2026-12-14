import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=readFileSync(new URL('../app/api/leads/route.ts',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
let saved=[];
const units={id:'unit'},projects={id:'project'},leads={};
const db={select:()=>({from:table=>({where:()=>({limit:async()=>table===units?[{id:7,projectId:2,unitNumber:'A1-06',status:'AVAILABLE'}]:[{id:2,name:'Miraya'}]})})}),insert:()=>({values:value=>({returning:async()=>{saved.push(value);return [{id:42,...value}];}})})};
const js=stripTypeScriptTypes(source).replace(/export /g,'');
const POST=new Function('getDb','leads','units','projects','eq','desc','requireAdminApi','cleanText','isValidEmail','safeNumber','const reserveLeadRequest=async()=>true;const readBoundedJson=r=>r.json();'+js+';return POST;')(()=>db,leads,units,projects,()=>null,()=>null,()=>{},(v,n)=>String(v??'').trim().slice(0,n),v=>!v||v.includes('@'),Number);
const request=body=>new Request('https://example.test/api/leads',{method:'POST',body:JSON.stringify(body)});
test('unit viewing is saved with canonical project before providing the WhatsApp handoff',async()=>{
 const res=await POST(request({name:'Test Client',phone:'+212600000000',unitId:7,message:'Preferred appointment: 2026-10-01 · 10:00',lang:'fr'}));
 assert.equal(res.status,201);const data=await res.json();assert.equal(saved.length,1);assert.equal(saved[0].projectId,2);assert.equal(saved[0].unitId,7);
 const url=new URL(data.whatsappUrl);assert.equal(url.pathname,'/212649226888');const text=url.searchParams.get('text');for(const value of ['Miraya','A1-06','Test Client','2026-10-01','#42'])assert.ok(text.includes(value));
});
test('mismatched project does not save or provide WhatsApp success',async()=>{
 const count=saved.length;const res=await POST(request({name:'Test Client',phone:'+212600000000',unitId:7,projectId:99}));assert.equal(res.status,400);assert.equal(saved.length,count);assert.equal((await res.json()).whatsappUrl,undefined);
});
