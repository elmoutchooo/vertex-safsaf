"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {moroccoDate} from "@/lib/video-visit";
type Delivery={id:string;recipient:string;details:string;status:string;sent_at:string|null};
export function AppointmentCalendar({lead,project,unit}:{lead:{id:number;message:string;email?:string|null};project:string;unit?:string}) {
 const [open,setOpen]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[history,setHistory]=useState<Delivery[]>([]),[loaded,setLoaded]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const requested=lead.message.match(/Requested: (\d{4}-\d{2}-\d{2}) · (\d{2}:\d{2})/);
 useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close();},[open]);
 async function refresh(){const res=await fetch(`/api/admin/appointments?leadId=${lead.id}`,{cache:'no-store'});if(!res.ok)throw new Error('Impossible de charger l’historique. Fermez et rouvrez cette fenêtre.');const data=await res.json();setHistory(data.deliveries);setLoaded(true);}
 useEffect(()=>{if(open){setLoaded(false);refresh().catch(e=>setError(e.message));}},[open]);
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();if(busy)return;setBusy(true);setError('');setNotice('');const form=new FormData(event.currentTarget);
 try{const response=await fetch('/api/admin/appointments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({leadId:lead.id,recipient:form.get('recipient'),date:form.get('date'),time:form.get('time'),duration:Number(form.get('duration')),phone:form.get('phone'),reminder:form.get('reminder')==='on',confirmed:form.get('confirmed')==='on'})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Envoi impossible.');setNotice(result.alreadySent?'Cette confirmation a déjà été envoyée. Aucun nouvel e-mail envoyé.':'Confirmation acceptée par Gmail avec le PDF et le calendrier en pièces jointes.');}
 catch(cause){setError(cause instanceof Error?cause.message:'Résultat inconnu. Vérifiez le dossier Envoyés dans Gmail avant de réessayer.');}
 finally{await refresh().catch(()=>setError('Historique indisponible. Vérifiez le dossier Envoyés dans Gmail avant de réessayer.'));setBusy(false);}}
 const labels:Record<string,string>={SENT:'Envoyé via Gmail',FAILED:'Échec avant acceptation',PREPARING:'Préparation en cours',SENDING:'Envoi en cours ou à vérifier dans Gmail',UNCERTAIN:'Résultat incertain : vérifiez Gmail'};
 return <><button type="button" className="admin-secondary lead-confirm" style={{marginTop:12,padding:'10px 14px',fontSize:14}} onClick={()=>{setError('');setNotice('');setOpen(true);}}>Confirmer la visite par e-mail</button>
 {open&&<dialog ref={dialog} className="visit-request-dialog calendar-dialog" onCancel={e=>{if(busy)e.preventDefault();else setOpen(false);}} onClose={()=>setOpen(false)}>
 <header><div><small>{project}{unit?` · ${unit}`:''}</small><h2>Confirmation de la visite vidéo</h2></div><button type="button" disabled={busy} onClick={()=>setOpen(false)} aria-label="Fermer">×</button></header>
 <form className="lead-form" onSubmit={send} onChange={()=>setNotice('')}>
 <p className="full">Le client recevra un e-mail de social@altarys-groupimmo.com avec sa fiche PDF ALTARYS et le calendrier du rendez-vous.</p>
 <label className="full">Adresse e-mail du client<input name="recipient" type="email" defaultValue={lead.email||''} maxLength={254} required disabled={busy}/></label>
 <label>Date convenue<input name="date" type="date" min={moroccoDate()} defaultValue={requested?.[1]} required disabled={busy}/></label>
 <label>Heure au Maroc<input name="time" type="time" defaultValue={requested?.[2]||'10:00'} required disabled={busy}/></label>
 <label>Durée<select name="duration" defaultValue="30" disabled={busy}>{[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
 <label>WhatsApp du conseiller<input name="phone" type="tel" defaultValue="+212649226888" required disabled={busy}/></label>
 <label className="full calendar-check"><input type="checkbox" name="reminder" defaultChecked disabled={busy}/>Proposer un rappel 30 minutes avant dans le calendrier du client.</label>
 <label className="full calendar-check"><input type="checkbox" name="confirmed" required disabled={busy}/>J’ai vérifié l’adresse e-mail et confirmé ce créneau avec le client.</label>
 <button className="button button-gold" type="submit" disabled={busy||!loaded}>{busy?'Envoi en cours…':'Confirmer et envoyer'}</button>
 {error&&<p className="full form-error" role="alert">{error}</p>}{notice&&<p className="full" role="status">{notice}</p>}
 <p className="full lead-form-note">Le client doit ouvrir la pièce jointe calendrier pour l’ajouter à son agenda. Si le créneau change, il devra supprimer l’ancien rendez-vous. <a href="/admin/email">Connexion Google Workspace</a></p>
 {history.length>0&&<div className="full"><h3 style={{fontSize:20}}>Dernières confirmations</h3>{history.map(item=>{let d:{date?:string;time?:string}={};try{d=JSON.parse(item.details);}catch{}return <p key={item.id} style={{fontSize:14,borderTop:'1px solid #bda98e',paddingTop:10}}><strong>{labels[item.status]||item.status}</strong><br/>{item.recipient}<br/>{d.date} · {d.time} (Maroc)</p>;})}</div>}
 </form></dialog>}</>;
}
