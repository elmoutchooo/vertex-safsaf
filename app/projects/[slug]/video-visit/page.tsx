import { projectTourPath } from "@/lib/project-navigation";
import { publicMetadata } from "@/lib/seo";

import { DirectionIcon } from "@/components/Icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadForm } from "@/components/LeadForm";
import { Header, Footer } from "@/components/PublicShell";
import { getProjectBySlug } from "@/lib/data";
import { getLang } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
 const {slug}=await params,lang=getLang((await searchParams).lang),project=await getProjectBySlug(slug);
 if(!project)return {title:"Residence not found",robots:{index:false,follow:false}};
 return publicMetadata(`/projects/${slug}/video-visit`,lang,`${project.name} — ${lang==="fr"?"Visite vidéo privée":"Private video visit"}`,lang==="fr"?`Découvrez ${project.name} à Marrakech avec ALTARYS GROUP.`:`Discover ${project.name} in Marrakech with ALTARYS GROUP.`);
}
export default async function VideoVisit({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string;unit?:string}>}) {
 const {slug}=await params, query=await searchParams, lang=getLang(query.lang), fr=lang==="fr";
 const project=await getProjectBySlug(slug);if(!project)notFound();
 const available=project.units.filter(unit=>unit.status!=="SOLD");
 const selected=available.find(unit=>unit.id===Number(query.unit));
 return <main><Header lang={lang} path={`/projects/${slug}/video-visit`} tourPath={projectTourPath(slug,Boolean(project.tour))}/>
 <section className="contact section" style={{paddingTop:160,minHeight:"85vh",alignItems:"start"}}>
 <div><Link className="text-link" href={`/projects/${slug}?lang=${lang}`}><DirectionIcon direction="left"/> {fr?"Retour au projet":"Back to project"}</Link><p className="eyebrow light" style={{marginTop:32}}>{project.name} · WhatsApp vidéo</p>
 <h1 style={{fontSize:"clamp(32px,4vw,56px)",lineHeight:1.15,marginBottom:24}}>{fr?"Découvrez votre futur chez-vous, où que vous soyez.":"Discover your future home, wherever you are."}</h1>
 <p>{project.projectStatus==="DELIVERED" ? (fr?"Un conseiller vous accompagne en appel vidéo depuis le projet, selon les accès disponibles.":"An advisor guides you on a video call from the project, subject to access.") : (fr?"Votre conseiller vous présente le projet, les plans et la maquette 3D en rendez-vous vidéo. Il ne s’agit pas d’une visite d’un logement livré.":"Your advisor presents the project, plans and 3D model on a video appointment. This is not a tour of a completed property.")}</p>
 <p>{fr?"Choisissez un bien ou demandez conseil, puis proposez votre créneau. Notre équipe vous recontacte sur votre numéro WhatsApp pour confirmer le rendez-vous.":"Choose a property or ask for advice, then suggest a time. Our team contacts your WhatsApp number to confirm the appointment."}</p>
 <p><strong>{fr?"Tous les horaires sont à l’heure du Maroc.":"All times are in Morocco local time."}</strong><br/>{fr?"Merci d’indiquer votre numéro avec l’indicatif du pays. Le créneau est une demande, pas une réservation confirmée.":"Please include your country code. The time is a request, not a confirmed booking."}</p></div>
 <LeadForm projectId={project.id} unitId={selected?.id} videoVisit units={available.map(unit=>({id:unit.id,label:`${unit.unitNumber} · ${unit.type} · ${unit.surface} m²`,status:unit.status}))} lang={lang}/>
 </section><Footer lang={lang}/></main>;
}
