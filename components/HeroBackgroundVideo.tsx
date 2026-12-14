"use client";
import { useEffect, useRef } from "react";

export function HeroBackgroundVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let disposed = false;
    let pending = false;

    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const sync = () => {
      if (disposed) return;
      if (document.hidden || !visible || reduced.matches) {
        video.pause();
        return;
      }
      if (!video.getAttribute("src")) {
        // A new URL avoids cached copies of the incomplete mobile MP4.
        video.src = window.innerWidth <= 800 ? "/videos/targa-hero-mobile-v2.mp4" : "/videos/targa-hero.mp4";
        video.load();
      }
      if (pending || !video.paused) return;
      pending = true;
      void video.play().catch(() => {
        // Keep the poster when the browser blocks autoplay; retry on interaction.
      }).finally(() => { pending = false; });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    video.addEventListener("loadeddata", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    // Mobile power-saving policies may require a real gesture before playback.
    document.addEventListener("touchend", sync, { passive: true });
    document.addEventListener("click", sync);
    reduced.addEventListener("change", sync);
    sync();
    return () => {
      disposed = true;
      observer.disconnect();
      video.pause();
      video.removeEventListener("loadeddata", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("touchend", sync);
      document.removeEventListener("click", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <video ref={ref} className="alt-hero-background-video" autoPlay muted loop playsInline preload="metadata" poster="/videos/targa-hero-poster.webp" aria-hidden="true" disablePictureInPicture/>;
}
