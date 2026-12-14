import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=stripTypeScriptTypes(readFileSync(new URL('../lib/home-journey.ts',import.meta.url),'utf8'));
const {visitHref}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('viewing request reaches the existing company number with exact project/unit in either language',()=>{
 for(const fr of [true,false]){
  const href=new URL(visitHref('MIRAYA & Targa','A1-A06',fr));
  assert.equal(href.origin,'https://wa.me');
  assert.equal(href.pathname,'/212649226888');
  assert.ok(href.searchParams.get('text').includes('MIRAYA & Targa'));
  assert.ok(href.searchParams.get('text').includes('A1-A06'));
  assert.equal([...href.searchParams].length,1);
 }
});
const {comparisonHref,toggleComparison}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('comparison keeps at most three distinct homes and supports removing and replacing a choice',()=>{
 let picked=[];for(const n of ['A1','A2','V3','V4'])picked=toggleComparison(picked,n);
 assert.deepEqual(picked,['A1','A2','V3']);
 picked=toggleComparison(picked,'A2');picked=toggleComparison(picked,'V4');
 assert.deepEqual(picked,['A1','V3','V4']);
 const url=new URL(comparisonHref('MIRAYA & Targa',picked,true));
 assert.equal(url.pathname,'/212649226888');
 assert.ok(url.searchParams.get('text').includes('A1, V3, V4'));
 assert.ok(url.searchParams.get('text').includes('MIRAYA & Targa'));
});
