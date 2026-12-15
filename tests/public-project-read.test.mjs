import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import * as orm from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/d1';
import {getTableConfig} from 'drizzle-orm/sqlite-core';
import * as schema from '../db/schema.ts';
function fixture(){
 const sql=new DatabaseSync(':memory:');let failures=0,batches=0;
 for(const table of Object.values(schema)){const c=getTableConfig(table);sql.exec(`CREATE TABLE "${c.name}" (${c.columns.map(x=>'"'+x.name+'" '+x.getSQLType()).join(',')})`);}
 sql.exec("INSERT INTO projects(id,name,slug,published) VALUES (1,'Targa','targa-island',1);INSERT INTO project_media(id,project_id,kind,title,url) VALUES(1,1,'PLAN_3D','Model','/model.glb');INSERT INTO tours_360(id,project_id,published) VALUES(1,1,1);INSERT INTO scenes_360(id,tour_id) VALUES(1,1)");
 const client={prepare(query){let params=[];return {bind(...v){params=v;return this;},async raw(){if(failures-->0)throw new Error('Temporary database failure');const stmt=sql.prepare(query);stmt.setReturnArrays(true);return stmt.all(...params);},async all(){return {results:sql.prepare(query).all(...params)};}};},async batch(q){batches++;return Promise.all(q.map(s=>s.all()));}};
 const db=drizzle(client,{schema});const source=stripTypeScriptTypes(readFileSync('lib/data.ts','utf8').replace(/^import .*;\n/gm,'')).replaceAll('export ','');
 const deps={...orm,...schema,cache:f=>f,getDb:()=>db,readPublicCache:()=>undefined,writePublicCache:(k,v)=>v,console:{error(){}}};
 const api=new Function(...Object.keys(deps),source+';return {getProjectBySlug,getModelByProjectSlug};')(...Object.values(deps));
 return {api,sql,fail(n){failures=n;},batches:()=>batches};
}
test('public project and model queries return the published residence with batched related reads',async()=>{
 const f=fixture();assert.equal((await f.api.getProjectBySlug('targa-island')).tour.id,1);
 assert.equal((await f.api.getModelByProjectSlug('targa-island')).hasTour,true);assert.equal(f.batches(),2);
 assert.equal(await f.api.getProjectBySlug('missing'),null);
});
test('temporary data errors retry; persistent failures must never masquerade as a 404',async()=>{
 const f=fixture();f.fail(1);assert.equal((await f.api.getProjectBySlug('targa-island')).id,1);
 f.fail(3);await assert.rejects(f.api.getProjectBySlug('targa-island'),/Failed query/);
});

test('reserved and sold homes never expose their price publicly; admin keeps it',async()=>{
 const f=fixture();f.sql.exec("INSERT INTO units(id,project_id,unit_number,price,status) VALUES(1,1,'S-1',900000,'SOLD'),(2,1,'R-1',800000,'RESERVED'),(3,1,'A-1',700000,'AVAILABLE')");
 const prices=list=>Object.fromEntries(list.map(u=>[u.unitNumber,u.price]));
 assert.deepEqual(prices((await f.api.getProjectBySlug('targa-island')).units),{'A-1':700000,'R-1':0,'S-1':0});
 assert.deepEqual(prices((await f.api.getProjectBySlug('targa-island',true)).units),{'A-1':700000,'R-1':800000,'S-1':900000});
 f.sql.close();
});

test('Palm Resort supports request pricing and subsequently published numeric prices',async()=>{
 const f=fixture();f.sql.exec("UPDATE projects SET slug='miraya',starting_price=698500; INSERT INTO units(id,project_id,unit_number,price,status) VALUES(1,1,'A1-A01',850000,'AVAILABLE')");
 const project=await f.api.getProjectBySlug('miraya');assert.equal(project.startingPrice,698500);assert.equal(project.units[0].price,850000);
 const model=await f.api.getModelByProjectSlug('miraya');assert.equal(model.units[0].price,850000);
 const admin=await f.api.getProjectBySlug('miraya',true);assert.equal(admin.startingPrice,698500);assert.equal(admin.units[0].price,850000);
 f.sql.exec("UPDATE projects SET starting_price=0; UPDATE units SET price=0");
 const request=await f.api.getProjectBySlug('miraya');assert.equal(request.startingPrice,0);assert.equal(request.units[0].price,0);
 assert.equal((await f.api.getModelByProjectSlug('miraya')).units[0].price,0);
 f.sql.close();
});
