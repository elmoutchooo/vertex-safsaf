import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const read = path => fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const apartments=JSON.parse(read('lib/targa-apartment-plans.json'));
const duplexes=JSON.parse(read('lib/targa-duplex-plans.json'));
const reference=JSON.parse(read('lib/targa-plan-reference.json'));
const miraya=JSON.parse(read('lib/miraya-unit-plans.json'));
const source=`const miraya=${JSON.stringify(miraya)};const apartments=${JSON.stringify(apartments)};const duplexes=${JSON.stringify(duplexes)};`+
  ['lib/unit-plan-types.ts','lib/unit-tour-types.ts'].map(p=>stripTypeScriptTypes(read(p).replace(/^import .*;\n/gm,''))).join('\n');
const {unitPlan,resolveUnitTour,readRooms,encodeCustomizedRooms}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const templates=[...Array.from({length:7},(_,i)=>({id:i+1,templateKey:`duplex-${i+1}`})),...Array.from({length:6},(_,i)=>({id:i+8,templateKey:`apartment-${i+1}`}))];
test('all 266 numbered homes have exactly one plan and the matching shared tour',()=>{
 const unique=new Set();
 for(const floor of ['RDC','R+1','R+2']) for(const number of Object.keys(reference.floors[floor].pins)) {
  assert.ok(!unique.has(number));unique.add(number);
  const p=unitPlan('targa-island',number);assert.ok(p);
  assert.equal(resolveUnitTour('targa-island',number,null,templates).templateKey,p.templateKey);
  assert.equal(p.kind, floor==='RDC'?'duplex':'apartment');
  const asset=`/plans/${p.kind}/type-${p.type}.webp`;
  assert.ok(fs.statSync(new URL('../public'+asset,import.meta.url)).size>1000);
 }
 assert.equal(unique.size,266);
 assert.equal(Object.keys(apartments.units).length,180);assert.equal(Object.keys(duplexes.units).length,86);
});
test('same-area duplexes retain distinct layouts and mismatched legacy tour cannot win',()=>{
 assert.equal(unitPlan('targa-island','DUP-A-01').type,3);
 assert.equal(unitPlan('targa-island','DUP-A-07').type,1);
 assert.equal(resolveUnitTour('targa-island','DUP-A-01',1,templates).templateKey,'duplex-3');
});
test('custom tours and other projects remain independent',()=>{
 const custom={id:99,templateKey:null};
 assert.equal(resolveUnitTour('targa-island','DUP-A-05',99,[...templates,custom]),custom);
 assert.equal(unitPlan('miraya','DUP-A-01'),null);
 assert.equal(resolveUnitTour('miraya','DUP-A-01',1,templates).id,1);
 assert.equal(unitPlan('targa-island','unknown'),null);
});

test('Type 1 photo tour supplies five rooms only for the matching plan, preserving admin edits',()=>{
 const base={id:8,projectId:1,name:'Appartement type 1',templateKey:'apartment-1',rooms:JSON.stringify([{name:'Cuisine',url:'/panoramas/apartment-type-1/cuisine.webp'}])};
 const result=resolveUnitTour('targa-island','A1-A-01',null,[base]);
 const rooms=JSON.parse(result.rooms);
 assert.deepEqual(rooms.map(r=>r.name),['Terrasse','Salon','Cuisine','Chambre','Salle de bain']);
 for(const room of rooms) assert.ok(fs.statSync(new URL('../public'+room.url,import.meta.url)).size>100000);
 const other=Object.keys(apartments.units).find(n=>apartments.units[n]===2);
 assert.equal(resolveUnitTour('targa-island',other,null,[base]),undefined);
 const edited={...base,rooms:JSON.stringify([{name:'My room',url:'/api/media/custom.webp'}])};
 assert.equal(resolveUnitTour('targa-island','A1-A-01',null,[edited]),edited);
 const oldSaved={...base,rooms:JSON.stringify(rooms.map(r=>({...r,url:r.url.replace('targa-type-1-lux-v3','targa-type-1-v2').replace('.png','.webp')})))};
 assert.deepEqual(JSON.parse(resolveUnitTour('targa-island','A1-A-01',null,[oldSaved]).rooms),rooms);
 assert.equal(rooms.filter(r=>r.name==='Chambre').length,1);
 const saved={...base,rooms:result.rooms};
 assert.deepEqual(resolveUnitTour('targa-island','A1-A-01',null,[saved]),saved);
});

test('Type 2 uses six scenes for its 28 linked apartments and preserves custom tours',()=>{
 const base={id:9,projectId:1,name:'Appartement type 2',templateKey:'apartment-2',rooms:JSON.stringify([{name:'Salon',url:''}])};
 const numbers=Object.keys(apartments.units).filter(n=>apartments.units[n]===2);
 assert.equal(numbers.length,28);
 for(const number of numbers){
  const tour=resolveUnitTour('targa-island',number,null,[base]);
  assert.equal(tour.id,9);
  const rooms=JSON.parse(tour.rooms);
  assert.equal(rooms.length,6);
  assert.equal(rooms.filter(r=>r.name==='Chambre').length,1);
  for(const room of rooms) assert.ok(fs.statSync(new URL('../public'+room.url,import.meta.url)).size>100000);
 }
 assert.equal(resolveUnitTour('targa-island','A1-A-01',null,[base]),undefined);
 const oldBuiltIn={...base,rooms:JSON.stringify([{name:'Salon',url:'/panoramas/targa-type-2-lux-v1/salon.png'}])};
 assert.equal(JSON.parse(resolveUnitTour('targa-island',numbers[0],null,[oldBuiltIn]).rooms)[0].url,'/panoramas/targa-type-2-lux-v1/salon.webp');
 const custom={...base,rooms:JSON.stringify([{name:'Custom',url:'/api/media/new.png'}])};
 assert.equal(resolveUnitTour('targa-island',numbers[0],null,[custom]),custom);
 assert.equal(resolveUnitTour('miraya','unknown',9,[base]),base);
});
test('uploaded Type 3 tour is available for all eight matching units with original images',()=>{
 const numbers=Object.entries(apartments.units).filter(([,type])=>type===3).map(([number])=>number);
 assert.equal(numbers.length,8);
 for(const number of numbers){
  const tour=resolveUnitTour('targa-island',number,null,[]);
  assert.equal(tour.templateKey,'apartment-3');
  const rooms=JSON.parse(tour.rooms);assert.equal(rooms.length,9);
  assert.equal(rooms[1].yaw,-35);
  for(const room of rooms) assert.ok(fs.statSync(new URL('../public'+room.url,import.meta.url)).size>1000);
 }
});
test('uploaded Type 4 tour serves only the eight Type 4 apartments',()=>{
 const numbers=Object.entries(apartments.units).filter(([,type])=>type===4).map(([number])=>number);
 assert.equal(numbers.length,8);
 for(const number of numbers){
  const tour=resolveUnitTour('targa-island',number,null,[]);
  assert.equal(tour.templateKey,'apartment-4');
  const rooms=JSON.parse(tour.rooms);assert.equal(rooms.length,8);
  assert.equal(rooms[1].yaw,-20);
  for(const room of rooms) assert.ok(fs.statSync(new URL('../public'+room.url,import.meta.url)).size>1000);
 }
 assert.equal(JSON.parse(resolveUnitTour('targa-island','A1-A-05',null,[]).rooms).length,9);
});
test('Type 5 uploaded tour maps to the eight matching apartments',()=>{
 const numbers=Object.entries(apartments.units).filter(([,t])=>t===5).map(([n])=>n);
 assert.equal(numbers.length,8);
 for(const n of numbers){const t=resolveUnitTour('targa-island',n,null,[]);assert.equal(t.templateKey,'apartment-5');const rooms=JSON.parse(t.rooms);assert.equal(rooms.length,8);assert.equal(rooms[0].yaw,-15);for(const r of rooms)assert.ok(fs.statSync(new URL('../public'+r.url,import.meta.url)).size>1000);}
});
test('Type 6 uploaded tour maps to all 32 matching apartments',()=>{
 const numbers=Object.entries(apartments.units).filter(([,t])=>t===6).map(([n])=>n);
 assert.equal(numbers.length,32);
 for(const n of numbers){const t=resolveUnitTour('targa-island',n,null,[]);assert.equal(t.templateKey,'apartment-6');const rooms=JSON.parse(t.rooms);assert.equal(rooms.length,8);for(const r of rooms){assert.ok(r.url.startsWith('/panoramas/targa-type-6-upload-v1/'));assert.ok(fs.statSync(new URL('../public'+r.url,import.meta.url)).size>1000);}}
});
test('Duplex Type 1 upload supplies RDC and mezzanine only to its 20 mapped units',()=>{
 const numbers=Object.entries(duplexes.units).filter(([,type])=>type===1).map(([number])=>number);
 assert.equal(numbers.length,20);
 for(const number of numbers){
  const tour=resolveUnitTour('targa-island',number,null,[]);
  assert.equal(tour.templateKey,'duplex-1');
  const rooms=JSON.parse(tour.rooms);
  assert.equal(rooms.length,number === "DUP-F-07" ? 15 : 14);
  assert.equal(rooms.filter(r=>r.name.startsWith('RDC · ')).length,7);
  assert.ok(!rooms.some(r=>r.name==='RDC · Terrasse et jardin')); 
  assert.equal(rooms.filter(r=>r.name.startsWith('Mezzanine · ')).length,7);
  assert.equal(rooms.at(-1).pitch,-25);
  for(const room of rooms)assert.ok(fs.statSync(new URL('../public'+room.url,import.meta.url)).size>1000);
 }
});

test('Duplex Type 2 has seven scenes for its ten units',()=>{
 const numbers=Object.entries(duplexes.units).filter(([,t])=>t===2).map(([n])=>n);assert.equal(numbers.length,10);
 for(const n of numbers){const t=resolveUnitTour('targa-island',n,null,[]);assert.equal(t.templateKey,'duplex-2');const rooms=JSON.parse(t.rooms);assert.equal(rooms.length,7);assert.equal(rooms.filter(r=>r.name.startsWith('RDC · ')).length,4);assert.equal(rooms.filter(r=>r.name.startsWith('Mezzanine · ')).length,3);for(const r of rooms)assert.ok(fs.statSync(new URL('../public'+r.url,import.meta.url)).size>1000);}
});

test('Duplex Type 3 maps 13 interior scenes exclusively to its 28 units',()=>{
 const numbers=Object.entries(duplexes.units).filter(([,t])=>t===3).map(([n])=>n);assert.equal(numbers.length,28);
 for(const n of numbers){
  const tour=resolveUnitTour('targa-island',n,null,[]);assert.equal(tour.templateKey,'duplex-3');
  const all=JSON.parse(tour.rooms);assert.equal(all.length,n === "DUP-F-06" ? 14 : 13);
  const rooms=all.filter(r=>!r.url.includes("/targa-private-pools-upload-v2/"));assert.equal(rooms.length,13);
  assert.equal(rooms.filter(r=>r.name.startsWith('RDC · ')).length,7);
  assert.equal(rooms.filter(r=>r.name.startsWith('Mezzanine · ')).length,6);
  assert.ok(!rooms.some(r=>/terrasse|jardin/i.test(r.name)));assert.equal(rooms.at(-1).pitch,-20);
  for(const r of rooms){assert.ok(r.url.startsWith('/panoramas/targa-duplex-3-upload-v1/'));assert.ok(fs.statSync(new URL('../public'+r.url,import.meta.url)).size>1000);}
 }
});

test('explicit admin tour saves preserve replacement, angles and deliberate removal of every room',()=>{
 const original=resolveUnitTour('targa-island','DUP-A-10',null,[]);
 for(const rooms of [[{name:'Edited room',url:'/api/media/uploads/custom.webp',yaw:27,pitch:-12,fov:55}],[]]){
  const saved={...original,id:6,rooms:encodeCustomizedRooms(rooms)};
  const resolved=resolveUnitTour('targa-island','DUP-A-10',null,[saved]);
  assert.deepEqual(readRooms(resolved.rooms),rooms);
 }
});
test('latest duplex types keep all local assets and exclude terrace and garden scenes',()=>{
 for(const [type,count,roomCount] of [[4,4,14],[5,4,13],[6,16,13],[7,4,12]]){
  const homes=Object.entries(duplexes.units).filter(([,t])=>t===type);assert.equal(homes.length,count);
  for(const [number] of homes){const all=readRooms(resolveUnitTour('targa-island',number,null,[]).rooms);assert.equal(all.length,roomCount+(number === "DUP-F-05" ? 1 : 0));const rooms=all.filter(r=>!r.url.includes("/targa-private-pools-upload-v2/"));assert.equal(rooms.length,roomCount);assert.ok(!rooms.some(r=>/terrasse|jardin/i.test(r.name)));for(const room of rooms){const data=fs.readFileSync(new URL('../public'+room.url,import.meta.url));assert.ok(data.length>1000,'Empty room image: '+room.url);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(data.readUInt32LE(4)+8,data.length);}}
 }
});

test('private pools respect deliberate admin replacement and deletion for all three units',()=>{
 for(const number of ['DUP-F-05','DUP-F-06','DUP-F-07']) {
  const original=resolveUnitTour('targa-island',number,null,[]);
  const pool=readRooms(original.rooms)[0];
  assert.equal(pool.url,`/panoramas/targa-private-pools-upload-v2/${number.slice(4).toLowerCase()}.webp`);
  for(const rooms of [[],[{name:'Custom',url:'/custom.webp',yaw:22}], [pool]]) {
   const saved={...original,id:44,rooms:encodeCustomizedRooms(rooms)};
   assert.deepEqual(readRooms(resolveUnitTour('targa-island',number,44,[saved]).rooms),rooms);
  }
 }
});
