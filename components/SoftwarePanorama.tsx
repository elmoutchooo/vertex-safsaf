"use client";
import {useEffect,useRef,useState} from 'react';
import {boundedPanoramaSize} from '@/lib/panorama-view';
type View={yaw:number;pitch:number;fov:number};
export function SoftwarePanorama({url,fallbackUrl,previewUrl,onRetry,view,balanced,fr}:{url:string;fallbackUrl?:string;previewUrl?:string;onRetry:()=>void;view:View;balanced:boolean;fr:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 const latest=useRef(view);latest.current=view;
 const request=useRef<(detail?:boolean)=>void>(()=>{});
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [previewOnly,setPreviewOnly]=useState(false);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  let disposed=false,worker:Worker|undefined,busy=false,pending=false,detail=false,sequence=0;
  let timer:ReturnType<typeof setTimeout>|undefined,loadTimer:ReturnType<typeof setTimeout>|undefined;
  const context=canvas.getContext('2d',{alpha:false});
  setStatus('loading');setPreviewOnly(false);
  const img=new Image();img.crossOrigin='anonymous';img.decoding='async';
  const draw=(full=false)=>{
   if(disposed||!worker||!context)return;detail=full;
   if(busy){pending=true;return;}
   const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
   const ratio=Math.min(window.devicePixelRatio||1,2,(full?1920:800)/Math.max(rect.width,rect.height));
   const width=Math.max(1,Math.round(rect.width*ratio)),height=Math.max(1,Math.round(rect.height*ratio));
   busy=true;pending=false;
   worker.postMessage({type:'render',id:++sequence,width,height,view:latest.current,balanced});
   if(!full){clearTimeout(timer);timer=setTimeout(()=>draw(true),180);}
  };
  request.current=draw;
  const observer=new ResizeObserver(()=>draw(false));observer.observe(canvas);
  const candidates=[...new Set([url,fallbackUrl,previewUrl].filter((value):value is string=>Boolean(value)))];
  let index=0;
  const next=()=>{
   if(disposed)return;
   clearTimeout(loadTimer);
   const candidate=candidates[index++];
   if(!candidate){setStatus('error');return;}
   img.onload=()=>{
    if(disposed)return;clearTimeout(loadTimer);
    const source=document.createElement('canvas');
    try{
     if(!context||!img.naturalWidth||!img.naturalHeight)throw new Error('Canvas unavailable');
     // Keep the fallback viable on phones without allocating an unrestricted RGBA image.
     const size=boundedPanoramaSize(img.naturalWidth,img.naturalHeight,4096);
     source.width=size.width;source.height=size.height;
     const ctx=source.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas unavailable');
     ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,size.width,size.height);
     const pixels=ctx.getImageData(0,0,size.width,size.height);
     worker=new Worker('/panorama-software-worker.js',{type:'module'});
     worker.onerror=()=>{if(!disposed)setStatus('error');busy=false;};
     worker.onmessage=({data})=>{
      if(disposed)return;busy=false;
      if(data.error){setStatus('error');return;}
      canvas.width=data.width;canvas.height=data.height;
      context.putImageData(new ImageData(new Uint8ClampedArray(data.buffer),data.width,data.height),0,0);
      canvas.dataset.panoramaSource=`${size.width}x${size.height}`;
      setStatus('ready');if(pending)draw(detail);
     };
     worker.postMessage({type:'source',width:size.width,height:size.height,buffer:pixels.data.buffer},[pixels.data.buffer]);
     setPreviewOnly(candidate===previewUrl&&candidate!==url);
     img.onload=img.onerror=null;img.src='';draw(true);
    }catch{worker?.terminate();worker=undefined;next();}
    finally{source.width=source.height=0;}
   };
   img.onerror=()=>{if(!disposed)next();};
   loadTimer=setTimeout(()=>{img.onload=img.onerror=null;img.src='';next();},30000);
   img.src=candidate;
  };
  next();
  return()=>{disposed=true;request.current=()=>{};clearTimeout(timer);clearTimeout(loadTimer);observer.disconnect();worker?.terminate();img.onload=img.onerror=null;img.src='';};
 },[url,fallbackUrl,previewUrl,balanced]);
 useEffect(()=>request.current(false),[view]);
 return <>
  <canvas ref={ref} aria-hidden="true" data-panorama-renderer="software-360" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',visibility:status==='ready'?'visible':'hidden'}}/>
  {status==='loading'&&<div className="pano-loader" role="status"><span>{fr?'Préparation de l’espace':'Preparing the space'}</span></div>}
  {status==='error'&&<div className="pano-error pano-retry" role="alert"><p>{fr?'Impossible d’afficher le panorama sur ce navigateur.':'Unable to display this panorama in this browser.'}</p><button type="button" onClick={onRetry}>{fr?'Réessayer':'Retry'}</button></div>}
  {status==='ready'&&previewOnly&&<div className="pano-detail-notice" role="status"><span>{fr?'Aperçu affiché · la version détaillée n’a pas pu être chargée.':'Preview shown · the detailed image could not load.'}</span><button type="button" onClick={onRetry}>{fr?'Réessayer':'Retry'}</button></div>}
 </>;
}
