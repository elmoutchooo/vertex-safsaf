"use client";
import { DirectionIcon } from "@/components/Icons";

import {useEffect,useRef,useState,type CSSProperties} from "react";
import {hasPlannedPrivatePool} from "@/lib/unit-amenities";
import {unitPlan} from "@/lib/unit-plan-types";
import Link from "next/link";
import {VisitRequestDialog} from "./VisitRequestDialog";
import {UnitPlanDialog} from "./UnitPlanDialog";
import {comparisonHref, toggleComparison} from "@/lib/home-journey";
import "@/app/home-journey.css";
type Home={id:number;unitNumber:string;type:string;floor:string;surface:number;status:string;floorPlan?:string|null};
function useFavorites(project:string){
 const key=`altarys:favorites:${project}`;
 const [saved,setSaved]=useState<string[]>([]);
 const [notice,setNotice]=useState(false);
 useEffect(()=>{const sync=()=>{try{const value=JSON.parse(localStorage.getItem(key)||"[]");setSaved(Array.isArray(value)?value.filter(x=>typeof x==="string"):[]);}catch{setNotice(true);}};sync();window.addEventListener("storage",sync);window.addEventListener("altarys:favorites",sync);return()=>{window.removeEventListener("storage",sync);window.removeEventListener("altarys:favorites",sync);};},[key]);
 const toggle=(number:string)=>{const next=saved.includes(number)?saved.filter(n=>n!==number):[...saved,number];setSaved(next);try{localStorage.setItem(key,JSON.stringify(next));window.dispatchEvent(new Event("altarys:favorites"));}catch{setNotice(true);}};
 return {saved,toggle,notice};
}
export function HomeActions({project,projectName,home,fr}:{project:string;projectName:string;home:Home;fr:boolean}){
 const {saved,toggle,notice}=useFavorites(project);
 const [visitOpen,setVisitOpen]=useState(false);
 return <>{hasPlannedPrivatePool(project,home.unitNumber)&&<p className="private-pool-feature">{fr?"Piscine privée prévue":"Planned private pool"}</p>}<div className="home-actions"><button type="button" aria-pressed={saved.includes(home.unitNumber)} onClick={()=>toggle(home.unitNumber)}><Heart filled={saved.includes(home.unitNumber)}/> {saved.includes(home.unitNumber)?(fr?"Dans mes favoris":"Saved to favourites"):(fr?"Garder en favoris":"Save to favourites")}</button>{notice&&<small>{fr?"Favoris conservés pour cette session uniquement.":"Favourites kept for this session only."}</small>}{home.status!=="SOLD"&&<button type="button" onClick={()=>setVisitOpen(true)}>{fr?"Demander une visite":"Request a viewing"} <DirectionIcon direction="up-right"/></button>}{home.status!=="SOLD"&&<Link href={`/projects/${project}/video-visit?lang=${fr?"fr":"en"}&unit=${home.id}`}>{fr?"Réserver une visite vidéo":"Book a video visit"} <DirectionIcon direction="up-right"/></Link>}</div>{visitOpen&&<VisitRequestDialog projectName={projectName} home={home} fr={fr} onClose={()=>setVisitOpen(false)}/>}</>;
}
function Heart({filled=false}:{filled?:boolean}) {
 return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled?"currentColor":"none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>;
}
function PlanPreview({src,label}:{src:string|null;label:string}) {
 const [failed,setFailed]=useState(false);
 return <div className="home-plan-preview">{src&&!/\.pdf(?:$|\?)/i.test(src)&&!failed?<img src={src} alt={label} loading="lazy" onError={()=>setFailed(true)}/>:<span>{label}</span>}</div>;
}
export function HomeJourney({project,projectName,homes,fr,ready,onSelect}:{project:string;projectName:string;homes:Home[];fr:boolean;ready:boolean;onSelect:(home:Home)=>void}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const {saved,toggle,notice}=useFavorites(project);
 const [type,setType]=useState("");
 const [onlySaved,setOnlySaved]=useState(false);
 const [available,setAvailable]=useState(true);
 const [limit,setLimit]=useState(12);
 const [compared,setCompared]=useState<string[]>([]);
 const [comparing,setComparing]=useState(false);
 const [reference,setReference]=useState("");
 const [differences,setDifferences]=useState(false);
 const [planHome,setPlanHome]=useState<Home|null>(null);
 const kind=(h:Home)=>unitPlan(project,h.unitNumber)?.kind||(/villa/i.test(h.type)?"villa":/duplex/i.test(h.type)?"duplex":"apartment");
 const label=(k:string)=>k==="apartment"?(fr?"Appartement":"Apartment"):k==="duplex"?"Duplex":"Villa";
 const status=(h:Home)=>h.status==="AVAILABLE"?(fr?"Disponible":"Available"):h.status==="RESERVED"?(fr?"Réservé":"Reserved"):(fr?"Vendu":"Sold");
 const plan=(h:Home)=>{const p=unitPlan(project,h.unitNumber);return h.floorPlan||(p&&p.planSrc!==null?(p.planSrc||`/plans/${p.kind}/type-${p.type}.webp`):null);};
 const kinds=["apartment","duplex","villa"].filter(k=>homes.some(h=>kind(h)===k));
 const filtered=homes.filter(h=>(!type||kind(h)===type)&&(!onlySaved||saved.includes(h.unitNumber))&&(!available||h.status==="AVAILABLE"));
 const selection=compared.map(n=>homes.find(h=>h.unitNumber===n)).filter((h):h is Home=>Boolean(h));
 const baseline=selection.find(h=>h.unitNumber===reference)||selection[0];
 const differs=(field:"floor"|"surface"|"status"|"type")=>new Set(selection.map(h=>field==="type"?kind(h):h[field])).size>1;
 const maxSurface=Math.max(1,...selection.map(h=>h.surface));
 const activePlan=planHome?unitPlan(project,planHome.unitNumber):null;
 const open=(favorites=false)=>{setOnlySaved(favorites);setAvailable(!favorites);setType("");setComparing(false);dialog.current?.showModal();};
 const explore=(h:Home)=>{dialog.current?.close();onSelect(h);};
 const planButton=(h:Home)=>{const src=plan(h);return src?(/\.pdf(?:$|\?)/i.test(src)?<a href={src} target="_blank" rel="noopener noreferrer">{fr?"Ouvrir le plan":"Open floor plan"} <DirectionIcon direction="up-right"/></a>:<button onClick={()=>setPlanHome(h)}>{fr?"Agrandir le plan":"Enlarge floor plan"} <DirectionIcon direction="up-right"/></button>):<span>{fr?"Plan à venir":"Floor plan coming soon"}</span>;};
 return <>
  <div className="home-journey-launch"><button onClick={()=>open()}>{fr?"Trouvez votre espace":"Find your space"}<span aria-hidden="true"><DirectionIcon direction="up-right"/></span></button><button aria-label={fr?"Mes favoris":"My favourites"} onClick={()=>open(true)}><Heart/>{saved.length}</button></div>
  <dialog ref={dialog} className="home-journey-dialog" aria-labelledby="home-journey-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
   <header className="home-journey-header"><div><span className="home-eyebrow">ALTARYS · {projectName}</span><h2 id="home-journey-title">{comparing?(fr?"Quel espace est fait pour vous ?":"Which space feels like you?"):(fr?"Votre prochaine adresse.":"Your next address.")}</h2><p>{comparing?(fr?"Comparez les plans et les différences, puis explorez votre préféré.":"Compare plans and differences, then explore your favourite."):(fr?"Choisissez 2 ou 3 logements pour découvrir ce qui les distingue.":"Choose 2 or 3 homes to discover what makes each different.")}</p></div><button className="home-journey-close" onClick={()=>dialog.current?.close()} aria-label={fr?"Fermer":"Close"}>×</button></header>
   <div className="home-journey-inner">
    {comparing?<>
     <button className="home-back" onClick={()=>setComparing(false)}><DirectionIcon direction="left"/> {fr?"Revenir à la sélection":"Back to selection"}</button>
     {selection.length>0?<section className="home-studio" aria-label={fr?"Comparaison des logements":"Home comparison"}>
      <div className="home-studio-toolbar"><div><span className="home-eyebrow">{fr?"VOTRE COMPARAISON":"YOUR COMPARISON"} · {selection.length}</span><p>{fr?"Référence":"Reference"} : <strong>{baseline.unitNumber}</strong></p></div><button aria-pressed={differences} onClick={()=>setDifferences(v=>!v)}>{differences?"✓ ":""}{fr?"Afficher les différences":"Show differences"}</button></div>
      <p className="home-mobile-hint">{fr?"Glissez pour passer d’un logement à l’autre.":"Swipe to move between homes."}</p><div className="home-studio-grid" style={{"--home-columns":selection.length} as CSSProperties}>
       {selection.map((h,index)=>{const isReference=h.id===baseline.id;const delta=h.surface-baseline.surface;return <article className={isReference?"home-dossier is-reference":"home-dossier"} key={h.id}>
        <div className="home-dossier-top"><span className="home-dossier-number">0{index+1}</span><span className={`home-status ${h.status.toLowerCase()}`}>{status(h)}</span><button className="home-dossier-remove" onClick={()=>setCompared(c=>toggleComparison(c,h.unitNumber))} aria-label={`${fr?"Retirer":"Remove"} ${h.unitNumber}`}>×</button></div>
        <div className="home-dossier-name"><small>{label(kind(h))} · {h.floor}</small><h3>{h.unitNumber}</h3></div>
        <div className="home-dossier-plan"><PlanPreview src={plan(h)} label={`Plan · ${h.unitNumber}`}/><div className="home-plan-link">{planButton(h)}</div></div>
        {unitPlan(project,h.unitNumber)?.schematic&&<small className="home-plan-note">{fr?"Plan indicatif issu de la maquette":"Indicative plan from the model"}</small>}
        <div className="home-dossier-facts">
         {(!differences||differs("surface"))&&<div className="home-area"><span>{fr?"Surface totale":"Total area"}</span><div><strong>{h.surface>0?h.surface.toLocaleString(fr?"fr-FR":"en-GB"):"—"}</strong> m²</div><div className="home-area-track" aria-hidden="true"><i style={{width:`${Math.max(0,h.surface)/maxSurface*100}%`}}/></div><small>{isReference?(fr?"Votre référence":"Your reference"):h.surface<=0||baseline.surface<=0?(fr?"Surface non renseignée":"Area not supplied"):delta===0?(fr?"Même surface que la référence":"Same area as reference"):`${delta>0?"+":""}${delta.toLocaleString(fr?"fr-FR":"en-GB")} m² ${fr?"par rapport à la référence":"versus reference"}`}</small></div>}
         <dl>{(!differences||differs("floor"))&&<div><dt>{fr?"Étage":"Floor"}</dt><dd>{h.floor}</dd></div>}{(!differences||differs("type"))&&<div><dt>Type</dt><dd>{label(kind(h))}</dd></div>}{(!differences||differs("status"))&&<div><dt>{fr?"Disponibilité":"Availability"}</dt><dd>{status(h)}</dd></div>}</dl>
         {differences&&!["surface","floor","type","status"].some(f=>differs(f as "surface"|"floor"|"type"|"status"))&&<p>{fr?"Mêmes caractéristiques renseignées. Comparez les plans et les emplacements.":"Same listed characteristics. Compare the plans and locations."}</p>}
        </div>
        <button className="home-reference-button" aria-pressed={isReference} onClick={()=>setReference(h.unitNumber)}>{isReference?(fr?"✓ Logement de référence":"✓ Reference home"):(fr?"Comparer à ce logement":"Use as reference")}</button>
        <div className="home-dossier-actions"><a href={`/projects/${project}/units/${encodeURIComponent(h.unitNumber)}/360?lang=${fr?"fr":"en"}`}>{fr?"Explorer l’intérieur":"Explore the interior"} <span>360° <DirectionIcon direction="up-right"/></span></a><button disabled={!ready} onClick={()=>explore(h)}>{fr?"Voir son emplacement":"See its location"} <DirectionIcon direction="up-right"/></button><button aria-pressed={saved.includes(h.unitNumber)} onClick={()=>toggle(h.unitNumber)}><Heart filled={saved.includes(h.unitNumber)}/>{saved.includes(h.unitNumber)?(fr?"Dans mes favoris":"Saved"):(fr?"Garder ce logement":"Save this home")}</button></div>
       </article>})}
      </div>
     </section>:<p className="home-empty">{fr?"Ajoutez des biens depuis la sélection pour les comparer.":"Add homes from the selection to compare them."}</p>}
     {selection.length>=2&&<footer className="home-comparison-footer"><div><strong>{fr?"Vous hésitez encore ?":"Still deciding?"}</strong><p>{fr?"Un conseiller vous accompagne dans votre choix.":"An advisor can help you find the right home."}</p></div><a className="home-primary" href={comparisonHref(projectName,selection.map(h=>h.unitNumber),fr)} target="_blank" rel="noopener noreferrer">{fr?"Aidez-moi à choisir":"Help me choose"} <DirectionIcon direction="up-right"/></a></footer>}
    </>:<>
     <div className="home-kind-filter" aria-label={fr?"Type de bien":"Property type"}><button aria-pressed={!type} onClick={()=>{setType("");setLimit(12);}}>{fr?"Tous les biens":"All homes"}</button>{kinds.map(k=><button key={k} aria-pressed={type===k} onClick={()=>{setType(k);setLimit(12);}}>{label(k)}</button>)}</div>
     <div className="home-filter-line"><span className="home-journey-count" role="status">{filtered.length} {fr?"biens à découvrir":"homes to discover"}</span><div className="home-journey-filters"><label><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/>{fr?"Disponibles":"Available"}</label><label><input type="checkbox" checked={onlySaved} onChange={e=>setOnlySaved(e.target.checked)}/><Heart/>{fr?"Mes favoris":"Favourites"}</label></div></div>
     {notice&&<p role="status">{fr?"Les favoris restent disponibles pendant cette session uniquement.":"Favourites are available for this session only."}</p>}
     {!filtered.length&&<div className="home-empty"><h3>{fr?"Votre sélection commence ici.":"Your selection starts here."}</h3><p>{fr?"Enregistrez un bien avec le cœur ou ajustez les filtres.":"Save a home with the heart or adjust your filters."}</p><button onClick={()=>{setOnlySaved(false);setAvailable(false);setType("");}}>{fr?"Voir tous les biens":"See all homes"}</button></div>}
     <div className="home-journey-results">{filtered.slice(0,limit).map(h=><article key={h.id} className={compared.includes(h.unitNumber)?"is-compared":""}>
      <div className="home-card-visual"><PlanPreview src={plan(h)} label={`${fr?"Plan":"Floor plan"} · ${h.unitNumber}`}/><span className={`home-status ${h.status.toLowerCase()}`}>{status(h)}</span><button className="home-save" aria-pressed={saved.includes(h.unitNumber)} aria-label={`${fr?"Favori":"Favourite"} ${h.unitNumber}`} onClick={()=>toggle(h.unitNumber)}><Heart filled={saved.includes(h.unitNumber)}/></button></div>
      <div className="home-card-body"><small>{label(kind(h))} · {h.floor}</small><div className="home-card-title"><h3>{h.unitNumber}</h3><span>{h.surface>0?<><strong>{h.surface.toLocaleString(fr?"fr-FR":"en-GB")}</strong> m²</>:"—"}</span></div><div className="home-card-bottom"><button className="home-discover" disabled={!ready} onClick={()=>explore(h)}>{ready?(fr?"Découvrir":"Explore"):(fr?"Chargement…":"Loading…")} <DirectionIcon direction="up-right"/></button><label><input type="checkbox" checked={compared.includes(h.unitNumber)} disabled={compared.length===3&&!compared.includes(h.unitNumber)} onChange={()=>setCompared(c=>toggleComparison(c,h.unitNumber))}/>{compared.includes(h.unitNumber)?(fr?"Sélectionné":"Selected"):(fr?"＋ Comparer":"＋ Compare")}</label></div></div>
     </article>)}</div>
     {filtered.length>limit&&<button className="home-more" onClick={()=>setLimit(n=>n+12)}>{fr?"Voir plus de biens":"Show more homes"}</button>}
    </>}
   </div>
   {!comparing&&<footer className="home-compare-tray"><div><span className="home-eyebrow">{fr?"VOTRE COMPARAISON":"YOUR COMPARISON"} · {selection.length}/3</span><div className="home-compare-chips">{selection.length?selection.map(h=><button key={h.id} onClick={()=>setCompared(c=>toggleComparison(c,h.unitNumber))} aria-label={`${fr?"Retirer":"Remove"} ${h.unitNumber}`}>{h.unitNumber}<span aria-hidden="true">×</span></button>):<small>{fr?"Sélectionnez 2 ou 3 biens.":"Select 2 or 3 homes."}</small>}</div></div><button className="home-primary" disabled={selection.length<2} onClick={()=>{setComparing(true);dialog.current?.scrollTo(0,0);}}>{fr?"Comparer les biens":"Compare homes"} <DirectionIcon direction="up-right"/></button></footer>}
  </dialog>
  {planHome&&plan(planHome)&&<UnitPlanDialog key={planHome.id} unitNumber={planHome.unitNumber} typeNumber={activePlan?.type||1} kind={activePlan?.kind} planSrc={plan(planHome)!} planLabel={activePlan?.label} schematic={activePlan?.schematic} fr={fr} onClose={()=>setPlanHome(null)}/>}
 </>;
}
