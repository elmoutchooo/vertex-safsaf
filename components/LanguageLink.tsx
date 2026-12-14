"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export function LanguageLink({lang,active,href,children}:{lang:Lang;active:boolean;href:string;children:React.ReactNode}) {
 const router=useRouter(),search=useSearchParams();
 const fallbackTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [pending,startTransition]=useTransition();
 const [requested,setRequested]=useState(false);
 useEffect(()=>{setRequested(false);if(fallbackTimer.current)clearTimeout(fallbackTimer.current);document.documentElement.lang=search.get('lang')==='fr'?'fr':'en';},[search]);
 useEffect(()=>()=>{if(fallbackTimer.current)clearTimeout(fallbackTimer.current);},[]);
 const busy=requested||pending;
 return <Link href={href} prefetch={false} replace scroll={false} className={`${active?'active':''} ${busy?'language-pending':''}`} aria-current={active?'true':undefined} aria-busy={busy} onClick={event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();if(active||busy)return;
   const url=new URL(window.location.href);url.searchParams.set('lang',lang);
   setRequested(true);fallbackTimer.current=setTimeout(()=>window.location.replace(url.href),8000);startTransition(()=>router.replace(`${url.pathname}${url.search}${url.hash}`,{scroll:false}));
 }}><span>{children}</span>{busy&&<span className="language-feedback" role="status">{lang==='fr'?'Chargement…':'Loading…'}</span>}</Link>;
}
