"use client";
import { DirectionIcon } from "@/components/Icons";


import { useEffect, useMemo, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { PALM_CATEGORIES, palmUnitPricing } from "@/lib/palm-resort-pricing";

export type FinderUnit = {
  id: number;
  unitNumber: string;
  type: string;
  floor: string;
  surface: number;
  interiorSurface: number | null;
  terraceSurface: number | null;
  bedrooms: number;
  bathrooms: number;
  price: number;
  floorPlan: string | null;
  status: "AVAILABLE" | "RESERVED" | "SOLD";
};

const money = (value: number) => new Intl.NumberFormat("fr-MA", { style: "currency", currency: "MAD", maximumFractionDigits: 0 }).format(value);

function buildingLabel(unitNumber: string) {
  const miraya = unitNumber.match(/^([ABC]\d+)-[ABC]\d+$/i);
  if (miraya) return miraya[1].toUpperCase();
  if (/^V\d+$/i.test(unitNumber)) return "VILLAS";
  const grouped = unitNumber.match(/^(.+)-\d+$/);
  return grouped?.[1] || "OTHER";
}

export function UnitFinder({ projectName, units, lang = "en" }: { projectName: string; units: FinderUnit[]; lang?: Lang }) {
  const fr = lang === "fr";
  const [status, setStatus] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [floor, setFloor] = useState("ALL");
  const [bedrooms, setBedrooms] = useState("ALL");
  const [selectedId, setSelectedId] = useState(units.find((unit) => unit.status === "AVAILABLE")?.id || units[0]?.id || 0);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [pageUrl, setPageUrl] = useState("");
  const [preferencesProject, setPreferencesProject] = useState("");

  const types = useMemo(() => [...new Set(units.map((unit) => unit.type))], [units]);
  const floors = useMemo(() => [...new Set(units.map((unit) => unit.floor))], [units]);
  const buildings = useMemo(() => [...new Set(units.map((unit) => buildingLabel(unit.unitNumber)))], [units]);
  const [building, setBuilding] = useState("ALL");
  const bedroomOptions = useMemo(() => [...new Set(units.map((unit) => unit.bedrooms))].filter((value) => value > 0).sort((a, b) => a - b), [units]);
  const [category, setCategory] = useState("ALL");
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const unit of units) {
      const id = palmUnitPricing(unit.unitNumber)?.category.id;
      if (id) counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }, [units]);
  const categoryOptions = PALM_CATEGORIES.filter((item) => categoryCounts.has(item.id));
  const filtered = useMemo(() => units.filter((unit) =>
    (category === "ALL" || palmUnitPricing(unit.unitNumber)?.category.id === category) &&
    (status === "ALL" || unit.status === status) &&
    (type === "ALL" || unit.type === type) &&
    (floor === "ALL" || unit.floor === floor) &&
    (building === "ALL" || buildingLabel(unit.unitNumber) === building) &&
    (bedrooms === "ALL" || unit.bedrooms === Number(bedrooms)) &&
    (!savedOnly || favoriteIds.includes(unit.id))
  ), [units, category, status, type, floor, building, bedrooms, savedOnly, favoriteIds]);
  const selected = filtered.find((unit) => unit.id === selectedId) || filtered[0];
  const selectedPricing = selected ? palmUnitPricing(selected.unitNumber) : null;
  const compared = compareIds.map((id) => units.find((unit) => unit.id === id)).filter(Boolean) as FinderUnit[];

  useEffect(() => {
    if (filtered.length && !filtered.some((unit) => unit.id === selectedId)) setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);

  useEffect(() => {
    setPageUrl(window.location.href);
    try {
      const saved = JSON.parse(localStorage.getItem(`altarys-compare-${projectName}`) || "[]") as number[];
      setCompareIds(saved.filter((id) => units.some((unit) => unit.id === id)).slice(0, 3));
      const favorites = JSON.parse(localStorage.getItem(`altarys-favorites-${projectName}`) || "[]") as number[];
      setFavoriteIds(favorites.filter((id) => units.some((unit) => unit.id === id)));
    } catch { /* Ignore unavailable or invalid local preferences. */ }
    finally { setPreferencesProject(projectName); }
  }, [projectName, units]);

  useEffect(() => {
    if (preferencesProject !== projectName) return;
    try { localStorage.setItem(`altarys-compare-${projectName}`, JSON.stringify(compareIds)); } catch { /* Preference remains session-only. */ }
  }, [compareIds, preferencesProject, projectName]);

  useEffect(() => {
    if (preferencesProject !== projectName) return;
    try { localStorage.setItem(`altarys-favorites-${projectName}`, JSON.stringify(favoriteIds)); } catch { /* Preference remains session-only. */ }
  }, [favoriteIds, preferencesProject, projectName]);

  function statusLabel(value: FinderUnit["status"]) {
    if (value === "AVAILABLE") return fr ? "Disponible" : "Available";
    if (value === "RESERVED") return fr ? "Réservé" : "Reserved";
    return fr ? "Vendu" : "Sold";
  }

  function requestUnit(unit: FinderUnit) {
    window.dispatchEvent(new CustomEvent("altarys:unit-selection", { detail: { unitId: unit.id, unitNumber: unit.unitNumber } }));
    document.getElementById("enquire")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleCompare(id: number) {
    setCompareIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 3 ? [...current, id] : [...current.slice(1), id]);
  }

  function toggleFavorite(id: number) {
    setFavoriteIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  if (!units.length) return <section className="unit-finder-empty"><span>◇</span><h2>{fr ? "Disponibilités sur demande" : "Availability on request"}</h2><p>{fr ? "Contactez notre équipe pour recevoir la sélection privée de ce projet." : "Contact our team to receive the private selection for this project."}</p><a href="#enquire">{fr ? "Parler à un conseiller" : "Speak with an advisor"} <DirectionIcon direction="down-right"/></a></section>;

  return <section className="unit-finder" aria-label={fr ? "Sélecteur de biens" : "Property selector"}>
    <header className="unit-finder-head">
      <div><p>{fr ? "SÉLECTION INTERACTIVE" : "INTERACTIVE SELECTION"}</p><h2>{fr ? <>Trouvez votre<br/><em>résidence.</em></> : <>Find your<br/><em>residence.</em></>}</h2></div>
      <div className="unit-finder-summary"><span><i className="available"/>{units.filter((unit) => unit.status === "AVAILABLE").length} {fr ? "disponibles" : "available"}</span><span><i className="reserved"/>{units.filter((unit) => unit.status === "RESERVED").length} {fr ? "réservés" : "reserved"}</span><span><i className="sold"/>{units.filter((unit) => unit.status === "SOLD").length} {fr ? "vendus" : "sold"}</span></div>
    </header>

    <div className="unit-filters">
      <label><span>{fr ? "Statut" : "Status"}</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">{fr ? "Tous" : "All"}</option><option value="AVAILABLE">{fr ? "Disponible" : "Available"}</option><option value="RESERVED">{fr ? "Réservé" : "Reserved"}</option><option value="SOLD">{fr ? "Vendu" : "Sold"}</option></select></label>
      <label><span>Type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="ALL">{fr ? "Tous" : "All"}</option>{types.map((item) => <option key={item}>{item}</option>)}</select></label>
      {buildings.length > 1 && <label><span>{fr ? "Bâtiment" : "Building"}</span><select value={building} onChange={(event) => setBuilding(event.target.value)}><option value="ALL">{fr ? "Tous" : "All"}</option>{buildings.map((item) => <option key={item} value={item}>{item === "VILLAS" ? "Villas" : item}</option>)}</select></label>}
      <label><span>{fr ? "Étage" : "Floor"}</span><select value={floor} onChange={(event) => setFloor(event.target.value)}><option value="ALL">{fr ? "Tous" : "All"}</option>{floors.map((item) => <option key={item}>{item}</option>)}</select></label>
      {bedroomOptions.length > 0 && <label><span>{fr ? "Chambres" : "Bedrooms"}</span><select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)}><option value="ALL">{fr ? "Toutes" : "All"}</option>{bedroomOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>}
      {categoryOptions.length > 0 && <label><span>{fr ? "Catégorie" : "Category"}</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="ALL">{fr ? "Toutes les catégories" : "All categories"}</option>{categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.label} · {categoryCounts.get(item.id)}</option>)}</select></label>}
      <button className={savedOnly ? "saved-active" : ""} onClick={() => setSavedOnly((value) => !value)}>♡ {favoriteIds.length} {fr ? "sauvegardés" : "saved"}</button>
      <button onClick={() => { setCategory("ALL"); setStatus("ALL"); setType("ALL"); setFloor("ALL"); setBuilding("ALL"); setBedrooms("ALL"); setSavedOnly(false); }}>{fr ? "Réinitialiser" : "Reset"}</button>
    </div>

    <div className="unit-finder-workspace">
      <div className="unit-stack">
        <div className="unit-stack-label"><span>{fr ? "PLAN DES DISPONIBILITÉS" : "AVAILABILITY STACK"}</span><small>{filtered.length} {fr ? "résultats" : "results"}</small></div>
        {floors.filter((item) => floor === "ALL" || item === floor).map((floorName) => {
          const floorUnits = filtered.filter((unit) => unit.floor === floorName);
          if (!floorUnits.length) return null;
          return <div className="unit-stack-row" key={floorName}><strong>{floorName}</strong><div>{floorUnits.map((unit) => <div className="unit-tile-shell" key={unit.id} onMouseEnter={() => setSelectedId(unit.id)}><button className={`unit-tile ${unit.status.toLowerCase()} ${selected?.id === unit.id ? "selected" : ""}`} onFocus={() => setSelectedId(unit.id)} onClick={() => setSelectedId(unit.id)} aria-pressed={selected?.id === unit.id}><span><i/>{palmUnitPricing(unit.unitNumber)?.reference ?? unit.unitNumber}</span><small>{unit.type} · {unit.surface} m²</small><b>{unit.bedrooms > 0 ? `${unit.bedrooms} ${fr ? "ch." : "bed"}` : palmUnitPricing(unit.unitNumber)?.category.label ?? `${unit.terraceSurface || 0} m² ${fr ? "terrasse" : "terrace"}`}</b></button><div className="unit-hover-card" aria-hidden="true"><header><span className={`unit-hover-status ${unit.status.toLowerCase()}`}><i/>{statusLabel(unit.status)}</span><small>{fr ? "APERÇU RAPIDE" : "QUICK VIEW"}</small></header><strong>{unit.type} <em>{palmUnitPricing(unit.unitNumber)?.reference ?? unit.unitNumber}</em></strong><dl>{palmUnitPricing(unit.unitNumber) && <div><dt>{fr ? "Catégorie" : "Category"}</dt><dd style={{ color: palmUnitPricing(unit.unitNumber)?.category.color }}>{palmUnitPricing(unit.unitNumber)?.category.label}</dd></div>}<div><dt>{fr ? "Étage" : "Floor"}</dt><dd>{unit.floor}</dd></div><div><dt>Surface</dt><dd>{unit.surface} m²</dd></div>{unit.bedrooms > 0 && <div><dt>{fr ? "Chambres" : "Bedrooms"}</dt><dd>{unit.bedrooms}</dd></div>}{unit.bathrooms > 0 && <div><dt>{fr ? "Salles de bain" : "Bathrooms"}</dt><dd>{unit.bathrooms}</dd></div>}</dl>{unit.status === "AVAILABLE" && <footer><span>{fr ? "Prix" : "Price"}</span><b>{unit.price > 0 ? money(unit.price) : (fr ? "Sur demande" : "Price on request")}</b></footer>}</div></div>)}</div></div>;
        })}
        {!filtered.length && <div className="unit-no-results"><span>◇</span><strong>{fr ? "Aucun bien ne correspond à ces filtres." : "No property matches these filters."}</strong><button onClick={() => { setCategory("ALL"); setStatus("ALL"); setType("ALL"); setFloor("ALL"); setBuilding("ALL"); setBedrooms("ALL"); }}>{fr ? "Voir tous les biens" : "View all properties"}</button></div>}
      </div>

      {selected && <aside className="unit-detail-card">
        <div className="unit-card-top"><span className={`unit-status ${selected.status.toLowerCase()}`}><i/>{statusLabel(selected.status)}</span><div><button className={favoriteIds.includes(selected.id) ? "active" : ""} onClick={() => toggleFavorite(selected.id)} aria-pressed={favoriteIds.includes(selected.id)}>{favoriteIds.includes(selected.id) ? "♥" : "♡"} {fr ? "Garder" : "Save"}</button><button className={compareIds.includes(selected.id) ? "active" : ""} onClick={() => toggleCompare(selected.id)} aria-pressed={compareIds.includes(selected.id)}>＋ {fr ? "Comparer" : "Compare"}</button></div></div>
        <p>{projectName}</p><h3>{selected.type} <em>{selectedPricing?.reference ?? selected.unitNumber}</em></h3>
        <dl>{selectedPricing && <div><dt>{fr ? "Catégorie" : "Category"}</dt><dd><i style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", marginRight: 6, background: selectedPricing.category.color }}/>{selectedPricing.category.label}</dd></div>}{selectedPricing && selected.status === "AVAILABLE" && <div><dt>{fr ? "Prix au m²" : "Price per m²"}</dt><dd>{money(selectedPricing.pricePerM2)}</dd></div>}<div><dt>{fr ? "Étage" : "Floor"}</dt><dd>{selected.floor}</dd></div><div><dt>{fr ? "Surface totale" : "Total surface"}</dt><dd>{selected.surface} m²</dd></div>{selected.interiorSurface !== null && <div><dt>{fr ? "Surface intérieure" : "Interior surface"}</dt><dd>{selected.interiorSurface} m²</dd></div>}{selected.terraceSurface !== null && <div><dt>Terrasse</dt><dd>{selected.terraceSurface} m²</dd></div>}{selected.bedrooms > 0 && <div><dt>{fr ? "Chambres" : "Bedrooms"}</dt><dd>{selected.bedrooms}</dd></div>}{selected.bathrooms > 0 && <div><dt>{fr ? "Salles de bain" : "Bathrooms"}</dt><dd>{selected.bathrooms}</dd></div>}</dl>
        {selected.status === "AVAILABLE" && <div className="unit-price"><span>{fr ? "Prix" : "Price"}</span><strong>{selected.price > 0 ? money(selected.price) : (fr ? "Sur demande" : "Price on request")}</strong></div>}
        <div className="unit-card-actions">{selected.floorPlan && <a href={selected.floorPlan} target="_blank" rel="noreferrer">{fr ? "Voir le plan" : "View floor plan"} <DirectionIcon direction="up-right"/></a>}<button disabled={selected.status === "SOLD"} onClick={() => requestUnit(selected)}>{selected.status === "SOLD" ? (fr ? "Bien vendu" : "Property sold") : (fr ? "Réserver une visite" : "Book a private visit")} <span><DirectionIcon direction="down-right"/></span></button></div>
        {selected.status !== "SOLD" && <a className="unit-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(`${fr ? "Bonjour, je souhaite recevoir des informations sur" : "Hello, I would like information about"} ${projectName}, ${fr ? "lot" : "unit"} ${selected.unitNumber}. ${pageUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp · {fr ? "Partager ou contacter" : "Share or contact"}</a>}
      </aside>}
    </div>

    {compared.length > 0 && <div className="unit-compare"><div className="compare-head"><div><span>{fr ? "COMPARAISON" : "COMPARISON"}</span><strong>{compared.length}/3 {fr ? "biens sélectionnés" : "properties selected"}</strong></div><button onClick={() => setCompareIds([])}>{fr ? "Effacer" : "Clear"} ×</button></div><div className="compare-grid">{compared.map((unit) => <article key={unit.id}><button onClick={() => toggleCompare(unit.id)} aria-label={fr ? "Retirer de la comparaison" : "Remove from comparison"}>×</button><span>{unit.type}</span><h3>{unit.unitNumber}</h3><dl><div><dt>Surface</dt><dd>{unit.surface} m²</dd></div>{unit.interiorSurface !== null && <div><dt>{fr ? "Intérieure" : "Interior"}</dt><dd>{unit.interiorSurface} m²</dd></div>}<div><dt>{fr ? "Étage" : "Floor"}</dt><dd>{unit.floor}</dd></div><div><dt>{fr ? "Chambres" : "Bedrooms"}</dt><dd>{unit.bedrooms || "—"}</dd></div><div><dt>{fr ? "Salles de bain" : "Bathrooms"}</dt><dd>{unit.bathrooms || "—"}</dd></div><div><dt>{fr ? "Statut" : "Status"}</dt><dd>{statusLabel(unit.status)}</dd></div><div><dt>{fr ? "Prix" : "Price"}</dt><dd>{unit.status !== "AVAILABLE" ? "—" : unit.price > 0 ? money(unit.price) : (fr ? "Sur demande" : "Price on request")}</dd></div></dl><button className="compare-select" onClick={() => { setSelectedId(unit.id); requestUnit(unit); }}>{fr ? "Choisir ce bien" : "Select this property"} <DirectionIcon direction="down-right"/></button></article>)}</div></div>}
  </section>;
}
