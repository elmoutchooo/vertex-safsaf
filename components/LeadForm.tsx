"use client";
import { DirectionIcon } from "@/components/Icons";

import { FormEvent, useEffect, useState } from "react";
import { ui, langHref, type Lang } from "@/lib/i18n";

import { moroccoDate, VIDEO_VISIT_TIMES } from "@/lib/video-visit";

type LeadUnit={id:number;label:string;status:string};

export function LeadForm({ projectId, unitId, units = [], videoVisit = false, compact = false, lang = "en" }: { projectId?: number; unitId?: number;videoVisit?: boolean;units?:LeadUnit[];compact?: boolean; lang?: Lang }) {
  const [state, setState] = useState<"idle"|"loading"|"sent"|"error">("idle");
  const [chosenUnitId,setChosenUnitId]=useState(unitId?String(unitId):"");
  const [message,setMessage]=useState("");
  const [errorMessage,setErrorMessage]=useState("");
  const [whatsapp,setWhatsapp]=useState("");
  const onsite=Boolean((projectId||unitId)&&!videoVisit);
  const [date,setDate]=useState(''),[time,setTime]=useState(''),[times,setTimes]=useState<string[]>([]),[slotsLoading,setSlotsLoading]=useState(false),[slotError,setSlotError]=useState('');
  useEffect(()=>{if(!onsite||!date){setTimes([]);setTime('');setSlotsLoading(false);setSlotError('');return;}const abort=new AbortController();setSlotsLoading(true);setSlotError('');setTimes([]);setTime('');
    fetch(`/api/visits?projectId=${projectId||''}&unitId=${unitId||''}&date=${date}`,{signal:abort.signal,cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error('slots');return r.json();}).then(r=>setTimes(r.times)).catch(e=>{if(e.name!=='AbortError')setSlotError(lang==='fr'?'Impossible de charger les horaires. Choisissez à nouveau la date.':'Unable to load times. Please select the date again.');}).finally(()=>{if(!abort.signal.aborted)setSlotsLoading(false);});return()=>abort.abort();},[date,onsite,projectId,unitId,lang]);
  const t = ui[lang].form;
  useEffect(()=>{
    const selectUnit=(event:Event)=>{const detail=(event as CustomEvent<{unitId:number;unitNumber:string}>).detail;if(!detail?.unitId)return;setChosenUnitId(String(detail.unitId));setMessage((current)=>current||`${lang==="fr"?"Je souhaite organiser une visite pour le lot":"I would like to arrange a private visit for unit"} ${detail.unitNumber}.`)};
    window.addEventListener("altarys:unit-selection",selectUnit);
    return()=>window.removeEventListener("altarys:unit-selection",selectUnit);
  },[lang]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(state==="loading")return; setState("loading"); setErrorMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const appointment = (projectId || unitId) && form.get("appointmentDate") ? `${lang === "fr" ? "Rendez-vous souhaité" : "Preferred appointment"}: ${form.get("appointmentDate")} · ${form.get("appointmentTime") || (lang === "fr" ? "heure flexible" : "flexible time")}` : "";
      const finalMessage = [form.get("message"), appointment].filter(Boolean).join("\n\n");
      const response = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), phone: form.get("phone"), email: form.get("email"), message: videoVisit ? String(form.get("message") || "") : finalMessage, ...((videoVisit||onsite) ? {visitType:videoVisit?"VIDEO":"ON_SITE",appointmentDate:form.get("appointmentDate"),appointmentTime:form.get("appointmentTime")} : {}), contactWebsiteCheck: form.get("contactWebsiteCheck"), lang, projectId, unitId:chosenUnitId?Number(chosenUnitId):undefined }) });
      const result=await response.json();
      if (response.ok && result.lead?.id) { setWhatsapp(result.whatsappUrl||"");setState("sent"); }
      else {
        if(result.code==='SLOT_TAKEN'){setTimes(result.availableTimes||[]);setTime('');}
        const messages:Record<string,[string,string]>={
          SLOT_TAKEN:["Ce créneau vient d’être demandé. Choisissez une autre heure parmi celles disponibles.","This time has just been taken. Please choose another available time."],
          FORM_CHECK:["Rechargez la page puis réessayez.","Reload the page and try again."],
          RATE_LIMIT:["Veuillez patienter une minute avant de réessayer.","Please wait one minute before trying again."],
          CONTACT_INVALID:["Vérifiez votre nom, numéro de téléphone et adresse e-mail.","Check your name, phone number and email address."],
          UNIT_UNAVAILABLE:["Ce bien n’est plus disponible. Choisissez un autre bien.","This property is no longer available. Choose another property."],
          PROJECT_INVALID:["Ce projet est indisponible. Retournez à la liste des projets.","This project is unavailable. Return to the projects list."],
          APPOINTMENT_INVALID:["Choisissez une date à partir de demain, dans les six prochains mois, et une heure proposée.","Choose a date from tomorrow within six months and one of the offered times."]
        };
        setErrorMessage(messages[result.code]?.[lang==="fr"?0:1] || (lang==="fr"?"Votre demande n’a pas pu être enregistrée. Réessayez dans un instant.":"Your request could not be saved. Please try again shortly."));setState("error");
      }
    } catch {
      setErrorMessage(lang==="fr"?"Connexion interrompue. Vérifiez votre connexion puis réessayez.":"Connection interrupted. Check your connection and try again.");
      setState("error");
    }
  }
  if(state==="sent")return <div className="lead-confirmation" role="status"><span className="lead-confirmation-mark" aria-hidden="true">✓</span><h3>{lang==="fr"?"Votre demande est enregistrée.":"Your request is saved."}</h3><p>{onsite?(lang==="fr"?"Votre créneau est retenu, en attente de validation. Vous recevrez votre confirmation PDF par e-mail après acceptation.":"Your time is held pending approval. Your PDF confirmation will be emailed once accepted."):videoVisit?(lang==="fr"?"Le rendez-vous reste à confirmer par notre équipe. Vous pouvez maintenant nous transmettre les détails sur WhatsApp.":"Our team will confirm the appointment. You can now send us the details on WhatsApp."):(lang==="fr"?"Notre équipe vous recontactera au sujet de votre demande.":"Our team will contact you about your enquiry.")}</p>{whatsapp&&<a className="button button-gold" href={whatsapp} target="_blank" rel="noopener noreferrer">{lang==="fr"?"Continuer sur WhatsApp":"Continue on WhatsApp"} <DirectionIcon direction="up-right"/></a>}{!onsite&&whatsapp&&<small>{lang==="fr"?"Appuyez sur Envoyer dans WhatsApp. Votre demande reste enregistrée même sans envoyer le message.":"Tap Send in WhatsApp. Your request stays saved even if you do not send the message."}</small>}</div>;
  return <form className={`lead-form ${compact ? "lead-form-compact" : ""}`} onSubmit={submit}><label className="form-trap" aria-hidden="true"><span>Leave this field empty</span><input name="contactWebsiteCheck" tabIndex={-1} autoComplete="off" defaultValue="" readOnly data-lpignore="true" data-1p-ignore="true" /></label><label><span>{t.name}</span><input required minLength={2} autoComplete="name" name="name" placeholder={t.fullName} maxLength={100} /></label><label><span>{t.phone}</span><input required type="tel" autoComplete="tel" name="phone" inputMode="tel" placeholder="+212 6 00 00 00 00" maxLength={40} /></label><label><span>{t.email}</span><input required={onsite} type="email" autoComplete="email" name="email" inputMode="email" placeholder="you@email.com" maxLength={200} /></label>{(projectId||unitId)&&<><label className="lead-appointment"><span>{lang==="fr"?"Date souhaitée":"Preferred date"}</span><input type="date" name="appointmentDate" required={videoVisit||onsite} value={onsite?date:undefined} onChange={e=>{if(onsite){setTime('');setTimes([]);setDate(e.target.value);}}} min={(videoVisit||onsite) ? moroccoDate(new Date(Date.now()+86400000)) : moroccoDate()} max={(videoVisit||onsite) ? moroccoDate(new Date(Date.now()+180*86400000)) : undefined}/></label><label className="lead-appointment"><span>{videoVisit ? (lang==="fr"?"Heure au Maroc":"Time in Morocco") : (lang==="fr"?"Heure":"Time")}</span><select name="appointmentTime" required={videoVisit||onsite} value={onsite?time:undefined} onChange={e=>{if(onsite)setTime(e.target.value);}} disabled={onsite&&(!date||slotsLoading||!!slotError)} defaultValue={onsite?undefined:""}><option value="">{onsite&&!date?(lang==="fr"?"Choisissez d’abord une date":"Choose a date first"):onsite&&slotsLoading?(lang==="fr"?"Chargement des horaires…":"Loading times…"):(videoVisit||onsite)?(lang==="fr"?"Choisir une heure":"Choose a time"):"Flexible"}</option>{(onsite?times:VIDEO_VISIT_TIMES).map(time=><option key={time}>{time}</option>)}</select></label></>}{onsite&&<p className="full lead-form-note">{slotError||(slotsLoading?(lang==='fr'?'Chargement des disponibilités…':'Loading availability…'):date&&times.length===0?(lang==='fr'?'Aucun horaire disponible ce jour. Choisissez une autre date.':'No times available. Choose another date.'):(lang==='fr'?'Visite sur place · horaires du Maroc. Le créneau est retenu pendant la validation ; un e-mail avec votre confirmation PDF vous sera envoyé après acceptation.':'On-site visit · Morocco time. Your time is held pending approval; an email with your PDF confirmation will follow once accepted.'))}</p>}{units.length>0&&<label className="full lead-unit-choice"><span>{lang==="fr"?"Bien sélectionné":"Selected property"}</span><select value={chosenUnitId} onChange={(event)=>setChosenUnitId(event.target.value)}><option value="">{lang==="fr"?"Je souhaite être conseillé":"I would like a recommendation"}</option>{units.map((unit)=><option key={unit.id} value={unit.id} disabled={unit.status==="SOLD"}>{unit.label}{unit.status==="SOLD"?` · ${lang==="fr"?"Vendu":"Sold"}`:""}</option>)}</select></label>}<label className="full"><span>{t.message}</span><textarea name="message" value={message} onChange={(event)=>setMessage(event.target.value)} placeholder={t.messageHint} maxLength={2000} /></label><p className="full lead-form-note">{lang==="fr"?"En envoyant cette demande, vous acceptez qu’ALTARYS vous contacte à son sujet.":"By submitting, you agree that ALTARYS may contact you about this request."} <a href={langHref("/privacy",lang)} style={{textDecoration:"underline"}}>{lang==="fr"?"Confidentialité et données personnelles":"Privacy and personal data"}</a></p><button className="button button-gold" disabled={state === "loading"||(onsite&&(!time||slotsLoading))}>{state === "loading" ? t.sending : videoVisit ? (lang==="fr"?"Demander ma visite vidéo":"Request my video visit") : onsite?(lang==="fr"?"Demander ma visite sur place":"Request my on-site visit"):t.send}<span><DirectionIcon direction="up-right"/></span></button>{state === "error" && <p className="form-error" role="alert">{errorMessage || t.error}</p>}</form>;
}
