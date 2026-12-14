"use client";
import { DirectionIcon } from "@/components/Icons";
import { useState, useEffect, useRef } from "react";
import { PanoramaViewer } from "./PanoramaViewer";
import type { TourRoom } from "@/lib/unit-tour-types";
import { panoramaThumbnail } from "@/lib/viewer-assets";
import type { Lang } from "@/lib/i18n";

export function UnitTourRooms({rooms,project,title,lang}:{rooms:TourRoom[];project:{name:string;slug:string};title:string;lang:Lang}) {
 const [active,setActive]=useState<number|null>(null);
 const fr=lang==="fr";
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(active===null)return;
  const node=dialog.current!;
  const previous=document.activeElement as HTMLElement|null;
  const overflow=document.body.style.overflow;
  node.showModal();document.body.style.overflow="hidden";
  return()=>{node.close();document.body.style.overflow=overflow;previous?.focus();};
 },[active]);
 const loaded=rooms.map((r,id)=>({...r,id})).filter(r=>r.url);
 const liftRooms=project.slug==="targa-island" ? loaded.filter(r=>[
  "/panoramas/targa-duplex-1-lift-v2/entrance.webp",
  "/panoramas/targa-duplex-1-upload-v1/mezzanine/06-palier-360.webp",
 ].includes(r.url)) : [];
 const poolRooms=loaded.filter(r=>r.url.startsWith("/panoramas/targa-private-pools-upload-v2/"));
 const isRendered=(url:string)=>/^\/panoramas\/targa-type-[12]-render-v1\//.test(url);
 const isDuplex=(url:string)=>/^\/panoramas\/targa-duplex-[1-7]-upload-v1\//.test(url);
 const reconstructed=loaded.some(r=>isDuplex(r.url) || /^\/panoramas\/targa-type-[3456]-upload-v1\//.test(r.url) || /^\/panoramas\/targa-type-(?:1-(?:v2|lux-v3|render-v1)|2-(?:lux-v1|render-v1))\//.test(r.url));
 const englishNames:Record<string,string>={"Extérieur":"Outdoors","Terrasse et piscine privative":"Terrace and private pool","Ascenseur privatif et entrée":"Private lift and entrance","Ascenseur privatif et palier":"Private lift and landing","Salle d’eau privée":"Private shower room","Salle d’eau commune":"Shared shower room","Palier sur le RDC":"Landing overlooking the ground floor","Cuisine en L":"L-shaped kitchen","Salle d’eau":"Shower room","WC indépendant":"Separate WC","Palier sur salon":"Landing overlooking the living room","Palier et vue vers le RDC":"Landing overlooking the ground floor","Mezzanine":"Mezzanine","Chambre arrière":"Rear bedroom","Chambre avant":"Front bedroom","Palier et vue sur le salon":"Landing overlooking the living room","Entrée et escalier":"Entrance and stairs","Palier et vide sur RDC":"Landing overlooking the ground floor","Chambre nord-ouest":"Northwest bedroom","Chambre sud-ouest":"Southwest bedroom","Buanderie":"Laundry room","Palier, escalier et ascenseur":"Landing, stairs and lift","Vue sur le salon":"View over the living room","Salon double hauteur":"Double-height living room","Salle à manger":"Dining room","Chambre RDC":"Bedroom","Entrée, escalier et ascenseur":"Entrance, stairs and lift","Terrasse et jardin":"Terrace and garden","Salon et salle à manger":"Living and dining room","Chambre 1":"Bedroom 1","Chambre 2":"Bedroom 2","Chambre 3":"Bedroom 3","Salle de bain 1":"Bathroom 1","Salle de bain 2":"Bathroom 2","Terrasse latérale — jour":"Side terrace — day","Terrasse des chambres — crépuscule":"Bedroom terrace — dusk","WC invités":"Guest WC","Terrasse — jour":"Terrace — day","Terrasse — crépuscule":"Terrace — dusk","Salon & salle à manger":"Living and dining room","Chambre principale":"Main bedroom","Salle de bain privée":"Private bathroom","Salle de bain commune":"Shared bathroom","Terrasse principale":"Main terrace","Terrasse latérale":"Side terrace",Terrasse:"Terrace",Salon:"Living room",Cuisine:"Kitchen",Chambre:"Bedroom","Salle de bain":"Bathroom","Terrasse du salon":"Living room terrace","Terrasse de la chambre":"Bedroom terrace"};
 const roomName=(name:string)=>fr?name:name.split(" · ").map(part=>part==="RDC"?"Ground floor":englishNames[part]||part).join(" · ");
 return <>
  {poolRooms.length>0&&<section className="unit-lift-access" aria-label={fr?"Piscine privative":"Private pool"}>
   <div><h2>{fr?"Terrasse et piscine privative":"Terrace and private pool"}</h2><p>{fr?"Explorez l’espace extérieur de ce duplex en panorama.":"Explore this duplex’s outdoor space in panorama."}</p></div>
   <div className="unit-lift-buttons">{poolRooms.map(r=><button key={r.id} type="button" onClick={()=>setActive(r.id)}>{fr?"Voir la piscine en 360°":"View pool in 360°"} <DirectionIcon direction="up-right"/></button>)}</div>
  </section>}
  {liftRooms.length>0&&<section className="unit-lift-access" aria-label={fr?"Ascenseur privatif":"Private lift"}>
   <div><h2>{fr?"Ascenseur privatif":"Private lift"}</h2><p>{fr?"Découvrez l’ascenseur à côté de l’escalier, au rez-de-chaussée et sur le palier de la mezzanine.":"View the lift beside the stairs, on the ground floor and the mezzanine landing."}</p></div>
   <div className="unit-lift-buttons">{liftRooms.map(r=><button key={r.id} type="button" onClick={()=>setActive(r.id)}>{r.name.startsWith("RDC")?(fr?"Voir au RDC":"View ground floor"):(fr?"Voir à la mezzanine":"View mezzanine")} <DirectionIcon direction="up-right"/></button>)}</div>
  </section>}
  {reconstructed&&<p role="note">{fr
   ?"Visite 360° de synthèse réalisée à partir du plan 2D. Décoration proposée, hauteur estimée à 2,70 m et dimensions non cotées approximatives. Visuel non contractuel."
   :"Rendered 360° tour based on the 2D plan. Proposed decoration, assumed 2.70 m ceiling height and approximate undimensioned measurements. Illustrative visualization."}</p>}
  <div className="unit-room-grid">{rooms.map((r,i)=><button key={i} disabled={!r.url} onClick={()=>setActive(i)}>
   {r.url&&<img className="unit-room-photo" src={panoramaThumbnail(r.url)} onError={event=>{const img=event.currentTarget;if(!img.dataset.retried){img.dataset.retried="true";img.src=r.url;}else img.style.display="none";}} width={900} height={600} alt="" loading="lazy" decoding="async"/>}
   <span>360°</span><h3>{roomName(r.name)}</h3>
   <small>{r.url?(fr?"Explorer la pièce":"Explore room"):(fr?"Panorama à venir":"Panorama coming soon")}</small>
  </button>)}</div>
  {active!==null&&<dialog ref={dialog} className="unit-tour-overlay" aria-label={fr?"Visite intérieure 360°":"Interior 360° tour"} onCancel={e=>{e.preventDefault();setActive(null);}}>
   <PanoramaViewer onClose={()=>setActive(null)} balancedFov initialSceneId={active+1} key={active} lang={lang} data={{project,tour:{name:title},scenes:loaded.map(r=>({id:r.id+1,name:roomName(r.name),panoramaUrl:r.url,initialYaw:r.yaw??0,initialPitch:r.pitch??(isRendered(r.url)?-10:0),initialFov:r.fov??(isRendered(r.url)?85:75),hotspots:[]}))}}/>
   <button className="unit-tour-return" onClick={()=>setActive(null)}><DirectionIcon direction="left"/> {fr?"Toutes les pièces":"All rooms"}</button>
  </dialog>}
 </>;
}
