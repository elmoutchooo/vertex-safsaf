/* Le Quai 57 — maquette 3D du site : l'immeuble, ses étages et ses 57 appartements colorés selon leur disponibilité.
   Construite sur la maquette du projet, allégée pour le web : ombres et textures réduites, végétation éclaircie, atlas des plantes plus petits sur téléphone. */
(function(){
'use strict';
window.LQ3D={start:start};
function start(opts){
  var MOBILE=(Math.min(screen.width,screen.height)<760)||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  var msg={}; Object.defineProperty(msg,'textContent',{set:function(v){ if(opts.status) opts.status(v); }});
  if(!window.THREE||!THREE.OrbitControls){ msg.textContent="La maquette 3D n'a pas pu se charger. Rechargez la page."; return null; }
  var canvas=opts.canvas, renderer;
  try{ renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:'high-performance'}); }
  catch(e){ msg.textContent="Ce navigateur n'affiche pas la 3D (WebGL désactivé)."; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,MOBILE?1.5:2));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=0.74;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=MOBILE?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
  var VK=MOBILE?0.625:1, VD=MOBILE?0.55:0.8, _vc=0;   // plant atlas resolution, share of leaf cards kept

  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(38,1,0.5,2500);
  var controls=new THREE.OrbitControls(camera,canvas);
  controls.enableDamping=true; controls.dampingFactor=0.08; controls.maxPolarAngle=Math.PI*0.495;
  controls.minDistance=8; controls.maxDistance=260; controls.enableZoom=!!opts.touch; controls.zoomSpeed=0.8;

  var SLAB=0.25, CUT=1.2;
  var FRONT={x0:-19.6,x1:19.75,low:10.1,up:11.15};
  // ---- procedural surfaces (stone, marble, wood, paving) drawn once on canvases ----
  function canvasTex(size,draw,mw,mh){ var c=document.createElement('canvas'); c.width=c.height=size; var x=c.getContext('2d'); draw(x,size);
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.repeat.set(1/mw,1/mh); t.anisotropy=renderer.capabilities.getMaxAnisotropy(); return t; }
  var R0=(function(){ var s=12345; return function(){ s=(s*16807)%2147483647; return (s%100000)/100000; }; })();
  function speckle(x,S,n,cols,a,w,h){ for(var i=0;i<n;i++){ x.fillStyle=cols[(R0()*cols.length)|0]; x.globalAlpha=a*R0(); x.fillRect(R0()*S,R0()*S,w*(0.3+R0()),h*(0.3+R0())); } x.globalAlpha=1; }
  var T={
    stone:canvasTex(512,function(x,S){ x.fillStyle='#e9dec9'; x.fillRect(0,0,S,S); speckle(x,S,900,['#d6c8ad','#f4ecdc','#cdbd9f','#fbf5e8'],0.5,90,3); speckle(x,S,1400,['#b9a888','#fffaf0'],0.25,3,2);
      x.strokeStyle='rgba(120,104,80,0.45)'; x.lineWidth=2; for(var r=0;r<4;r++){ var y=r*S/4; x.beginPath(); x.moveTo(0,y); x.lineTo(S,y); x.stroke(); var off=(r%2)*S/4; for(var k=0;k<2;k++){ x.beginPath(); x.moveTo(off+k*S/2,y); x.lineTo(off+k*S/2,y+S/4); x.stroke(); } } },2.4,2.0),
    marble:canvasTex(512,function(x,S){ x.fillStyle='#463d39'; x.fillRect(0,0,S,S); speckle(x,S,500,['#3a322f','#544a45','#2f2826'],0.6,60,40);
      for(var i=0;i<22;i++){ x.strokeStyle='rgba(205,190,175,'+(0.12+R0()*0.3)+')'; x.lineWidth=0.6+R0()*1.8; x.beginPath(); var px=R0()*S,py=R0()*S; x.moveTo(px,py); for(var k=0;k<5;k++){ px+=(R0()-0.3)*150; py+=(R0()-0.5)*190; x.lineTo(px,py); } x.stroke(); }
      x.strokeStyle='rgba(20,16,14,0.7)'; x.lineWidth=2; x.strokeRect(0,0,S,S); x.beginPath(); x.moveTo(0,S/2); x.lineTo(S,S/2); x.stroke(); },1.2,2.4),
    wood:canvasTex(256,function(x,S){ x.fillStyle='#7a4a2c'; x.fillRect(0,0,S,S); speckle(x,S,500,['#5f3820','#91603d','#6c4126','#a06d47'],0.5,S,2);
      x.fillStyle='rgba(30,16,8,0.75)'; for(var i=0;i<8;i++) x.fillRect(0,i*S/8,S,3); },1.0,0.6),
    slat:canvasTex(256,function(x,S){ x.fillStyle='#5d3a2d'; x.fillRect(0,0,S,S); speckle(x,S,400,['#563428','#64402f','#5a382b'],0.4,2,S);   // lames de façade, brun #5d3a2d
      x.fillStyle='rgba(30,16,10,0.35)'; for(var i=0;i<6;i++) x.fillRect(i*S/6,0,2,S); },1.0,1.0),
    deck:canvasTex(256,function(x,S){ x.fillStyle='#9b6b45'; x.fillRect(0,0,S,S); speckle(x,S,500,['#84583a','#b07f57','#8f6240'],0.5,2,S);
      x.fillStyle='rgba(40,22,10,0.6)'; for(var i=0;i<6;i++) x.fillRect(i*S/6,0,2,S); },0.9,0.9),
    tile:canvasTex(512,function(x,S){ x.fillStyle='#e6d9c2'; x.fillRect(0,0,S,S); speckle(x,S,1600,['#d9cab0','#f0e6d3','#cfc0a4'],0.35,26,18);
      x.strokeStyle='rgba(140,124,100,0.55)'; x.lineWidth=2; for(var i=0;i<=4;i++){ x.beginPath(); x.moveTo(i*S/4,0); x.lineTo(i*S/4,S); x.stroke(); x.beginPath(); x.moveTo(0,i*S/4); x.lineTo(S,i*S/4); x.stroke(); } },3.2,3.2),
    paving:canvasTex(512,function(x,S){ x.fillStyle='#cfc6b6'; x.fillRect(0,0,S,S); speckle(x,S,2000,['#bdb3a2','#ddd5c7','#b3a998'],0.4,22,14);
      x.strokeStyle='rgba(110,100,86,0.5)'; x.lineWidth=2; for(var r=0;r<8;r++){ var y=r*S/8; x.beginPath(); x.moveTo(0,y); x.lineTo(S,y); x.stroke(); for(var k=0;k<4;k++){ var px=k*S/4+(r%2)*S/8; x.beginPath(); x.moveTo(px,y); x.lineTo(px,y+S/8); x.stroke(); } } },4,4),
    asphalt:canvasTex(256,function(x,S){ x.fillStyle='#3c3d40'; x.fillRect(0,0,S,S); speckle(x,S,5000,['#2f3033','#4a4b4f','#55565a','#28292b'],0.6,3,3); },4,4),
    grass:canvasTex(256,function(x,S){ x.fillStyle='#6f8f4f'; x.fillRect(0,0,S,S); speckle(x,S,6000,['#5d7d40','#83a35f','#4f6f38','#93ae6d'],0.6,3,5); },5,5),
    bark:canvasTex(256,function(x,S){ x.fillStyle='#75604a'; x.fillRect(0,0,S,S); speckle(x,S,900,['#5c4a38','#8a735a','#4d3d2e','#9a846a'],0.6,3,S*0.5);
      x.fillStyle='rgba(30,22,14,0.55)'; for(var i=0;i<9;i++) x.fillRect(0,i*S/9+R0()*6,S,2+R0()*3); },0.7,0.7),
    plaster:canvasTex(256,function(x,S){ x.fillStyle='#f0e7d6'; x.fillRect(0,0,S,S); speckle(x,S,3000,['#e6dcc8','#f8f1e3','#ddd2bc'],0.3,5,5); },2,2),
    trav:canvasTex(512,function(x,S){ x.fillStyle='#eadfcb'; x.fillRect(0,0,S,S);
      for(var i=0;i<300;i++){ var y=R0()*S, w=40+R0()*260, x0=R0()*S, h=0.6+R0()*1.8; x.fillStyle=(R0()<0.55)?'rgba(176,150,114,'+(0.12+R0()*0.24)+')':'rgba(252,246,234,'+(0.25+R0()*0.35)+')'; x.fillRect(x0,y,w,h); x.fillRect(x0-S,y,w,h); }
      speckle(x,S,1200,['#cdb894','#f5ecdb','#dccab0'],0.3,3,2);
      x.strokeStyle='rgba(120,100,72,0.36)'; x.lineWidth=2; for(var r=0;r<4;r++){ var y=r*S/4; x.beginPath(); x.moveTo(0,y); x.lineTo(S,y); x.stroke(); var off=(r%2)*S/4; for(var k=0;k<2;k++){ x.beginPath(); x.moveTo(off+k*S/2,y); x.lineTo(off+k*S/2,y+S/4); x.stroke(); } } },2.4,1.8),
    slate:canvasTex(256,function(x,S){ x.fillStyle='#2f3133'; x.fillRect(0,0,S,S); speckle(x,S,900,['#26282a','#3b3e41','#1f2123','#45484b'],0.6,S*0.05,S*0.5);
      x.strokeStyle='rgba(10,10,12,0.7)'; x.lineWidth=2; for(var r=0;r<3;r++){ var y=r*S/3; x.beginPath(); x.moveTo(0,y); x.lineTo(S,y); x.stroke(); var px=(r%2)*S/2; x.beginPath(); x.moveTo(px,y); x.lineTo(px,y+S/3); x.stroke(); } },1.2,1.8)
  };
  // plain colours are written as sRGB hex and converted to the renderer's linear space; colours that only tint a texture are left as multipliers
  var St=function(o){ if(!o.map) ['color','emissive'].forEach(function(k){ if(typeof o[k]==='number') o[k]=new THREE.Color(o[k]).convertSRGBToLinear(); }); return new THREE.MeshStandardMaterial(o); };
  var M={ cream:St({map:T.stone,color:0xf2e6d2,roughness:0.85,envMapIntensity:0.55}), trim:St({color:0xd8cab0,map:T.plaster,roughness:0.75}), stone:St({map:T.marble,roughness:0.28,metalness:0.05,envMapIntensity:1.1}),
    frame:St({color:0x2a2c2f,roughness:0.4,metalness:0.7}), signb:St({color:0x302925,roughness:0.7,metalness:0.15}), terraSign:St({color:0xb0623a,roughness:0.55,metalness:0.25}), mat:St({color:0x1e2a45,roughness:1}), glass:St({color:0x5f7f8a,roughness:0.06,metalness:0.92,envMapIntensity:1.5}),
    glassT:St({color:0x9fc6cf,roughness:0.04,metalness:0.6,transparent:true,opacity:0.5,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.6}),
    rail:St({color:0xcfeef2,roughness:0.03,metalness:0.4,transparent:true,opacity:0.26,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.8}),
    metal:St({color:0xc4c7cb,roughness:0.3,metalness:0.9}), wood:St({map:T.wood,roughness:0.7}), deck:St({map:T.deck,roughness:0.75}),
    core:St({color:0x2b4a23,roughness:1,envMapIntensity:0.15}), core2:St({color:0x66744a,roughness:1,envMapIntensity:0.15}), soil:St({color:0x3a2c21,roughness:1,envMapIntensity:0.1}),
    white:St({color:0xe9e4da,roughness:0.9,envMapIntensity:0.5}), trunk:St({map:T.bark,roughness:0.95,envMapIntensity:0.3}),
    tile:St({map:T.tile,color:0xe8dcc8,roughness:0.7,envMapIntensity:0.5}), dark:St({color:0x35393c,roughness:0.6,metalness:0.3}),
    water:St({color:0x2fb7d8,roughness:0.05,metalness:0.2,emissive:0x0b5567,emissiveIntensity:0.6,envMapIntensity:1.8}),
    wall:St({color:0xa39d92,roughness:0.9}), edge:St({color:0xd9d2c4,roughness:0.85}), door:St({map:T.wood,color:0xb99a80,roughness:0.6}), pot:St({color:0xb7a88f,map:T.plaster,roughness:0.8}),
    paving:St({map:T.paving,color:0xd8d0c2,roughness:0.9,envMapIntensity:0.4}), asphalt:St({map:T.asphalt,roughness:0.95}), grass:St({map:T.grass,color:0xb9c9a4,roughness:1,envMapIntensity:0.2}), paint:St({color:0xe9e6dc,roughness:0.8}),
    room:St({color:0xe9d3ad,roughness:1,emissive:0xffb86a,emissiveIntensity:0.55,envMapIntensity:0.2}), curtain:St({color:0xf1ece2,roughness:1,envMapIntensity:0.3}) };
  // rear façade and rooftop: travertine, mouldings, slate band with copper strips, gym and lounge fittings
  M.trav=St({map:T.trav,color:0xf8f1e6,roughness:0.88,envMapIntensity:0.5}); M.corn=St({map:T.plaster,color:0xf3ead9,roughness:0.8,envMapIntensity:0.5});
  M.slate=St({map:T.slate,roughness:0.55,metalness:0.15,envMapIntensity:0.8}); M.copper=St({color:0xa8693f,roughness:0.45,metalness:0.55});
  M.turf=St({map:T.grass,color:0x9cc275,roughness:1,envMapIntensity:0.2}); M.rubber=St({color:0x2b2c2e,roughness:0.95});
  M.spa=St({color:0xf4f3ef,roughness:0.25,envMapIntensity:1.0}); M.taupe=St({color:0xa38f7c,roughness:1,envMapIntensity:0.3}); M.rug=St({color:0xcdbfae,roughness:1,envMapIntensity:0.2});
  M.terra=St({color:0xb06f48,roughness:0.85}); M.cactus=St({color:0x4d7a45,roughness:0.9,envMapIntensity:0.3});
  M.led=St({color:0xffe2b0,emissive:0xffab45,emissiveIntensity:2.2,roughness:0.5,envMapIntensity:0.2});
  M.land=St({map:T.plaster,color:0xd8c7a8,roughness:1,envMapIntensity:0.25});
  M.sky=St({color:0xc3e4ef,roughness:0.05,metalness:0.5,transparent:true,opacity:0.45,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.8});
  // the neighbourhood: ochre and sand blocks with rows of windows; at night some windows light up
  M.ctx=[['#d6a083','#c48f73'],['#dcc6a2','#cbb490']].map(function(cc){
    function draw(lit){ return function(x,S){ x.fillStyle=lit?'#000':cc[0]; x.fillRect(0,0,S,S); if(!lit) speckle(x,S,2600,[cc[1],cc[0],'#e6cfb3'],0.35,S*0.012,S*0.008);
      var T8=S/8, i, j; for(i=0;i<8;i++) for(j=0;j<8;j++){ var wx=i*T8+T8*0.31, wy=j*T8+T8*0.24, ww=T8*0.38, wh=T8*0.46;
        x.fillStyle=lit?((R0()<0.38)?'#ffb35c':'#000'):'#3b302a'; x.fillRect(wx,wy,ww,wh);
        if(!lit){ x.fillStyle='rgba(255,255,255,0.18)'; x.fillRect(wx,wy,ww,wh*0.12); x.fillStyle=cc[1]; x.fillRect(wx-T8*0.03,wy+wh,ww+T8*0.06,T8*0.04); } } }; }
    var map=canvasTex(512,draw(false),25.6,24), em=canvasTex(512,draw(true),25.6,24); em.encoding=THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({map:map,emissiveMap:em,emissive:new THREE.Color(0xffffff),emissiveIntensity:0,roughness:0.95,envMapIntensity:0.3}); });
  M.ctxRoof=St({map:T.plaster,color:0xd9c3a5,roughness:1,envMapIntensity:0.2});
  M.sand=St({map:T.stone,color:0xf1d3ac,roughness:0.85,envMapIntensity:0.55}); M.lintel=St({map:T.plaster,color:0xe2b07c,roughness:0.85,envMapIntensity:0.5}); M.teak=St({map:T.slat,roughness:0.7,envMapIntensity:0.4});
  M.glassD=St({color:0x2e3a40,roughness:0.1,metalness:0.55,envMapIntensity:0.9}); M.ballP=St({color:0xd9559a,roughness:0.6}); M.ballY=St({color:0xe6c24a,roughness:0.6}); M.ballR=St({color:0xc4463f,roughness:0.6});
  M.granite=St({color:0x1c1b1d,roughness:0.18,metalness:0.35,envMapIntensity:1.4}); M.marble=St({map:T.trav,color:0xfbf8f2,roughness:0.2,envMapIntensity:1.1});   // fontaine de la cour
  M.fwater=St({color:0x8fb3ba,roughness:0.03,metalness:0.35,envMapIntensity:1.8,emissive:0x1d3f46,emissiveIntensity:0.35});
  M.cascade=St({color:0xdff3f7,roughness:0.05,metalness:0.2,transparent:true,opacity:0.55,depthWrite:false,emissive:0x8fd6e6,emissiveIntensity:0.25});
  M.pebble=St({color:0x222326,roughness:0.35,metalness:0.2,envMapIntensity:1.0}); M.bronze=St({color:0x332c27,roughness:0.5,metalness:0.55,envMapIntensity:0.7});
  M.concrete=St({map:T.plaster,color:0xd3cdc3,roughness:0.9,envMapIntensity:0.4}); M.strel=St({color:0xf2771f,roughness:0.6,emissive:0x5a2000,emissiveIntensity:0.3}); M.strelB=St({color:0x3b5fb0,roughness:0.6});
  M.stucco=St({map:T.plaster,color:0xebb586,roughness:0.92,envMapIntensity:0.5}); M.cushion=St({color:0xc8743a,roughness:1,envMapIntensity:0.3}); M.glassW=St({color:0x9fc6cf,roughness:0.05,metalness:0.55,transparent:true,opacity:0.62,depthWrite:false,envMapIntensity:1.5}); M.guardW=St({color:0xcfeef2,roughness:0.03,metalness:0.4,transparent:true,opacity:0.2,depthWrite:false,envMapIntensity:1.6});   // one face only, so the light shows through
  // ---- plants: leaves and flowers are painted once on two atlases, then carried by thousands of small cards ----
  function makeVegAtlas(){
    var MASK=false, seed=1;
    function R(){ seed=(seed*16807)%2147483647; return (seed%100000)/100000; }
    function RR(a,b){ return a+(b-a)*R(); }
    function hsl(h,s,l,a){ return 'hsla('+Math.round(h)+','+Math.round(Math.max(0,Math.min(100,s)))+'%,'+Math.round(Math.max(0,Math.min(100,l)))+'%,'+(a==null?1:a)+')'; }
    function sh(x,blur,a){ if(MASK||!blur){ x.shadowColor='rgba(0,0,0,0)'; x.shadowBlur=0; x.shadowOffsetY=0; return; } x.shadowColor='rgba(6,22,4,'+a+')'; x.shadowBlur=blur; x.shadowOffsetY=1.5; }
    function ink(x,style){ x.fillStyle=MASK?'#fff':style; x.fill(); }
    function leafPath(x,L,W,k){ x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(L*k*0.5,-W*0.75,L*(k+0.35),-W*0.55,L,0); x.bezierCurveTo(L*(k+0.35),W*0.55,L*k*0.5,W*0.75,0,0); x.closePath(); }
    // one leaf along +x: gradient from stalk to tip, one half in shade, midrib and side veins
    function leaf(x,L,W,k,h,s,l){
      leafPath(x,L,W,k);
      if(MASK){ x.fillStyle='#fff'; x.fill(); return; }
      var g=x.createLinearGradient(0,0,L,0); g.addColorStop(0,hsl(h,s,l*0.68)); g.addColorStop(0.6,hsl(h,s,l)); g.addColorStop(1,hsl(h+8,s+6,l*1.16));
      x.fillStyle=g; x.fill();
      x.save(); sh(x,0); x.clip();
      x.fillStyle='rgba(0,0,0,0.17)'; x.fillRect(0,0,L,W);
      x.strokeStyle=hsl(h-8,s*0.6,Math.min(86,l*1.75),0.6); x.lineWidth=Math.max(1,W*0.045);
      x.beginPath(); x.moveTo(0,0); x.lineTo(L*0.97,0); x.stroke();
      x.lineWidth=Math.max(0.7,W*0.022); x.strokeStyle=hsl(h-8,s*0.6,Math.min(84,l*1.6),0.38);
      for(var i=1;i<=5;i++){ var t=i/6.3, px=L*t, vw=W*0.42*Math.sin(Math.PI*Math.min(1,t*1.1)); x.beginPath(); x.moveTo(px,0); x.lineTo(px+L*0.13,-vw); x.moveTo(px,0); x.lineTo(px+L*0.13,vw); x.stroke(); }
      x.restore();
    }
    // rosette of broad leaves around a centre, youngest and lightest on top
    function cluster(x,S,h0,s0,l0,n,Lmin,Lmax,wr,k){
      var c=S/2, i, items=[];
      for(i=0;i<n;i++){ var a=R()*6.283, d=R()*S*0.15; items.push({a:a+RR(-0.5,0.5),x:c+Math.cos(a)*d,y:c+Math.sin(a)*d,L:RR(Lmin,Lmax),w:RR(0.85,1.15),h:RR(-10,12),s:RR(-8,8),v:RR(0.9,1.1)}); }
      items.sort(function(p,q){ return q.L-p.L; });
      items.forEach(function(it,j){ var depth=j/items.length; x.save(); x.translate(it.x,it.y); x.rotate(it.a); sh(x,7,0.55);
        leaf(x,it.L,it.L*wr*it.w,k,h0+it.h,s0+it.s,l0*(0.7+0.55*depth)*it.v); x.restore(); });
    }
    // many small leaves, for clipped hedges
    function dense(x,S,n,h,s,l){ var c=S/2,i; for(i=0;i<n;i++){ var a=R()*6.283, d=Math.sqrt(R())*S*0.37, L=RR(34,54), rot=R()*6.283, hh=RR(-8,10), ss=RR(-6,6), vv=RR(0.9,1.1), depth=i/n;
      x.save(); x.translate(c+Math.cos(a)*d,c+Math.sin(a)*d); x.rotate(rot); sh(x,5,0.5); leaf(x,L,L*0.62,0.42,h+hh,s+ss,l*(0.68+0.6*depth)*vv); x.restore(); } }
    // twigs with paired narrow leaves (olive)
    function sprig(x,S,o){
      var c=S/2, hx=c+RR(-16,16), hy=c+RR(-16,16), i, j, sgn;
      for(i=0;i<o.twigs;i++){ var a=i/o.twigs*6.283+RR(-0.3,0.3), len=S*RR(0.27,0.35), bend=RR(-0.25,0.25), nl=Math.floor(len/o.step);
        x.save(); x.translate(hx,hy); x.rotate(a); sh(x,0);
        x.strokeStyle=MASK?'#fff':o.twig; x.lineWidth=3; x.lineCap='round'; x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(len*0.5,len*bend,len,len*bend*0.6); x.stroke();
        for(j=1;j<=nl;j++){ var t=j/nl, u=1-t, bx=2*u*t*len*0.5+t*t*len, by=2*u*t*len*bend+t*t*len*bend*0.6;
          for(sgn=-1;sgn<=1;sgn+=2){ var ra=RR(0.7,1.15), lL=o.L*RR(0.8,1.15)*(1-0.35*t), lW=o.W*RR(0.85,1.15), hh=RR(-6,6), ss=RR(-5,5), vv=RR(0.8,1.25);
            x.save(); x.translate(bx,by); x.rotate(sgn*ra); sh(x,4,0.4); leaf(x,lL,lW,0.45,o.h+hh,o.s+ss,o.l*vv); x.restore(); } }
        var tr=RR(-0.3,0.3); x.save(); x.translate(len,len*bend*0.6); x.rotate(tr); sh(x,4,0.4); leaf(x,o.L*0.8,o.W,0.45,o.h,o.s,o.l*1.15); x.restore();
        x.restore(); }
    }
    // hanging stem with alternate leaves, drawn from the top of the cell downwards (ivy, pothos)
    function hanging(x,S,h,s,l){
      var n=15, i, pts=[];
      for(i=0;i<=n;i++){ var t=i/n; pts.push([S/2+Math.sin(t*5.5+1)*S*0.05*(0.4+t),10+t*(S-74)]); }
      sh(x,0); x.lineWidth=3; x.lineCap='round'; x.strokeStyle=MASK?'#fff':hsl(h-20,s*0.5,l*0.8);
      x.beginPath(); pts.forEach(function(p,i){ if(i) x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); }); x.stroke();
      for(i=0;i<n;i++){ var p=pts[i], sgn=(i%2)?1:-1, tt=i/n, L=S*RR(0.15,0.2)*(1-0.3*tt), ra=RR(0.55,1.0), hh=RR(-8,10), ss=RR(-6,6), vv=RR(0.9,1.1);
        x.save(); x.translate(p[0],p[1]); x.rotate(Math.PI/2+sgn*ra); sh(x,5,0.45); leaf(x,L,L*0.78,0.3,h+hh+tt*12,s+ss,l*(0.85+0.35*tt)*vv); x.restore(); }
      var e=pts[n], er=RR(-0.2,0.2); x.save(); x.translate(e[0],e[1]); x.rotate(Math.PI/2+er); sh(x,4,0.4); leaf(x,S*0.11,S*0.08,0.3,h+14,s,l*1.3); x.restore();
    }
    // frond: a rib with leaflets on both sides, base at the bottom of the cell (palm, fern)
    function frond(x,S,o){ var i, sgn;
      sh(x,0); x.strokeStyle=MASK?'#fff':o.rib; x.lineWidth=o.ribW; x.lineCap='round'; x.beginPath(); x.moveTo(S/2,S-8); x.lineTo(S/2,14); x.stroke();
      for(i=0;i<o.n;i++){ var t=i/(o.n-1), y=S-8-(0.08+0.9*t)*(S-26), prof=Math.pow(Math.sin(Math.PI*Math.min(1,0.12+t*0.93)),0.7), L=S*o.len*prof+6, ang=o.a0+(o.a1-o.a0)*t;
        for(sgn=-1;sgn<=1;sgn+=2){ var jy=RR(-2,2), ja=RR(-0.07,0.07), lv=RR(0.92,1.06), wv=RR(0.85,1.15), hh=RR(-6,6), ss=RR(-5,5), vv=RR(0.85,1.15);
          x.save(); x.translate(S/2,y+jy); x.rotate(-Math.PI/2+sgn*(ang+ja)); sh(x,3,0.35); leaf(x,L*lv,o.w*wv,0.35,o.h+hh,o.s+ss,o.l*vv); x.restore(); } }
    }
    // one long strap leaf with a pale centre stripe (spider plant, dracaena)
    function blade(x,S,h,s,l){ var c=S/2, w=S*0.07;
      x.beginPath(); x.moveTo(c-w*0.6,S-6); x.bezierCurveTo(c-w*1.25,S*0.6,c-w*0.9,S*0.25,c,8); x.bezierCurveTo(c+w*0.9,S*0.25,c+w*1.25,S*0.6,c+w*0.6,S-6); x.closePath();
      if(MASK){ x.fillStyle='#fff'; x.fill(); return; }
      var g=x.createLinearGradient(c-w*1.2,0,c+w*1.2,0); g.addColorStop(0,hsl(h,s,l*0.72)); g.addColorStop(0.3,hsl(h,s,l)); g.addColorStop(0.5,hsl(h-22,s*0.8,l*1.7)); g.addColorStop(0.7,hsl(h,s,l)); g.addColorStop(1,hsl(h,s,l*0.68));
      x.fillStyle=g; x.fill();
      var g2=x.createLinearGradient(0,S,0,0); g2.addColorStop(0,'rgba(0,0,0,0.4)'); g2.addColorStop(0.35,'rgba(0,0,0,0)'); x.save(); x.clip(); x.fillStyle=g2; x.fillRect(0,0,S,S); x.restore();
    }
    // round head of small four-petal florets (hydrangea), lit from the upper right
    function hydrangea(x,S,p){ var c=S/2, Rr=S*0.36, n=88, i, j, pts=[];
      for(i=0;i<n;i++){ var a=R()*6.283, d=Math.sqrt(R())*Rr; pts.push([c+Math.cos(a)*d,c+Math.sin(a)*d*0.97,d,S*RR(0.062,0.084),R()*1.571,R()]); }
      pts.sort(function(u,v){ return v[2]-u[2]; });
      pts.forEach(function(q){ var rad=q[3], young=(q[2]>Rr*0.78&&q[5]>0.55); x.save(); x.translate(q[0],q[1]); x.rotate(q[4]);
        for(j=0;j<4;j++){ x.rotate(Math.PI/2); sh(x,4,0.36); x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(rad*0.75,-rad*0.85,rad*1.45,-rad*0.45,rad*1.25,rad*0.05); x.bezierCurveTo(rad*1.35,rad*0.6,rad*0.6,rad*0.75,0,0); x.closePath();
          if(MASK){ x.fillStyle='#fff'; x.fill(); } else { var g=x.createRadialGradient(0,0,rad*0.1,0,0,rad*1.4); g.addColorStop(0,young?p.y0:p.c0); g.addColorStop(0.55,young?p.y1:p.c1); g.addColorStop(1,young?p.y1:p.c2); x.fillStyle=g; x.fill();
            sh(x,0); x.strokeStyle=p.line; x.lineWidth=0.7; x.stroke(); } }
        if(!MASK){ sh(x,0); x.fillStyle=p.eye; x.beginPath(); x.arc(0,0,rad*0.17,0,6.283); x.fill(); }
        x.restore(); });
      if(!MASK){ var g=x.createRadialGradient(c+Rr*0.35,c-Rr*0.4,Rr*0.1,c,c,Rr*1.3); g.addColorStop(0,'rgba(255,255,255,0.16)'); g.addColorStop(0.5,'rgba(255,255,255,0)'); g.addColorStop(1,p.shade);
        x.globalCompositeOperation='source-atop'; x.fillStyle=g; x.fillRect(0,0,S,S); x.globalCompositeOperation='source-over'; }
    }
    // open flower with two rings of petals and a stippled heart (daisy, marguerite)
    function daisy(x,S,p0,p1,n){ var c=S/2, L=S*0.44, W=S*0.13, i, ring;
      for(ring=0;ring<2;ring++) for(i=0;i<n;i++){ var jr=RR(-0.05,0.05), l=L*(ring?0.9:1)*RR(0.93,1.03);
        x.save(); x.translate(c,c); x.rotate(i/n*6.283+ring*3.1416/n+jr); sh(x,3,0.3);
        x.beginPath(); x.moveTo(S*0.05,0); x.bezierCurveTo(l*0.35,-W*0.62,l*0.85,-W*0.55,l,0); x.bezierCurveTo(l*0.85,W*0.55,l*0.35,W*0.62,S*0.05,0); x.closePath();
        if(MASK){ x.fillStyle='#fff'; x.fill(); } else { var g=x.createLinearGradient(0,0,l,0); g.addColorStop(0,p0); g.addColorStop(0.45,p1); g.addColorStop(1,'#ffffff'); x.fillStyle=g; x.fill();
          sh(x,0); x.strokeStyle='rgba(150,160,175,0.45)'; x.lineWidth=0.8; x.beginPath(); x.moveTo(S*0.1,0); x.lineTo(l*0.82,0); x.stroke(); }
        x.restore(); }
      x.save(); x.translate(c,c); sh(x,5,0.45); x.beginPath(); x.arc(0,0,S*0.115,0,6.283);
      if(MASK){ x.fillStyle='#fff'; x.fill(); } else { var g=x.createRadialGradient(-S*0.03,-S*0.03,1,0,0,S*0.115); g.addColorStop(0,'#ffe36a'); g.addColorStop(0.7,'#f0b21c'); g.addColorStop(1,'#b97a12'); x.fillStyle=g; x.fill(); sh(x,0);
        for(i=0;i<70;i++){ var a=(i*2.399)%6.283, d=Math.sqrt((i+0.5)/70)*S*0.1; x.fillStyle=(i%2)?'rgba(150,90,10,0.55)':'rgba(255,240,150,0.7)'; x.beginPath(); x.arc(Math.cos(a)*d,Math.sin(a)*d,1.2,0,6.283); x.fill(); } }
      x.restore();
    }
    // full bloom with layered petals (rose, peony)
    function rose(x,S,p){ var c=S/2, i;
      [[0.42,9],[0.34,8],[0.26,7],[0.18,6],[0.11,5],[0.05,3]].forEach(function(rg){ var d=S*rg[0], w=d*1.25, n=rg[1], off=R()*6.283;
        for(i=0;i<n;i++){ x.save(); x.translate(c,c); x.rotate(off+i/n*6.283); sh(x,5,0.42);
          x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(d*0.3,-w*0.75,d*1.02,-w*0.62,d,0); x.bezierCurveTo(d*1.02,w*0.62,d*0.3,w*0.75,0,0); x.closePath();
          if(MASK){ x.fillStyle='#fff'; x.fill(); } else { var g=x.createRadialGradient(0,0,d*0.15,0,0,d*1.02); g.addColorStop(0,p[0]); g.addColorStop(0.75,p[1]); g.addColorStop(1,p[2]); x.fillStyle=g; x.fill(); sh(x,0); x.strokeStyle=p[3]; x.lineWidth=0.8; x.stroke(); }
          x.restore(); } });
    }
    // papery three-bract flowers over a few leaves (bougainvillea)
    function bougain(x,S){ var c=S/2, i, j;
      for(i=0;i<5;i++){ var lx=RR(-60,60), ly=RR(-60,60), lr=R()*6.283, lL=RR(50,70), lW=RR(22,30); x.save(); x.translate(c+lx,c+ly); x.rotate(lr); sh(x,4,0.4); leaf(x,lL,lW,0.4,108,42,26); x.restore(); }
      for(i=0;i<20;i++){ var a=R()*6.283, d=Math.sqrt(R())*S*0.3, rot=R()*6.283; x.save(); x.translate(c+Math.cos(a)*d,c+Math.sin(a)*d); x.rotate(rot);
        for(j=0;j<3;j++){ var L=S*RR(0.11,0.14); x.rotate(2.094); sh(x,3,0.35);
          x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(L*0.3,-L*0.5,L*0.8,-L*0.4,L,0); x.bezierCurveTo(L*0.8,L*0.4,L*0.3,L*0.5,0,0); x.closePath();
          if(MASK){ x.fillStyle='#fff'; x.fill(); } else { var g=x.createLinearGradient(0,0,L,0); g.addColorStop(0,'#b01f66'); g.addColorStop(0.6,'#dd3f8a'); g.addColorStop(1,'#f58ab8'); x.fillStyle=g; x.fill();
            sh(x,0); x.strokeStyle='rgba(120,10,60,0.4)'; x.lineWidth=0.7; x.beginPath(); x.moveTo(0,0); x.lineTo(L*0.9,0); x.stroke(); } }
        if(!MASK){ sh(x,0); x.fillStyle='#fff3c4'; x.beginPath(); x.arc(0,0,2.2,0,6.283); x.fill(); }
        x.restore(); }
    }
    // upright spike of small purple florets on a stem (lavender)
    function spike(x,S){ var c=S/2, i;
      sh(x,0); x.strokeStyle=MASK?'#fff':'#6f8f55'; x.lineWidth=4; x.lineCap='round'; x.beginPath(); x.moveTo(c,S-6); x.lineTo(c,S*0.3); x.stroke();
      for(i=-1;i<=1;i+=2){ x.save(); x.translate(c,S-10); x.rotate(-Math.PI/2+i*0.5); leaf(x,S*0.3,10,0.4,95,25,45); x.restore(); }
      for(i=0;i<46;i++){ var t=i/45, y=S*0.62-t*S*0.56, w=S*0.07*(1-0.55*t)+3, ox=RR(-1,1)*w, oy=RR(-3,3), rot=RR(-0.9,0.9)-1.57, ra=RR(7,10), rb=RR(4,5.5), col=hsl(RR(250,268),RR(45,60),RR(52,70));
        x.save(); x.translate(c+ox,y+oy); x.rotate(rot); sh(x,2,0.3); x.beginPath(); x.ellipse(0,0,ra,rb,0,0,6.283); ink(x,col); x.restore(); }
    }
    // loose scatter of small five-petal white flowers over leaves (jasmine)
    function scatter(x,S){ var c=S/2, i, j;
      for(i=0;i<7;i++){ var lx=RR(-70,70), ly=RR(-70,70), lr=R()*6.283, lL=RR(44,64), lW=RR(20,28); x.save(); x.translate(c+lx,c+ly); x.rotate(lr); sh(x,4,0.4); leaf(x,lL,lW,0.4,112,45,30); x.restore(); }
      for(i=0;i<10;i++){ var a=R()*6.283, d=Math.sqrt(R())*S*0.33, rad=S*RR(0.07,0.095), rot=R()*6.283; x.save(); x.translate(c+Math.cos(a)*d,c+Math.sin(a)*d); x.rotate(rot);
        for(j=0;j<5;j++){ x.rotate(1.2566); sh(x,3,0.35); x.beginPath(); x.ellipse(rad*0.62,0,rad*0.6,rad*0.3,0,0,6.283);
          if(MASK){ x.fillStyle='#fff'; } else { var g=x.createLinearGradient(0,0,rad*1.2,0); g.addColorStop(0,'#f2ecc8'); g.addColorStop(0.5,'#ffffff'); x.fillStyle=g; } x.fill(); }
        if(!MASK){ sh(x,0); x.fillStyle='#f0c23a'; x.beginPath(); x.arc(0,0,rad*0.2,0,6.283); x.fill(); }
        x.restore(); }
    }
    // paints every cell twice with the same random sequence: once in colour, once as a white-on-black cut-out mask
    function atlas(S,NX,NY,cells){ var W=S*NX, H=S*NY, mk=function(){ var c=document.createElement('canvas'); c.width=Math.round(W*VK); c.height=Math.round(H*VK); return c; };
      var A=mk(), K=mk(), D=mk(), xa=A.getContext('2d'), xk=K.getContext('2d'), xd=D.getContext('2d'); xa.scale(VK,VK); xk.scale(VK,VK); xd.scale(VK,VK);
      xk.fillStyle='#000'; xk.fillRect(0,0,W,H);
      cells.forEach(function(cl,i){ var cx=i%NX, cy=(i/NX)|0; xd.fillStyle=cl[0]; xd.fillRect(cx*S,cy*S,S,S);
        [xa,xk].forEach(function(x,pass){ MASK=!!pass; seed=1000+i*7919; x.save(); x.translate(cx*S,cy*S); x.beginPath(); x.rect(5,5,S-10,S-10); x.clip(); cl[1](x,S); x.restore(); }); });
      MASK=false; xd.drawImage(A,0,0,W,H);
      return {color:D,mask:K,NX:NX,NY:NY,W:W,H:H};
    }
    var HYD={ w:{c0:'#dfe9c8',c1:'#fafcf3',c2:'#ffffff',line:'rgba(120,135,105,0.35)',eye:'#c3cd7e',y0:'#c9dc9e',y1:'#e4efc4',shade:'rgba(70,90,60,0.4)'},
      p:{c0:'#e283a8',c1:'#f5b8cf',c2:'#fde0ea',line:'rgba(170,80,115,0.35)',eye:'#fff2b0',y0:'#e6d2b2',y1:'#f3e0d2',shade:'rgba(120,40,80,0.36)'},
      l:{c0:'#8877d3',c1:'#b0a3e8',c2:'#dbd4f9',line:'rgba(80,65,150,0.35)',eye:'#f4f0ff',y0:'#b4c3e4',y1:'#d2daf1',shade:'rgba(50,40,110,0.4)'} };
    var leaves=atlas(512,4,2,[
      ['#33592a',function(x,S){ cluster(x,S,108,44,30,26,92,160,0.44,0.38); }],
      ['#48702f',function(x,S){ cluster(x,S,92,50,36,24,84,150,0.5,0.34); }],
      ['#6f7d58',function(x,S){ sprig(x,S,{twigs:7,step:22,L:60,W:14,h:86,s:22,l:52,twig:'#6b6657'}); }],
      ['#3f6b2c',function(x,S){ hanging(x,S,108,50,33); }],
      ['#2f5527',function(x,S){ frond(x,S,{n:30,len:0.42,a0:1.0,a1:0.45,w:15,h:106,s:40,l:30,rib:'#9aa35c',ribW:5}); }],
      ['#3f7030',function(x,S){ blade(x,S,112,48,31); }],
      ['#3f7a2e',function(x,S){ frond(x,S,{n:26,len:0.2,a0:1.25,a1:0.8,w:20,h:108,s:52,l:36,rib:'#6f8a3f',ribW:3}); }],
      ['#2c5226',function(x,S){ dense(x,S,74,106,42,27); }]
    ]);
    var flowers=atlas(256,4,2,[
      ['#f1f5e6',function(x,S){ hydrangea(x,S,HYD.w); }],
      ['#f3b5ca',function(x,S){ hydrangea(x,S,HYD.p); }],
      ['#b2a6e6',function(x,S){ hydrangea(x,S,HYD.l); }],
      ['#fafafa',function(x,S){ daisy(x,S,'#dfe4ee','#fbfcff',13); }],
      ['#ea8eaa',function(x,S){ rose(x,S,['#c9456f','#ec86a6','#fbd0de','rgba(150,40,80,0.35)']); }],
      ['#d6408a',function(x,S){ bougain(x,S); }],
      ['#8674cc',function(x,S){ spike(x,S); }],
      ['#e4ecd4',function(x,S){ scatter(x,S); }]
    ]);
    return {leaves:leaves,flowers:flowers};
  }
  var ATL=makeVegAtlas(), VEG={}, LUV, FUV;
  (function(){ var mx=renderer.capabilities.getMaxAnisotropy();
    function tx(c,srgb){ var t=new THREE.CanvasTexture(c); if(srgb) t.encoding=THREE.sRGBEncoding; t.anisotropy=mx; return t; }
    function set(a,rough,glow){ var map=tx(a.color,true), al=tx(a.mask,false);
      return { mat:new THREE.MeshStandardMaterial({map:map,alphaMap:al,alphaTest:0.4,vertexColors:true,roughness:rough,metalness:0,envMapIntensity:0.5,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow}),
               depth:new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:al,alphaTest:0.4}) }; }
    // UV rectangle of each atlas cell; tall thin motifs keep only the middle of their cell
    function rects(a,narrow){ var out=[], n=a.NX*a.NY, i; for(i=0;i<n;i++){ var cx=i%a.NX, cy=(i/a.NX)|0, u0=cx/a.NX, u1=(cx+1)/a.NX, v1=1-cy/a.NY, v0=1-(cy+1)/a.NY, m=(u1-u0)*(1-(narrow[i]||1))/2, pu=6/a.W, pv=6/a.H;
        out.push([u0+m+pu,v0+pv,u1-m-pu,v1-pv]); } return out; }
    VEG.leaf=set(ATL.leaves,0.86,0.05); VEG.flower=set(ATL.flowers,0.74,0.14); VEG.leaf.mat.envMapIntensity=0.3;
    LUV=rects(ATL.leaves,{3:0.5,5:0.2,6:0.46}); FUV=rects(ATL.flowers,{6:0.4});
  })();
  var LEAF={A:0,B:1,OLIVE:2,IVY:3,PALM:4,BLADE:5,FERN:6,BOX:7}, FLO={W:0,P:1,L:2,DAISY:3,ROSE:4,BOUG:5,SPIKE:6,JAS:7};

  // ---- sky, image-based lighting and sun with soft shadows ----
  var skyTex=(function(){ var c=document.createElement('canvas'); c.width=16; c.height=512; var x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,512);
    g.addColorStop(0,'#3d74bd'); g.addColorStop(0.3,'#86b0dc'); g.addColorStop(0.47,'#d9e4ea'); g.addColorStop(0.5,'#efe7da'); g.addColorStop(0.515,'#e6dccb'); g.addColorStop(1,'#cbb99c'); x.fillStyle=g; x.fillRect(0,0,16,512);
    var t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t; })();
  var sky=new THREE.Mesh(new THREE.SphereGeometry(1200,32,24),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,toneMapped:false})); scene.add(sky);
  (function(){ var s=new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide})));
    var glow=new THREE.Mesh(new THREE.SphereGeometry(6,16,12),new THREE.MeshBasicMaterial({color:0xfff2d0})); glow.position.set(20,30,25); s.add(glow);
    var p=new THREE.PMREMGenerator(renderer); scene.environment=p.fromScene(s,0.03).texture; p.dispose(); })();
  var hemi=new THREE.HemisphereLight(0xdfeaff,0x8a7f6c,0.22); scene.add(hemi);
  var sun=new THREE.DirectionalLight(0xffedd0,1.35); sun.position.set(58,60,76); sun.target.position.set(0,10,-3); scene.add(sun); scene.add(sun.target);
  sun.castShadow=true; var big=!MOBILE; sun.shadow.mapSize.set(big?2048:1024,big?2048:1024);
  sun.shadow.camera.left=-60; sun.shadow.camera.right=60; sun.shadow.camera.top=95; sun.shadow.camera.bottom=-45; sun.shadow.camera.near=5; sun.shadow.camera.far=320;
  sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.06; sun.shadow.radius=2.5;
  var ground=new THREE.Group(); scene.add(ground);

  // ---- day and night: at night the sky turns deep blue, the sun becomes a faint moon, the LED lines, windows and wall lights glow
  // and wash the street façade in warm light, a few warm lamps light the forecourt and the roof ----
  scene.fog=new THREE.Fog(0xe6dfd2,150,560);
  var skyDay=skyTex, envDay=scene.environment;
  var skyNight=(function(){ var c=document.createElement('canvas'); c.width=16; c.height=512; var x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,512);
    g.addColorStop(0,'#050b1e'); g.addColorStop(0.3,'#0f1f44'); g.addColorStop(0.48,'#27406e'); g.addColorStop(0.5,'#3a4a6a'); g.addColorStop(0.515,'#1c1814'); g.addColorStop(1,'#0e0c0a');
    x.fillStyle=g; x.fillRect(0,0,16,512);
    var t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t; })();
  var envNight=(function(){ var s2=new THREE.Scene(); s2.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.MeshBasicMaterial({map:skyNight,side:THREE.BackSide})));
    var glow=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),new THREE.MeshBasicMaterial({color:0x8fa4d6})); glow.position.set(-20,30,10); s2.add(glow);
    var p=new THREE.PMREMGenerator(renderer), t=p.fromScene(s2,0.03).texture; p.dispose(); return t; })();
  var lamps=[]; [[-12,4.2,17.5,1.7,26],[0,3.6,17,1.9,24],[12,4.2,17.5,1.7,26],[-14,22.5,-2,1.3,22],[8,22.5,-6,1.1,22]].forEach(function(q){
    var l=new THREE.PointLight(0xffb066,q[3],q[4],2); l.position.set(q[0],q[1],q[2]); l.visible=false; scene.add(l); lamps.push(l); });
  var LIGHT='day', WARM=[];
  function setLight(m){ if(!WARM.length) WARM=[[M.sand,0x6a3d18,0.6],[M.corn,0x4a2c12,0.42],[M.stucco,0x5a3418,0.22]]; var n=(m==='night'); LIGHT=n?'night':'day';
    sky.material.map=n?skyNight:skyDay; sky.material.needsUpdate=true; scene.environment=n?envNight:envDay;
    hemi.color.setHex(n?0x2c3b66:0xdfeaff); hemi.groundColor.setHex(n?0x1a130d:0x8a7f6c); hemi.intensity=n?0.45:0.22;
    sun.color.setHex(n?0x9fb3ff:0xffedd0); sun.intensity=n?0.2:1.35; renderer.toneMappingExposure=n?0.92:0.74;
    scene.fog.color.setHex(n?0x0e1730:0xe6dfd2);
    M.led.emissiveIntensity=n?9:2.2; M.room.emissiveIntensity=n?2.4:0.55; if(M.glassW) M.glassW.opacity=n?0.28:0.62; M.water.emissiveIntensity=n?2.0:0.6;
    WARM.forEach(function(w){ w[0].emissive.setHex(n?w[1]:0x000000).convertSRGBToLinear(); w[0].emissiveIntensity=n?w[2]:1; });
    M.ctx.forEach(function(c){ c.emissiveIntensity=n?1.1:0; });
    lamps.forEach(function(l){ l.visible=n; }); NIGHTON.forEach(function(o){ o.visible=n; }); dirty=true; }

  // ---- batching: many small solids merged into one mesh per material; plants ride on cut-out cards ----
  var UNIT={ box:new THREE.BoxGeometry(1,1,1).toNonIndexed(), sph:new THREE.IcosahedronGeometry(1,1), cyl:new THREE.CylinderGeometry(1,1,1,14).toNonIndexed(), cone:new THREE.ConeGeometry(1,1,18).toNonIndexed() };
  if(UNIT.sph.index) UNIT.sph=UNIT.sph.toNonIndexed();
  var _m=new THREE.Matrix4(), _q=new THREE.Quaternion(), _e=new THREE.Euler(), _v=new THREE.Vector3(), _n=new THREE.Vector3(), _p=new THREE.Vector3(), _s=new THREE.Vector3();
  var QI=[0,1,2,0,2,3,0,2,1,0,3,2];
  function Batch(){ this.b=new Map(); this.k={leaf:{p:[],n:[],u:[],c:[]},flower:{p:[],n:[],u:[],c:[]}}; }
  // ry is a turn about the vertical axis, or a full quaternion
  Batch.prototype.add=function(kind,mat,x,y,z,sx,sy,sz,ry){
    if(ry&&ry.isQuaternion) _q.copy(ry); else { _e.set(0,ry||0,0,'XYZ'); _q.setFromEuler(_e); }
    _m.compose(_p.set(x,y,z),_q,_s.set(sx,sy,sz));
    var g=UNIT[kind], sp=g.attributes.position, sn=g.attributes.normal, o=this.b.get(mat); if(!o){ o={p:[],n:[]}; this.b.set(mat,o); }
    for(var i=0;i<sp.count;i++){ _v.fromBufferAttribute(sp,i).applyMatrix4(_m); o.p.push(_v.x,_v.y,_v.z);
      _n.set(sn.getX(i)/sx,sn.getY(i)/sy,sn.getZ(i)/sz).normalize().applyQuaternion(_q); o.n.push(_n.x,_n.y,_n.z); }
  };
  Batch.prototype.box=function(mat,x,y,z,sx,sy,sz,ry){ this.add('box',mat,x,y,z,sx,sy,sz,ry); };
  // a ready-made geometry, already placed in the level's frame
  Batch.prototype.geo=function(mat,g){ if(g.index) g=g.toNonIndexed(); g.computeVertexNormals(); var sp=g.attributes.position, sn=g.attributes.normal, o=this.b.get(mat); if(!o){ o={p:[],n:[]}; this.b.set(mat,o); }
    for(var i=0;i<sp.count;i++){ o.p.push(sp.getX(i),sp.getY(i),sp.getZ(i)); o.n.push(sn.getX(i),sn.getY(i),sn.getZ(i)); } };
  // one textured quad, emitted with both windings so it shades the same from either side
  Batch.prototype.quad=function(kind,P,N,uv,C){ var k=this.k[kind], U=[uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]], per=(C.length===4);
    for(var i=0;i<12;i++){ var j=QI[i], p=P[j], nn=N[j], c=per?C[j]:C; k.p.push(p[0],p[1],p[2]); k.n.push(nn[0],nn[1],nn[2]); k.u.push(U[j*2],U[j*2+1]); k.c.push(c[0],c[1],c[2]); } };
  // flat card: q turns the local frame (x right, y up, z facing); anchor -1 / 0 / +1 puts the pivot at the bottom / centre / top.
  // nc, when given, is the plant's centre: normals then fan out from it, which lights the foliage as one soft volume
  Batch.prototype.card=function(kind,uv,x,y,z,q,w,h,anchor,tint,nc){
    if(kind==='leaf'&&nc&&VD<1){ var a_=Math.floor(_vc*VD), b_=Math.floor((_vc+1)*VD); _vc++; if(a_===b_) return; var s_=1+(1-VD)*0.45; w*=s_; h*=s_; }
    var hw=w/2, y0=(anchor<0)?0:(anchor>0?-h:-h/2), L=[[-hw,y0],[hw,y0],[hw,y0+h],[-hw,y0+h]], P=[], N=[], i;
    _n.set(0,0,1).applyQuaternion(q);
    for(i=0;i<4;i++){ _v.set(L[i][0],L[i][1],0).applyQuaternion(q); P.push([x+_v.x,y+_v.y,z+_v.z]);
      if(nc){ _p.set(x+_v.x-nc[0],y+_v.y-nc[1],z+_v.z-nc[2]).normalize(); N.push([_p.x,_p.y+0.3,_p.z]); } else N.push([_n.x,_n.y+0.3,_n.z]); }
    this.quad(kind,P,N,uv,tint);
  };
  // ribbon along a spine, for arching fronds and strap leaves
  Batch.prototype.strip=function(kind,uv,pts,side,w,tint,nrm){ var n=pts.length-1, hw=w/2;
    for(var i=0;i<n;i++){ var a=pts[i], b=pts[i+1], ra=side(i), rb=side(i+1), na=nrm(i), nb=nrm(i+1), v0=uv[1]+(uv[3]-uv[1])*i/n, v1=uv[1]+(uv[3]-uv[1])*(i+1)/n;
      this.quad(kind,[[a[0]-ra[0]*hw,a[1]-ra[1]*hw,a[2]-ra[2]*hw],[a[0]+ra[0]*hw,a[1]+ra[1]*hw,a[2]+ra[2]*hw],[b[0]+rb[0]*hw,b[1]+rb[1]*hw,b[2]+rb[2]*hw],[b[0]-rb[0]*hw,b[1]-rb[1]*hw,b[2]-rb[2]*hw]],[na,na,nb,nb],[uv[0],v0,uv[2],v1],tint); } };
  Batch.prototype.into=function(group){
    this.b.forEach(function(o,mat){ var g=new THREE.BufferGeometry(), P=o.p, n=P.length/3, uv=new Float32Array(n*2), i, j;
      for(i=0;i<n;i+=3){ var a=i*3, ux=P[a+3]-P[a], uy=P[a+4]-P[a+1], uz=P[a+5]-P[a+2], vx=P[a+6]-P[a], vy=P[a+7]-P[a+1], vz=P[a+8]-P[a+2];   // texture coordinates in metres, projected along each face's main axis
        var nx=Math.abs(uy*vz-uz*vy), ny=Math.abs(uz*vx-ux*vz), nz=Math.abs(ux*vy-uy*vx);
        for(j=0;j<3;j++){ var q=(i+j)*3, t=(i+j)*2; if(ny>=nx&&ny>=nz){ uv[t]=P[q]; uv[t+1]=P[q+2]; } else if(nx>=nz){ uv[t]=P[q+2]; uv[t+1]=P[q+1]; } else { uv[t]=P[q]; uv[t+1]=P[q+1]; } } }
      g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      var mesh=new THREE.Mesh(g,mat); if(mat.transparent) mesh.renderOrder=2; else mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh); });
    var K=this.k; ['leaf','flower'].forEach(function(kd){ var k=K[kd]; if(!k.p.length) return; var g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(k.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(k.n,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(k.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(k.c,3));
      var mesh=new THREE.Mesh(g,VEG[kd].mat); mesh.customDepthMaterial=VEG[kd].depth; mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh); });
    (this.extra||[]).forEach(function(m){ group.add(m); });
    return group;
  };

  function inside(p,poly){ var c=false; for(var i=0,j=poly.length-1;i<poly.length;j=i++){ var a=poly[i],b=poly[j];
    if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
  function rnd(seed){ var s=seed; return function(){ s=(s*16807)%2147483647; return (s%10000)/10000; }; }

  // glass guard rail along a segment
  function rail(B,a,b,y0){ var dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz); if(len<0.25) return; var th=Math.atan2(-dz,dx),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    B.box(M.rail,mx,y0+0.55,mz,len,1.1,0.03,th); B.box(M.metal,mx,y0+1.12,mz,len,0.05,0.07,th); }

  // side and rear walls, after the rear façade render (19/11/2026): a smooth warm sand render, built as a thick skin cut round every
  // opening so the windows sit deep in plain reveals; French windows with a glass guard and lit rooms behind; French doors onto the
  // 1st-floor terraces (the ground floor is blind at the back); on each short wall either side of the rear wing, a stack of loggias with a warm ceiling, a plant and a glass guard.
  // No cornice, band or slats. The stepped terraces (terraceEdges) and the 1st-floor terraces (rearGardens) complete the rear.
  // idx is the level's place in the stack: 2-4 first to third floor, 5-6 the stepped-back floors.
  var SKIN=0.36, LOGX=[-17.8,15.85], LOGW=1.9, LOGD=1.15;
  function cutWall(B,P,th,t0,t1,y0,y1,ops){ var x=t0, k, o, q;                     // the skin from t0 to t1, cut round each opening [s,w,yb,yt]
    ops=ops.slice().sort(function(p,s){ return p[0]-s[0]; });
    for(k=0;k<ops.length;k++){ o=ops[k]; var oa=o[0]-o[1]/2, ob=o[0]+o[1]/2;
      if(oa-x>0.01){ q=P((x+oa)/2,SKIN/2); B.box(M.stucco,q[0],(y0+y1)/2,q[1],oa-x,y1-y0,SKIN,th); }
      q=P(o[0],SKIN/2); if(y1-o[3]>0.01) B.box(M.stucco,q[0],(o[3]+y1)/2,q[1],o[1],y1-o[3],SKIN,th);
      if(o[2]-y0>0.01) B.box(M.stucco,q[0],(y0+o[2])/2,q[1],o[1],o[2]-y0,SKIN,th);
      x=ob; }
    if(t1-x>0.01){ q=P((x+t1)/2,SKIN/2); B.box(M.stucco,q[0],(y0+y1)/2,q[1],t1-x,y1-y0,SKIN,th); } }
  function glazing(B,P,th,s,w,yb,yt,guard){ var h=yt-yb, yc=(yb+yt)/2, q, j;            // window or door set back in its reveal
    q=P(s,0.1); B.box(M.room,q[0],yc,q[1],w,h,0.03,th);
    q=P(s,0.17); B.box(M.glassW,q[0],yc,q[1],w-0.04,h-0.04,0.03,th);
    q=P(s,0.18); B.box(M.frame,q[0],yt-0.03,q[1],w,0.06,0.07,th); B.box(M.frame,q[0],yb+0.03,q[1],w,0.06,0.07,th);
    q=P(s-w/2+0.03,0.18); B.box(M.frame,q[0],yc,q[1],0.06,h,0.07,th); q=P(s+w/2-0.03,0.18); B.box(M.frame,q[0],yc,q[1],0.06,h,0.07,th);
    var nm=Math.max(2,Math.round(w/0.85)); for(j=1;j<nm;j++){ q=P(s-w/2+j*w/nm,0.18); B.box(M.frame,q[0],yc,q[1],0.05,h,0.06,th); }
    var cw=Math.min(0.42,w*0.2); q=P(s-w/2+cw/2+0.07,0.135); B.box(M.curtain,q[0],yc,q[1],cw,h-0.12,0.02,th); q=P(s+w/2-cw/2-0.07,0.135); B.box(M.curtain,q[0],yc,q[1],cw,h-0.12,0.02,th);
    if(guard){ q=P(s,0.31); B.box(M.guardW,q[0],yb+0.5,q[1],w,0.94,0.02,th); B.box(M.frame,q[0],yb+0.97,q[1],w,0.035,0.045,th); } }
  function loggia(B,P,th,s,top,r){ var d1=SKIN+LOGD, dm=SKIN+LOGD/2, q;                 // open box on the wall: two side walls, floor, ceiling
    [-1,1].forEach(function(sg){ q=P(s+sg*(LOGW/2+0.1),dm); B.box(M.stucco,q[0],(top-SLAB)/2,q[1],0.2,top+SLAB,LOGD,th); });
    q=P(s,dm); B.box(M.stucco,q[0],-SLAB/2,q[1],LOGW+0.4,SLAB,LOGD,th); B.box(M.stucco,q[0],top-0.1,q[1],LOGW+0.4,0.2,LOGD,th);
    B.box(M.room,q[0],top-0.205,q[1],LOGW-0.08,0.01,LOGD-0.06,th);                       // warm ceiling and its light
    B.add('cyl',M.led,q[0],top-0.215,q[1],0.08,0.012,0.08,0);
    q=P(s+LOGW/2-0.42,d1-0.42); potPlant(B,q[0],0,q[1],(r()<0.5)?'bush':'agave',r);
    rail(B,P(s-LOGW/2,d1-0.05),P(s+LOGW/2,d1-0.05),0); }
  function skinWalls(B,poly,H,kind,idx){
    var r=rnd(31+idx*7), top=H-SLAB, up=(kind==='up'), N=poly.length, zLim=(up?FRONT.up:FRONT.low)-0.02, i, k;
    var skip=poly.map(function(a,i){ var b=poly[(i+1)%N], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz); if(len<0.05) return true;
      var nx=dz/len, nz=-dx/len, mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2; if(inside([mx+nx*0.3,mz+nz*0.3],poly)) nz=-nz;
      return nz>0.7 && mz>(up?FRONT.up:FRONT.low)-0.5; });                               // the street front itself is built separately
    for(i=0;i<N;i++){
      if(skip[i]) continue;
      var a=poly[i],b=poly[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      var ux=dx/len,uz=dz/len,nx=dz/len,nz=-dx/len,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if(inside([mx+nx*0.3,mz+nz*0.3],poly)){ nx=-nx; nz=-nz; }
      var th=Math.atan2(-dz,dx), rear=(nz<-0.7);
      var P=(function(a,ux,uz,nx,nz){ return function(t,d){ return [a[0]+ux*t+nx*d, a[1]+uz*t+nz*d]; }; })(a,ux,uz,nx,nz);
      var t0=-(skip[(i+N-1)%N]?0.05:SKIN), t1=len+(skip[(i+1)%N]?0.05:SKIN);            // run on past the corners so they close,
      if(uz>0.5) t1=Math.min(t1,(zLim-a[1])/uz); else if(uz<-0.5) t0=Math.max(t0,(zLim-a[1])/uz);   // but stop behind the street front
      if(t1-t0<0.05) continue;
      var ops=[], free=[[Math.max(0.35,t0+0.35),Math.min(len-0.35,t1-0.35)]];
      if(Math.abs(nx)>0.7&&mz>-10.8) free=[];
      if(!up&&rear) free=[];                                                              // rez-de-chaussée : mur plein à l'arrière                                            // the side walls of the main block are party walls: no window
      if(up&&rear&&Math.abs(uz)<0.1&&Math.abs(mz+10.45)<0.35){                             // loggia stacks on the two short walls
        LOGX.forEach(function(X){ var s=(X-a[0])/ux; if(s>LOGW/2+0.2&&s<len-LOGW/2-0.2){
          ops.push([s,1.0,0,2.3,'door']); loggia(B,P,th,s,top,r);
          free=free.reduce(function(acc,f){ var lo=s-LOGW/2-0.45, hi=s+LOGW/2+0.45; if(hi<=f[0]||lo>=f[1]) acc.push(f); else { if(lo>f[0]) acc.push([f[0],lo]); if(hi<f[1]) acc.push([hi,f[1]]); } return acc; },[]); } }); }
      free.forEach(function(f){ var L=f[1]-f[0], n, w;
        if(up){ if(L<1.5) return; n=Math.max(1,Math.round(L/3.0)); w=Math.min(1.5,L/n-1.0); if(w<0.8){ n=Math.max(1,n-1); w=Math.min(1.5,L/n-1.0); } if(w<0.75) return;
          for(k=0;k<n;k++) ops.push([f[0]+(k+0.5)*L/n,w,0,2.35,((idx>=5||idx===2)&&mz<-10.9)?'door':'french']); }
        else { if(L<1.6) return; n=Math.max(1,Math.round(L/3.6)); w=Math.min(2.6,L/n-1.0); if(w<0.9) return;
          for(k=0;k<n;k++) ops.push([f[0]+(k+0.5)*L/n,w,0,top-0.75,'door']); } });
      cutWall(B,P,th,t0,t1,-SLAB,top,ops);
      ops.forEach(function(o){ glazing(B,P,th,o[0],o[1],o[2],o[3],o[4]==='french'); });
    }
  }

  // street façade, after the night render of the new façade (19/11/2026): a slim curved blade between each of the five bays, from the
  // first floor to above the roof; balconies whose edge curves in between the blades and rounds off at the two ends; a warm LED line under
  // every balcony edge and down every blade; glass guards; in each middle bay two French windows either side of a floor-to-ceiling
  // wood-slat panel (one window and a slat panel against the blade in the end bays); potted plants and lights in the soffits.
  // Ground floor: tall glazing with lit rooms between plain piers, wall lights between the openings, the entrance in a dark recess.
  var BALC=1.45;
  function scallop(i,t){ if(i===0||i===4){ var u=(i===0)?t:(1-t), R=0.32; return u>=R?BALC:BALC*Math.sqrt(Math.max(0,1-Math.pow((R-u)/R,2))); }
    var e=2*t-1; return 0.95+(BALC+0.05-0.95)*e*e; }
  function curvedSlab(B,mat,pts,zb,y0,th){ var sh=new THREE.Shape(); sh.moveTo(pts[0][0],-zb); sh.lineTo(pts[pts.length-1][0],-zb);
    for(var k=pts.length-1;k>=0;k--) sh.lineTo(pts[k][0],-pts[k][1]); sh.closePath();
    var g=new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false,curveSegments:1}); g.rotateX(-Math.PI/2); g.translate(0,y0,0); B.geo(mat,g); }
  function edgeOf(B,pts,y,guard){ for(var k=0;k<pts.length-1;k++){ var a=pts[k], b=pts[k+1], dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz); if(L<0.01) continue;
      var th=Math.atan2(-dz,dx), nx=dz/L, nz=-dx/L; if(nz<0){ nx=-nx; nz=-nz; }
      B.box(M.led,(a[0]+b[0])/2+nx*0.015,y,(a[1]+b[1])/2+nz*0.015,L+0.012,0.08,0.03,th);
      if(guard) rail(B,[a[0]-nx*0.07,a[1]-nz*0.07],[b[0]-nx*0.07,b[1]-nz*0.07],0); } }
  // the residence's logo over the entrance: img/le-quai-57-clair.svg (gold medallion, cream lettering) drawn on a canvas,
  // shown as is, day and night, like a backlit sign
  var LOGO=null, LOGOQ=[], NIGHTON=[];
  (function(){ var im=new Image(); im.onload=function(){ LOGO=im; LOGOQ.forEach(function(f){ f(); }); LOGOQ=[]; }; im.src=opts.logo||'img/le-quai-57-clair.svg'; })();
  function logoSign(x,y,z,w){ var c=document.createElement('canvas'); c.width=2048; c.height=655; var g=c.getContext('2d');
    var t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=8;
    var draw=function(){ g.clearRect(0,0,c.width,c.height); g.drawImage(LOGO,0,0,c.width,c.height); t.needsUpdate=true; dirty=true; };
    if(LOGO) draw(); else LOGOQ.push(draw);
    var h=w*c.height/c.width, grp=new THREE.Group();
    var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false,fog:false}));
    m.renderOrder=4; grp.add(m);
    var gc=document.createElement('canvas'); gc.width=256; gc.height=128; var gg=gc.getContext('2d'), rg=gg.createRadialGradient(128,64,0,128,64,128);
    rg.addColorStop(0,'rgba(255,196,120,0.55)'); rg.addColorStop(0.55,'rgba(255,170,90,0.22)'); rg.addColorStop(1,'rgba(255,160,80,0)');
    gg.setTransform(1,0,0,0.5,0,32); gg.fillStyle=rg; gg.fillRect(0,0,256,256);
    var gt=new THREE.CanvasTexture(gc); gt.encoding=THREE.sRGBEncoding;
    var halo=new THREE.Mesh(new THREE.PlaneGeometry(w*1.18,h*1.35),new THREE.MeshBasicMaterial({map:gt,transparent:true,blending:THREE.AdditiveBlending,toneMapped:false,depthWrite:false,fog:false}));
    halo.position.z=-0.006; halo.renderOrder=3; halo.visible=(LIGHT==='night'); NIGHTON.push(halo); grp.add(halo);
    grp.position.set(x,y,z); return grp; }
  function frontFacade(B,H,kind,seed,Lv,top){
    var up=(kind==='up'), zs=FRONT.up, zg=zs+0.12, zp=zg+BALC, zl=FRONT.low, x0=FRONT.x0, x1=FRONT.x1, W=x1-x0, fin=0.4, bay=(W-4*fin)/5, yc=H/2-SLAB, r=rnd(seed), i, k;
    var bx=function(i){ return x0+i*(bay+fin); }, ht=H-SLAB;
    function wall(z,y0,y1,xa,xb,cuts,d){ var c=cuts.slice().sort(function(p,q){ return p[0]-q[0]; }), x=xa;
      c.forEach(function(q){ if(q[0]-x>0.02) B.box(M.sand,(x+q[0])/2,(y0+y1)/2,z,q[0]-x,y1-y0,d); x=Math.max(x,q[1]); });
      if(xb-x>0.02) B.box(M.sand,(x+xb)/2,(y0+y1)/2,z,xb-x,y1-y0,d); }
    function window_(c,w,h,z,lit){ B.box(M.room,c,h/2,z-0.1,w+0.06,h,0.04); B.box(M.glassT,c,h/2,z+0.04,w-0.04,h-0.04,0.04);
      var cw=Math.min(0.55,w*0.26); B.box(M.curtain,c-w/2+cw/2+0.06,h/2,z-0.04,cw,h-0.12,0.03); B.box(M.curtain,c+w/2-cw/2-0.06,h/2,z-0.04,cw,h-0.12,0.03);
      var nm=Math.max(1,Math.round(w/1.0)); for(var j=0;j<=nm;j++) B.box(M.frame,c-w/2+j*w/nm,h/2,z+0.04,0.07,h,0.08);
      B.box(M.frame,c,h,z+0.04,w+0.07,0.07,0.08); B.box(M.frame,c,0.03,z+0.04,w+0.07,0.06,0.08); }
    // main entrance, after the day render: a lit lobby behind glass doors set back between two rendered jambs, box lights on the jambs,
    // a dark band over the doors carrying a terracotta panel with the logo, a navy door mat and two tall white planters
    function entrance(c,w){ var zb=zl-1.4, zd=zl-0.65, hd=3.0, dep=zl+0.2-zb, k;
      B.box(M.room,c,ht/2,zb,w+0.1,ht,0.06);
      B.box(M.corn,c-w/2-0.03,ht/2,zb+dep/2,0.06,ht,dep); B.box(M.corn,c+w/2+0.03,ht/2,zb+dep/2,0.06,ht,dep); B.box(M.corn,c,ht-0.02,zb+dep/2,w,0.06,dep);
      B.box(M.trav,c,0.012,zb+dep/2,w,0.02,dep);
      for(k=0;k<5;k++) B.box(M.frame,c-w/2+0.04+k*(w-0.08)/4,hd/2,zd,0.07,hd,0.1);
      B.box(M.frame,c,hd,zd,w,0.09,0.1); B.box(M.frame,c,0.03,zd,w,0.06,0.1);
      B.box(M.glassT,c,hd/2,zd,w-0.08,hd-0.06,0.03); B.box(M.sand,c,(hd+ht)/2,zd,w,ht-hd,0.1);
      [-0.42,-0.14,0.14,0.42].forEach(function(dx){ B.box(M.metal,c+dx*w/1.65,1.2,zd+0.08,0.03,1.3,0.03); });   // long pull handles
      var fy0=2.95;
      B.box(M.sand,c-w/2-0.3,fy0/2,zl+0.11,0.6,fy0,0.5); B.box(M.sand,c+w/2+0.3,fy0/2,zl+0.11,0.6,fy0,0.5);          // rendered jambs
      var fw=w+2.6, fz=zl+0.36;                                                                            // dark band and logo panel
      B.box(M.signb,c,(fy0+ht)/2,zl+0.17,fw,ht-fy0,0.42); B.box(M.led,c,fy0-0.01,zl+0.33,fw-0.2,0.03,0.04);
      B.box(M.terraSign,c,(fy0+ht)/2,fz+0.02,2.0,0.5,0.04);
      B.extra=B.extra||[]; B.extra.push(logoSign(c,(fy0+ht)/2,fz+0.045,1.4));
      [-1,1].forEach(function(sg){ var jx=c+sg*(w/2+0.3);                                                            // box lights on the jambs
        B.box(M.frame,jx,2.5,zl+0.41,0.16,0.32,0.1); B.box(M.led,jx,2.5,zl+0.465,0.1,0.24,0.02); });
      B.box(M.mat,c,0.012,zl+1.0,2.5,0.02,1.1);
      [-1,1].forEach(function(sg){ var px=c+sg*(w/2+0.95);                                                           // tall white planters
        B.add('cyl',M.white,px,0.46,zl+0.95,0.52,0.92,0.52); B.add('cyl',M.soil,px,0.93,zl+0.95,0.48,0.02,0.48); bush(B,px,1.42,zl+0.95,0.56,r); }); }
    // a panel of wood slats standing on the wall, floor to ceiling, between x0 and x1
    function slatPanel(xa,xb,y0,y1,z){ var ww=xb-xa, ns=Math.max(4,Math.round(ww/0.11)), k;
      B.box(M.dark,(xa+xb)/2,(y0+y1)/2,z+0.01,ww,y1-y0,0.02);
      for(k=0;k<ns;k++) B.box(M.teak,xa+(k+0.5)*ww/ns,(y0+y1)/2,z+0.065,ww/ns*0.6,y1-y0,0.09); }
    if(up){
      for(i=0;i<4;i++){ var px=bx(i)+bay+fin/2, zf=zp+0.4, hh=H+(top?1.3:0), yy=hh/2-SLAB;                     // blades, lit along the front edge
        B.box(M.teak,px,yy,(zg-0.1+zf)/2,fin,hh,zf-zg+0.1); B.box(M.led,px,yy,zf+0.015,0.1,hh,0.03); }
      for(i=0;i<5;i++){
        var x=bx(i), cx=x+bay/2, gw=1.9, gh=2.5, wins, wood;
        if(i===0){ wood=[x+bay-1.15,x+bay]; wins=[cx-0.55]; } else if(i===4){ wood=[x,x+1.15]; wins=[cx+0.55]; } else { wood=[cx-0.6,cx+0.6]; wins=[cx-2.05,cx+2.05]; }
        wall(zg-0.05,0,ht,x,x+bay,wins.map(function(c){ return [c-gw/2,c+gw/2]; }).concat([wood]),0.1);
        wins.forEach(function(c){ B.box(M.sand,c,(gh+ht)/2,zg-0.05,gw,ht-gh,0.1); window_(c,gw,gh,zg,true); });
        var ww=wood[1]-wood[0], ns=Math.max(4,Math.round(ww/0.13));                                                     // wood slats, floor to ceiling
        B.box(M.dark,(wood[0]+wood[1])/2,ht/2,zg-0.07,ww,ht,0.05);
        for(k=0;k<ns;k++) B.box(M.teak,wood[0]+(k+0.5)*ww/ns,ht/2,zg+0.01,ww/ns*0.62,ht,0.09);
        var n=24, pts=[]; for(k=0;k<=n;k++){ var t=k/n; pts.push([x+t*bay,zg+scallop(i,t)]); }                          // the curved balcony
        curvedSlab(B,M.corn,pts,zg-0.06,-0.32,0.32); edgeOf(B,pts,-0.2,true);
        [0.27,0.73].forEach(function(f){ var lx=x+bay*f; B.add('cyl',M.led,lx,-0.33,zg+0.55,0.07,0.012,0.07); });       // soffit lights
        var pk=(i===0)?[[x+bay-1.45,'bush'],[cx-1.85,'fern']]:(i===4)?[[x+1.45,'bush'],[cx+1.85,'fern']]:[[cx-3.4,(i%2)?'bush':'agave'],[cx+3.4,(i%2)?'fern':'bush']];
        pk.forEach(function(q){ potPlant(B,q[0],0,zg+0.5,q[1],r); });
        if(top){ var tp=[]; for(k=0;k<=n;k++) tp.push(pts[k]); curvedSlab(B,M.corn,tp,zg-0.06,ht-0.07,0.37); edgeOf(B,tp,ht+0.12,false); }   // roof edge over the top balconies
      }
      B.box(M.cream,x0+0.13,yc,zg-0.06,0.26,H,0.2); B.box(M.cream,x1-0.13,yc,zg-0.06,0.26,H,0.2);
    } else {
      B.box(M.trim,(x0+x1)/2,-0.13,(zl+zp+0.3)/2,W+0.6,0.26,zp+0.3-zl);                                                // forecourt platform, one step up from the paving
      B.box(M.trim,(x0+x1)/2,-0.195,zp+0.5,W+1.0,0.13,0.4);
      if(Lv.front.x0<x0-0.05) B.box(M.cream,(Lv.front.x0+x0)/2,yc,zl+0.05,x0-Lv.front.x0+0.1,H,0.3);                    // the ground floor is a little wider than the floors above
      if(Lv.front.x1>x1+0.05) B.box(M.cream,(Lv.front.x1+x1)/2,yc,zl+0.05,Lv.front.x1-x1+0.1,H,0.3);
      var gh2=H-1.0, ops=[], lamps=[];
      for(i=0;i<5;i++){ var xg=bx(i), cg=xg+bay/2;
        if(i===2){ ops.push([cg-2.9,1.3,'glass',1]); ops.push([cg,3.3,'entry']); ops.push([cg+2.9,1.3,'glass',-1]); }
        else { ops.push([cg-1.8,2.0,'glass']); ops.push([cg+1.8,2.0,'glass']); } }
      wall(zl+0.05,0,ht,Lv.front.x0>x0?Lv.front.x0:x0,Lv.front.x1<x1?Lv.front.x1:x1,ops.map(function(o){ return [o[0]-o[1]/2,o[0]+o[1]/2]; }),0.3);
      ops.forEach(function(o,j){ var c=o[0], w=o[1];
        if(o[2]==='entry') entrance(c,w);
        else if(o[2]==='door'){ B.box(M.dark,c,ht/2,zl-0.02,w,ht,0.1); B.box(M.glass,c,1.3,zl+0.04,1.7,2.6,0.05); B.box(M.frame,c,1.3,zl+0.07,0.06,2.6,0.05);
          B.box(M.led,c,2.75,zl+0.06,1.9,0.04,0.02); }
        else { B.box(M.lintel,c,(gh2+ht)/2,zl+0.05,w,ht-gh2,0.3); window_(c,w,gh2,zl+0.1,true);
          if(o[3]!==-1) slatPanel(c-w/2-0.5,c-w/2,0,ht,zl+0.2); if(o[3]!==1) slatPanel(c+w/2,c+w/2+0.5,0,ht,zl+0.2); }
        if(j<ops.length-1&&o[2]!=='entry'&&ops[j+1][2]!=='entry'){ var lx=(c+w/2+ops[j+1][0]-ops[j+1][1]/2)/2; lamps.push(lx); } });
      lamps.push(x0+0.6); lamps.push(x1-0.6);
      lamps.forEach(function(lx){ B.box(M.frame,lx,2.35,zl+0.26,0.13,0.34,0.12); B.box(M.led,lx,2.62,zl+0.26,0.08,0.03,0.08); B.box(M.led,lx,2.08,zl+0.26,0.08,0.03,0.08);   // wall lights
        B.add('cyl',M.led,lx,-0.005,zl+0.55,0.07,0.015,0.07); });                                                          // ground uplights
    }
  }

  // ---- planting kit: every plant is a small bundle of leaf and flower cards ----
  var ZAX=new THREE.Vector3(0,0,1), _d=new THREE.Vector3(), _qa=new THREE.Quaternion(), _qb=new THREE.Quaternion(), _ea=new THREE.Euler();
  function tintG(r,b){ var f=b*(0.8+r()*0.4), w=0.9+r()*0.2; return [f*w,f,f*(2-w)*0.9]; }
  function faceOut(dx,dy,dz,roll){ _d.set(dx,dy,dz).normalize(); _qa.setFromUnitVectors(ZAX,_d); _ea.set(0,0,roll,'XYZ'); _qb.setFromEuler(_ea); return _qa.multiply(_qb); }
  // shrub: a dark heart wrapped in leaf cards that face outwards
  function bush(B,x,y,z,s,r,ca,cb){ var n=Math.round(10+s*24), i; ca=(ca==null)?LEAF.A:ca; cb=(cb==null)?LEAF.B:cb;
    B.add('sph',M.core,x,y-s*0.12,z,s*0.46,s*0.36,s*0.46);
    for(i=0;i<n;i++){ var th=r()*6.283, cp=Math.min(1,-0.3+r()*1.35), sp=Math.sqrt(1-cp*cp), dx=sp*Math.cos(th), dz=sp*Math.sin(th), d=s*(0.5+r()*0.45), sz=s*(1.2+r()*0.7), rl=r()*6.283, cell=(r()>0.42)?ca:cb;
      B.card('leaf',LUV[cell],x+dx*d,y+cp*d*0.85,z+dz*d,faceOut(dx,cp+0.15,dz,rl),sz,sz,0,tintG(r,0.6+0.4*(0.5+0.5*cp)),[x,y-s*0.4,z]); } }
  // round flower head: three crossed cards and a tilted cap, shaded as a ball
  function head(B,x,y,z,cell,rad,r){ var yaw=r()*3.14, t=0.95+r()*0.08, tint=[t,t,t], nc=[x,y-rad*0.5,z], i;
    for(i=0;i<3;i++){ _ea.set(0,yaw+i*1.047,0,'XYZ'); _qa.setFromEuler(_ea); B.card('flower',FUV[cell],x,y,z,_qa,rad*2.25,rad*2.25,0,tint,nc); }
    _ea.set(-1.1,yaw,0,'YXZ'); _qa.setFromEuler(_ea); B.card('flower',FUV[cell],x,y+rad*0.2,z,_qa,rad*2.1,rad*2.1,0,tint,nc); }
  // one open flower turned towards (dx,dy,dz)
  function bloom1(B,x,y,z,cell,size,r,dx,dy,dz){ var ax=dx+(r()-0.5)*0.7, ay=dy+(r()-0.5)*0.4, az=dz+(r()-0.5)*0.4, rl=r()*6.283; B.card('flower',FUV[cell],x,y,z,faceOut(ax,ay,az,rl),size,size,0,[1,1,1],null); }
  // trailing stems hanging over an edge, tips swinging slightly outwards
  function hang(B,x,y,z,len,r){ var n=2+((r()*2)|0), i;
    for(i=0;i<n;i++){ var L=len*(0.7+r()*0.45), tilt=-(0.04+r()*0.16), yaw=(r()-0.5)*1.3+(i===1?1.2:0); _ea.set(tilt,yaw,0,'YXZ'); _qa.setFromEuler(_ea);
      var u=LUV[LEAF.IVY]; if(r()<0.5) u=[u[2],u[1],u[0],u[3]];
      B.card('leaf',u,x+(r()-0.5)*0.14,y,z+(r()-0.5)*0.05,_qa,L*0.5,L,1,tintG(r,0.95),[x,y-len,z-1.2]); } }
  // trailing stems spilling over an edge that faces (ox,oz), tips swinging slightly outwards
  function vines(B,x,y,z,len,ox,oz,r){ var n=2+((r()*2)|0), base=Math.atan2(ox,oz), i;
    for(i=0;i<n;i++){ var L=len*(0.65+r()*0.5), tilt=-(0.03+r()*0.12), yaw=base+(r()-0.5)*0.8; _ea.set(tilt,yaw,0,'YXZ'); _qa.setFromEuler(_ea);
      var u=LUV[LEAF.IVY]; if(r()<0.5) u=[u[2],u[1],u[0],u[3]];
      B.card('leaf',u,x+(r()-0.5)*0.18,y,z+(r()-0.5)*0.06,_qa,L*0.5,L,1,tintG(r,0.95),[x-ox*1.2,y-len,z-oz*1.2]); } }
  // ribbon that leaves (x,y,z) at azimuth az and elevation e0, then bends over under its own weight; vee folds it into two wings
  function arch(B,cell,x,y,z,az,e0,len,width,droop,segs,tint,vee){ var ca=Math.cos(az), sa=Math.sin(az), seg=len/segs, pts=[[x,y,z]], es=[e0], e=e0, i;
    for(i=0;i<segs;i++){ var p=pts[i]; pts.push([p[0]+Math.cos(e)*ca*seg,p[1]+Math.sin(e)*seg,p[2]+Math.cos(e)*sa*seg]); e-=droop/segs*(0.5+i/segs); es.push(e); }
    var up=function(i){ var q=es[i]; return [-Math.sin(q)*ca,Math.cos(q),-Math.sin(q)*sa]; }, nrm=function(i){ var u=up(i); return [u[0]*0.7,u[1]*0.7+0.5,u[2]*0.7]; };
    if(!vee){ B.strip('leaf',LUV[cell],pts,function(){ return [-sa,0,ca]; },width,tint,nrm); return; }
    [1,-1].forEach(function(sg){ var cv=Math.cos(vee), sv=Math.sin(vee)*sg; B.strip('leaf',LUV[cell],pts,function(i){ var u=up(i); return [-sa*cv+u[0]*sv,u[1]*sv,ca*cv+u[2]*sv]; },width,tint,nrm); }); }
  function fern(B,x,y,z,s,r){ var n=13+((r()*5)|0), i;
    for(i=0;i<n;i++){ var az=i/n*6.283+r()*0.6, e0=0.45+r()*0.9, L=s*(0.95+r()*0.5), dr=1.5+r()*0.9; arch(B,LEAF.FERN,x,y,z,az,e0,L,s*0.46,dr,5,tintG(r,0.95),0.45); } }
  function tuft(B,x,y,z,s,r){ var n=16+((r()*6)|0), i;
    for(i=0;i<n;i++){ var az=i/n*6.283+r()*0.7, e0=0.65+r()*0.85, L=s*(0.85+r()*0.5), dr=1.1+r()*1.1; arch(B,LEAF.BLADE,x,y,z,az,e0,L,s*0.16,dr,5,tintG(r,1.0),0.8); } }
  // planted trough: shrubs, ferns and strap-leaf tufts, flower heads in groups, small flowers, and trailing stems where it overhangs
  function hedge(B,xa,xb,y,z,r,hangs,box){ var x, v, k;
    for(x=xa+0.2;x<xb-0.1;x+=0.36+r()*0.16) bush(B,x,y+r()*0.1,z+(r()-0.5)*0.1,0.26+r()*0.13,r,box?LEAF.BOX:LEAF.A,box?LEAF.BOX:LEAF.B);
    for(x=xa+0.6+r()*0.8;x<xb-0.4;x+=1.5+r()*1.2){ if(r()<0.6) fern(B,x,y+0.1,z+0.08,0.42+r()*0.14,r); else tuft(B,x,y+0.05,z,0.5+r()*0.2,r); }
    for(x=xa+0.4+r()*0.5;x<xb-0.3;x+=0.9+r()*0.8){ v=r(); var cell=(v<0.6)?FLO.W:(v<0.8?FLO.P:FLO.L), m=1+((r()*3)|0);
      for(k=0;k<m;k++) head(B,x+k*0.26+(r()-0.5)*0.08,y+0.22+r()*0.2,z+0.14+r()*0.12,cell,0.13+r()*0.06,r); }
    for(x=xa+0.3+r()*0.6;x<xb-0.2;x+=0.8+r()*0.9){ v=r();
      if(v<0.5){ var jy=y+0.12+r()*0.2, jz=z+0.3+r()*0.05, jx=(r()-0.5)*0.6, jr=r()*6.283; B.card('flower',FUV[FLO.JAS],x,jy,jz,faceOut(jx,0.5,1,jr),0.42,0.42,0,[1,1,1],null); }
      else if(v<0.75){ for(k=0;k<4;k++){ _ea.set(-0.12,(r()-0.5)*1.2,(r()-0.5)*0.3,'YXZ'); _qa.setFromEuler(_ea); B.card('flower',FUV[FLO.SPIKE],x+(k-1.5)*0.09,y+0.05,z+0.2+r()*0.08,_qa,0.17,0.42+r()*0.1,-1,[1,1,1],null); } }
      else for(k=0;k<3;k++) bloom1(B,x+(k-1)*0.17+(r()-0.5)*0.06,y+0.26+r()*0.16,z+0.24+r()*0.06,FLO.DAISY,0.15+r()*0.05,r,0,0.5,1); }
    if(hangs) for(x=xa+0.25+r()*0.4;x<xb-0.15;x+=0.5+r()*0.6) hang(B,x,y-0.02,z+0.25,0.55+r()*0.7,r);
  }
  function tree(B,x,y,z,kind,r){ var i, a;
    if(kind==='palm'){ var H=3.0+r()*1.3, sg=7;
      for(i=0;i<sg;i++){ var rr=0.21-0.07*i/sg; B.add('cyl',M.trunk,x+Math.sin(i*0.8)*0.035,y+H*(i+0.5)/sg,z+Math.cos(i*0.6)*0.03,rr,H/sg+0.03,rr,i*0.9); }
      B.add('sph',M.trunk,x,y+H,z,0.27,0.34,0.27);
      for(i=0;i<20;i++){ var young=i<7, az=i*2.39996+r()*0.3, e0=(young?0.85:0.2)+r()*0.45, L=2.2+r()*0.8, dr=(young?1.5:2.0)+r()*0.5; arch(B,LEAF.PALM,x,y+H+0.12,z,az,e0,L,1.25,dr,7,tintG(r,young?1.0:0.85),0.5); } }
    else { var Ht=1.4+r()*0.5; B.add('cyl',M.trunk,x,y+Ht/2,z,0.16,Ht,0.14,r()*3);
      for(i=0;i<3;i++){ a=i*2.094+r()*0.9; var lean=0.5+r()*0.3, Lb=0.9+r()*0.4, bx=Math.sin(lean)*Math.cos(a), bz=-Math.sin(lean)*Math.sin(a), by=Math.cos(lean);
        _ea.set(0,a,-lean,'YXZ'); _qa.setFromEuler(_ea); B.add('cyl',M.trunk,x+bx*Lb/2,y+Ht-0.1+by*Lb/2,z+bz*Lb/2,0.075,Lb,0.075,_qa); }
      var cy=y+Ht+0.95, n=190+((r()*50)|0);
      for(i=0;i<3;i++) B.add('sph',M.core2,x+(r()-0.5)*0.7,cy+(r()-0.5)*0.4,z+(r()-0.5)*0.7,0.5,0.42,0.5);
      for(i=0;i<n;i++){ var th=r()*6.283, cp=Math.max(-1,Math.min(1,-0.55+r()*1.55)), sp=Math.sqrt(1-cp*cp), dx=sp*Math.cos(th), dz=sp*Math.sin(th), d=0.55+r()*0.95, sz=0.75+r()*0.5, rl=r()*6.283;
        B.card('leaf',LUV[LEAF.OLIVE],x+dx*d*1.15,cy+cp*d*0.85,z+dz*d*1.15,faceOut(dx,cp+0.1,dz,rl),sz,sz,0,tintG(r,0.78+0.34*(0.5+0.5*cp)),[x,cy-0.6,z]); } }
  }

  var loader=new THREE.TextureLoader(), maxAniso=renderer.capabilities.getMaxAnisotropy();
  function tex(url){ var t=loader.load(url,function(){dirty=true;}); t.encoding=THREE.sRGBEncoding; t.anisotropy=maxAniso; return t; }
  var levels=[], gap=0, solo=null, dirty=true, yTop=0, yBot=0, META=null, fitK=1;
  function pathOf(pts,s){ pts.forEach(function(p,i){ if(i) s.lineTo(p[0],-p[1]); else s.moveTo(p[0],-p[1]); }); return s; }
  function shapeOf(q){ var s=pathOf(q.o||q,new THREE.Shape()); (q.h||[]).forEach(function(h){ s.holes.push(pathOf(h,new THREE.Path())); }); return s; }
  function slabOf(Lv,thick,q){
    var sg=new THREE.ExtrudeGeometry(shapeOf(q||Lv.foot),{depth:thick,bevelEnabled:false}), pos=sg.attributes.position, uv=sg.attributes.uv, t=Lv.tex;
    for(var k=0;k<pos.count;k++){ uv.setXY(k,(pos.getX(k)-t[0])/(t[2]-t[0]),1-((-pos.getY(k))-t[1])/(t[3]-t[1])); }
    var slab=new THREE.Mesh(sg,[new THREE.MeshBasicMaterial({map:tex(Lv.texFile)}),M.edge]); slab.rotation.x=-Math.PI/2; slab.position.y=-thick; slab.castShadow=true; return slab;
  }

  // plants in terracotta pots: agave, bush in flower, fern, cactus, bougainvillea
  function potPlant(B,x,y,z,kind,r){ B.add('cyl',M.terra,x,y+0.25,z,0.28,0.5,0.24); B.add('cyl',M.soil,x,y+0.5,z,0.25,0.02,0.25);
    if(kind==='agave') tuft(B,x,y+0.52,z,0.55+r()*0.1,r);
    else if(kind==='fern') fern(B,x,y+0.6,z,0.5,r);
    else if(kind==='cactus'){ var h=0.9+r()*0.5; B.add('cyl',M.cactus,x,y+0.5+h/2,z,0.1,h,0.1); B.add('sph',M.cactus,x,y+0.5+h,z,0.1,0.07,0.1);
      [[-1,0.45],[1,0.62]].forEach(function(o){ var ax=x+o[0]*0.2, ay=y+0.5+h*o[1]; B.add('cyl',M.cactus,ax,ay+0.16,z,0.07,0.36,0.07); B.box(M.cactus,x+o[0]*0.1,ay-0.02,z,0.2,0.1,0.1); }); }
    else if(kind==='boug'){ bush(B,x,y+0.92,z,0.42,r); for(var i=0;i<9;i++){ var bx=x+(r()-0.5)*0.8, by=y+0.7+r()*0.6, bz=z+(r()-0.5)*0.8; B.card('flower',FUV[FLO.BOUG],bx,by,bz,faceOut(bx-x,0.4,bz-z,r()*6.28),0.5,0.5,0,[1,1,1],[x,y+0.8,z]); } }
    else { bush(B,x,y+0.78,z,0.32,r); head(B,x-0.1,y+1.02,z+0.1,(r()<0.5)?FLO.W:FLO.P,0.15,r); head(B,x+0.12,y+0.98,z-0.06,FLO.W,0.13,r); } }
  // the stepped-back terraces, after the rear render: a rendered upstand along the edge in line with the wall below, the glass guard
  // just behind it, a long planter inside with shrubs, grasses and bougainvillea, trailing stems spilling over the edge down the wall
  // below, small lights at the foot of the planter, potted plants further in
  function terraceEdges(B,Lv,seed){ var r=rnd(seed), kinds=['agave','boug','bush','fern'], c=0;
    Lv.rails.forEach(function(sg){ var a=sg[0],b=sg[1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz); if(len<0.05||(a[1]+b[1])/2>=FRONT.up-0.6) return;
      var ux=dx/len,uz=dz/len,ix=-uz,iz=ux,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2, t, k, q;
      if(!inside([mx+ix*0.6,mz+iz*0.6],Lv.foot.o)){ ix=-ix; iz=-iz; }
      var th=Math.atan2(-dz,dx), P=function(t,d){ return [a[0]+ux*t+ix*d, a[1]+uz*t+iz*d]; }, ext=(len>=1.0)?SKIN:0;
      q=P(len/2,-SKIN/2); B.box(M.stucco,q[0],(0.42-SLAB)/2,q[1],len+2*ext,0.42+SLAB,SKIN,th);
      if(len<1.0) return;
      q=P(len/2,0.32); B.box(M.stucco,q[0],0.25,q[1],len-0.1,0.5,0.5,th); B.box(M.soil,q[0],0.495,q[1],len-0.2,0.02,0.4,th);
      for(t=0.3;t<len-0.2;t+=0.42+r()*0.2){ q=P(t,0.32); var v=r();
        if(v<0.42) bush(B,q[0],0.66,q[1],0.24+r()*0.08,r);
        else if(v<0.62) tuft(B,q[0],0.5,q[1],0.42+r()*0.1,r);
        else { bush(B,q[0],0.7,q[1],0.26,r); for(k=0;k<4;k++){ var fx=q[0]+(r()-0.5)*0.4, fy=0.62+r()*0.35, fz=q[1]+(r()-0.5)*0.4; B.card('flower',FUV[FLO.BOUG],fx,fy,fz,faceOut(fx-q[0],0.5,fz-q[1],r()*6.28),0.36,0.36,0,[1,1,1],[q[0],0.6,q[1]]); } } }
      for(t=0.2;t<len-0.1;t+=0.5+r()*0.45){ if(r()<0.22) continue; q=P(t,-SKIN-0.03); vines(B,q[0],0.42,q[1],0.6+r()*1.0,-ix,-iz,r); if(r()<0.5){ var cq=P(t,-SKIN-0.06); bush(B,cq[0],0.36,cq[1],0.17+r()*0.06,r); }
        if(r()<0.35){ var fy2=0.2+r()*0.35; B.card('flower',FUV[FLO.BOUG],q[0],fy2,q[1],faceOut(-ix,0.3,-iz,r()*6.28),0.4,0.4,0,[1,1,1],[q[0]+ix*0.6,0.1,q[1]+iz*0.6]); } }
      for(t=1.2;t<len-0.6;t+=2.4){ q=P(t,0.6); B.box(M.led,q[0],0.05,q[1],0.12,0.04,0.05,th); }
      if(len>=2.2){ var n=Math.max(1,Math.floor(len/4.2)); for(k=0;k<n;k++){ q=P((k+0.5)*len/n,1.05); potPlant(B,q[0],0,q[1],kinds[c++%4],r); } } }); }

  // private gardens behind the ground floor, after the rear render: a paved terrace one step up from the ground, cut into gardens by low
  // rendered walls at every step of the rear wall and furnished in turn: dining tables under parasols, sofas with rust cushions round a
  // low table on a rug, a dining table under a bougainvillea pergola; planters with shrubs, grasses, bougainvillea and olive trees,
  // lanterns, small lights along the edge of the paving
  // la cour, au niveau du 1er étage, dans le vide central, d'après le plan et les rendus de la cour (19/11/2026) : grandes dalles de
  // travertin ; le long des deux murs, des jardinières en métal sombre posées sur un socle en travertin souligné de LED, plantées
  // d'oiseaux de paradis, de philodendrons, de sansevierias et de lierre retombant ; au fond, l'olivier dans une jardinière octogonale
  // à gradins avec banc ; au centre, la fontaine en étoile à huit branches sur trois vasques (granit noir et marbre blanc), dans un lit
  // octogonal de galets noirs éclairé par le bas ; deux pots ronds en béton devant l'escalier ; appliques murales
  function courtyard(B,Lv){
    var hole=Lv.foot.h&&Lv.foot.h[0]; if(!hole) return;
    var r=rnd(4242), xs=hole.map(function(p){ return p[0]; }), zs=hole.map(function(p){ return p[1]; });
    var X0=Math.min.apply(null,xs), X1=Math.max.apply(null,xs), Z0=Math.min.apply(null,zs), Z1=Math.max.apply(null,zs), ZC=-2.75, cx=(X0+X1)/2, k;
    var fl=new THREE.ExtrudeGeometry(pathOf(hole,new THREE.Shape()),{depth:0.04,bevelEnabled:false}); fl.rotateX(-Math.PI/2); B.geo(M.trav,fl);   // sol
    for(k=Z0+0.9;k<ZC-0.1;k+=0.9) B.box(M.edge,cx,0.042,k,X1-X0-1.9,0.004,0.012);                                       // joints des dalles
    for(k=-1.1;k<=1.11;k+=1.1) B.box(M.edge,cx+k,0.042,(Z0+ZC)/2,0.012,0.004,ZC-Z0);
    // prisme vertical sur un polygone [[x,z],…] posé en y0, de hauteur h
    function prism(mat,pts,y0,h){ var g=new THREE.ExtrudeGeometry(pathOf(pts,new THREE.Shape()),{depth:h,bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,y0,0); B.geo(mat,g); }
    function octo(x,z,R){ var p=[]; for(var i=0;i<8;i++){ var a=Math.PI/8+i*Math.PI/4; p.push([x+R*Math.cos(a),z+R*Math.sin(a)]); } return p; }
    function star(x,z,a){ var p=[], ri=a/Math.cos(Math.PI/8); for(var i=0;i<16;i++){ var t=i*Math.PI/8, rr=(i%2)?ri:a*Math.SQRT2; p.push([x+rr*Math.cos(t),z+rr*Math.sin(t)]); } return p; }
    // un oiseau de paradis : feuilles en palette, deux fleurs orange
    function strelitzia(x,y,z,s){ tuft(B,x,y,z,0.75*s,r); bush(B,x,y+0.35*s,z,0.22*s,r,LEAF.B,LEAF.B);
      for(var i=0;i<2;i++){ var a=r()*6.28, fx=x+Math.cos(a)*0.2*s, fz=z+Math.sin(a)*0.2*s, fy=y+(0.85+r()*0.3)*s;
        B.add('cyl',M.core,fx,fy-0.25*s,fz,0.012,0.5*s,0.012); B.add('cone',M.strel,fx,fy,fz,0.05*s,0.28*s,0.05*s,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,Math.PI/2.4)));
        B.box(M.strelB,fx,fy+0.03,fz,0.03,0.08*s,0.03); } }
    // jardinières latérales : socle en travertin, LED au pied, bac en métal sombre, plantes et lierre qui retombe vers la cour
    var PD=0.95, SD=0.25;
    [-1,1].forEach(function(s){ var xw=(s<0)?X0:X1, xi=xw-s*PD, xm=(xw+xi)/2, za=Z0, zb=Z1, L=zb-za, zm=(za+zb)/2;
      B.box(M.trav,xw-s*(PD+SD)/2,0.21,zm,PD+SD,0.42,L);                                                             // socle (banc)
      B.box(M.led,xi-s*SD+s*0.0-s*0.02,0.03,zm,0.03,0.02,L-0.1);                                                      // LED au pied du socle
      B.box(M.bronze,xm,0.42+0.24,zm,PD,0.48,L); B.box(M.soil,xm,0.905,zm,PD-0.08,0.02,L-0.08);
      for(var z=za+0.45;z<zb-0.3;z+=0.95){ var v=r(), px=xm+s*0.12;
        if(v<0.4) strelitzia(px,0.9,z,1.0+r()*0.2);
        else if(v<0.7){ bush(B,px,1.2,z,0.34,r,LEAF.B,LEAF.A); tuft(B,px+s*0.1,0.92,z+0.3,0.45,r); }
        else { fern(B,px,1.05,z,0.55,r); tuft(B,px,0.92,z-0.3,0.5,r); }
        vines(B,xi+s*0.02,0.9,z+(r()-0.5)*0.4,0.35+r()*0.35,-s,0,r); }
      [0.3,0.62].forEach(function(f){ var z=za+f*(ZC-za); B.box(M.bronze,xw-s*0.03,2.35,z,0.06,0.5,0.16); B.box(M.led,xw-s*0.07,2.35,z,0.02,0.4,0.1); });   // appliques
    });
    // jardinière octogonale de l'olivier, au fond, avec un gradin qui sert de banc
    var tz=Z0+1.25; prism(M.trav,octo(cx,tz,1.2),0.02,0.3); prism(M.trav,octo(cx,tz,0.95),0.32,0.32);
    prism(M.led,octo(cx,tz,1.205),0.0,0.025); B.add('cyl',M.soil,cx,0.655,tz,0.86,0.01,0.86);
    tree(B,cx,0.64,tz,'olive',r); tree(B,cx+0.12,0.64,tz-0.05,'olive',r);
    for(k=0;k<7;k++){ var a=k*0.9+r(), d=0.62; bush(B,cx+Math.cos(a)*d,0.82,tz+Math.sin(a)*d*0.8,0.18+r()*0.06,r); }
    [-0.55,0,0.55].forEach(function(dx){ vines(B,cx+dx,0.64,tz+0.88,0.3+r()*0.25,0,1,r); });
    // fontaine en étoile : lit de galets noirs, socle en marbre, trois vasques en granit, cascades et jet
    var fz=(Z0+ZC)/2+0.55, gy=0.04;
    prism(M.slate,octo(cx,fz,1.55),0,0.05); prism(M.trav,octo(cx,fz,1.6),0,0.045);
    prism(M.led,star(cx,fz,0.93),0.05,0.02);
    for(k=0;k<170;k++){ var a2=r()*6.283, d2=0.95+r()*0.55, px2=cx+Math.cos(a2)*d2, pz2=fz+Math.sin(a2)*d2;
      if(Math.abs(px2-cx)>1.45||Math.abs(pz2-fz)>1.45||Math.abs(px2-cx)+Math.abs(pz2-fz)>2.05) continue;
      var sz=0.05+r()*0.04; B.add('sph',M.pebble,px2,0.07,pz2,sz,sz*0.55,sz*(0.8+r()*0.4)); }
    prism(M.marble,star(cx,fz,0.88),gy,0.34); prism(M.granite,star(cx,fz,0.92),gy+0.34,0.05); prism(M.fwater,star(cx,fz,0.84),gy+0.34,0.065);
    prism(M.marble,star(cx,fz,0.55),gy+0.37,0.2); prism(M.granite,star(cx,fz,0.58),gy+0.57,0.06); prism(M.fwater,star(cx,fz,0.52),gy+0.57,0.075);
    prism(M.marble,star(cx,fz,0.3),gy+0.62,0.16); prism(M.granite,star(cx,fz,0.33),gy+0.78,0.05); prism(M.fwater,star(cx,fz,0.29),gy+0.78,0.065);
    for(k=0;k<8;k++){ var t=k*Math.PI/4, c=Math.cos(t), sn=Math.sin(t);
      B.box(M.cascade,cx+c*0.56*Math.SQRT2*0.96,gy+0.5,fz+sn*0.56*Math.SQRT2*0.96,0.07,0.16,0.012,-t+Math.PI/2);       // cascades de la vasque du milieu
      B.box(M.cascade,cx+c*0.31*Math.SQRT2*0.96,gy+0.74,fz+sn*0.31*Math.SQRT2*0.96,0.05,0.12,0.01,-t+Math.PI/2); }
    B.add('cyl',M.granite,cx,gy+0.88,fz,0.07,0.12,0.07); B.add('sph',M.cascade,cx,gy+1.0,fz,0.06,0.13,0.06);
    // deux pots ronds en béton devant l'escalier
    [-1,1].forEach(function(s){ var x=cx+s*1.75, z=ZC-0.55; B.add('cyl',M.concrete,x,0.3,z,0.32,0.6,0.32); B.add('cyl',M.soil,x,0.6,z,0.29,0.02,0.29);
      tuft(B,x,0.62,z,0.6,r); bush(B,x,0.8,z,0.16,r,LEAF.B,LEAF.B); });
  }

  function rearGardens(B,Lv,zB){
    var r=rnd(909), sk=Lv.skin, G=[], i;
    for(i=0;i<sk.length;i++){ var a=sk[i], b=sk[(i+1)%sk.length]; if(Math.abs(a[1]-b[1])<0.05&&a[1]<-14&&Math.abs(a[0]-b[0])>1.5) G.push([Math.min(a[0],b[0]),Math.max(a[0],b[0]),(a[1]+b[1])/2]); }
    if(!G.length) return; G.sort(function(p,q){ return p[0]-q[0]; });
    function bx(mat,x0,z0,x1,z1,y0,h){ B.box(mat,(x0+x1)/2,y0+h/2,(z0+z1)/2,Math.abs(x1-x0),h,Math.abs(z1-z0)); }
    function L(x,z,ry){ var c=Math.cos(ry), s=Math.sin(ry); return function(lx,lz){ return [x+lx*c+lz*s, z-lx*s+lz*c]; }; }
    function chair(x,z,ry){ var T=L(x,z,ry), p; B.box(M.taupe,x,0.45,z,0.46,0.07,0.46,ry); p=T(0,-0.21); B.box(M.taupe,p[0],0.72,p[1],0.46,0.48,0.06,ry);
      [[-0.2,-0.2],[0.2,-0.2],[-0.2,0.2],[0.2,0.2]].forEach(function(o){ p=T(o[0],o[1]); B.box(M.frame,p[0],0.21,p[1],0.035,0.42,0.035,ry); }); }
    function dining(x,z,n,ry){ var w=(n>4)?1.9:1.3, d=0.9, T=L(x,z,ry), m=n/2, j;
      B.box(M.wood,x,0.74,z,w,0.05,d,ry); B.box(M.frame,x,0.37,z,0.08,0.72,0.08,ry); B.box(M.frame,x,0.02,z,0.6,0.04,0.6,ry);
      for(j=0;j<m;j++){ var lx=-w/2+w*(j+0.5)/m; [-1,1].forEach(function(f){ var p=T(lx,f*(d/2+0.36)), t=T(lx,0); chair(p[0],p[1],Math.atan2(t[0]-p[0],t[1]-p[1])); }); } }
    function parasol(x,z){ B.add('cyl',M.dark,x,0.05,z,0.28,0.1,0.28); B.add('cyl',M.metal,x,1.25,z,0.03,2.4,0.03); B.add('cone',M.white,x,2.5,z,1.5,0.5,1.5); B.add('cyl',M.metal,x,2.78,z,0.03,0.1,0.03); }
    function sofa(x,z,w,ry){ var T=L(x,z,ry), p, j;
      B.box(M.white,x,0.22,z,w,0.36,0.9,ry); p=T(0,-0.36); B.box(M.white,p[0],0.56,p[1],w,0.42,0.18,ry);
      [-1,1].forEach(function(f){ p=T(f*(w/2-0.09),0.02); B.box(M.white,p[0],0.5,p[1],0.18,0.3,0.86,ry); });
      var nc=Math.max(1,Math.round((w-0.4)/0.55)); for(j=0;j<nc;j++){ p=T(-w/2+0.2+(w-0.4)*(j+0.5)/nc,-0.2); B.box((j%2)?M.terra:M.cushion,p[0],0.6,p[1],0.36,0.34,0.12,ry); } }
    function lounge(x,z,ry,w){ var T=L(x,z,ry), p;
      B.box(M.rug,x,0.006,z,w+1.4,0.012,2.5,ry);
      p=T(0,-0.75); sofa(p[0],p[1],w,ry);
      p=T(0,0.35); B.box(M.wood,p[0],0.2,p[1],Math.min(1.2,w*0.45),0.36,0.6,ry);
      p=T(-w/2-0.3,0.35); sofa(p[0],p[1],0.85,ry+Math.PI/2); p=T(w/2+0.3,0.35); sofa(p[0],p[1],0.85,ry-Math.PI/2); }
    function lantern(x,z,h){ h=h||0.45; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(o){ B.box(M.frame,x+o[0]*0.1,h/2,z+o[1]*0.1,0.03,h,0.03); });
      B.box(M.frame,x,0.02,z,0.24,0.04,0.24); B.box(M.frame,x,h,z,0.27,0.05,0.27); B.box(M.led,x,h*0.42,z,0.1,h*0.36,0.1); }
    function planter(x0,z0,x1,z1,kinds){ bx(M.stucco,x0,z0,x1,z1,0,0.46); bx(M.soil,x0+0.05,z0+0.05,x1-0.05,z1-0.05,0.46,0.02);
      var along=Math.abs(x1-x0)>=Math.abs(z1-z0), Lp=along?Math.abs(x1-x0):Math.abs(z1-z0), n=Math.max(1,Math.round(Lp/0.6)), j;
      for(j=0;j<n;j++){ var t=(j+0.5)/n, px=along?x0+(x1-x0)*t:(x0+x1)/2, pz=along?(z0+z1)/2:z0+(z1-z0)*t, kd=kinds[j%kinds.length];
        if(kd==='boug'){ bush(B,px,0.82,pz,0.34,r); for(var f=0;f<6;f++){ var fx=px+(r()-0.5)*0.6, fy=0.66+r()*0.5, fz=pz+(r()-0.5)*0.6; B.card('flower',FUV[FLO.BOUG],fx,fy,fz,faceOut(fx-px,0.4,fz-pz,r()*6.28),0.42,0.42,0,[1,1,1],[px,0.75,pz]); } }
        else if(kd==='tuft') tuft(B,px,0.48,pz,0.6,r); else if(kd==='fern') fern(B,px,0.56,pz,0.5,r); else if(kd==='olive') tree(B,px,0.46,pz,'olive',r); else bush(B,px,0.76,pz,0.3,r); } }
    function pergola(x0,z0,x1,z1){ var h=2.55, n=Math.round((x1-x0)/0.4), j;
      [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(function(p){ B.box(M.wood,p[0],h/2,p[1],0.12,h,0.12); });
      B.box(M.wood,(x0+x1)/2,h,z0,x1-x0+0.3,0.16,0.1); B.box(M.wood,(x0+x1)/2,h,z1,x1-x0+0.3,0.16,0.1);
      for(j=0;j<=n;j++) B.box(M.wood,x0+(x1-x0)*j/n,h+0.12,(z0+z1)/2,0.07,0.1,z1-z0+0.4);
      for(j=0;j<8;j++) bush(B,x0+(x1-x0)*r(),h+0.3,z0+(z1-z0)*r(),0.32,r);
      for(j=0;j<34;j++){ var fx=x0-0.2+(x1-x0+0.4)*r(), fz=z0-0.2+(z1-z0+0.4)*r(), fy=h+0.2+r()*0.3;
        B.card('flower',FUV[FLO.BOUG],fx,fy,fz,faceOut(r()-0.5,0.6+r()*0.5,r()-0.5,r()*6.28),0.7+r()*0.4,0.7+r()*0.4,0,[1,1,1],[fx,fy-0.7,fz]); } }
    // paving, low walls between the gardens, lights along the edge
    G.forEach(function(g,k){ g.xa=(k===0)?g[0]-0.1:(G[k-1][1]+g[0])/2; g.xb=(k===G.length-1)?g[1]+0.25:(g[1]+G[k+1][0])/2;
      g.ze=Math.max(zB(g.xa),zB(g.xb))+0.15; g.zF=g[2]-SKIN-0.3; });
    var walls=[[G[0].xa,G[0][2]]]; for(i=0;i<G.length-1;i++) walls.push([G[i].xb,Math.min(G[i][2],G[i+1][2])]); walls.push([G[G.length-1].xb,G[G.length-1][2]]);
    walls.forEach(function(w2){ bx(M.stucco,w2[0]-0.11,zB(w2[0])+0.15,w2[0]+0.11,w2[1]-SKIN,0,1.1); });
    for(var x=G[0].xa+0.6;x<G[G.length-1].xb-0.4;x+=1.7) B.add('cyl',M.led,x,0.004,zB(x)+0.35,0.05,0.01,0.05);
    // furniture, garden by garden from west to east
    G.forEach(function(g,k){ var j=G.length-1-k, cx=(g.xa+g.xb)/2, W=g.xb-g.xa-0.22, z0=g.ze+0.25, z1=g.zF, zc=(z0+z1)/2, lw=Math.max(1.4,Math.min(2.3,W-1.6)), e=g.xb, w0=g.xa;
      switch(j%7){                                                       // seen from the garden, e is the end on the left, w0 the one on the right
        case 0: planter(e-0.6,z0+0.3,e-0.15,z1-0.2,['boug','tuft','bush','boug','fern']); dining(cx-0.35,zc,4,0); parasol(cx-0.35,zc); lantern(w0+0.5,z0+0.4); break;
        case 1: lounge(cx,zc-0.1,Math.PI,lw); planter(w0+0.15,z1-0.75,w0+0.75,z1-0.15,['olive']); lantern(e-0.45,z0+0.4); lantern(w0+0.45,z0+0.4); break;
        case 2: dining(cx,zc+0.2,4,0); planter(e-0.75,z0+0.2,e-0.15,z0+0.8,['olive']); planter(w0+0.15,z0+0.3,w0+0.6,z1-0.4,['tuft','boug','fern']); break;
        case 3: lounge(cx+0.6,zc,Math.PI,2.4); planter(w0+0.15,z0+0.3,w0+0.75,z1-0.3,['tuft','bush','boug','fern','tuft']); planter(e-0.75,z1-0.75,e-0.15,z1-0.15,['olive']); lantern(cx-1.4,z0+0.45); break;
        case 4: dining(cx,zc,4,0); parasol(cx,zc); planter(e-0.55,z0+0.3,e-0.15,z0+1.5,['boug','tuft']); break;
        case 5: lounge(cx,zc,Math.PI,lw); lantern(w0+0.4,z0+0.35); break;
        default: var pz1=Math.min(z1-0.1,z0+3.4); pergola(w0+0.3,z0+0.25,e-0.3,pz1); dining(cx,(z0+0.25+pz1)/2,4,Math.PI/2); lantern(e-0.4,z0+0.35); planter(w0+0.15,pz1+0.3,w0+0.6,z1-0.2,['boug','tuft','fern']);
      } }); }

  // toit-terrasse, d'après le plan du rooftop (Archicad, 22/11/2026) ; sa version en couleurs est posée au sol (tex/roof.webp) et les
  // volumes suivent le plan : piscine en L (bassin de 14,50 × 3 m et partie large avec un îlot sous deux parasols, transats dans l'eau),
  // jacuzzi sous une pergola à lames, quatre palmiers, salon et cheminée au bout ouest, parasols et transats, table à manger, douche,
  // deux daybeds ; salle de sport sous une grande pergola à lames sur le pont en bois ; terrasse dégagée côté rue ; tête d'escalier et
  // d'ascenseurs. Le plan couvre le vide de la cour : plus de verrière. Coordonnées en mètres, calées sur le contour du toit.
  function roofTerrace(Lv){
    var g=new THREE.Group(), B=new Batch(), r=rnd(77), k, t=Lv.tex;
    var rs=new THREE.ExtrudeGeometry(shapeOf({o:Lv.foot.o,h:Lv.foot.h}),{depth:0.3,bevelEnabled:false}), pos=rs.attributes.position, uv=rs.attributes.uv;
    for(k=0;k<pos.count;k++) uv.setXY(k,(pos.getX(k)-t[0])/(t[2]-t[0]),1-((-pos.getY(k))-t[1])/(t[3]-t[1]));
    var rm=new THREE.Mesh(rs,[St({map:tex(Lv.texFile),roughness:0.85,envMapIntensity:0.4}),M.trav]);
    rm.rotation.x=-Math.PI/2; rm.position.y=-0.3; rm.receiveShadow=true; rm.castShadow=true; g.add(rm);
    function bx(mat,x0,z0,x1,z1,y0,h){ B.box(mat,(x0+x1)/2,y0+h/2,(z0+z1)/2,Math.abs(x1-x0),h,Math.abs(z1-z0)); }
    function rot(ry,tilt){ return new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,tilt,'YXZ')); }
    var QX=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0)), QZ=rot(0,Math.PI/2);
    // corniche et garde-corps en verre sur tout le contour
    (function(poly){ for(var i=0;i<poly.length;i++){ var a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2; if(len<0.05) continue;
      var nx=dz/len,nz=-dx/len,th=Math.atan2(-dz,dx); if(inside([mx+nx*0.3,mz+nz*0.3],poly)){ nx=-nx; nz=-nz; }
      B.box(M.corn,mx+nx*0.16,-0.06,mz+nz*0.16,len+0.34,0.42,0.32,th); B.box(M.corn,mx+nx*0.1,-0.42,mz+nz*0.1,len+0.22,0.3,0.2,th);
      rail(B,a,b,0); } })(Lv.foot.o);
    // vide sur cour (plan du toit du 23/11/2026) : muret et garde-corps en verre tout autour
    (Lv.foot.h||[]).forEach(function(h){ for(var i=0;i<h.length;i++){ var a=h[i],b=h[(i+1)%h.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz); if(len<0.05) continue;
      var mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2; if(mz>-2.85&&mx>-1.6&&mx<1.6) continue;                       // côtés pris par la tête d'escalier
      B.box(M.corn,mx,0.1,mz,len+0.2,0.2,0.2,Math.atan2(-dz,dx)); rail(B,a,b,0.2); } });
    // tête d'escalier et d'ascenseurs, contre le vide : pierre, dalle débordante, deux portes d'ascenseur côté rue (rendu du 23/11/2026),
    // chacune à deux vantaux, boutons d'appel entre les deux
    bx(M.trav,-3.1,-0.94,3.13,3.13,0,2.9); bx(M.trav,-1.48,-2.77,1.47,-0.94,0,2.9);
    bx(M.corn,-3.3,-1.0,3.33,3.38,2.9,0.26); bx(M.corn,-1.68,-2.97,1.67,-0.94,2.9,0.26);
    var bronze=St({color:0x8a5c38,roughness:0.35,metalness:0.6});
    [-1.45,1.48].forEach(function(x){ B.box(M.frame,x,1.13,3.16,1.5,2.26,0.04); B.box(bronze,x,1.1,3.18,1.3,2.16,0.05); B.box(M.frame,x,1.1,3.21,0.025,2.16,0.02); });
    B.box(M.metal,0.015,1.25,3.16,0.14,0.26,0.03);
    // piscine de 16 m au ras du sol, qui remonte sous la pergola du jacuzzi et s'élargit autour de l'îlot : margelle en pierre, eau
    var POOL=[[-19.95,-6.8],[-18.2,-6.8],[-18.2,-3.6],[-9.62,-3.6],[-9.62,-7.92],[-3.53,-7.92],[-3.53,-0.83],[-19.95,-0.83]];
    var wg=new THREE.ExtrudeGeometry(pathOf(POOL,new THREE.Shape()),{depth:0.03,bevelEnabled:false}); wg.rotateX(-Math.PI/2); B.geo(M.water,wg);
    POOL.forEach(function(a,i){ var b=POOL[(i+1)%POOL.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nx=dz/len,nz=-dx/len;
      if(inside([mx+nx*0.2,mz+nz*0.2],POOL)){ nx=-nx; nz=-nz; } B.box(M.corn,mx+nx*0.15,0.05,mz+nz*0.15,len+0.3,0.1,0.3,Math.atan2(-dz,dx)); });
    [-13.6,-13.3].forEach(function(x){ B.add('cyl',M.metal,x,0.45,-3.45,0.025,0.9,0.025); });                    // échelle
    // îlot en bois dans la partie large : deux parasols, fauteuils ronds, tables basses ; transats dans l'eau de part et d'autre
    bx(M.deck,-7.95,-6.3,-4.83,-2.45,0,0.38);
    function parasol(x,z,y0){ y0=y0||0; B.add('cyl',M.dark,x,y0+0.06,z,0.3,0.12,0.3); B.add('cyl',M.metal,x,y0+1.27,z,0.03,2.45,0.03); B.add('cone',M.white,x,y0+2.6,z,1.55,0.5,1.55); B.add('cyl',M.metal,x,y0+2.88,z,0.03,0.1,0.03); }
    function tub(x,z,y0){ B.add('cyl',M.white,x,y0+0.2,z,0.38,0.4,0.38); B.add('cyl',M.taupe,x,y0+0.42,z,0.32,0.05,0.32); }
    parasol(-5.7,-5.6,0.38); parasol(-5.55,-3.0,0.38);
    tub(-7.1,-5.25,0.38); tub(-7.25,-3.2,0.38); tub(-6.4,-4.0,0.38);
    [[-6.6,-4.75],[-6.55,-3.75]].forEach(function(p){ B.add('cyl',M.wood,p[0],0.62,p[1],0.25,0.04,0.25); B.add('cyl',M.metal,p[0],0.5,p[1],0.03,0.22,0.03); });
    [-7.63,-7.12,-6.63].forEach(function(z){ B.box(M.white,-6.42,0.07,z,1.0,0.08,0.38); });
    [-4.4,-3.95].forEach(function(x){ B.box(M.white,x,0.07,-2.85,0.38,0.08,1.0); });
    // jacuzzi sous une pergola à lames, au bout ouest
    B.add('cyl',M.spa,-16.55,0.22,-5.87,0.85,0.44,0.85); B.add('cyl',M.water,-16.55,0.45,-5.87,0.72,0.02,0.72);
    (function(x0,z0,x1,z1){ var h=2.75, xs; [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(function(p){ B.box(M.wood,p[0],h/2,p[1],0.18,h,0.18); });
      B.box(M.wood,(x0+x1)/2,h,z0,x1-x0+0.3,0.22,0.16); B.box(M.wood,(x0+x1)/2,h,z1,x1-x0+0.3,0.22,0.16);
      for(xs=x0;xs<=x1+0.01;xs+=0.3) B.box(M.wood,xs,h+0.2,(z0+z1)/2,0.09,0.2,z1-z0+0.3); })(-20.0,-6.93,-15.05,-4.09);
    // quatre palmiers en pots le long du mur du fond
    [-19.25,-16.88,-14.45,-12.05].forEach(function(x){ B.add('cyl',M.dark,x,0.32,-8.0,0.55,0.64,0.55); tree(B,x,0.55,-8.0,'palm',r); });
    // parasols et transats au bord de la piscine
    function lounger(x,z,ry){ var c=Math.cos(ry), sn=Math.sin(ry), W=function(u,v){ return [x+c*u+sn*v, z-sn*u+c*v]; }, p;
      [[-0.85,-0.28],[-0.85,0.28],[0.8,-0.28],[0.8,0.28]].forEach(function(o){ p=W(o[0],o[1]); B.box(M.wood,p[0],0.12,p[1],0.06,0.24,0.06,ry); });
      B.box(M.wood,x,0.27,z,2.0,0.07,0.7,ry);
      p=W(-0.3,0); B.box(M.white,p[0],0.35,p[1],1.36,0.09,0.62,ry);
      var tt=0.62, cu=0.38+0.36*Math.cos(tt); p=W(cu,0); B.add('box',M.white,p[0],0.37+0.36*Math.sin(tt),p[1],0.72,0.09,0.62,rot(ry,tt)); }
    parasol(-14.17,-5.0); parasol(-12.03,-5.03); parasol(-10.53,-9.42);
    lounger(-14.2,-4.45,0.55); lounger(-12.0,-4.45,0.55); lounger(-10.8,-4.4,-0.6);
    [[-13.12,-4.95],[-11.08,-5.05],[-11.12,-8.6]].forEach(function(p){ B.add('cyl',M.wood,p[0],0.45,p[1],0.28,0.04,0.28); B.add('cyl',M.metal,p[0],0.22,p[1],0.03,0.44,0.03); });
    // au fond, derrière le vide : salon autour d'une cheminée, table à manger (six places), douche
    function seat(x0,z0,x1,z1,back){ bx(M.white,x0,z0,x1,z1,0,0.42); var bb=(back==='n')?[x0,z0,x1,z0+0.2]:(back==='s')?[x0,z1-0.2,x1,z1]:(back==='w')?[x0,z0,x0+0.2,z1]:[x1-0.2,z0,x1,z1];
      bx(M.white,bb[0],bb[1],bb[2],bb[3],0,0.8); }
    bx(M.corn,-1.67,-11.85,-0.37,-11.2,0,1.0); bx(M.dark,-1.4,-11.22,-0.64,-11.18,0.3,0.4);
    seat(-1.6,-10.05,-0.25,-9.45,'s'); seat(-2.4,-11.1,-1.7,-10.4,'w'); seat(-0.2,-11.1,0.5,-10.4,'e');
    seat(-2.15,-10.1,-1.55,-9.5,'w'); seat(0.0,-10.1,0.6,-9.5,'e'); bx(M.wood,-1.25,-10.95,-0.55,-10.45,0,0.36);
    bx(M.wood,-6.25,-10.2,-4.6,-9.55,0.7,0.05); [[-6.15,-10.1],[-4.7,-10.1],[-6.15,-9.65],[-4.7,-9.65]].forEach(function(p){ B.box(M.frame,p[0],0.35,p[1],0.06,0.7,0.06); });
    [-5.95,-5.42,-4.9].forEach(function(x){ [-10.5,-9.25].forEach(function(z){ B.box(M.taupe,x,0.45,z,0.42,0.07,0.42); B.box(M.taupe,x,0.72,z+(z<-9.9?-0.19:0.19),0.42,0.48,0.06); }); });
    [[-6.7,-9.87],[-4.15,-9.87]].forEach(function(p){ B.box(M.taupe,p[0],0.45,p[1],0.42,0.07,0.42); B.box(M.taupe,p[0]+(p[0]<-5?-0.19:0.19),0.72,p[1],0.06,0.48,0.42); });
    bx(M.trav,-8.87,-10.8,-7.87,-8.9,0,0.08); B.add('cyl',M.metal,-8.37,1.15,-10.6,0.03,2.2,0.03); B.box(M.metal,-8.37,2.22,-10.35,0.3,0.04,0.5);
    // salle de sport sous une grande pergola à lames (12,5 × 7,8 m), sol souple, agrès
    var G0=5.95,G1=18.35,H0=-9.75,H1=-2.0,gh=2.9,gm=(G0+G1)/2, zz, xs2;
    bx(M.turf,G0,H0,G1,H1,0,0.04); bx(M.rubber,G0,H0,G0+2.0,H1,0,0.05);
    [[G0,H0],[G1,H0],[G0,H1],[G1,H1],[gm,H0],[gm,H1]].forEach(function(p){ B.box(M.frame,p[0],gh/2,p[1],0.16,gh,0.16); });
    B.box(M.frame,gm,gh,H0,G1-G0+0.16,0.24,0.16); B.box(M.frame,gm,gh,H1,G1-G0+0.16,0.24,0.16);
    B.box(M.frame,G0,gh,(H0+H1)/2,0.16,0.24,H1-H0); B.box(M.frame,G1,gh,(H0+H1)/2,0.16,0.24,H1-H0);
    for(xs2=G0+0.2;xs2<G1-0.1;xs2+=0.32) B.box(M.deck,xs2,gh+0.17,(H0+H1)/2,0.15,0.06,H1-H0+0.1);
    var GB=new Batch();
    [[-9.4,4.4],[-9.4,6.6],[-7.2,4.4],[-7.2,6.6]].forEach(function(p){ GB.box(M.frame,p[0],1.25,p[1],0.09,2.5,0.09); });
    GB.add('cyl',M.metal,-8.3,2.47,4.4,0.035,2.2,0.035,QZ); GB.add('cyl',M.metal,-8.3,2.47,6.6,0.035,2.2,0.035,QZ);
    GB.add('cyl',M.metal,-9.4,2.47,5.5,0.035,2.2,0.035,QX); GB.add('cyl',M.metal,-7.2,2.47,5.5,0.035,2.2,0.035,QX);
    [-8.65,-8.05].forEach(function(x){ GB.box(M.rubber,x,1.96,6.6,0.025,1.0,0.025); GB.add('cyl',M.wood,x,1.38,6.6,0.13,0.035,0.13,QX); });
    [[-9.0,5.2],[-8.0,5.2],[-9.0,5.75],[-8.0,5.75]].forEach(function(p){ GB.box(M.frame,p[0],0.58,p[1],0.06,1.15,0.06); });
    GB.add('cyl',M.metal,-8.5,1.15,5.2,0.03,1.1,0.03,QZ); GB.add('cyl',M.metal,-8.5,1.15,5.75,0.03,1.1,0.03,QZ);
    GB.box(M.frame,-10.1,0.425,7.95,1.6,0.05,0.4); GB.box(M.frame,-10.1,0.845,7.95,1.6,0.05,0.4);
    [[-10.85,7.8],[-9.35,7.8],[-10.85,8.1],[-9.35,8.1]].forEach(function(p){ GB.box(M.frame,p[0],0.45,p[1],0.05,0.9,0.05); });
    for(k=0;k<6;k++){ GB.add('cyl',M.dark,-10.7+k*0.27,0.51,7.95,0.065,0.32,0.065,QX); GB.add('cyl',M.dark,-10.7+k*0.27,0.93,7.95,0.055,0.3,0.055,QX); }
    [M.ballP,M.ballY,M.rubber,M.ballR].forEach(function(m,k2){ GB.add('sph',m,-10.65+k2*0.37,1.01,7.95,0.14,0.14,0.14); });
    GB.box(M.metal,-5.3,2.55,7.4,0.03,0.5,0.03); GB.add('cyl',M.rubber,-5.3,1.78,7.4,0.17,1.05,0.17);
    GB.box(M.wood,-5.175,0.925,8.125,0.95,1.85,0.35); for(k=0;k<3;k++) for(var t2=0;t2<3;t2++) GB.add('cyl',M.white,-5.5+t2*0.3,0.45+k*0.5,7.92,0.09,0.06,0.09,QX);
    GB.box(M.dark,-6.6,0.06,3.6,0.95,0.08,0.36); GB.box(M.dark,-6.85,0.52,3.6,0.08,0.92,0.08); GB.box(M.dark,-6.85,0.99,3.6,0.3,0.06,0.2);
    GB.box(M.dark,-6.25,0.62,3.6,0.07,1.1,0.07); GB.box(M.dark,-6.2,1.18,3.6,0.1,0.05,0.48); GB.add('cyl',M.metal,-6.35,0.36,3.6,0.25,0.06,0.25,QX);
    var gg=GB.into(new THREE.Group()); gg.position.set(20.15,0,-11.35); g.add(gg);   // agrès dessinés autour de (-8, 5,5), déplacés sous la nouvelle pergola
    B.into(g); return g;
  }


  // ===================================================================================== website layer
  var LOTS={}, UNITS=[], PICK=[], FLOORLV={}, LVFLOOR={}, OFF=0;   // OFF : sous-sols en plus du premier (les numéros de niveau des contours comptent un seul sous-sol)
  var mode='building', bview='front', curFloor=null, selN=null, hovN=null, keep=null, visible=true, fly=null, EXPL=8.5;
  var STC={disponible:'#2E9D5B',reserve:'#E8892B',vendu:'#D3423A'}, STT={disponible:'#1E7A44',reserve:'#B05A0E',vendu:'#B3332B'};
  (opts.lots||[]).forEach(function(l){ LOTS[l.n]=l; });

  function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
  // number tag: status colour, white figures, thin white rim so it reads over the plan
  function labelTex(text,col){
    var c=document.createElement('canvas'), x=c.getContext('2d'), F='600 44px "Manrope Variable", Manrope, Arial, sans-serif'; x.font=F;
    var w=Math.ceil(Math.max(84,x.measureText(text).width+40)), h=62; c.width=w+8; c.height=h+8; x.font=F;
    x.fillStyle='rgba(255,255,255,0.96)'; rr(x,0.5,0.5,w+7,h+7,(h+7)/2); x.fill();
    x.fillStyle=col; rr(x,4,4,w,h,h/2); x.fill();
    x.fillStyle='#ffffff'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,c.width/2,c.height/2+2);
    var t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=4; return {tex:t,aspect:c.width/c.height};
  }
  function centroid(o){ var A=0,cx=0,cz=0,i,j; for(i=0,j=o.length-1;i<o.length;j=i++){ var f=o[j][0]*o[i][1]-o[i][0]*o[j][1]; A+=f; cx+=(o[j][0]+o[i][0])*f; cz+=(o[j][1]+o[i][1])*f; } A*=0.5; return [cx/(6*A),cz/(6*A)]; }
  function inPoly(p,o){ var c=false,i,j; for(i=0,j=o.length-1;i<o.length;j=i++){ var a=o[i],b=o[j]; if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(p[1]-a[1])*(b[0]-a[0])/(b[1]-a[1])) c=!c; } return c; }

  // one coloured footprint, outline and number tag per apartment (two for each duplex: lower and upper level)
  function buildUnits(){
    (opts.contours||[]).forEach(function(c){
      var g=levels[c.level+OFF]; if(!g) return;
      var sh=new THREE.Shape(); c.o.forEach(function(p,i){ if(i) sh.lineTo(p[0],-p[1]); else sh.moveTo(p[0],-p[1]); });
      var fill=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.46,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
      fill.rotation.x=-Math.PI/2; fill.position.y=0.03; fill.renderOrder=3;
      var line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(c.o.map(function(p){ return new THREE.Vector3(p[0],0.06,p[1]); })),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,toneMapped:false}));
      line.renderOrder=4;
      var ce=centroid(c.o); if(!inPoly(ce,c.o)) ce=c.at;
      var sp=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:true,depthWrite:false,sizeAttenuation:false,toneMapped:false}));
      sp.position.set(ce[0],1.7,ce[1]); sp.renderOrder=6;
      var grp=new THREE.Group(); grp.add(fill); grp.add(line); grp.add(sp); grp.visible=false; g.add(grp);
      var u={n:c.n,level:c.level+OFF,upper:!!c.upper,grp:grp,fill:fill,line:line,sprite:sp,center:new THREE.Vector3(ce[0],0,ce[1]),aspect:1.4};
      fill.userData.u=u; UNITS.push(u); PICK.push(fill);
    });
  }
  function applyStatuses(){
    var cache={};
    UNITS.forEach(function(u){ var l=LOTS[u.n]||{}, st=STC[l.statut]?l.statut:'disponible', k=u.n+'|'+st; u.st=st;
      u.fill.material.color.set(STC[st]); u.line.material.color.set(STC[st]);
      var L=cache[k]||(cache[k]=labelTex(String(u.n),STT[st])); if(u.sprite.material.map&&u.sprite.material.map!==L.tex) u.sprite.material.map.dispose();
      u.sprite.material.map=L.tex; u.sprite.material.needsUpdate=true; u.aspect=L.aspect; });
    styleUnits();
  }
  function styleUnits(){
    UNITS.forEach(function(u){ var s=(u.n===selN), h=(u.n===hovN), off=keep&&!keep[u.n];
      u.fill.material.opacity=off?0.08:(s?0.82:(h?0.66:(selN!==null?0.32:0.48)));
      u.line.material.opacity=off?0.15:((s||h)?1:0.8);
      u.sprite.material.opacity=off?0.22:((selN!==null&&!s)?0.8:1);
      u.sprite.userData.k=s?1.3:(h?1.12:1); });
    sizeLabels(); dirty=true;
  }
  function sizeLabels(){
    var h=canvas.clientHeight||600, P=1/Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), px=(mode==='floor')?(MOBILE?24:28):(MOBILE?17:21);
    UNITS.forEach(function(u){ var k=(u.sprite.userData.k||1)*px/h*2/P; u.sprite.scale.set(k*u.aspect,k,1); });
  }

  function build(D){
    META=D.meta; var data=D.levels, rdc=data.filter(function(l){return l.kind==='rdc';})[0], e1=data.filter(function(l){return l.kind==='up';})[0];
    OFF=data.indexOf(rdc)-1; for(var fl=1;fl<=5;fl++){ FLOORLV[fl]=fl+1+OFF; LVFLOOR[fl+1+OFF]=fl; }
    for(fl=1;fl<=OFF+1;fl++) FLOORLV[-fl]=data.indexOf(rdc)-fl;                                   // sous-sols : -1, -2
    FRONT.x0=e1.front.x0; FRONT.x1=e1.front.x1; FRONT.low=rdc.front.edge; FRONT.up=e1.front.edge;
    var y=0; data.forEach(function(l){ if(l.kind==='ss') y-=l.h; }); yBot=y;      // le rez-de-chaussée reste au niveau du sol
    data.forEach(function(Lv,i){
      var g;
      if(Lv.kind==='roof'){ g=roofTerrace(Lv); g.userData={base:y+0.05,walls:null,wh:1,fac:null,idx:i}; }
      else {
        g=new THREE.Group(); g.add(slabOf(Lv,SLAB));
        var wIn=[], wOut=[]; Lv.walls.forEach(function(w){ var o=w.o||w, cx=0, cz=0; o.forEach(function(p){ cx+=p[0]; cz+=p[1]; }); cx/=o.length; cz/=o.length;
          ((Lv.kind==='up'&&Lv.skin&&!inside([cx,cz],Lv.skin))?wOut:wIn).push(w); });                 // walls on the stepped terraces are rendered like the façade
        var wh=Lv.h-SLAB, wg=new THREE.ExtrudeGeometry(wIn.map(shapeOf),{depth:wh,bevelEnabled:false});
        var walls=new THREE.Mesh(wg,M.wall); walls.rotation.x=-Math.PI/2; walls.castShadow=true; walls.receiveShadow=true; g.add(walls);
        var walls2=null; if(wOut.length){ walls2=new THREE.Mesh(new THREE.ExtrudeGeometry(wOut.map(shapeOf),{depth:wh,bevelEnabled:false}),M.stucco); walls2.rotation.x=-Math.PI/2; walls2.castShadow=true; walls2.receiveShadow=true; g.add(walls2); }
        var fac=null;
        if(Lv.kind!=='ss'){ fac=new THREE.Group(); var B=new Batch(); skinWalls(B,Lv.skin,Lv.h,Lv.kind,i-OFF); frontFacade(B,Lv.h,Lv.kind,11+(i-OFF)*7,Lv,!!(data[i+1]&&data[i+1].kind==='roof')); B.into(fac); g.add(fac);
          if(Lv.kind==='rdc'&&e1.terr){ var mass=new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(e1.terr),{depth:Lv.h-SLAB,bevelEnabled:false}),M.stucco);   // sous les terrasses du 1er : volume aveugle
            mass.rotation.x=-Math.PI/2; mass.castShadow=true; mass.receiveShadow=true; fac.add(mass); } }
        if(Lv===e1){ var CB=new Batch(); courtyard(CB,Lv); g.add(CB.into(new THREE.Group())); }                         // la cour, visible dans toutes les vues
        // terrasses du 1er étage à l'arrière (plan couleur du 1er étage, rendu de la façade arrière) : dallage, murets, mobilier ; le
        // rez-de-chaussée n'a pas de terrasse, il est fermé dessous
        var ter=null; if(Lv.terr){ ter=new THREE.Group(); ter.add(slabOf(Lv,SLAB,{o:Lv.terr})); var TB=new Batch(), tp=Lv.terr, n0=tp.length-4;
          var tl=new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(Lv.terr),{depth:0.02,bevelEnabled:false}),M.tile); tl.rotation.x=-Math.PI/2; tl.receiveShadow=true; ter.add(tl);
          var pa=tp[n0+1], pb=tp[n0+2]; rearGardens(TB,Lv,function(x){ return pa[1]+(x-pa[0])*(pb[1]-pa[1])/(pb[0]-pa[0]); });
          for(var ti=n0;ti<tp.length-1;ti++) rail(TB,tp[ti],tp[ti+1],0); rail(TB,tp[tp.length-1],tp[0],0); ter.add(TB.into(new THREE.Group())); g.add(ter); }
        if(Lv.rails&&Lv.rails.length){ var RB=new Batch(); Lv.rails.forEach(function(s){ if((s[0][1]+s[1][1])/2<FRONT.up-0.6) rail(RB,s[0],s[1],0); }); terraceEdges(RB,Lv,201+(i-OFF)*13); g.add(RB.into(new THREE.Group())); }
        g.userData={base:y,walls:walls,walls2:walls2,wh:wh,fac:fac,ter:ter,idx:i};
      }
      g.position.y=g.userData.base; y+=Lv.h; scene.add(g); levels.push(g); Lv.group=g;
    });
    yTop=y-0.5;
    (function(){ var B=new Batch(), r=rnd(5), zf=FRONT.low, k;
      B.add('cyl',M.land,0,-0.72,-3,420,0.3,420);
      [[-64,-38,22,26,9],[-36,-60,26,18,12],[0,-66,30,16,9],[34,-60,24,18,12],[64,-34,20,30,9],[-70,8,18,26,6],[70,12,20,24,9],[-48,64,30,18,6],[-12,68,28,16,9],[26,66,30,18,6],[62,60,20,20,9]].forEach(function(c,i){
        B.box(M.ctx[i%2],c[0],c[4]/2-0.6,c[1],c[2],c[4],c[3]); B.box(M.ctxRoof,c[0],c[4]-0.45,c[1],c[2]+0.3,0.3,c[3]+0.3); });
      B.box(M.paving,0,-0.36,zf/2-12,58,0.2,zf+34);  B.box(M.paving,0,-0.4,zf+10,120,0.12,5);
      B.box(M.trim,0,-0.33,zf+7.4,120,0.2,0.3);
      B.box(M.asphalt,0,-0.45,zf+17,120,0.1,9);
      for(k=-9;k<=9;k++) B.box(M.paint,k*6,-0.39,zf+17,2.6,0.02,0.16);
      [-24,-12,12,24].forEach(function(x){ B.box(M.dark,x,-0.2,zf+9.6,1.3,0.3,1.3); tree(B,x,-0.2,zf+9.6,'olive',r); });
      [-34,34].forEach(function(x){ for(k=0;k<4;k++) tree(B,x+(r()-0.5)*4,-0.35,-22+k*11,(k%2)?'palm':'olive',r); });
      [-17,-8.5,8.5,17].forEach(function(x){ B.box(M.pot,x,-0.05,zf+4.2,6.4,0.45,1.5); hedge(B,x-2.9,x+2.9,0.45,zf+4.2,r,false); });
      B.into(ground); })();
    buildUnits(); applyStatuses();
    camera.position.set(34,26,44); setMode('building',null,true);
    msg.textContent=''; dirty=true; if(opts.ready) opts.ready(API);
  }

  function targetY(g){ return g.userData.base+g.userData.idx*gap; }
  // camera framing per mode; d grows on tall, narrow viewers so the whole subject stays in frame
  function viewFor(m){
    var n=levels.length-1, dir, cy, d;
    if(m==='building'){ cy=yTop/2; d=(62+yTop*0.9)*fitK;
      if(bview==='rear') return {t:[0,cy,-4],dir:[-0.6,0.42,-0.68],d:d};                       // the rear façade with the west wall and its slate band
      if(bview==='roof') return {t:[-4,yTop-1.6,0.5],dir:[-0.42,0.72,-0.56],d:44*fitK};       // the rooftop, seen from above the rear corner
      dir=[0.55,0.42,0.72]; return {t:[0,cy,-4],dir:dir,d:d}; }
    if(m==='exploded'){ var top=yTop+EXPL*n; cy=(top+yBot)/2; d=(62+(top-yBot)*0.9)*fitK; dir=[0.5,0.5,0.71]; return {t:[0,cy,-4],dir:dir,d:d}; }
    var g=levels[FLOORLV[curFloor]]; cy=g.userData.base+1; d=50*fitK*(fitK>1.3?1.15:1); dir=[0.32,0.86,0.56]; return {t:[0,cy,-2.6],dir:dir,d:d};
  }
  function place(v){ var L=Math.hypot(v.dir[0],v.dir[1],v.dir[2]); return {t:new THREE.Vector3(v.t[0],v.t[1],v.t[2]),p:new THREE.Vector3(v.t[0]+v.dir[0]/L*v.d,v.t[1]+v.dir[1]/L*v.d,v.t[2]+v.dir[2]/L*v.d)}; }
  function flyTo(t,p,ms){ if(ms<=0||window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){ controls.target.copy(t); camera.position.copy(p); fly=null; controls.update(); dirty=true; return; }
    fly={t0:performance.now(),ms:ms||900,ft:controls.target.clone(),fp:camera.position.clone(),tt:t,tp:p}; dirty=true; }
  function frameView(instant){ var q=place(viewFor(mode)); flyTo(q.t,q.p,instant?0:900); }

  function setMode(m,f,instant){
    if(m==='floor'&&FLOORLV[f]==null) return;
    mode=m; curFloor=(m==='floor')?f:null; var lvF=(m==='floor')?FLOORLV[f]:-1;
    levels.forEach(function(g,i){ var ud=g.userData;
      g.visible=(m!=='floor')||(i===lvF);
      if(ud.fac) ud.fac.visible=(m==='building');
      if(ud.walls) ud.walls.scale.z=(m==='building')?1:CUT/ud.wh; if(ud.walls2) ud.walls2.scale.z=ud.walls.scale.z; });
    gap=(m==='exploded')?EXPL:0; ground.visible=(m==='building');
    UNITS.forEach(function(u){ u.grp.visible=(m==='exploded')||(m==='floor'&&u.level===lvF); });
    if(hovN!==null){ hovN=null; if(opts.onHover) opts.onHover(null); }
    sizeLabels(); frameView(instant); dirty=true;
    if(opts.onMode) opts.onMode(m,curFloor);
  }
  function flyToUnit(u){
    var g=levels[u.level], t=new THREE.Vector3(u.center.x,g.userData.base+0.6,u.center.z);
    var dir=camera.position.clone().sub(controls.target); if(dir.lengthSq()<1) dir.set(0.32,0.86,0.56); dir.normalize();
    if(dir.y<0.62){ dir.y=0.62; var hz=Math.sqrt(1-0.62*0.62), l=Math.hypot(dir.x,dir.z)||1; dir.x=dir.x/l*hz; dir.z=dir.z/l*hz; }
    flyTo(t,t.clone().addScaledVector(dir,34*fitK),900);
  }
  function select(n,o){ o=o||{};
    selN=(n==null||!LOTS[n])?null:n;
    if(selN!==null){
      var l=LOTS[selN];
      if(o.from!=='3d'&&(mode!=='floor'||curFloor!==l.etage)) setMode('floor',l.etage,false);
      var u=UNITS.filter(function(x){ return x.n===selN&&x.level===FLOORLV[curFloor]; })[0]||UNITS.filter(function(x){ return x.n===selN&&!x.upper; })[0];
      if(u&&o.fly!==false) flyToUnit(u);
    }
    styleUnits(); if(opts.onSelect&&!o.silent) opts.onSelect(selN);
  }
  function setHover(n,e){ if(n===hovN) return; hovN=n; styleUnits(); canvas.style.cursor=(n!==null)?'pointer':''; if(opts.onHover) opts.onHover(n===null?null:{kind:'unit',n:n,x:e&&e.clientX,y:e&&e.clientY}); }

  // pointer: a short press without drag picks; hover is read once per frame
  var ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), down=null, hovEv=null, lastFloorHover=0;
  function levelOf(o){ while(o&&levels.indexOf(o)<0) o=o.parent; return o?levels.indexOf(o):-1; }
  function rayAt(e){ var r=canvas.getBoundingClientRect(); ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera); }
  function floorUnder(e){ rayAt(e); var objs=[2,3,4,5,6].map(function(i){ return levels[i+OFF]; });
    var hits=ray.intersectObjects(objs,true); for(var i=0;i<hits.length;i++){ var o=hits[i].object; if(!o.visible||(o.material&&o.material.transparent&&o.material.opacity<0.3)) continue; var lv=levelOf(o); if(LVFLOOR[lv]) return LVFLOOR[lv]; return null; } return null; }
  function unitUnder(e){ rayAt(e); var vis=PICK.filter(function(m){ var g=m.parent; return g.visible&&g.parent.visible; }); var h=ray.intersectObjects(vis,false)[0]; return h?h.object.userData.u.n:null; }
  canvas.addEventListener('pointerdown',function(e){ down={x:e.clientX,y:e.clientY,t:performance.now()}; fly=null; if(opts.onInteract) opts.onInteract(); });
  canvas.addEventListener('pointerup',function(e){ if(!down) return; var d=Math.hypot(e.clientX-down.x,e.clientY-down.y), dt=performance.now()-down.t; down=null; if(d>7||dt>650) return;
    if(mode==='building'){ var f=floorUnder(e); if(f){ setMode('floor',f,false); if(opts.onFloorPick) opts.onFloorPick(f); } return; }
    var n=unitUnder(e); if(n!==null) select(n,{from:'3d',fly:false}); else if(selN!==null) select(null); });
  canvas.addEventListener('pointermove',function(e){ if(e.pointerType==='mouse'&&!down) hovEv=e; });
  canvas.addEventListener('pointerleave',function(){ hovEv=null; if(mode==='building'){ canvas.style.cursor=''; if(opts.onHover) opts.onHover(null); } else setHover(null); });
  function doHover(e){
    if(mode==='building'){ var now=performance.now(); if(now-lastFloorHover<140){ hovEv=e; return; } lastFloorHover=now; var f=floorUnder(e); canvas.style.cursor=f?'pointer':''; if(opts.onHover) opts.onHover(f?{kind:'floor',f:f,x:e.clientX,y:e.clientY}:null); return; }
    var n=unitUnder(e); if(n!==hovN) setHover(n,e); else if(n!==null&&opts.onHover) opts.onHover({kind:'unit',n:n,x:e.clientX,y:e.clientY});
  }

  // zoom: buttons always; the mouse wheel only once the viewer is in use (or with Ctrl/⌘), so the page keeps scrolling
  var active=false;
  function zoomBy(f){ var v=camera.position.clone().sub(controls.target), L=v.length(), nl=Math.min(controls.maxDistance,Math.max(controls.minDistance,L*f)); camera.position.copy(controls.target).addScaledVector(v.normalize(),nl); controls.update(); dirty=true; }
  var host=canvas.parentNode;
  host.addEventListener('pointerdown',function(){ active=true; },true);
  host.addEventListener('pointerleave',function(){ active=false; });
  host.addEventListener('wheel',function(e){ var ok=active||e.ctrlKey||e.metaKey; controls.enableZoom=ok||!!opts.touch; if(!ok&&opts.onWheelHint) opts.onWheelHint(); },{capture:true,passive:true});

  function resize(){ var w=canvas.clientWidth||300, h=canvas.clientHeight||300;
    renderer.setSize(w,h,false); camera.fov=38; camera.aspect=w/h; camera.updateProjectionMatrix();
    fitK=Math.max(1,1.276*h/Math.max(160,w)); sizeLabels(); dirty=true; }
  if(window.ResizeObserver) new ResizeObserver(function(){ resize(); }).observe(canvas); else window.addEventListener('resize',resize);
  if(window.IntersectionObserver) new IntersectionObserver(function(es){ visible=es[es.length-1].isIntersecting; if(visible) dirty=true; }).observe(canvas);
  resize();
  controls.addEventListener('change',function(){ dirty=true; });

  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ease(t){ return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
  var SUNP=[sun.position.clone(), new THREE.Vector3(-sun.position.x,sun.position.y,-sun.position.z)], sunSide=0, sunFrom=null, sunT0=null;
  function sunFollow(){ if(opts.sunFollow===false) return; var side=(camera.position.z<controls.target.z-4)?1:0;      // looking at the back: the sun comes round
    if(side!==sunSide){ sunSide=side; sunFrom=sun.position.clone(); sunT0=performance.now(); }
    if(sunT0!==null){ var k=Math.min(1,(performance.now()-sunT0)/700); sun.position.lerpVectors(sunFrom,SUNP[side],ease(k)); if(k>=1) sunT0=null; dirty=true; } }
  function tick(){
    requestAnimationFrame(tick);
    if(!visible) return;
    sunFollow();
    levels.forEach(function(g){ var ty=targetY(g); if(Math.abs(g.position.y-ty)>0.002){ g.position.y=reduce?ty:g.position.y+(ty-g.position.y)*0.16; dirty=true; } });
    if(fly){ var k=Math.min(1,(performance.now()-fly.t0)/fly.ms), e=ease(k); controls.target.lerpVectors(fly.ft,fly.tt,e); camera.position.lerpVectors(fly.fp,fly.tp,e); if(k>=1) fly=null; dirty=true; }
    controls.update();
    if(hovEv){ var ev=hovEv; hovEv=null; doHover(ev); }
    if(dirty){ renderer.render(scene,camera); dirty=false; }
  }
  tick();

  var API={
    setView:function(v){ bview=(v==='rear'||v==='roof')?v:'front'; if(mode!=='building'){ if(selN!==null) select(null,{silent:false}); setMode('building',null,false); } else frameView(false); },
    view:function(){ return bview; },
    setMode:function(m,f){ if(selN!==null&&!(m==='floor'&&LOTS[selN]&&LOTS[selN].etage===f)) select(null,{silent:false}); setMode(m,f,false); },
    select:function(n){ select(n,{}); },
    setStatuses:function(list){ list.forEach(function(l){ LOTS[l.n]=l; }); applyStatuses(); },
    setFilter:function(set){ keep=set; styleUnits(); },
    zoom:zoomBy, reset:function(){ frameView(false); }, resize:resize,
    setLight:function(m){ setLight(m); }, light:function(){ return LIGHT; },
    mode:function(){ return {mode:mode,floor:curFloor}; },
    _debug:{renderer:renderer,scene:scene,camera:camera,controls:controls}
  };
  setTimeout(function(){ try{ build(opts.building); }catch(e){ msg.textContent="La maquette 3D n'a pas pu se construire sur cet appareil."; if(window.console) console.error(e); } },30);
  return API;
}
})();
