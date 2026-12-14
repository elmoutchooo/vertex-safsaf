"use client";
import {useEffect,useRef,useState} from "react";
import {DirectionIcon} from "./Icons";
import type {TourRoom} from "@/lib/unit-tour-types";
import type {Lang} from "@/lib/i18n";

export function InteriorGallery({rooms,title,lang}:{rooms:TourRoom[];title:string;lang:Lang}) {
 const fr=lang==="fr";
 const [active,setActive]=useState<number|null>(null);
 const [zoom,setZoom]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const stage=useRef<HTMLDivElement>(null);
 const names:Record<string,string>={Terrasse:"Terrace",Salon:"Living room",Cuisine:"Kitchen",Chambre:"Bedroom","Salle de bain":"Bathroom","Terrasse du salon":"Living room terrace","Terrasse de la chambre":"Bedroom terrace"};
 const label=(name:string)=>fr?name:names[name]||name;
 const open=active!==null;
 useEffect(()=>{
  if(!open)return;
  const node=dialog.current!;const previous=document.activeElement as HTMLElement|null;
  const overflow=document.body.style.overflow;node.showModal();document.body.style.overflow="hidden";
  return()=>{node.close();document.body.style.overflow=overflow;previous?.focus();};
 },[open]);
 useEffect(()=>{setZoom(false);stage.current?.scrollTo(0,0);},[active]);
 const move=(direction:number)=>setActive(i=>i===null?0:(i+direction+rooms.length)%rooms.length);
 return <section className="interior-gallery">
  <p className="interior-note">{fr?"Proposition d’aménagement et de décoration. Images de synthèse non contractuelles ; le plan 2D fait référence.":"Proposed furnishing and decoration. Illustrative renders; refer to the 2D floor plan for the layout."}</p>
  <div className="unit-room-grid interior-grid">{rooms.map((room,i)=><button key={room.url} onClick={()=>setActive(i)} aria-label={`${fr?"Voir":"View"} ${label(room.name)}`}>
   <img className="unit-room-photo" src={room.url} alt={label(room.name)} width={1536} height={1024} loading={i===0?"eager":"lazy"}/>
   <span>{String(i+1).padStart(2,"0")} / {String(rooms.length).padStart(2,"0")}</span><h3>{label(room.name)}</h3><small>{fr?"Découvrir en grand":"View full image"}<DirectionIcon direction="up-right"/></small>
  </button>)}</div>
  {active!==null&&<dialog ref={dialog} className="interior-dialog" aria-label={`${title} · ${label(rooms[active].name)}`} onCancel={e=>{e.preventDefault();setActive(null);}} onKeyDown={e=>{if(e.key==="ArrowRight"){e.preventDefault();move(1);}if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}}}>
   <header><div><span>{title}</span><h2>{label(rooms[active].name)}</h2></div><div className="interior-tools"><button onClick={()=>setZoom(z=>!z)} aria-pressed={zoom}>{zoom?(fr?"Vue complète":"Fit image"):(fr?"Agrandir":"Zoom")}</button><button autoFocus onClick={()=>setActive(null)} aria-label={fr?"Fermer":"Close"}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div></header>
   <div className={`interior-stage${zoom?" is-zoomed":""}`} ref={stage}><img key={rooms[active].url} src={rooms[active].url} alt={label(rooms[active].name)} onClick={()=>setZoom(z=>!z)}/></div>
   <footer><button className="interior-step" onClick={()=>move(-1)} aria-label={fr?"Pièce précédente":"Previous room"}><DirectionIcon direction="left"/></button><nav aria-label={fr?"Pièces":"Rooms"}>{rooms.map((room,i)=><button key={room.url} aria-current={i===active?"true":undefined} onClick={()=>setActive(i)}><img src={room.url} alt=""/><span>{label(room.name)}</span></button>)}</nav><button className="interior-step" onClick={()=>move(1)} aria-label={fr?"Pièce suivante":"Next room"}><DirectionIcon direction="right"/></button></footer>
  </dialog>}
 </section>;
}
