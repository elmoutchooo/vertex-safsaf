"use client";
import Image from 'next/image';
import {useState} from 'react';
import {LeadForm} from './LeadForm';
import type {Lang} from '@/lib/i18n';
type BookingProject={id:number;name:string;location:string;coverImage:string|null;units?:{id:number;label:string;status:string}[]};
export function VisitBookingSection({projects,lang,id='visite'}:{projects:BookingProject[];lang:Lang;id?:string}){
 const [selected,setSelected]=useState(projects[0]?.id);const project=projects.find(p=>p.id===selected);const fr=lang==='fr';
 if(!project)return null;
 return <section className="visit-booking" id={id} aria-labelledby={`${id}-title`}>
  <div className="visit-booking-heading"><p className="eyebrow">{fr?'RENCONTRONS-NOUS SUR PLACE':'MEET US ON SITE'}</p><h2 id={`${id}-title`}>{fr?'Votre visite,':'Your visit,'}<br/><em>{fr?'à votre rythme.':'on your schedule.'}</em></h2><p>{fr?'Choisissez votre résidence et un créneau disponible. Notre équipe validera votre rendez-vous et vous enverra votre confirmation par e-mail.':'Choose your residence and an available time. Our team will approve your appointment and email your confirmation.'}</p></div>
  <div className="visit-booking-grid"><aside className="visit-booking-residence"><div className="visit-booking-image"><Image src={project.coverImage||'/altarys-hero.webp'} alt={project.name} fill sizes="(max-width: 900px) 100vw, 40vw" unoptimized loading="lazy"/><div className="visit-booking-caption"><span>{fr?'VOTRE RÉSIDENCE':'YOUR RESIDENCE'}</span><h3>{project.name}</h3><p>{project.location}</p></div></div><div className="visit-booking-details"><span>{fr?'Une rencontre dédiée à votre projet.':'Time dedicated to your property plans.'}</span><p>{fr?'Découvrez le lieu, échangez avec votre conseiller et posez toutes vos questions.':'Discover the location, meet your advisor and ask your questions.'}</p><ol><li>{fr?'Vous choisissez le créneau.':'You choose a time.'}</li><li>{fr?'Nous validons votre visite.':'We approve your visit.'}</li><li>{fr?'Vous recevez votre confirmation PDF.':'You receive your PDF confirmation.'}</li></ol></div></aside>
  <div className="visit-booking-form"><div className="visit-booking-form-head"><span>{fr?'VOTRE RENDEZ-VOUS':'YOUR APPOINTMENT'}</span><h3>{fr?'Organisons votre rencontre.':'Plan your visit.'}</h3><p>{fr?'Visite sur place · Heure du Maroc':'On-site visit · Morocco time'}</p></div>
  {projects.length>1&&<fieldset className="visit-booking-projects"><legend>{fr?'Quelle résidence souhaitez-vous visiter ?':'Which residence would you like to visit?'}</legend><div>{projects.map(p=><label key={p.id} className={p.id===selected?'is-selected':''}><input type="radio" name={`${id}-project`} value={p.id} checked={p.id===selected} onChange={()=>setSelected(p.id)}/><span>{p.name}</span></label>)}</div></fieldset>}
  <LeadForm key={project.id} projectId={project.id} units={project.units||[]} lang={lang}/></div></div>
 </section>;
}
