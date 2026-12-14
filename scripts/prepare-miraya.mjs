// V12 only: the supplied GLB also contains two older residences and an older
// villa scene. Never register V12 apartments against those older HIT volumes.
// Usage: node scripts/prepare-miraya.mjs /absolute/path/to/source.glb
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { restoreMirayaMaterials } from './miraya-materials.mjs';

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(v => { this.result=v; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(v => { this.result=`data:${blob.type};base64,${Buffer.from(v).toString('base64')}`; this.onloadend?.(); }); }
};
const input = fs.readFileSync(process.argv[2]);
const gltf = await new GLTFLoader().parseAsync(input.buffer.slice(input.byteOffset,input.byteOffset+input.length),'');
const residence = gltf.scenes.find(s=>s.name==='Residence_248_V12_ARCHVIZ');
if(!residence) throw Error('The V12 scene is required');
restoreMirayaMaterials(residence);
residence.updateMatrixWorld(true);
const sourceData = JSON.parse(fs.readFileSync('scripts/data/miraya-layout-v12.json'));
const levels = { RDC:[0,3], 'R+1':[3,6], 'R+2':[6,9], VILLAS:[0,8] };
const map = { source:'/models/miraya-residence-v12.glb', asset:'', assets:{}, floors:levels, units:{} };
const plans = { provenance:'Residence_248_V12_ARCHVIZ.py · PDF traces and approximate allocation masks. Not a certified survey or architect-issued unit plan.', units:{}, types:{} };
const records=[];
residence.traverse(n=>{if(n.isMesh) records.push(n);});
const ancestors = n=>{const a=[];while(n){a.push(n.name);n=n.parent;}return a.join(' ');};
const round = n=>+n.toFixed(4);
const pointInside = (p,poly)=>{
  let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }return inside;
};
function interiorPoint(zones,preferred){
  if(zones.some(p=>pointInside(preferred,p)))return preferred;
  for(const p of zones){
    const xs=p.map(p=>p[0]),ys=p.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    for(let j=1;j<20;j++)for(let i=1;i<20;i++){const q=[x0+(x1-x0)*i/20,y0+(y1-y0)*j/20];if(pointInside(q,p))return q;}
  }throw Error('No interior anchor');
}

// Derive registration from each actual V12 unit floor's world transform.
for(const mesh of records){
  const m=mesh.name.match(/^BLOC_([ABC])_(\d+)_APT_(\d+)_Floor\d*$/);
  if(!m)continue;
  const [,type,block,position]=m; const num=Number(position);
  const floorIndex=sourceData.types[type].findIndex(f=>f.units.some(u=>u.number===num));
  const floor=['RDC','R+1','R+2'][floorIndex];
  const f=sourceData.types[type][floorIndex];
  const unit=f.units.find(u=>u.number===num), part=f.unit_parts.find(u=>u.number===num);
  const number=`${type}${Number(block)}-${type}${position.padStart(2,'0')}`;
  if(map.units[number])throw Error(`Duplicate V12 unit ${number}`);
  const transform=([x,y])=>new T.Vector3(x,0,-y).applyMatrix4(mesh.matrixWorld);
  const p=transform(interiorPoint(part.zones,unit.xy));
  const polygons=part.zones.map(poly=>poly.map(v=>{const q=transform(v);return [round(q.x),round(q.z)];}));
  map.units[number]={[floor]:{parts:[],polygons,anchor:[round(p.x),levels[floor][1]+.35,round(p.z)]}};
  const key=`miraya-${type.toLowerCase()}-${position.padStart(2,'0')}`;
  plans.units[number]=key;
  plans.types[key]={kind:'apartment',type:num,label:`${type}-${position.padStart(2,'0')}`,templateKey:key,planSrc:`/plans/miraya/${key}.svg`,floor,surface:unit.area,schematic:true};
}
if(Object.keys(map.units).length!==248)throw Error('Expected exactly 248 V12 apartments');

const outputStats={};
async function exportBatches(meshes,name,path,bounds){
  const batches=new Map();
  const repeated=new Map();
  for(const mesh of meshes){
    const box=new T.Box3().setFromObject(mesh);
    if(bounds&&(box.max.y<=bounds[0]+.002||box.min.y>=bounds[1]-.002))continue;
    const key=`${mesh.geometry.uuid}:${mesh.material.uuid}`;
    if(!repeated.has(key))repeated.set(key,[]);
    repeated.get(key).push(mesh);
  }
  const instanced=new Set();
  const layer=new T.Group();layer.name=name;
  // Batch local geometry sharing exactly the same set of authored transforms.
  // Repeated buildings and planting use GPU instances instead of duplicated
  // vertices. This preserves detail while reducing transfer and memory costs.
  const instanceBatches=new Map();
  for(const group of repeated.values())if(group.length>=2&&!group[0].material.transparent){
    const ordered=group.map(mesh=>({mesh,key:mesh.matrixWorld.elements.map(n=>n.toFixed(5)).join(',')})).sort((a,b)=>a.key.localeCompare(b.key));
    const mesh=group[0];
    const signature=`${mesh.material.uuid}:${ordered.map(o=>o.key).join('|')}:${Object.keys(mesh.geometry.attributes).sort()}:${Boolean(mesh.geometry.index)}`;
    if(!instanceBatches.has(signature))instanceBatches.set(signature,{geometries:[],material:mesh.material,matrices:ordered.map(o=>o.mesh.matrixWorld)});
    const geo=mesh.geometry.clone();
    if(bounds){
      const world=mesh.matrixWorld,inverse=world.clone().invert(),p=new T.Vector3(),pos=geo.attributes.position;
      let capped=false;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(world);
        const y=Math.max(bounds[0],Math.min(bounds[1],p.y));
        if(Math.abs(y-p.y)>.00001){p.y=y;p.applyMatrix4(inverse);pos.setXYZ(i,p.x,p.y,p.z);capped=true;}
      }
      if(capped)geo.computeVertexNormals();
    }
    instanceBatches.get(signature).geometries.push(geo);
    group.forEach(mesh=>instanced.add(mesh));
  }
  for(const batch of instanceBatches.values()){
    const geo=mergeGeometries(batch.geometries,false);if(!geo)throw Error('Instance batch failed');
    const instance=new T.InstancedMesh(geo,batch.material,batch.matrices.length);
    batch.matrices.forEach((matrix,i)=>instance.setMatrixAt(i,matrix));
    instance.name=`SOLID_INSTANCED_${layer.children.length}`;layer.add(instance);
    batch.geometries.forEach(g=>g.dispose());
  }
  for(const mesh of meshes){
    if(instanced.has(mesh))continue;
    if(Array.isArray(mesh.material))throw Error(`Multi-material: ${mesh.name}`);
    const box=new T.Box3().setFromObject(mesh);
    if(bounds&&(box.max.y<=bounds[0]+.002||box.min.y>=bounds[1]-.002))continue;
    const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    if(bounds){
      const pos=geometry.attributes.position;let capped=false;
      for(let i=0;i<pos.count;i++){const y=pos.getY(i),v=Math.max(bounds[0],Math.min(bounds[1],y));if(v!==y){pos.setY(i,v);capped=true;}}
      if(capped)geometry.computeVertexNormals();
    }
    // Millimetre precision is ample at this scale and compresses far better
    // than transformed float noise. No decimation or altered floor boundaries.
    for(const [name,attribute] of Object.entries(geometry.attributes)){
      const precision=name==='position'?1000:name==='normal'?10000:100000;
      for(let i=0;i<attribute.array.length;i++)attribute.array[i]=Math.round(attribute.array[i]*precision)/precision;
    }
    // Transparent faces are kept in per-building batches for depth sorting.
    const glass=mesh.material.transparent||mesh.material.opacity<.98||/Glazing|Glass|Window/i.test(mesh.name);
    const block=ancestors(mesh).match(/BLOC_[ABC]_\d+|UNIT_V\d+/)?.[0]||'SITE';
    const key=`${mesh.material.uuid}:${glass?block:'SOLID'}:${Object.keys(geometry.attributes).sort()}:${Boolean(geometry.index)}`;
    if(!batches.has(key))batches.set(key,{geometries:[],material:mesh.material,glass});
    batches.get(key).geometries.push(geometry);
  }
  for(const b of batches.values()){
    const geometry=mergeGeometries(b.geometries,false);if(!geometry)throw Error('Batch failed');
    const m=new T.Mesh(geometry,b.material);m.name=`${b.glass?'GLASS':'SOLID'}_${layer.children.length}`;layer.add(m);
    b.geometries.forEach(g=>g.dispose());
  }
  const bytes=Buffer.from(await new GLTFExporter().parseAsync(layer,{binary:true,onlyVisible:true}));
  const compressed=gzipSync(bytes,{level:9});fs.writeFileSync(`public${path}`,compressed);
  outputStats[name]={bytes:compressed.length,meshes:layer.children.length};
  layer.traverse(n=>n.geometry?.dispose());
}
fs.mkdirSync('public/models',{recursive:true});
await exportBatches(records,'MIRAYA_V12','/models/miraya-residence-v12-colors.glb.gz');
for(const [floor,tag] of Object.entries({RDC:'RDC','R+1':'ETAGE_1','R+2':'ETAGE_2'})){
  // Keep the authored floor components and the corresponding section of the
  // continuous facade. No roofs from the floors above, no older scene geometry.
  const meshes=records.filter(m=>{
    const hierarchy=ancestors(m);
    return hierarchy.includes(`_${tag}_FLOOR_ROOT`)||hierarchy.includes('_ALL_FULL_HEIGHT_FACADE_ROOT');
  });
  const asset=`/models/miraya-${floor==='RDC'?'rdc':floor==='R+1'?'r1':'r2'}-v12-colors.glb.gz`;
  map.assets[floor]=asset;
  await exportBatches(meshes,floor,asset,levels[floor]);
}

// Villas remain a separate view of the supplied older villa scene. No invented
// merge into the V12 residence, no inferred shared interior type from massing.
const old=gltf.scenes.find(s=>s.name==='Scene'); old.updateMatrixWorld(true);
const villaMeshes=[];
old.traverse(n=>{if(n.isMesh&&/^V\d+_/.test(n.name))villaMeshes.push(n);});
for(let i=1;i<=14;i++){
  const prefix=`V${String(i).padStart(2,'0')}_`;
  const shell=villaMeshes.filter(n=>n.name===prefix+'RDC'||n.name===prefix+'R1');
  if(shell.length!==2)throw Error(`Missing villa ${i}`);
  const box=new T.Box3();shell.forEach(m=>box.union(new T.Box3().setFromObject(m)));
  const p=box.getCenter(new T.Vector3());
  map.units[`V${i}`]={VILLAS:{parts:[[box.min.x,box.min.z,box.max.x,box.max.z].map(round)],anchor:[round(p.x),round(box.max.y+.35),round(p.z)]}};
  const key=`miraya-villa-${i}`;
  plans.units[`V${i}`]=key;
  plans.types[key]={kind:'villa',type:i,label:`Villa ${i}`,templateKey:key,planSrc:null,floor:'RDC + R+1',schematic:true};
}
map.assets.VILLAS='/models/miraya-villas-isolated.glb.gz';
await exportBatches(villaMeshes,'VILLAS',map.assets.VILLAS);
fs.writeFileSync('lib/miraya-floor-map.json',JSON.stringify(map)+'\n');
fs.writeFileSync('lib/miraya-unit-plans.json',JSON.stringify(plans)+'\n');
const variants=JSON.parse(fs.readFileSync('lib/media-variants.json'));
variants.models[map.source]={compressed:'/models/miraya-residence-v12-colors.glb.gz',optimized:'/models/miraya-residence-v12-colors.glb.gz',registered:true};
fs.writeFileSync('lib/media-variants.json',JSON.stringify(variants,null,2)+'\n');

// Lightweight vector unit sheets from the source's own traced wall geometry.
// Keep their provenance visible; these are not original architect PDFs.
fs.mkdirSync('public/plans/miraya',{recursive:true});
const polygon=(points,fill,stroke='none',width=.025)=>`<polygon points="${points.map(([x,y])=>`${x},${-y}`).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
for(const [type,floors] of Object.entries(sourceData.types))for(const [i,f] of floors.entries())for(const unit of f.units){
  const part=f.unit_parts.find(p=>p.number===unit.number),key=`miraya-${type.toLowerCase()}-${String(unit.number).padStart(2,'0')}`;
  const pts=part.zones.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>-p[1]);
  const minX=Math.min(...xs)-.5,minY=Math.min(...ys)-.5,w=Math.max(...xs)-minX+.5,h=Math.max(...ys)-minY+.5;
  const scale=Math.min(960/w,620/h),tx=600-(minX+w/2)*scale,ty=430-(minY+h/2)*scale;
  const drawing=part.zones.map(p=>polygon(p,'#eee7db','#bfa985',.035)).join('')+part.walls.map(p=>polygon(p,'#3c352e')).join('')+part.windows.map(([x0,x1,y])=>`<path d="M${x0},${-y}H${x1}" stroke="#78a3a3" stroke-width=".075" fill="none"/>`).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="0 0 1200 850"><rect width="1200" height="850" fill="#fcf9f3"/><text x="60" y="54" font-family="sans-serif" font-size="12" letter-spacing="4" fill="#9b8060">ALTARYS · MIRAYA</text><text x="60" y="105" font-family="serif" font-size="34" fill="#342d24">Appartement ${type}-${String(unit.number).padStart(2,'0')}</text><text x="1140" y="95" text-anchor="end" font-family="sans-serif" font-size="18" fill="#786e5f">${['RDC','R+1','R+2'][i]} · ${unit.area} m² (inventaire)</text><path d="M60 126H1140" stroke="#d9cdbb"/><g transform="translate(${tx},${ty}) scale(${scale})">${drawing}</g><path d="M60 772H1140" stroke="#d9cdbb"/><text x="60" y="801" font-family="sans-serif" font-size="13" fill="#786e5f">Vue 2D issue de la maquette V12 · Limites indicatives · Plan architecte à confirmer</text><text x="1140" y="824" text-anchor="end" font-family="sans-serif" font-size="11" fill="#9b8060">MURS / CLOISONS · VITRAGES EN BLEU · SANS ÉCHELLE</text></svg>`;
  fs.writeFileSync(`public/plans/miraya/${key}.svg`,svg);
}

const quote=s=>`'${s.replaceAll("'","''")}'`;
const statements=[`-- Miraya V12: keep existing availability, inventory, gallery and uploads.`,
`UPDATE project_media SET url = '${map.source}', title = 'Miraya · Résidence & villas 3D' WHERE kind = 'PLAN_3D' AND project_id IN (SELECT id FROM projects WHERE slug = 'miraya') AND url = '/api/media/uploads/1789388911857-781f157a-2b33-4162-a095-045f7397de7b-villasmiraya.glb';`,
`INSERT INTO project_media (project_id,kind,url,title,sort_order) SELECT id,'PLAN_3D','${map.source}','Miraya · Résidence & villas 3D',0 FROM projects WHERE slug='miraya' AND NOT EXISTS (SELECT 1 FROM project_media WHERE project_id=projects.id AND kind='PLAN_3D');`];
for(const [key,plan] of Object.entries(plans.types)){
  // Starter slots are editable, not a claim about an unverified room count.
  const rooms=['Salon','Cuisine','Chambre 1','Salle de bain','Terrasse'].map(name=>({name,url:''}));
  const label=plan.kind==='villa'?`Miraya · ${plan.label}`:`Miraya · ${plan.label} · ${plan.floor}`;
  statements.push(`INSERT INTO unit_tour_templates (project_id, name, template_key, rooms) SELECT id, ${quote(label)}, ${quote(key)}, ${quote(JSON.stringify(rooms))} FROM projects WHERE slug = 'miraya' AND NOT EXISTS (SELECT 1 FROM unit_tour_templates WHERE project_id = projects.id AND template_key = ${quote(key)});`);
}
fs.writeFileSync('drizzle/0013_miraya_interactive.sql',statements.join('\n--> statement-breakpoint\n')+'\n');
console.log(JSON.stringify({apartments:248,villas:14,planSheets:74,tourTemplates:Object.keys(plans.types).length,assets:outputStats},null,2));
