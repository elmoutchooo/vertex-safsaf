"use client";
import {useEffect,useRef} from "react";
import {LeadForm} from "./LeadForm";
export function VisitRequestDialog({projectName,home,fr,onClose}:{projectName:string;home:{id:number;unitNumber:string};fr:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;const node=dialog.current!;const overflow=document.body.style.overflow;document.body.style.overflow="hidden";node.showModal();return()=>{node.close();document.body.style.overflow=overflow;prior?.focus();};},[]);
 return <dialog ref={dialog} className="visit-request-dialog" aria-labelledby="visit-request-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}><header><div><small>{projectName} · {home.unitNumber}</small><h2 id="visit-request-title">{fr?"Organisons votre visite.":"Arrange your viewing."}</h2></div><button type="button" onClick={onClose} aria-label={fr?"Fermer":"Close"}>×</button></header><LeadForm unitId={home.id} lang={fr?"fr":"en"}/></dialog>;
}
