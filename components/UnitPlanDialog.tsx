"use client";
import { useEffect, useRef, useState } from "react";

type Props = { unitNumber: string; typeNumber: number; kind?: "duplex" | "apartment" | "villa"; planSrc?: string; planLabel?: string; schematic?: boolean; fr: boolean; onClose: () => void };
export function UnitPlanDialog({ unitNumber, typeNumber, kind = "duplex", planSrc, planLabel, schematic = false, fr, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [size, setSize] = useState({ width: 1, height: 1 });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = dialog.current!;
    const overflow=document.body.style.overflow;document.body.style.overflow="hidden";node.showModal();
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(surface.current!);
    return () => { observer.disconnect(); node.close();document.body.style.overflow=overflow; previous?.focus(); };
  }, []);
  const width = Math.min(size.width, size.height * aspect) * zoom;
  const height = width / aspect;
  const src = planSrc || `/plans/${kind}/type-${typeNumber}.webp`;

  return <dialog className="unit-plan-dialog" ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="unit-plan-title">
    <header><div><small>{kind === "apartment" ? (fr ? "PLAN DE L’APPARTEMENT" : "APARTMENT FLOOR PLAN") : (fr ? "PLAN DU BIEN" : "PROPERTY FLOOR PLAN")}</small><h2 id="unit-plan-title">{unitNumber}</h2><p>Type {planLabel || typeNumber}{kind === "duplex" ? " · RDC + mezzanine" : ""}</p></div><button autoFocus className="unit-plan-close" onClick={onClose} aria-label={fr ? "Fermer le plan" : "Close floor plan"}>×</button></header>
    <div className="unit-plan-scroll" ref={surface}>
      {!loaded && !failed && <p role="status">{fr ? "Chargement du plan…" : "Loading floor plan…"}</p>}
      {failed ? <p role="alert">{fr ? "Impossible de charger le plan." : "Unable to load the floor plan."}<button onClick={() => { setFailed(false); setLoaded(false); }}>{fr ? "Réessayer" : "Retry"}</button></p> : <div className="unit-plan-canvas" style={{ width: Math.max(size.width, width), minHeight: Math.max(size.height, height) }}><div style={{position:"relative",width,height,flexShrink:0}}><img src={src} alt={`${unitNumber} — ${kind === "apartment" ? "Appartement" : kind === "villa" ? "Villa" : "Duplex"} type ${typeNumber}`} draggable={false} onLoad={event => {setAspect(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight);setLoaded(true);}} onError={() => setFailed(true)} style={{ width, height }} /></div></div>}
    </div>
    <footer><span>{schematic ? (fr ? "Vue 2D issue de la maquette · Limites indicatives, à confirmer sur le plan architecte" : "2D view from the model · Indicative boundaries; verify against architect’s plan") : kind === "apartment" ? (fr ? "Plan type fourni par l’architecte" : "Architect’s supplied type plan") : (fr ? "Plan type fourni · RDC à gauche, mezzanine à droite" : "Supplied type plan · Ground floor left, mezzanine right")}</span><div><button disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1, z - .5))} aria-label={fr ? "Dézoomer" : "Zoom out"}>−</button><button onClick={() => { setZoom(1); surface.current?.scrollTo(0, 0); }}>{Math.round(zoom * 100)}%</button><button disabled={zoom >= 4} onClick={() => setZoom(z => Math.min(4, z + .5))} aria-label={fr ? "Zoomer" : "Zoom in"}>+</button></div></footer>
  </dialog>;
}
