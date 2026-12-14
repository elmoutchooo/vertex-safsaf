"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function SiteMotion() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const [sectionIndex, setSectionIndex] = useState(1);
  const [sectionCount, setSectionCount] = useState(6);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    document.documentElement.lang = search.get("lang") === "fr" ? "fr" : "en";
    try {
      const restore=JSON.parse(sessionStorage.getItem("altarys-restore-scroll")||"null");
      if(restore?.path===location.pathname+location.search){sessionStorage.removeItem("altarys-restore-scroll");requestAnimationFrame(()=>window.scrollTo({top:restore.y,behavior:"instant"}));}
    } catch {}
    const remember = (event:MouseEvent) => {
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const link=event.target instanceof Element?event.target.closest("a"):null;
      if(!link||link.target==="_blank"||link.hasAttribute("download")||link.hasAttribute("data-return-navigation"))return;
      const next=new URL(link.href,location.href);
      if(next.origin!==location.origin||next.pathname===location.pathname)return;
      try{
        // A normal link to an ancestor must not reverse the existing return chain.
        let ancestor=location.pathname;
        const seen=new Set<string>();
        for(let depth=0;depth<12&&!seen.has(ancestor);depth++){
          seen.add(ancestor);
          const parent=JSON.parse(sessionStorage.getItem("altarys-return-v2:"+ancestor)||"null");
          if(!parent||Date.now()-parent.at>=1800000||typeof parent.from!=="string")break;
          const parentUrl=new URL(parent.from,location.origin);
          if(parentUrl.origin!==location.origin)break;
          if(parentUrl.pathname===next.pathname)return;
          ancestor=parentUrl.pathname;
        }
        const record={to:next.pathname+next.search,from:location.pathname+location.search+location.hash,y:window.scrollY,at:Date.now()};sessionStorage.setItem("altarys-return-v2:"+next.pathname,JSON.stringify(record));}catch{}
    };
    document.addEventListener("click",remember,true);
    return()=>document.removeEventListener("click",remember,true);
  },[pathname,search]);

  useEffect(() => {
    setNavigating(false);
    document.body.classList.remove("route-loading");
  }, [pathname, search]);

  useEffect(() => {
    if (/\/(model|360)(?:\/|$)/.test(pathname) || pathname.startsWith("/admin")) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    root.classList.toggle("motion-ready", !reduceMotion);

    const chapters = Array.from(document.querySelectorAll<HTMLElement>(
      ".alt-hero, .alt-manifesto, .alt-signature, .alt-digital, .alt-collection, .visit-booking, .alt-contact"
    ));
    setSectionCount(Math.max(chapters.length, 1));
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const range = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const progress = Math.min(Math.max(window.scrollY / range, 0), 1);
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
        const focus = window.scrollY + window.innerHeight * .52;
        let active = 0;
        chapters.forEach((chapter, index) => {
          if (chapter.offsetTop <= focus) active = index;
        });
        setSectionIndex(active + 1);
        if (!reduceMotion && window.innerWidth > 900) root.style.setProperty("--page-y", `${Math.min(window.scrollY * .055, 52)}px`);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
      root.classList.remove("motion-ready");
      root.style.removeProperty("--page-y");
    };
  }, [pathname]);

  useEffect(() => {
    let fallback = 0;
    const start = () => {
      setNavigating(true);
      document.body.classList.add("route-loading");
      window.clearTimeout(fallback);
      fallback = window.setTimeout(() => {
        setNavigating(false);
        document.body.classList.remove("route-loading");
      }, 2200);
    };
    const finish = () => {
      setNavigating(false);
      document.body.classList.remove("route-loading");
    };
    const hrefFrom = (target: EventTarget | null) => target instanceof Element ? target.closest("a")?.href : undefined;
    const isInternal = (href?: string) => {
      if (!href) return false;
      const url = new URL(href, location.href);
      return url.origin === location.origin && (url.pathname !== location.pathname || url.search !== location.search) && !url.pathname.startsWith("/admin");
    };
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = hrefFrom(event.target);
      const link=event.target instanceof Element?event.target.closest("a"):null;
      if (link?.target!=="_blank"&&!link?.hasAttribute("download")&&isInternal(href)) start();
    };
    document.addEventListener("click", click, true);
    window.addEventListener("pageshow", finish);
    window.addEventListener("popstate", start);
    return () => {
      window.clearTimeout(fallback);
      document.removeEventListener("click", click, true);
      window.removeEventListener("pageshow", finish);
      window.removeEventListener("popstate", start);
    };
  }, []);

  if (/\/(model|360)(?:\/|$)/.test(pathname) || pathname.startsWith("/admin")) return null;

  return <>
    <span ref={progressRef} className="site-scroll-progress" aria-hidden="true" />
    <div className="site-section-index" aria-hidden="true"><strong>{String(sectionIndex).padStart(2, "0")}</strong><i /><small>{String(sectionCount).padStart(2, "0")}</small></div>
    <div className={`route-curtain ${navigating ? "active" : ""}`} aria-hidden="true"><span>ALTARYS</span><i /></div>
    <div className={`route-progress ${navigating ? "active" : ""}`} aria-hidden="true"><i /></div>
  </>;
}
