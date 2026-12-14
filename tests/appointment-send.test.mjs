import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const module=(path,deps,exports)=>new Function(...Object.keys(deps),stripTypeScriptTypes(read(path).replace(/^import .*;\n/gm,'')).replaceAll('export ','')+`;return {${exports}};`)(...Object.values(deps));
const {appointmentCalendar}=module('../lib/appointment-calendar.ts',{},'appointmentCalendar');
const document=module('../lib/appointment-document.ts',{PDFDocument,rgb,fontkit,assets:JSON.parse(read('../lib/appointment-assets.json'))},'appointmentPdf,appointmentLogo');
const {appointmentEmail}=module('../lib/appointment-email.ts',{...document,appointmentCalendar},'appointmentEmail');
const tomorrow=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
const details={leadId:1,name:'Client de démonstration',recipient:'test@example.com',project:'MIRAYA',unit:'A5-A07 · Appartement 1 chambre · 48 m² · Étage RDC',date:tomorrow,time:'11:30',duration:30,phone:'+212649226888',clientPhone:'+212612345678',reminder:true};
function fixture({authorized=true,mode='success'}={}){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE leads(id INTEGER PRIMARY KEY,name TEXT,email TEXT,phone TEXT,message TEXT,project_id INTEGER,unit_id INTEGER);CREATE TABLE projects(id INTEGER PRIMARY KEY,name TEXT,location TEXT);CREATE TABLE units(id INTEGER PRIMARY KEY,project_id INTEGER,unit_number TEXT,type TEXT,surface REAL,floor TEXT);INSERT INTO projects VALUES(1,'MIRAYA','Marrakech');INSERT INTO units VALUES(1,1,'A5-A07','Appartement',48,'RDC');INSERT INTO leads VALUES(1,'Client test','test@example.com','+212612345678','[VISITE VIDÉO',1,1);`);
 sql.exec(read('../drizzle/0015_lame_jazinda.sql'));sql.exec(read('../drizzle/0016_hard_madelyne_pryor.sql'));if(mode==='onsite'){sql.exec("UPDATE leads SET message='[VISITE SUR PLACE';");sql.prepare("INSERT INTO site_visits VALUES ('test',1,1,?,'11:30','PENDING','now')").run(tomorrow);}
 const db={prepare(q){return {bind(...args){const statement=sql.prepare(q);return {first:async()=>statement.get(...args)||null,run:async()=>statement.run(...args),all:async()=>({results:statement.all(...args)})};}};}};
 let sends=0;let payload=null;
 const fetch=async(url)=>{if(url.includes('/token'))return Response.json({access_token:'fake'});sends++;if(mode==='timeout')throw new Error('timeout');if(mode==='denied')return new Response('',{status:403});return Response.json({id:'mock-message'});};
 const deps={requireAdminApi:async()=>{if(!authorized)throw new Response('',{status:401});},connection:async()=>({config:JSON.stringify({clientId:'fake',clientSecret:'fake'}),refresh_token:'fake',email:'social@altarys-groupimmo.com'}),database:()=>db,GMAIL_SENDER:'social@altarys-groupimmo.com',hash:async v=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))).toString('hex'),json:(x,status=200)=>Response.json(x,{status}),sameOrigin:request=>{if(request.headers.get('origin')!=='https://test.local')throw new Response('',{status:403});},unseal:async v=>v,appointmentCalendar,appointmentEmail:async d=>{payload=d;return 'encoded-mock';},fetch};
 const {POST}=module('../app/api/admin/appointments/route.ts',deps,'POST');
 const send=(extra={})=>POST(new Request('https://test.local/api/admin/appointments',{method:'POST',headers:{origin:'https://test.local','Content-Type':'application/json'},body:JSON.stringify({...details,confirmed:true,...extra})}));
 return {send,payload:()=>payload,booking:()=>sql.prepare('SELECT status FROM site_visits').get()?.status,sends:()=>sends,status:()=>sql.prepare('SELECT status FROM appointment_deliveries').get()?.status};
}
test('successful confirmation is persisted and repeated click never resends',async()=>{const f=fixture();assert.equal((await f.send()).status,200);assert.equal(f.status(),'SENT');assert.equal((await (await f.send()).json()).alreadySent,true);assert.equal(f.sends(),1);});
test('simultaneous requests claim only one delivery',async()=>{const f=fixture();await Promise.all([f.send(),f.send()]);assert.equal(f.sends(),1);assert.equal(f.status(),'SENT');});
test('timeout after sending stays uncertain and is not automatically retried',async()=>{const f=fixture({mode:'timeout'});assert.equal((await f.send()).status,503);assert.equal(f.status(),'UNCERTAIN');assert.equal((await f.send()).status,409);assert.equal(f.sends(),1);});
test('explicit Gmail rejection is recorded as failed',async()=>{const f=fixture({mode:'denied'});assert.equal((await f.send()).status,502);assert.equal(f.status(),'FAILED');});
test('missing authorization and unsafe recipient never send',async()=>{const denied=fixture({authorized:false});assert.equal((await denied.send()).status,401);assert.equal(denied.sends(),0);const f=fixture();assert.equal((await f.send({recipient:'test@example.com\r\nBcc: attacker@example.com'})).status,400);assert.equal((await f.send({confirmed:false})).status,400);assert.equal(f.sends(),0);});
test('real MIME contains a PDF, calendar, inline logo and escaped HTML',async()=>{
 const raw=await appointmentEmail({...details,name:'Client <b>test</b>'},'sample');
 const mime=Buffer.from(raw,'base64url').toString();
 assert.match(mime,/application\/pdf/);assert.match(mime,/text\/calendar/);assert.match(mime,/Content-ID: <altarys-logo>/);
 assert.ok(!mime.includes('undefined'));
 const parts=[...mime.matchAll(/Content-Type: text\/(?:plain|html); charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+)/g)].map(m=>Buffer.from(m[1].replace(/\s/g,''),'base64').toString());
 assert.equal(parts.length,2);for(const part of parts){assert.ok(part.includes(details.clientPhone));assert.ok(part.includes('Téléphone du conseiller ALTARYS'));assert.ok(part.includes(details.phone));}
 assert.ok(parts[1].includes('https://wa.me/212649226888'));
 assert.ok(appointmentCalendar(details).includes('Téléphone du client'));
 const pdf=await document.appointmentPdf({...details,visitType:'ON_SITE',location:'Route d’Amizmiz, Marrakech'});assert.equal((await PDFDocument.load(pdf)).getPageCount(),1);
 if(process.env.APPOINTMENT_SAMPLE_DIR){writeFileSync(process.env.APPOINTMENT_SAMPLE_DIR+'/confirmation.pdf',pdf);writeFileSync(process.env.APPOINTMENT_SAMPLE_DIR+'/confirmation.eml',mime);}
});

test('on-site approval preserves client time and recipient, confirms booked slot',async()=>{const f=fixture({mode:'onsite'});assert.equal((await f.send({onSite:true,date:'2099-01-01',time:'17:30',recipient:'other@example.com',clientPhone:'+212600000000'})).status,200);assert.equal(f.payload().date,tomorrow);assert.equal(f.payload().time,'11:30');assert.equal(f.payload().recipient,'test@example.com');assert.equal(f.payload().visitType,'ON_SITE');assert.equal(f.payload().clientPhone,'+212612345678');assert.equal(f.payload().phone,'+212649226888');assert.equal(f.booking(),'CONFIRMED');});
