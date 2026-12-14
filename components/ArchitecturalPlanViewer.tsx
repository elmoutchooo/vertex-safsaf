"use client";
import { DirectionIcon } from "@/components/Icons";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import reference from "@/lib/targa-plan-reference.json";
import mirayaReference from "@/lib/miraya-plan-reference.json";
import { arrangePlanMarkers } from "@/lib/plan-markers";

type Unit = { id: number; unitNumber: string; status: string };
export type PlanControls = { zoom: (factor: number) => void; reset: () => void };
type Props = { projectSlug?: string; floor: string; units: Unit[]; selectedId: number | null; onSelect: (id: number) => void; fr: boolean; onGroundFloor: () => void };
export const ArchitecturalPlanViewer = forwardRef<PlanControls, Props>(function ArchitecturalPlanViewer({ projectSlug = "targa-island", floor, units, selectedId, onSelect, fr, onGroundFloor }, ref) {
  const miraya = projectSlug === "miraya";
  const plans = (miraya ? mirayaReference : reference).floors as Record<string,{width:number;height:number;image:string;page:number;pins:Record<string,number[]>}>;
  const plan = plans[floor] || plans.RDC;
  const blockOf = (number:string) => number.split("-")[miraya ? 0 : 1];
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x: number; y: number; distance: number } | null>(null);
  const fit = Math.min(size.width / plan.width, size.height / plan.height) * .96;
  const scale = fit * view.zoom;
  const origin = { x: (size.width - plan.width * scale) / 2 + view.x, y: (size.height - plan.height * scale) / 2 + view.y };
  const reset = () => setView({ zoom: 1, x: 0, y: 0 });
  const zoom = (factor: number) => setView(v => ({ ...v, zoom: Math.max(1, Math.min(10, v.zoom / factor)) }));
  useImperativeHandle(ref, () => ({ zoom, reset }));
  useEffect(() => { reset(); setLoaded(false); setFailed(false); pointers.current.clear(); gesture.current = null; }, [floor]);
  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(host.current); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = host.current; if (!node) return;
    const wheel = (event: WheelEvent) => { event.preventDefault(); zoom(Math.exp(Math.max(-.25, Math.min(.25, event.deltaY * .001)))); };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);
  const pinUnits = useMemo(() => units.filter(u => u.unitNumber.toUpperCase() in plan.pins), [units, plan]);
  useEffect(() => {
    const unit = pinUnits.find(u => u.id === selectedId);
    if (!unit || size.width <= 1) return;
    const [x,y] = (plan.pins as Record<string, number[]>)[unit.unitNumber.toUpperCase()];
    const nextZoom = Math.max(1, Math.min(10, .9 / fit));
    setView({ zoom: nextZoom, x: (plan.width / 2 - x) * fit * nextZoom, y: (plan.height / 2 - y) * fit * nextZoom });
  }, [selectedId, size.width, size.height, plan, pinUnits, fit]);
  const grouped = scale < .3 && pinUnits.length > 0;
  const blocks = useMemo(() => [...new Set(pinUnits.map(u => blockOf(u.unitNumber)))].sort().map(block => {
    const members = pinUnits.filter(u => blockOf(u.unitNumber) === block);
    const points = members.map(u => (plan.pins as Record<string, number[]>)[u.unitNumber.toUpperCase()]);
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    return { block, count: members.length, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }), [pinUnits, plan]);
  const projected = pinUnits.map(unit => {
    const [x, y] = (plan.pins as Record<string, number[]>)[unit.unitNumber.toUpperCase()];
    return { id: unit.id, x: origin.x + x * scale, y: origin.y + y * scale };
  }).filter(p => p.x >= 15 && p.y >= 15 && p.x <= size.width - 15 && p.y <= size.height - 15);
  const labels = arrangePlanMarkers(projected, size.width, size.height);
  const unitsById = new Map(pinUnits.map(u => [u.id, u]));
  const status = (value: string) => value === 'AVAILABLE' ? (fr ? 'Disponible' : 'Available') : value === 'RESERVED' ? (fr ? 'Réservé' : 'Reserved') : (fr ? 'Vendu' : 'Sold');
  function snapshot() {
    const values = [...pointers.current.values()];
    if (!values.length) return null;
    return { x: values.reduce((s, p) => s + p.x, 0) / values.length, y: values.reduce((s, p) => s + p.y, 0) / values.length, distance: values.length > 1 ? Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y) : 0 };
  }
  return <section className="architect-plan" aria-label={miraya ? (fr ? `Plan de repérage ${floor}` : `${floor} location plan`) : (fr ? `Plan architectural ${floor}` : `${floor} architectural plan`)}>
    <div className="architect-plan-surface" ref={host} onPointerDown={event => {
      if ((event.target as Element).closest('button')) return;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      event.currentTarget.setPointerCapture(event.pointerId); gesture.current = snapshot();
    }} onPointerMove={event => {
      if (!pointers.current.has(event.pointerId)) return;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const now = snapshot(), before = gesture.current;
      if (now && before) setView(v => ({ zoom: Math.max(1, Math.min(10, before.distance && now.distance ? v.zoom * now.distance / before.distance : v.zoom)), x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
      gesture.current = now;
    }} onPointerUp={event => { pointers.current.delete(event.pointerId); gesture.current = snapshot(); }} onPointerCancel={event => { pointers.current.delete(event.pointerId); gesture.current = snapshot(); }}>
      <img key={plan.image} className="architect-plan-image" src={plan.image} alt={miraya ? `Altarys Palm Resort · ${floor} · Vue issue de la maquette` : (fr ? `Plan original de l’architecte — ${floor}` : `Original architect drawing — ${floor}`)} draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} style={{ left: origin.x, top: origin.y, width: plan.width * scale, height: plan.height * scale }} />
      {loaded && grouped && blocks.map(block => <button key={block.block} className="plan-block-pin" style={{ left: Math.max(52, Math.min(size.width - 52, origin.x + block.x * scale)), top: origin.y + block.y * scale }} onClick={() => {
        const nextScale = Math.max(.4, Math.min((size.width - 70) / Math.max(block.width, 1), (size.height - 70) / Math.max(block.height, 1)));
        const nextZoom = Math.max(1, Math.min(10, nextScale / fit));
        setView({ zoom: nextZoom, x: (plan.width / 2 - block.x) * fit * nextZoom, y: (plan.height / 2 - block.y) * fit * nextZoom });
      }} aria-label={`${fr ? 'Ouvrir le bloc' : 'Open block'} ${block.block}`}>Bloc {block.block}<small>{block.count}</small></button>)}
      {loaded && !grouped && <><svg className="plan-leaders" width={size.width} height={size.height} aria-hidden="true">{labels.map(p => <g key={p.id}><line x1={p.anchorX} y1={p.anchorY} x2={p.x} y2={p.y}/><circle cx={p.anchorX} cy={p.anchorY} r="2"/></g>)}</svg>{labels.map(p => {
        const unit = unitsById.get(p.id)!;
        return <button key={p.id} className={`plan-unit-pin ${unit.status.toLowerCase()} ${selectedId === p.id ? 'selected' : ''}`} style={{ left: p.x, top: p.y }} onClick={() => onSelect(unit.id)} aria-label={`${unit.unitNumber}: ${status(unit.status)}`} aria-pressed={selectedId === p.id} title={`${unit.unitNumber} · ${status(unit.status)}`}>{Number(unit.unitNumber.match(/(\d+)$/)?.[1])}</button>;
      })}</>}
      {!loaded && !failed && <p className="plan-message" role="status">{fr ? 'Chargement du plan…' : 'Loading plan…'}</p>}
      {failed && <p className="plan-message" role="alert">{fr ? 'Le plan n’a pas pu être chargé.' : 'The plan could not be loaded.'}<button onClick={() => { setFailed(false); const img = host.current?.querySelector('img'); if (img) img.src = plan.image; }}>{fr ? 'Réessayer' : 'Retry'}</button></p>}
    </div>
    <div className="architect-plan-caption"><span>{miraya ? (fr ? 'Repérage issu de la maquette · Limites indicatives' : 'Model-based location plan · Indicative boundaries') : `${fr ? 'Plan de l’architecte' : 'Architect’s drawing'} · 21.07.2026 · page ${plan.page}`}</span>{floor === 'MEZZANINE' ? <button onClick={onGroundFloor}>{fr ? 'Statuts des duplex : voir RDC' : 'Duplex availability: view ground floor'} <DirectionIcon direction="up-right"/></button> : <span>{miraya ? (fr ? 'Sélectionnez un bien pour voir son plan et sa visite.' : 'Select a unit for its plan and tour.') : (fr ? 'Les traits pointent vers les numéros d’origine.' : 'Leader lines point to the original unit numbers.')}</span>}</div>
  </section>;
});
