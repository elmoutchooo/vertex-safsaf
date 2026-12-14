import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=readFileSync(new URL('../lib/site-origin.ts',import.meta.url),'utf8').replace('import { env } from "cloudflare:workers";', 'const env = {};');
const {normalizeSiteOrigin,SITE_ORIGIN}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
test('portable default and HTTPS deployment origins stay on the selected host',()=>{
  assert.equal(SITE_ORIGIN,'http://localhost:5173');
  assert.equal(normalizeSiteOrigin('https://www.altarys.example/'),'https://www.altarys.example');
  assert.equal(normalizeSiteOrigin('http://127.0.0.1:5173'),'http://127.0.0.1:5173');
  assert.equal(normalizeSiteOrigin('http://[::1]:5173'),'http://[::1]:5173');
});
test('trusted origin rejects insecure remote hosts and non-origin URL parts',()=>{
  for(const value of ['http://example.com','javascript:alert(1)','https://user:pass@example.com','https://example.com/admin','https://example.com?redirect=other','https://example.com#fragment','not a URL']){
    assert.throws(()=>normalizeSiteOrigin(value),/ALTARYS_SITE_ORIGIN/);
  }
});
