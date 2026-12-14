import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const originSource=read('../lib/site-origin.ts').replace('import { env } from "cloudflare:workers";', 'const env = {ALTARYS_SITE_ORIGIN: "http://localhost:5173"};');
const originUrl='data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(originSource)).toString('base64');
const source=read('../lib/gmail-connection.ts').replace('import { env } from "cloudflare:workers";', 'const env = {ALTARYS_ADMIN_SESSION_SECRET: "test-key-not-production"};').replace('"./site-origin"', JSON.stringify(originUrl));
const lib=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
test('OAuth credentials are encrypted with unique IVs and reject tampering',async()=>{
 const a=await lib.seal('private-test-value'),b=await lib.seal('private-test-value');
 assert.notEqual(a,b);assert.equal(await lib.unseal(a),'private-test-value');assert.ok(!a.includes('private-test-value'));
 const [iv,data]=a.split('.');await assert.rejects(()=>lib.unseal(iv+'.'+(data[0]==='a'?'b':'a')+data.slice(1)));
});
test('configuration accepts only a Web client with the exact deployed callback',()=>{
 const web={client_id:'123-test.apps.googleusercontent.com',client_secret:'secret-for-test',redirect_uris:[lib.GMAIL_CALLBACK]};
 assert.equal(lib.validateGoogleConfig({web}).clientId,web.client_id);
 assert.throws(()=>lib.validateGoogleConfig({installed:web}));
 assert.throws(()=>lib.validateGoogleConfig({web:{...web,redirect_uris:['https://attacker.test']}}));
});
test('mutations reject foreign and absent origins',()=>{
 for(const origin of [undefined,'https://attacker.test'])assert.throws(()=>lib.sameOrigin(new Request(lib.SITE_ORIGIN,{headers:origin?{origin}:{}})));
 assert.doesNotThrow(()=>lib.sameOrigin(new Request(lib.SITE_ORIGIN,{headers:{origin:lib.SITE_ORIGIN}})));
});
const callbackSource=stripTypeScriptTypes(read('../app/api/admin/gmail/callback/route.ts').replace(/^import .*;\n/gm,'')).replace('export async function GET','async function GET');
function callback(db) {
 const deps={...lib,database:()=>db};return new Function(...Object.keys(deps),callbackSource+';return GET;')(...Object.values(deps));
}
test('callback rejects missing cookie before consuming state or contacting Google',async()=>{
 const GET=callback({prepare(){throw new Error('must not access database');}});
 const response=await GET(new Request(lib.GMAIL_CALLBACK+'?state='+lib.randomToken()));
 assert.match(response.headers.get('location'),/gmail=state$/);
 assert.match(response.headers.get('set-cookie'),/Max-Age=0/);
});
test('callback consumes state once and rejects expired/replayed authorization',async()=>{
 const state=lib.randomToken();let consumed=false;
 const GET=callback({prepare(sql){assert.match(sql,/DELETE.*RETURNING/);return {bind(){return {first:async()=>{if(consumed)return null;consumed=true;return {expires_at:Date.now()-1};}}}};}});
 for(let i=0;i<2;i++){
 const response=await GET(new Request(lib.GMAIL_CALLBACK+'?state='+state+'&code=test',{headers:{cookie:lib.STATE_COOKIE+'='+state}}));
 assert.match(response.headers.get('location'),/gmail=state$/);
 }
 assert.equal(consumed,true);
});
