import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import * as schema from '../db/schema.ts';
import {getTableConfig} from 'drizzle-orm/sqlite-core';
const prices=JSON.parse(readFileSync('lib/targa-excel-prices.json','utf8'));
function fixture(){
 const sql=new DatabaseSync(':memory:');
 for(const table of Object.values(schema)){const c=getTableConfig(table);sql.exec(`CREATE TABLE "${c.name}" (${c.columns.map(x=>'"'+x.name+'" '+x.getSQLType()+(x.name==='key'?' PRIMARY KEY':'')).join(',')})`);}
 sql.exec(readFileSync('data/public-content.sql','utf8'));
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},run(){return sql.prepare(query).run(...args);}};},async batch(statements){sql.exec('BEGIN');try{statements.forEach(statement=>statement.run());sql.exec('COMMIT');}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const source=stripTypeScriptTypes(readFileSync('lib/ensure-excel-prices.ts','utf8').replace(/^import .*;\n/gm,'')).replaceAll('export ','');
 return {sql,db,ensure:()=>new Function('prices',source+';return ensureExcelPrices;')(prices)};
}
test('all 266 Excel lots match seeded surfaces; prices are imported once and Palm is preserved',async()=>{
 const f=fixture();const palm=f.sql.prepare('SELECT * FROM units WHERE project_id=3').all();
 f.sql.exec('UPDATE units SET price=0 WHERE project_id=1');
 await f.ensure()(f.db);
 assert.equal(f.sql.prepare('SELECT sum(price) total FROM units WHERE project_id=1').get().total,444655000);
 assert.equal(f.sql.prepare('SELECT starting_price price FROM projects WHERE id=1').get().price,648000);
 assert.deepEqual(f.sql.prepare('SELECT * FROM units WHERE project_id=3').all(),palm);
 f.sql.exec("UPDATE units SET price=123456 WHERE unit_number='DUP-A-01'");
 await f.ensure()(f.db);
 assert.equal(f.sql.prepare("SELECT price FROM units WHERE unit_number='DUP-A-01'").get().price,123456);
 f.sql.close();
});
test('an inventory mismatch stops the import without changing any prices',async()=>{
 const f=fixture();f.sql.exec("UPDATE units SET interior_surface=999 WHERE unit_number='DUP-A-01'");
 await assert.rejects(f.ensure()(f.db),/inventory does not match/);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM content_imports WHERE key LIKE \'targa-excel-prices%\'').get().n,0);f.sql.close();
});
