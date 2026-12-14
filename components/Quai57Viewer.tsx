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

export function Quai57Viewer({ units, lang, backHref, enquireHref }: { units: Quai57Unit[]; lang: Lang; backHref: string; enquireHref: string }) {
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
  const money = (v: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-US", { maximumFractionDigits: 0 }).format(v) + " MAD";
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

  return <main className="q57">
    <header className="q57-bar">
      <a className="q57-back" href={backHref}>← {fr ? "Retour à la résidence" : "Back to the residence"}</a>
      <div className="q57-title"><strong>Le Quai 57</strong><span>{fr ? "Maquette 3D" : "3D model"} · {available} / {lots.length || 57} {fr ? "disponibles" : "available"}</span></div>
      <a className="q57-cta" href={enquireHref}>{fr ? "Prendre rendez-vous" : "Book a visit"}</a>
    </header>

    <div className="q57-stage">
      <canvas ref={canvasRef} className="q57-canvas" aria-label={fr ? "Maquette 3D du Quai 57" : "Le Quai 57 3D model"}/>
      {!ready && <div className="q57-loading">{error || (fr ? "Chargement de la maquette 3D…" : "Loading the 3D model…")}</div>}

      <aside className="q57-panel">
        <div className="q57-group"><span>{fr ? "Vue" : "View"}</span>
          <div className="q57-seg">
            <button aria-pressed={mode === "building"} onClick={() => apiRef.current?.setMode("building")}>{fr ? "Immeuble" : "Building"}</button>
            <button aria-pressed={mode === "exploded"} onClick={() => apiRef.current?.setMode("exploded")}>{fr ? "Vue éclatée" : "Exploded"}</button>
          </div>
        </div>
        {mode === "building" && <div className="q57-group"><span>{fr ? "Côté" : "Side"}</span>
          <div className="q57-seg">
            {(["front", "rear", "roof"] as const).map(v => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); apiRef.current?.setView(v); }}>{v === "front" ? (fr ? "Avant" : "Front") : v === "rear" ? (fr ? "Arrière" : "Rear") : "Rooftop"}</button>)}
          </div>
        </div>}
        <div className="q57-group"><span>{fr ? "Lumière" : "Light"}</span>
          <div className="q57-seg">
            {(["day", "night"] as const).map(v => <button key={v} aria-pressed={light === v} onClick={() => { setLight(v); apiRef.current?.setLight(v); }}>{v === "day" ? (fr ? "Jour" : "Day") : (fr ? "Nuit" : "Night")}</button>)}
          </div>
        </div>
        <div className="q57-group"><span>{fr ? "Étage" : "Floor"}</span>
          <div className="q57-floors">{FLOORS.map(f => <button key={f} aria-pressed={mode === "floor" && floor === f} onClick={() => apiRef.current?.setMode("floor", f)}>{f < 0 ? f : f === 1 ? (fr ? "1er" : "1st") : `${f}${fr ? "e" : "th"}`}</button>)}</div>
        </div>
        <div className="q57-group"><span>{fr ? "Typologie" : "Bedrooms"}</span>
          <select value={rooms} onChange={e => setRooms(e.target.value as typeof rooms)}>
            <option value="all">{fr ? "Toutes" : "All"}</option>
            <option value="1">{fr ? "1 chambre" : "1 bedroom"}</option>
            <option value="2">{fr ? "2 chambres" : "2 bedrooms"}</option>
            <option value="3">{fr ? "3 chambres" : "3 bedrooms"}</option>
          </select>
        </div>
        <ul className="q57-legend">{Object.entries(STATUS).map(([k, v]) => <li key={k} data-status={k}>{fr ? v.fr : v.en}</li>)}</ul>
      </aside>

      <div className="q57-zoom">
        <button aria-label="Zoom +" onClick={() => apiRef.current?.zoom(.8)}>+</button>
        <button aria-label="Zoom −" onClick={() => apiRef.current?.zoom(1.25)}>−</button>
        <button onClick={() => { apiRef.current?.setMode("building"); apiRef.current?.reset(); }}>{fr ? "Recentrer" : "Reset"}</button>
      </div>

      {ready && mode === "building" && !lot && <p className="q57-hint">{fr ? "Cliquez sur un étage pour voir ses appartements." : "Click a floor to see its apartments."}</p>}

      {floorLots.length > 0 && !lot && <div className="q57-floorlist">
        <strong>{floorName(floor!)}</strong>
        <div>{floorLots.map(l => <button key={l.n} data-status={l.statut} onClick={() => apiRef.current?.select(l.n)}>N° {l.n}<small>{l.typologie.replace(/ SDB/, " sdb")}</small></button>)}</div>
      </div>}

      {lot && <article className="q57-card">
        <button className="q57-close" aria-label={fr ? "Fermer" : "Close"} onClick={() => apiRef.current?.select(null)}>×</button>
        <p className="q57-card-status" data-status={lot.statut}>{STATUS[lot.statut][fr ? "fr" : "en"]}</p>
        <h2>{fr ? "Appartement" : "Apartment"} N° {lot.n}</h2>
        <p className="q57-card-type">{lot.typologie} · {floorName(lot.etage)}</p>
        {lot.categorie && <p className="q57-card-cat"><i style={{ background: CATEGORY_COLORS[lot.categorie] || "#ccc" }}/>{lot.categorie}</p>}
        <dl>
          <div><dt>{fr ? "Intérieur" : "Interior"}</dt><dd>{m2(lot.interieur)}</dd></div>
          <div><dt>{fr ? "Terrasse" : "Terrace"}</dt><dd>{m2(lot.terrasse)}</dd></div>
          <div><dt>{fr ? "Total" : "Total"}</dt><dd>{m2(lot.interieur + lot.terrasse)}</dd></div>
        </dl>
        {lot.statut === "disponible" && lot.prix > 0 && <p className="q57-price"><span>{fr ? "Prix" : "Price"}</span>{money(lot.prix)}</p>}
        <a className="q57-cta q57-cta-dark" href={enquireHref}>{fr ? "Demander une visite" : "Request a viewing"}</a>
      </article>}

      {hover && <div className="q57-tip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
        {hover.kind === "floor" ? <><b>{floorName(hover.f)}</b>{hover.f > 0 && <> · {lots.filter(l => l.etage === hover.f).length} {fr ? "appartements" : "apartments"}</>}</>
          : byN[hover.n] ? <><b>N° {hover.n}</b> · {byN[hover.n].typologie} · {STATUS[byN[hover.n].statut][fr ? "fr" : "en"]}</> : null}
      </div>}
    </div>
  </main>;
}
