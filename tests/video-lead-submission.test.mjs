import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const load=source=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const validation=await load(read('../lib/validation.ts'));
const appointment=await load(read('../lib/video-visit.ts'));
const route=stripTypeScriptTypes(read('../app/api/leads/route.ts').replace(/^import .*;\n/gm,'')).replaceAll('export async function','async function');
function fixture() {
 const saved=[];
 const db={select:()=>({from:table=>({where:()=>({limit:async()=>table==='units'?[{id:378,projectId:2,status:'AVAILABLE',unitNumber:'A5-A07'}]:[{id:2,name:'Miraya'}]})})}),insert:()=>({values:value=>({returning:async()=>{saved.push(value);return [{id:17,...value}];}})})};
 const POST=new Function('validVideoAppointment','cleanText','isValidEmail','safeNumber','getDb','leads','units','projects','eq','const reserveLeadRequest=async()=>true;const readBoundedJson=r=>r.json();'+route+';return POST;')(appointment.validVideoAppointment,validation.cleanText,validation.isValidEmail,validation.safeNumber,()=>db,'leads','units','projects',()=>null);
 const date=appointment.moroccoDate(new Date(Date.now()+3*86400000));
 const send=extra=>POST(new Request('https://example.test/api/leads',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Test visitor',phone:'0600000000',email:'test@example.com',projectId:2,unitId:378,visitType:'VIDEO',appointmentDate:date,appointmentTime:'11:30',...extra})}));
 return {saved,send};
}
test('legacy browser autofilled company still saves a real video request',async()=>{
 const {saved,send}=fixture();const response=await send({company:'Browser autofill'});const result=await response.json();
 assert.equal(response.status,201);assert.equal(saved.length,1);assert.equal(result.lead.id,17);assert.equal(saved[0].unitId,378);assert.match(saved[0].message,/11:30/);assert.match(saved[0].message,/AWAITING CONFIRMATION/);assert.match(result.whatsappUrl,/wa.me/);
});
test('new spam field produces an explicit failure, never a false success',async()=>{
 const {saved,send}=fixture();const response=await send({contactWebsiteCheck:'spam'});assert.equal(response.status,400);assert.equal((await response.json()).code,'FORM_CHECK');assert.equal(saved.length,0);
});
test('invalid appointment produces actionable error and no saved lead',async()=>{
 const {saved,send}=fixture();const response=await send({appointmentDate:'2026-02-30'});assert.equal(response.status,400);assert.equal((await response.json()).code,'APPOINTMENT_INVALID');assert.equal(saved.length,0);
});
