// Rectilinear viewport of an equirectangular image. CPU fallback when WebGL is unavailable.
export function panoramaUV(x,y,width,height,yaw,pitch,fov,balanced){
 const aspect=width/height;
 const tan=Math.tan(fov*Math.PI/360)/(balanced?Math.max(1,aspect):1);
 const dx=(2*(x+.5)/width-1)*aspect*tan;
 const dy=(1-2*(y+.5)/height)*tan;
 const cp=Math.cos(pitch*Math.PI/180),sp=Math.sin(pitch*Math.PI/180);
 const py=dy*cp+sp,pz=cp-dy*sp;
 const cy=Math.cos(yaw*Math.PI/180),sy=Math.sin(yaw*Math.PI/180);
 return [((Math.atan2(dx*cy+pz*sy,-dx*sy+pz*cy)/(2*Math.PI)+.5)%1+1)%1,.5-Math.asin(Math.max(-1,Math.min(1,py/Math.hypot(dx,dy,1))))/Math.PI];
}
export function renderPanorama(source,sw,sh,width,height,view,balanced){
 const output=new Uint8ClampedArray(width*height*4);
 const aspect=width/height,tan=Math.tan(view.fov*Math.PI/360)/(balanced?Math.max(1,aspect):1);
 const cp=Math.cos(view.pitch*Math.PI/180),sp=Math.sin(view.pitch*Math.PI/180),cy=Math.cos(view.yaw*Math.PI/180),sy=Math.sin(view.yaw*Math.PI/180);
 for(let y=0;y<height;y++){
  const dy=(1-2*(y+.5)/height)*tan,py=dy*cp+sp,pz=cp-dy*sp;
  for(let x=0;x<width;x++){
   const dx=(2*(x+.5)/width-1)*aspect*tan;
   const u=((Math.atan2(dx*cy+pz*sy,-dx*sy+pz*cy)/(2*Math.PI)+.5)%1+1)%1;
   const v=.5-Math.asin(Math.max(-1,Math.min(1,py/Math.sqrt(dx*dx+dy*dy+1))))/Math.PI;
   const sx=u*sw-.5,syy=Math.max(0,Math.min(sh-1,v*sh-.5)),fx=Math.floor(sx),fy=Math.floor(syy),ax=sx-fx,ay=syy-fy;
   const x0=(fx+sw)%sw,x1=(x0+1)%sw,y1=Math.min(sh-1,fy+1);
   const a=(fy*sw+x0)*4,b=(fy*sw+x1)*4,c=(y1*sw+x0)*4,d=(y1*sw+x1)*4,o=(y*width+x)*4;
   for(let k=0;k<3;k++)output[o+k]=(source[a+k]*(1-ax)+source[b+k]*ax)*(1-ay)+(source[c+k]*(1-ax)+source[d+k]*ax)*ay;
   output[o+3]=255;
  }
 }
 return output;
}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 let pixels,sw,sh;
 self.onmessage=({data})=>{
  try{
   if(data.type==='source'){pixels=new Uint8ClampedArray(data.buffer);sw=data.width;sh=data.height;return;}
   if(!pixels)return;
   const out=renderPanorama(pixels,sw,sh,data.width,data.height,data.view,data.balanced);
   self.postMessage({id:data.id,width:data.width,height:data.height,buffer:out.buffer},[out.buffer]);
  }catch{self.postMessage({error:true});}
 };
}
