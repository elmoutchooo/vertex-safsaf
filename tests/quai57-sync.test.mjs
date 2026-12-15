import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {parseQuai57Feed, syncQuai57} from '../lib/sync-quai57.ts';

function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE projects(id INTEGER PRIMARY KEY, slug TEXT, starting_price INTEGER);
  CREATE TABLE units(id INTEGER PRIMARY KEY, project_id INTEGER, unit_number TEXT, status TEXT, price INTEGER, updated_at TEXT);
  INSERT INTO projects VALUES (1,'targa-island',1),(4,'le-quai-57',0);
  INSERT INTO units(project_id,unit_number,status,price) VALUES (1,'LQ-01','AVAILABLE',5);`);
 for(let n=1;n<=57;n++) sql.prepare('INSERT INTO units(project_id,unit_number,status,price) VALUES (4,?,?,?)').run(`LQ-${String(n).padStart(2,'0')}`,'AVAILABLE',1_000_000+n);
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},async batch(statements){sql.exec('BEGIN');try{const out=statements.map(s=>s.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 return {sql,db};
}
const feed=overrides=>Array.from({length:57},(_,i)=>({n:i+1,statut:'disponible',prix:1_000_000+i+1,...overrides?.[i+1]}));
const fetcher=data=>async()=>new Response(JSON.stringify(data),{status:200});

test('Le Quai 57 sync applies reserved/sold status and new prices, only to that residence',async()=>{
 const f=fixture();
 const result=await syncQuai57(f.db,fetcher(feed({3:{statut:'reserve'},7:{statut:'vendu'},9:{prix:900_000.4}})));
 assert.deepEqual(result,{checked:57,changed:3});
 const row=n=>f.sql.prepare("SELECT status,price FROM units WHERE project_id=4 AND unit_number=?").get(n);
 assert.equal(row('LQ-03').status,'RESERVED');
 assert.equal(row('LQ-07').status,'SOLD');
 assert.equal(row('LQ-09').price,900_000);
 assert.equal(f.sql.prepare("SELECT starting_price FROM projects WHERE id=4").get().starting_price,900_000);
 assert.deepEqual({...f.sql.prepare("SELECT status,price FROM units WHERE project_id=1").get()},{status:'AVAILABLE',price:5});
 assert.deepEqual(await syncQuai57(f.db,fetcher(feed({3:{statut:'reserve'},7:{statut:'vendu'},9:{prix:900_000}}))),{checked:57,changed:0});
});

test('sold and reserved lots without a price keep the known price; starting price uses available lots',async()=>{
 const f=fixture();
 const result=await syncQuai57(f.db,fetcher(feed({1:{statut:'vendu',prix:undefined},2:{statut:'reserve',prix:null}})));
 assert.deepEqual(result,{checked:57,changed:2});
 const row=n=>({...f.sql.prepare("SELECT status,price FROM units WHERE project_id=4 AND unit_number=?").get(n)});
 assert.deepEqual(row('LQ-01'),{status:'SOLD',price:1_000_001});
 assert.deepEqual(row('LQ-02'),{status:'RESERVED',price:1_000_002});
 assert.equal(f.sql.prepare("SELECT starting_price FROM projects WHERE id=4").get().starting_price,1_000_003);
});

test('Le Quai 57 sync refuses a doubtful feed and writes nothing',async()=>{
 const f=fixture();
 for(const bad of [[], feed({5:{statut:'???'}}), feed({5:{prix:0}}), feed({5:{n:4}})]) assert.throws(()=>parseQuai57Feed(bad));
 await assert.rejects(syncQuai57(f.db,async()=>new Response('nope',{status:503})));
 assert.equal(f.sql.prepare("SELECT COUNT(*) c FROM units WHERE status<>'AVAILABLE'").get().c,0);
});
