"use client";
import {useEffect,useState} from "react";
import { ArrowLeftIcon } from "./Icons";
export function BackLink({fallback,fr,className,onBack,feedback=true}:{fallback:string;fr:boolean;className?:string;onBack?:()=>void;feedback?:boolean}) {
 const [pending,setPending]=useState(false);
 useEffect(()=>{if(!pending)return;const timer=window.setTimeout(()=>setPending(false),8000);return()=>window.clearTimeout(timer);},[pending]);
 useEffect(()=>{
   const reset=()=>setPending(false);
   window.addEventListener("pageshow",reset);
   return()=>window.removeEventListener("pageshow",reset);
 },[]);
 const buttonClass=["site-back-link",className].filter(Boolean).join(" ");
 const [source,setSource]=useState<{from:string;y:number}|null>(null);
 useEffect(()=>{
   try{const saved=JSON.parse(sessionStorage.getItem("altarys-return-v2:"+location.pathname)||"null");if(saved&&Date.now()-saved.at<1800000&&saved.from.startsWith('/')&&!saved.from.startsWith('//')){setSource(saved);return;}}catch{}
   if(document.referrer){const previous=new URL(document.referrer);if(previous.origin===location.origin&&previous.pathname!==location.pathname&&!/\/(model|360)(?:\/|$)/.test(previous.pathname))setSource({from:previous.pathname+previous.search+previous.hash,y:0});}
 },[]);
 const content=<>{pending ? <i className="back-link-spinner" aria-hidden="true"/> : <ArrowLeftIcon/>}<span aria-live={feedback?"polite":undefined}>{pending?(fr?"Retour…":"Back…"):(fr?"Retour":"Back")}</span></>;
 if(onBack)return <button type="button" className={buttonClass} onClick={onBack}>{content}</button>;
 return <a data-return-navigation="true" href={source?.from||fallback} className={buttonClass} aria-busy={pending || undefined} data-pending={pending || undefined} aria-label={fr?'Retour à la page précédente':'Back to previous page'} onClick={event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(pending){event.preventDefault();return;}
  if(feedback)setPending(true);
  if(source){event.preventDefault();try{const dest=new URL(source.from,location.origin);sessionStorage.setItem("altarys-restore-scroll",JSON.stringify({path:dest.pathname+dest.search,y:source.y}));}catch{}window.location.replace(source.from);return;}

 }}>{content}</a>;
}
