import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const src=readFileSync('components/SiteMotion.tsx','utf8');
const handler=stripTypeScriptTypes(src.slice(src.indexOf('    const remember ='),src.indexOf('    document.addEventListener("click",remember,true);')));
function fixture(){
 const data=new Map();const sessionStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 const location={href:'https://test.local/',origin:'https://test.local',pathname:'/',search:'',hash:''};
 class Element{constructor(href,back){this.href=href;this.target='';this.back=back;}closest(){return this;}hasAttribute(k){return k==='data-return-navigation'&&this.back;}}
 const click=new Function('Element','sessionStorage','location','window',handler+';return remember;')(Element,sessionStorage,location,{scrollY:432});
 return {data,go(from,to,back=false){const u=new URL(from,location.origin);Object.assign(location,{href:u.href,pathname:u.pathname,search:u.search,hash:u.hash});click({button:0,target:new Element(new URL(to,location.origin).href,back)});},parent(path){return JSON.parse(data.get('altarys-return-v2:'+path)||'null')?.from;}};
}
test('return from an apartment preserves the original model parent across repeated visits',()=>{
 const f=fixture();const home='/?lang=fr#model',model='/projects/miraya/model?lang=fr',unit='/projects/miraya/units/A5-A07/360?lang=fr';
 f.go(home,model);
 for(let i=0;i<3;i++){f.go(model,unit);assert.equal(f.parent('/projects/miraya/units/A5-A07/360'),model);f.go(unit,model,true);assert.equal(f.parent('/projects/miraya/model'),home);}
 f.go(model,home,true);assert.equal(f.parent('/'),undefined);
});
test('nested project tour and duplex return cannot reverse their parent links',()=>{
 const f=fixture();const project='/projects/targa-island?lang=en',model='/projects/targa-island/model?lang=en&unit=D1',tour='/projects/targa-island/360?lang=en';
 f.go(project,model);f.go(model,tour);f.go(tour,model,true);f.go(model,project,true);
 assert.equal(f.parent('/projects/targa-island/model'),project);
 assert.equal(f.parent('/projects/targa-island/360'),model);
 assert.equal(f.parent('/projects/targa-island'),undefined);
});
test('back links are marked and ignore old loop-producing session and history records',()=>{
 const back=readFileSync('components/BackLink.tsx','utf8');assert.match(back,/data-return-navigation="true"/);assert.ok(!back.includes('"altarys-return:"'));assert.ok(!back.includes('history.state?.altarysReturn'));assert.match(back,/altarys-return-v2:/);
});

test('ordinary viewer links to ancestors do not create a return loop',()=>{
 const f=fixture();const home='/?lang=fr',model='/projects/targa-island/model?lang=fr',tour='/projects/targa-island/360?lang=fr',room='/projects/targa-island/units/A1-A-01/360?lang=fr';
 f.go(home,model);f.go(model,tour);f.go(tour,room);f.go(room,model);
 assert.equal(f.parent('/projects/targa-island/model'),home);
 f.go(model,tour);f.go(tour,model);
 assert.equal(f.parent('/projects/targa-island/model'),home);
});
