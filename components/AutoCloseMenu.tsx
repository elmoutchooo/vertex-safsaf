"use client";

import { LanguageLink } from "./LanguageLink";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type MenuLink = { href: string; label: string };

export function AutoCloseMenu({ className, links, label = "MENU" }: { className: string; links: MenuLink[]; label?: string }) {
  const search=useSearchParams();const pathname=usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [open,setOpen]=useState(false);
  const close = () => {menuRef.current?.removeAttribute("open");setOpen(false);};
  useEffect(()=>{close();},[pathname,search]);
  useEffect(()=>{
    if(!open)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    const resize=()=>{const menu=menuRef.current;if(menu&&getComputedStyle(menu).display==="none")close();};
    window.addEventListener("resize",resize);
    return()=>{document.body.style.overflow=previous;window.removeEventListener("resize",resize);};
  },[open]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current?.open && !menuRef.current.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if(!menuRef.current?.open)return;
      if (event.key === "Escape") {close();menuRef.current?.querySelector("summary")?.focus();}
      if(event.key==="Tab"){
        const items=Array.from(menuRef.current.querySelectorAll<HTMLElement>('summary,a[href],button:not([tabindex="-1"])'));
        const first=items[0],last=items[items.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return <details ref={menuRef} className={className} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary aria-expanded={open}>{label} <span>＋</span></summary>
    <button type="button" className="mobile-menu-backdrop" tabIndex={-1} aria-label="Fermer / Close menu" onClick={close}/>
    <nav className="mobile-menu-panel" aria-label="Mobile navigation">
      <button type="button" className="mobile-menu-close" onClick={()=>{close();menuRef.current?.querySelector("summary")?.focus();}}>Fermer / Close <span aria-hidden="true">×</span></button>
      {links.map((item) => ["Français","English"].includes(item.label)?<LanguageLink key={item.label} href={item.href} lang={item.label==="Français"?"fr":"en"} active={(search.get("lang")||"en")===(item.label==="Français"?"fr":"en")}>{item.label}</LanguageLink>:<a key={`${item.href}-${item.label}`} href={item.href} onClick={close}>{item.label}</a>)}
    </nav>
  </details>;
}
