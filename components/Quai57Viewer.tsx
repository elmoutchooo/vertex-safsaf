"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import "@/app/quai57.css";

/** One apartment as the Le Quai 57 3D engine expects it (public/quai57/js/maquette3d.js). */
type Lot = { n: number; etage: number; typologie: string; interieur: number; terrasse: number; statut: "disponible" | "reserve" | "vendu"; prix: number; categorie?: string };
export type Quai57Unit = { unitNumber: string; floor: string; type: string; price: number; status: string; interiorSurface: number | null; terraceSurface: number | null; surface: number };

type Api = {
  setMode(mode: "building" | "exploded" | "floor", floor?: number | null): void;
  setView(view: "front" | "rear" | "roof"): void;
  setLight(light: "day" | "night"): void;
  setFilter(keep: Record<number, boolean> | null): void;
  select(n: number | null): void;
  zoom(factor: number): void;
  reset(): void;
  resize?(): void;
};
type Hover = { kind: "floor"; f: number; x: number; y: number } | { kind: "unit"; n: number; x: number; y: number } | null;
declare global { interface Window { LQ3D?: { start(opts: Record<string, unknown>): Api | null }; THREE?: unknown } }

const CATEGORY_COLORS: Record<string, string> = { "Accès": "#bfc7d0", Confort: "#7bbce3", "Privilège": "#86caa3", Premium: "#f1c761", Signature: "#b69add" };
const STATUS = { disponible: { fr: "Disponible", en: "Available" }, reserve: { fr: "Réservé", en: "Reserved" }, vendu: { fr: "Vendu", en: "Sold" } } as const;
const FLOORS = [5, 4, 3, 2, 1, -1, -2];

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[data-lq57="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = false; s.dataset.lq57 = src;
    s.onload = () => resolve(); s.onerror = () => reject(new Error(src));
    document.head.appendChild(s);
  });
}
const toStatut = (s: string): Lot["statut"] => s === "SOLD" ? "vendu" : s === "RESERVED" ? "reserve" : "disponible";

export function Quai57Viewer({ units, lang, backHref, enquireHref, home }: { units: Quai57Unit[]; lang: Lang; backHref: string; enquireHref: string; home: string }) {
  const fr = lang === "fr";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<Api | null>(null);
  const [lots, setLots] = useState<Lot[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"building" | "exploded" | "floor">("building");
  const [floor, setFloor] = useState<number | null>(null);
  const [view, setView] = useState<"front" | "rear" | "roof">("front");
  const [light, setLight] = useState<"day" | "night">("day");
  const [selected, setSelected] = useState<number | null>(null);
  const [rooms, setRooms] = useState<"all" | "1" | "2" | "3">("all");
  const [hover, setHover] = useState<Hover>(null);

  const byN = useMemo(() => Object.fromEntries(lots.map(l => [l.n, l])), [lots]);
  const money = (v: number) => "MAD " + new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { maximumFractionDigits: 0 }).format(v);
  const m2 = (v: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-US", { maximumFractionDigits: 2 }).format(v) + " m²";
  const floorName = (f: number) => f < 0 ? (fr ? `Sous-sol ${-f}` : `Basement ${-f}`) : f === 1 ? (fr ? "1er étage" : "1st floor") : fr ? `${f}e étage` : `${f}${f === 2 ? "nd" : f === 3 ? "rd" : "th"} floor`;

  // Lots: geometry-side data (typology wording, category) from the residence file, prices and status from our database.
  useEffect(() => {
    let alive = true;
    fetch("/quai57/data/lots.json").then(r => r.json()).then((base: Lot[]) => {
      const db = new Map(units.map(u => [Number(u.unitNumber.replace(/\D/g, "")), u]));
      const merged = base.map(l => { const u = db.get(l.n); return u ? { ...l, prix: u.price, statut: toStatut(u.status), interieur: u.interiorSurface ?? l.interieur, terrasse: u.terraceSurface ?? l.terrasse } : l; });
      if (alive) setLots(merged);
    }).catch(() => alive && setError(fr ? "Les appartements n’ont pas pu être chargés." : "Apartments could not be loaded."));
    return () => { alive = false; };
  }, [units, fr]);

  useEffect(() => {
    if (!lots.length || apiRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        await loadScript("/quai57/js/three.min.js");
        await loadScript("/quai57/js/OrbitControls.js");
        await loadScript("/quai57/js/maquette3d.js");
        const [building, contours] = await Promise.all([fetch("/quai57/data/building.json").then(r => r.json()), fetch("/quai57/data/contours.json").then(r => r.json())]);
        await document.fonts?.load('600 44px "Manrope Variable"').catch(() => null);
        if (cancelled || !canvasRef.current || !window.LQ3D) return;
        window.LQ3D.start({
          canvas: canvasRef.current, building, contours, lots,
          logo: "/quai57/img/le-quai-57-clair.svg",
          touch: matchMedia("(pointer: coarse)").matches,
          status: (t: string) => { if (t) setError(t); },
          ready: (api: Api) => { if (cancelled) return; apiRef.current = api; setReady(true); },
          onSelect: (n: number | null) => setSelected(n),
          onHover: (h: Hover) => setHover(h),
          onMode: (m: "building" | "exploded" | "floor", f: number | null) => { setMode(m); setFloor(m === "floor" ? f : null); setHover(null); },
        });
      } catch {
        if (!cancelled) setError(fr ? "La maquette 3D n’a pas pu se charger. Rechargez la page." : "The 3D model could not load. Please reload.");
      }
    })();
    return () => { cancelled = true; };
  }, [lots, fr]);

  useEffect(() => {
    const api = apiRef.current; if (!api) return;
    if (rooms === "all") { api.setFilter(null); return; }
    const keep: Record<number, boolean> = {};
    lots.forEach(l => { const bed = (l.typologie.match(/(\d+) chambre/) || [])[1]; if (bed === rooms) keep[l.n] = true; });
    api.setFilter(keep);
  }, [rooms, lots, ready]);

  const lot = selected !== null ? byN[selected] : undefined;
  const floorLots = floor !== null && floor > 0 ? lots.filter(l => l.etage === floor) : [];
  const available = lots.filter(l => l.statut === "disponible").length;
  const statusClass = (s: Lot["statut"]) => s === "vendu" ? "sold" : s === "reserve" ? "reserved" : "available";
  const caption = mode === "floor" && floor !== null ? floorName(floor) : mode === "exploded" ? (fr ? "Vue éclatée" : "Exploded view") : (fr ? "Vue d’ensemble" : "Overview");

  return <main className="q57 vx">
    <header className="vx-bar">
      <a className="vx-back" href={backHref} aria-label={fr ? "Retour à la résidence" : "Back to the residence"}><Icon name="back"/><span>{fr ? "Retour" : "Back"}</span></a>
      <a className="vx-title" href={home}><span><strong>Le Quai 57</strong><small>{fr ? "Maquette 3D" : "3D model"} · {available} / {lots.length || 57} {fr ? "disponibles" : "available"}</small></span></a>
      <div className="vx-bar-end">
        <a className="vx-cta" href={enquireHref}>{fr ? "Prendre rendez-vous" : "Book a visit"}</a>
      </div>
    </header>

    <div className="q57-stage">
      <canvas ref={canvasRef} className="q57-canvas" aria-label={fr ? "Maquette 3D du Quai 57" : "Le Quai 57 3D model"}/>
      {!ready && <div className="q57-loading">{error || (fr ? "Chargement de la maquette 3D…" : "Loading the 3D model…")}</div>}
    </div>

    <aside className="q57-panel vx-panel">
      <div className="q57-group"><span>{fr ? "Vue" : "View"}</span>
        <div className="vx-seg">
          <button aria-pressed={mode !== "exploded"} onClick={() => apiRef.current?.setMode("building")}>{fr ? "Immeuble" : "Building"}</button>
          <button aria-pressed={mode === "exploded"} onClick={() => apiRef.current?.setMode("exploded")}>{fr ? "Vue éclatée" : "Exploded"}</button>
        </div>
      </div>
      {mode === "building" && <div className="q57-group"><span>{fr ? "Côté" : "Side"}</span>
        <div className="vx-seg">
          {(["front", "rear", "roof"] as const).map(v => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); apiRef.current?.setView(v); }}>{v === "front" ? (fr ? "Avant" : "Front") : v === "rear" ? (fr ? "Arrière" : "Rear") : "Rooftop"}</button>)}
        </div>
      </div>}
      <div className="q57-group"><span>{fr ? "Lumière" : "Light"}</span>
        <div className="vx-seg">
          {(["day", "night"] as const).map(v => <button key={v} aria-pressed={light === v} onClick={() => { setLight(v); apiRef.current?.setLight(v); }}>{v === "day" ? (fr ? "Jour" : "Day") : (fr ? "Nuit" : "Night")}</button>)}
        </div>
      </div>
      <div className="q57-group"><span>{fr ? "Typologie" : "Bedrooms"}</span>
        <select value={rooms} onChange={e => setRooms(e.target.value as typeof rooms)}>
          <option value="all">{fr ? "Toutes" : "All"}</option>
          <option value="1">{fr ? "1 chambre" : "1 bedroom"}</option>
          <option value="2">{fr ? "2 chambres" : "2 bedrooms"}</option>
          <option value="3">{fr ? "3 chambres" : "3 bedrooms"}</option>
        </select>
      </div>
      {floorLots.length > 0 && <div className="q57-group"><span>{fr ? "Appartements" : "Apartments"} · {floorName(floor!)}</span>
        <div className="q57-units">{floorLots.map(l => <button key={l.n} className={statusClass(l.statut)} aria-pressed={selected === l.n} onClick={() => apiRef.current?.select(l.n)} title={l.typologie}>{l.n}</button>)}</div>
      </div>}
      <ul className="q57-legend">{Object.entries(STATUS).map(([k, v]) => <li key={k} data-status={k}>{fr ? v.fr : v.en}</li>)}</ul>
    </aside>

    <div className="vx-info"><small>{fr ? "Maquette interactive" : "Interactive model"}</small><h1>{caption}</h1><p>{mode === "floor" ? (fr ? "Sélectionnez un appartement" : "Select an apartment") : (fr ? "Cliquez sur un étage · Glissez pour pivoter" : "Click a floor · Drag to rotate")}</p></div>

    <div className="vx-tools">
      <button onClick={() => apiRef.current?.zoom(.8)} aria-label={fr ? "Zoom avant" : "Zoom in"} title={fr ? "Zoom avant" : "Zoom in"}><Icon name="plus"/></button>
      <button onClick={() => apiRef.current?.zoom(1.25)} aria-label={fr ? "Zoom arrière" : "Zoom out"} title={fr ? "Zoom arrière" : "Zoom out"}><Icon name="minus"/></button>
      <button onClick={() => { apiRef.current?.select(null); apiRef.current?.setMode("building"); apiRef.current?.reset(); }} aria-label={fr ? "Recentrer la vue" : "Reset view"} title={fr ? "Recentrer la vue" : "Reset view"}><Icon name="home"/></button>
    </div>

    <div className="vx-levels" aria-label={fr ? "Niveau de la maquette" : "Model layer"}>
      <button aria-pressed={mode !== "floor"} className={mode !== "floor" ? "active" : ""} onClick={() => { apiRef.current?.select(null); apiRef.current?.setMode("building"); }}>{fr ? "Ensemble" : "Overview"}</button>
      {FLOORS.map(f => { const count = lots.filter(l => l.etage === f).length; return <button key={f} aria-pressed={mode === "floor" && floor === f} className={mode === "floor" && floor === f ? "active" : ""} onClick={() => apiRef.current?.setMode("floor", f)} title={floorName(f)}>{f < 0 ? `SS${-f}` : f === 1 ? (fr ? "1er" : "1st") : `${f}${fr ? "e" : "th"}`}{count > 0 && <small>{count}</small>}</button>; })}
    </div>

    {lot && <aside className="vx-card" aria-live="polite">
      <button onClick={() => apiRef.current?.select(null)} aria-label={fr ? "Fermer" : "Close"}><Icon name="close"/></button>
      <small>{fr ? "Votre sélection" : "Your selection"}</small>
      <strong>{fr ? "Appartement" : "Apartment"} N° {lot.n}</strong>
      {lot.categorie && <span className="vx-card-cat"><em style={{ background: CATEGORY_COLORS[lot.categorie] || "#ccc" }}/>{lot.categorie}</span>}
      <b className={statusClass(lot.statut)}>{STATUS[lot.statut][fr ? "fr" : "en"]}</b>
      <dl className="vx-card-details">
        <div><dt>{fr ? "Intérieur" : "Interior"}</dt><dd>{m2(lot.interieur)}</dd></div>
        <div><dt>{fr ? "Terrasse" : "Terrace"}</dt><dd>{m2(lot.terrasse)}</dd></div>
        <div><dt>{fr ? "Surface totale" : "Total area"}</dt><dd>{m2(lot.interieur + lot.terrasse)}</dd></div>
        <div><dt>{fr ? "Niveau" : "Floor"}</dt><dd>{floorName(lot.etage)}</dd></div>
        <div><dt>Type</dt><dd>{lot.typologie}</dd></div>
      </dl>
      {lot.statut === "disponible" && lot.prix > 0 && <div className="vx-card-price"><small>{fr ? "Prix du bien" : "Property price"}</small><strong>{money(lot.prix)}</strong><span>{money(Math.round(lot.prix / (lot.interieur + lot.terrasse)))}/m² · {m2(lot.interieur + lot.terrasse)}</span></div>}
      <div className="vx-card-actions">
        <a className="vx-primary" href={enquireHref}>{fr ? "Demander une visite" : "Request a viewing"}</a>
        <button onClick={() => apiRef.current?.select(null)}>{fr ? "Retour à la maquette" : "Return to model"}</button>
      </div>
    </aside>}

    {hover && <div className="q57-tip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
      {hover.kind === "floor" ? <><b>{floorName(hover.f)}</b>{hover.f > 0 && <> · {lots.filter(l => l.etage === hover.f).length} {fr ? "appartements" : "apartments"}</>}</>
        : byN[hover.n] ? <><b>N° {hover.n}</b> · {byN[hover.n].typologie} · {STATUS[byN[hover.n].statut][fr ? "fr" : "en"]}</> : null}
    </div>}
  </main>;
}

function Icon({ name }: { name: "plus" | "minus" | "home" | "close" | "back" }) {
  const paths = { plus: "M12 5v14M5 12h14", minus: "M5 12h14", home: "M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6", close: "m6 6 12 12M18 6 6 18", back: "M19 12H5M11 6l-6 6 6 6" };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
