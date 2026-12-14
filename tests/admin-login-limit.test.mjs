import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync('drizzle/0020_left_rhino.sql','utf8'));
globalThis.__loginEnv={ALTARYS_ADMIN_SESSION_SECRET:'test-only-pepper',DB:{prepare(sql){let values=[];return {bind(...v){values=v;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async run(){return sqlite.prepare(sql).run(...values);}};}}};
const encode=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s)).toString('base64');
const source=readFileSync('lib/admin-login-limit.ts','utf8').replace('import { env } from "cloudflare:workers";','const env=globalThis.__loginEnv;');
const first=await import(encode(source)), second=await import(encode(source+'\n// another worker'));
const request=ip=>new Request('https://altarys.test/api/admin/login',{headers:{'cf-connecting-ip':ip}});
test('shared atomic limit survives worker changes and concurrent requests',async()=>{
 const now=1000000,req=request('192.0.2.1');
 const results=await Promise.all(Array.from({length:24},(_,i)=>(i%2?first:second).reserveAdminLogin(req,now)));
 assert.equal(results.filter(Boolean).length,8);
 assert.equal(await second.reserveAdminLogin(req,now+899999),false);
 assert.equal(await second.reserveAdminLogin(req,now+900000),true);
 assert.equal(await first.reserveAdminLogin(request('192.0.2.2'),now+900000),true);
 const rows=sqlite.prepare('SELECT * FROM admin_login_attempts').all();
 assert.equal(rows.length,2);assert.ok(rows.every(row=>/^[a-f0-9]{64}$/.test(row.key)));
 assert.ok(!JSON.stringify(rows).includes('192.0.2'));
});
test('spoofed forwarded headers cannot evade the unknown-address limit',async()=>{
 for(let i=0;i<8;i++)assert.equal(await first.reserveAdminLogin(new Request('https://altarys.test',{headers:{'x-forwarded-for':`192.0.2.${i}`}}),3000000),true);
 assert.equal(await second.reserveAdminLogin(new Request('https://altarys.test',{headers:{'x-forwarded-for':'198.51.100.1'}}),3000000),false);
});
test('login rejects before authentication, preserves success and fails closed on storage outage',async()=>{
 let allowed=true,calls=0,unavailable=false;
 globalThis.__reserveLogin=async()=>{if(unavailable)throw Error('offline');return allowed;};
 globalThis.__authenticateLogin=async(email,password)=>{calls++;return password==='valid'?{email}:null;};
 const route=await import(encode(readFileSync('app/api/admin/login/route.ts','utf8').replace(/^import .*admin-auth.*$/m,'const authenticateAdmin=globalThis.__authenticateLogin;const createAdminSessionCookie=async()=>"admin=valid; HttpOnly";const isSecureRequest=()=>true;').replace(/^import .*admin-login-limit.*$/m,'const reserveAdminLogin=globalThis.__reserveLogin;')));
 const req=password=>new Request('https://altarys.test/api/admin/login',{method:'POST',body:JSON.stringify({email:'test@example.com',password})});
 assert.equal((await route.POST(req('invalid'))).status,401);
 let response=await route.POST(req('valid'));assert.equal(response.status,200);assert.match(response.headers.get('set-cookie'),/HttpOnly/);
 allowed=false;response=await route.POST(req('valid'));assert.equal(response.status,429);assert.equal(calls,2);assert.equal(response.headers.get('retry-after'),'900');
 unavailable=true;assert.equal((await route.POST(req('valid'))).status,503);
});
