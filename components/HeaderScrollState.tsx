"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Flags the document once the page is scrolled so the fixed header can turn solid, and reveals [data-reveal] blocks. */
export function HeaderScrollState() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const sync = () => { frame = 0; root.toggleAttribute("data-scrolled", window.scrollY > 24); };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(sync); };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    let observer: IntersectionObserver | undefined;
    if (reduce || !("IntersectionObserver" in window)) targets.forEach(el => el.classList.add("is-in"));
    else {
      root.classList.add("sx-motion");
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); observer?.unobserve(entry.target); }
      }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
      targets.forEach(el => observer!.observe(el));
    }
    return () => { window.removeEventListener("scroll", onScroll); if (frame) cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [pathname]);
  return null;
}
