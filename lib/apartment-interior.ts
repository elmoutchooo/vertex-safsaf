// Metres. Plan north is +y; Three.js uses -z. Heights are an explicit 2.7m assumption.
export function interiorStops(type:1|2){return type===1?[
 {fr:'Terrasse',en:'Terrace',x:1.5,y:-.8,yaw:0},{fr:'Salon',en:'Living room',x:1.6,y:1.5,yaw:0},{fr:'Cuisine',en:'Kitchen',x:1.4,y:6.8,yaw:0},{fr:'Chambre',en:'Bedroom',x:3.8,y:1.7,yaw:-Math.PI/2},{fr:'Salle de bain',en:'Bathroom',x:3.35,y:4.9,yaw:0}
 ]:[{fr:'Salon',en:'Living room',x:1.15,y:1.4,yaw:0},{fr:'Cuisine',en:'Kitchen',x:1.75,y:3,yaw:Math.PI/2},{fr:'Chambre',en:'Bedroom',x:1.05,y:5.45,yaw:Math.PI/2},{fr:'Salle de bain',en:'Bathroom',x:.3,y:7.6,yaw:0},{fr:'Terrasse du salon',en:'Living room terrace',x:1.3,y:-.8,yaw:0},{fr:'Terrasse de la chambre',en:'Bedroom terrace',x:-.55,y:2.7,yaw:0}];}
export function buildApartment(T:any,type:1|2){
 const group=new T.Group();const mat=(color:string,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const plaster=mat('#eee7dc'),stone=mat('#cabca5'),wood=mat('#73503a'),fabric=mat('#dfd4bf'),accent=mat(type===1?'#67735a':'#3d6671'),dark=mat('#242525'),brass=mat('#aa8650',.3,.65),white=mat('#faf7ed');
 const box=(x:number,y:number,z:number,w:number,d:number,h:number,m:any)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,z,-y);group.add(o);return o;};
 const cyl=(x:number,y:number,z:number,r:number,h:number,m:any)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,48),m);o.position.set(x,z,-y);group.add(o);return o;};
 const wall=(x1:number,y1:number,x2:number,y2:number)=>{box((x1+x2)/2,(y1+y2)/2,1.35,Math.max(.12,Math.abs(x2-x1)),Math.max(.12,Math.abs(y2-y1)),2.7,plaster);};
 const floor=(x:number,y:number,w:number,d:number)=>{box(x,y,-.06,w,d,.12,stone);box(x,y,2.75,w,d,.1,plaster);for(let i=x-w/2;i<x+w/2;i+=.65)box(i,y,.003,.005,d,.004,white);for(let j=y-d/2;j<y+d/2;j+=.65)box(x,j,.003,w,.005,.004,white);};
 const opening=(x1:number,y1:number,x2:number,y2:number)=>{box((x1+x2)/2,(y1+y2)/2,2.52,Math.max(.12,Math.abs(x2-x1)),Math.max(.12,Math.abs(y2-y1)),.36,plaster);};
 const glazing=(x:number,y:number,w:number)=>{box(x,y,2.3,w,.08,.06,brass);box(x-w/2,y,1.15,.04,.08,2.3,brass);box(x+w/2,y,1.15,.04,.08,2.3,brass);box(x,y,1.15,.04,.08,2.3,brass);opening(x-w/2,y,x+w/2,y);};
 const rug=(x:number,y:number,w:number,d:number)=>box(x,y,.013,w,d,.016,fabric);
 const sofa=(x:number,y:number,side:number)=>{box(x,y,.3,.82,2.3,.42,fabric);box(x+side*.32,y,.66,.18,2.3,.55,fabric);for(const dy of [-.72,0,.72]){box(x-side*.04,y+dy,.55,.64,.68,.13,white);box(x+side*.2,y+dy,.82,.18,.61,.34,accent);}box(x,y-1.1,.58,.82,.16,.55,fabric);box(x,y+1.1,.58,.82,.16,.55,fabric);};
 const tv=(x:number,y:number)=>{box(x,y,.35,.3,1.8,.45,wood);box(x,y,1.3,.055,1.2,.7,dark);};
 const bed=(x:number,y:number,headSide:number)=>{box(x,y,.27,2.05,1.5,.35,wood);box(x,y,.5,2,1.48,.24,white);box(x-headSide*.55,y,.65,.5,1.4,.08,accent);box(x+headSide*1.04,y,.85,.12,1.72,1.35,fabric);for(const dy of [-.38,.38])box(x+headSide*.65,y+dy,.66,.5,.6,.16,fabric);for(const dy of [-1,1]){cyl(x+headSide*.8,y+dy,.25,.22,.5,wood);cyl(x+headSide*.8,y+dy,.64,.08,.28,brass);cyl(x+headSide*.8,y+dy,.84,.16,.18,white);}};
 const wardrobe=(x:number,y:number,w:number)=>{box(x,y,1.18,w,.56,2.36,wood);for(let dx=-w/2+.4;dx<w/2;dx+=.5)box(x+dx,y-.29,1.15,.015,.018,.4,brass);};
 const kitchen=(x:number,y:number,w:number)=>{box(x,y,.45,w,.6,.9,wood);box(x,y,.93,w+.04,.64,.05,white);box(x,y,1.98,w,.36,.72,wood);box(x+.25,y-.1,.964,.58,.4,.015,dark);cyl(x-.4,y-.03,1.1,.025,.3,brass);box(x,y-.9,.45,w*.8,.5,.9,wood);box(x,y-.9,.93,w*.85,.55,.06,stone);for(const dx of [-.35,.35]){cyl(x+dx,y-1.45,.56,.19,.1,fabric);cyl(x+dx,y-1.45,.27,.035,.52,brass);}};
 const bathroom=(x:number,y:number,w:number,d:number)=>{box(x-w/2+.43,y+d/2-.43,.04,.8,.8,.08,white);const glass=new T.MeshPhysicalMaterial({color:'#dce8e7',transparent:true,opacity:.18,roughness:.1,side:T.DoubleSide,depthWrite:false});box(x-w/2+.84,y+d/2-.43,1.05,.015,.8,2.1,glass);cyl(x-w/2+.16,y+d/2-.2,2.1,.025,.65,brass);cyl(x-w/2+.4,y+d/2-.2,2.35,.15,.025,brass);box(x+w/2-.25,y-.2,.5,.45,.52,.65,wood);box(x+w/2-.25,y-.2,.86,.47,.55,.08,white);cyl(x+w/2-.25,y-.2,.905,.15,.025,stone);box(x+w/2-.05,y-.2,1.5,.015,.48,.65,brass);cyl(x+.12,y+.22,.25,.2,.46,white);box(x+.12,y+.4,.6,.4,.15,.45,white);};
 const terrace=(x:number,y:number,w:number,d:number,seat=true)=>{box(x,y,-.055,w,d,.11,stone);for(const yy of [y-d/2]){box(x,yy,1,w,.045,.04,brass);for(let xx=x-w/2;xx<=x+w/2;xx+=.22)box(xx,yy,.5,.02,.02,1,brass);}if(seat){for(const dx of [-.55,.55]){box(x+dx,y,.32,.5,.5,.12,wood);box(x+dx,y+.23,.61,.5,.07,.55,fabric);for(const a of [-.2,.2])for(const b of [-.2,.2])box(x+dx+a,y+b,.15,.035,.035,.3,wood);}cyl(x,y,.3,.22,.6,stone);}};
 if(type===1){
 floor(1.5,4.2,3,8.4);floor(3.65,7.6,1.3,1.6);floor(3.625,5.7,1.25,2.2);floor(3.65,4.05,1.3,1.1);floor(4.65,1.75,3,3.5);floor(5.9,5.45,3,3.6);floor(5.9,7.95,3,1.3);
 wall(0,0,0,8.4);wall(0,8.4,7.4,8.4);wall(7.4,3.65,7.4,8.4);wall(3.15,0,3.15,3.5);wall(3.15,3.5,3.35,3.5);opening(3.35,3.5,4.25,3.5);wall(4.25,3.5,6.15,3.5);wall(6.15,0,6.15,3.5);wall(3,4.6,3,6.8);wall(3,6.8,4.4,6.8);wall(4.4,4.6,4.4,8.4);opening(3.05,4.6,3.85,4.6);wall(3.85,4.6,4.4,4.6);wall(4.4,3.65,4.4,3.8);opening(4.4,3.8,4.4,4.6);wall(4.4,7.25,4.5,7.25);opening(4.5,7.25,5.3,7.25);wall(5.3,7.25,7.4,7.25);wall(4.4,3.65,6.45,3.65);glazing(6.9,3.65,.9);glazing(1.5,0,2.6);glazing(4.65,0,2.6);
 sofa(.5,1.6,-1);tv(2.88,1.6);rug(1.6,1.6,1.8,2.6);cyl(1.6,1.5,.23,.38,.46,wood);box(.95,4.8,.75,.85,1.6,.09,wood);for(const yy of [4.25,5.25])for(const xx of [.25,1.65])box(xx,yy,.43,.4,.4,.08,fabric);kitchen(3.1,8.02,2.1);bed(5.05,1.65,1);wardrobe(5.1,3.15,1.8);bed(6.3,5.35,1);wardrobe(6.2,6.95,2);bathroom(3.625,5.7,1.25,2.2);bathroom(5.9,7.95,3,1.3);terrace(3.075,-.8,6.15,1.6);terrace(6.85,1.75,1.1,3.5,false);
 }else{
 floor(1.325,2.05,2.65,4.1);floor(.225,5.65,2.65,3.1);floor(2.2,6.4,1.05,4.6);floor(.225,7.95,2.65,1.3);floor(-.55,4.65,1.1,1.1);
 wall(0,0,0,4.1);wall(2.75,0,2.75,8.6);wall(-1.1,3,-1.1,8.6);wall(-1.1,8.6,2.75,8.6);wall(-1.1,7.3,.7,7.3);opening(.7,7.3,1.55,7.3);wall(1.55,5,1.55,8.6);opening(1.55,4.2,1.55,5);wall(0,4.2,1.55,4.2);wall(0,3,0,4.2);glazing(-.55,3,1);glazing(1.325,0,2.5);
 sofa(2.2,1.3,1);tv(.1,1.35);rug(1.2,1.3,1.3,2);cyl(1.15,1.3,.23,.3,.46,wood);kitchen(.7,3.76,1.3);bed(-.02,5.65,-1);wardrobe(-.2,7,1.7);bathroom(.225,7.95,2.65,1.3);terrace(1.325,-.8,2.65,1.6);terrace(-.55,1.5,1.1,3,false);
 }
 // Neutral context avoids inventing surrounding buildings or views.
 box(0,0,-.25,100,100,.2,mat('#aaa38d'));
 return group;
}
