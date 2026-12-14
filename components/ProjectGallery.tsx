"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type GalleryImage = { id: number; url: string; title: string | null };

export function ProjectGallery({ images, projectName, fr }: { images: GalleryImage[]; projectName: string; fr: boolean }) {
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = selected !== null;
  const current = selected === null ? null : images[selected];
  const move = (direction: number) => setSelected(index => index === null ? null : (index + direction + images.length) % images.length);

  useEffect(() => {
    if (!open) return;
    const modal = dialog.current;
    const previousOverflow = document.body.style.overflow;
    modal?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      modal?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return <>
    <div className={`gallery-grid ${images.length === 1 ? "gallery-grid-single" : ""}`}>
      {images.map((item, index) => <figure key={item.id} className={index === 0 ? "gallery-main" : ""}>
        <button type="button" className="gallery-open" onClick={() => setSelected(index)} aria-label={`${fr ? "Agrandir" : "Enlarge"} : ${item.title || projectName}`} aria-haspopup="dialog">
          <Image src={item.url} alt={item.title || projectName} loading="lazy" decoding="async" fill sizes={images.length === 1 ? "100vw" : index === 0 ? "65vw" : "35vw"} unoptimized />
          <span className="gallery-enlarge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></span>
        </button>
        <figcaption>{item.title}</figcaption>
      </figure>)}
    </div>
    <dialog ref={dialog} className="project-lightbox" aria-label={fr ? "Galerie photos agrandies" : "Enlarged photo gallery"}
      onCancel={() => setSelected(null)}
      onClick={event => { if (event.target === event.currentTarget) setSelected(null); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
        if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
      }}>
      <button type="button" className="lightbox-close" autoFocus onClick={() => setSelected(null)} aria-label={fr ? "Fermer" : "Close"}>×</button>
      {current && <>
        <figure className="lightbox-photo">
          <img src={current.url} alt={current.title || projectName} />
          <figcaption aria-live="polite">{current.title || projectName}<span>{(selected ?? 0) + 1} / {images.length}</span></figcaption>
        </figure>
        {images.length > 1 && <>
          <button type="button" className="lightbox-prev" onClick={() => move(-1)} aria-label={fr ? "Photo précédente" : "Previous photo"}>‹</button>
          <button type="button" className="lightbox-next" onClick={() => move(1)} aria-label={fr ? "Photo suivante" : "Next photo"}>›</button>
        </>}
      </>}
    </dialog>
  </>;
}
