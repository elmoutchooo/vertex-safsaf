import { hasProjectTour, projectTourPath, unbrandedProjectTitle } from "@/lib/project-navigation";
import { languageAlternates } from "@/lib/seo";
import { BackLink } from "@/components/BackLink";
import { ProjectGallery } from "@/components/ProjectGallery";
import { MirayaExteriorSection } from "@/components/MirayaExteriorSection";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FloatingContact, Footer, Header, formatProjectPrice } from "@/components/PublicShell";
import { VisitBookingSection } from "@/components/VisitBookingSection";
import { projectStatusLabel } from "@/components/ProjectCard";
import { UnitFinder } from "@/components/UnitFinder";
import { ArrowDownIcon, ArrowUpRightIcon } from "@/components/Icons";
import { getProjectBySlug } from "@/lib/data";
import { getLang, langHref } from "@/lib/i18n";
export const dynamic = "force-dynamic";
// A few Targa amenities were entered in English while all the others are in French: show them in French too.
const AMENITY_FR:Record<string,string>={"Landscaped gardens":"Jardins paysagers","Swimming pool":"Piscine","Private parking":"Parking privé","24/7 security":"Sécurité 24h/24","Fitness studio":"Salle de fitness","Concierge service":"Conciergerie"};
const amenityName=(name:string)=>AMENITY_FR[name]??name;

export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}):Promise<Metadata>{const{slug}=await params;const lang=getLang((await searchParams).lang);const project=await getProjectBySlug(slug);if(!project)return{title:"Residence not found",openGraph:{images:[]},twitter:{images:[]}};const title=unbrandedProjectTitle(project.seoTitle||project.name),description=project.seoDescription||project.shortDescription;return{title,description,alternates:languageAlternates(`/projects/${slug}`,lang),openGraph:{title,description,images:project.coverImage?[project.coverImage]:[]},twitter:{card:"summary_large_image",title,description,images:project.coverImage?[project.coverImage]:[]}};}

export default async function ProjectDetails({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}){
  const{slug}=await params;const lang=getLang((await searchParams).lang),fr=lang==="fr";const project=await getProjectBySlug(slug);if(!project)notFound();
  const images=project.media.filter(item=>item.kind==="IMAGE"),plans=project.media.filter(item=>item.kind==="PLAN_2D"),model=project.media.find(item=>item.kind==="PLAN_3D"),videos=project.media.filter(item=>item.kind==="VIDEO"),documents=project.media.filter(item=>item.kind==="DOCUMENT"),brochure=project.media.find(item=>item.kind==="DOCUMENT"&&/brochure|catalogue|presentation/i.test(item.title))||project.media.find(item=>item.kind==="DOCUMENT");
  const projectStatus=projectStatusLabel(project.projectStatus,lang);
  const available=project.units.filter(unit=>unit.status==="AVAILABLE").length;
  return <main className="sx-page sx-project"><Header overlay lang={lang} path={`/projects/${slug}`} tourPath={projectTourPath(slug,Boolean(project.tour))}/>
    <section className="sx-detail-hero">
      <Image src={project.coverImage||"/altarys-hero.webp"} alt={project.name} fill priority sizes="100vw" unoptimized/>
      <div className="sx-hero-shade" aria-hidden="true"/>
      <nav className="sx-crumbs" aria-label={fr?"Navigation du projet":"Project navigation"}><BackLink fallback={langHref("/",lang)} fr={fr} className="sx-back"/><a href={langHref("/",lang)}>{fr?"Accueil":"Home"}</a><i>/</i><a href={langHref("/projects",lang)}>{fr?"Résidences":"Residences"}</a><i>/</i><span>{project.name}</span></nav>
      <div className="sx-detail-title">
        <p className="sx-eye sx-eye-light"><span/>{project.location} · {project.propertyType.replaceAll("_"," ")}</p>
        <h1>{project.name}</h1>
        <div className="sx-detail-actions">
          <a className="sx-btn sx-btn-light" href={langHref(`/projects/${project.slug}/model`,lang)}>{fr?"Maquette 3D":"3D model"}<i><ArrowUpRightIcon/></i></a>
          {hasProjectTour(slug,Boolean(project.tour))&&<a className="sx-btn sx-btn-ghost" href={langHref(`/projects/${project.slug}/360`,lang)}>{fr?"Visite 360°":"360° tour"}<i><ArrowUpRightIcon/></i></a>}
          <a className="sx-btn sx-btn-ghost" href="#units">{fr?"Voir les biens":"View homes"}<i><ArrowDownIcon/></i></a>
        </div>
      </div>
      <dl className="sx-hero-stats">
        <div><dt>{fr?"À partir de":"From"}</dt><dd className="sx-stat-price">{formatProjectPrice(project.startingPrice,lang)}</dd></div>
        <div><dt>{fr?"Disponibles":"Available"}</dt><dd>{available}<small>/ {project.units.length}</small></dd></div>
        <div><dt>{fr?"Statut":"Status"}</dt><dd className="sx-stat-text">{projectStatus}</dd></div>
      </dl>
    </section>

    <section className="sx-intro" data-reveal>
      <div><p className="sx-eye"><span/>{fr?"La résidence":"The residence"}</p><h2 className="sx-display">{project.shortDescription}</h2></div>
      <div className="sx-intro-body"><p className="sx-lead">{project.description}</p><div className="sx-intro-actions">{brochure&&<a className="sx-btn sx-btn-dark" href={brochure.url} target="_blank" rel="noreferrer">{fr?"Télécharger la brochure":"Download brochure"}<i><ArrowDownIcon/></i></a>}<a className="sx-btn sx-btn-outline" href={langHref(`/projects/${project.slug}/video-visit`,lang)}>{fr?"Visite vidéo privée":"Private video visit"}<i><ArrowUpRightIcon/></i></a><a className="sx-link" href="#enquire">{fr?"Prendre rendez-vous":"Book a visit"}<ArrowDownIcon/></a></div></div>
    </section>

    <section className="sx-facts" data-reveal>
      <dl>
        <div><dt>{fr?"Localisation":"Location"}</dt><dd>{project.location}</dd></div>
        <div><dt>{fr?"Typologie":"Typology"}</dt><dd>{project.propertyType.replaceAll("_"," ")}</dd></div>
        <div><dt>{fr?"Prix de départ":"Starting price"}</dt><dd>{formatProjectPrice(project.startingPrice,lang)}</dd></div>
        <div><dt>{fr?"Disponibilité":"Availability"}</dt><dd>{available} {fr?"biens":"homes"}</dd></div>
      </dl>
      {project.amenities.length>0&&<ul className="sx-amenities">{project.amenities.map(item=><li key={item.id}><span aria-hidden="true">{item.icon||"◇"}</span>{amenityName(item.name)}</li>)}</ul>}
    </section>

    {slug==="miraya"&&<MirayaExteriorSection lang={lang}/>}
    {images.length>0&&<section className="sx-project-gallery"><header className="sx-section-head" data-reveal><div><p className="sx-eye"><span/>{fr?"Galerie":"Gallery"}</p><h2 className="sx-display">{fr?"Au cœur du projet.":"Inside the project."}</h2></div></header><ProjectGallery images={images} projectName={project.name} fr={fr}/></section>}

    <section className="sx-model-band" data-reveal>
      <div className="sx-model-band-media"><Image src={project.coverImage||"/altarys-hero.webp"} alt={model?.title||project.name} fill sizes="(max-width: 900px) 100vw, 55vw" loading="lazy" unoptimized/><span className="sx-cube">3D</span></div>
      <div className="sx-model-band-copy"><p className="sx-eye sx-eye-light"><span/>{fr?"Maquette interactive":"Interactive model"}</p><h2 className="sx-display">{fr?<>Explorez le projet<br/><em>sous tous les angles.</em></>:<>Explore the project<br/><em>from every angle.</em></>}</h2><p>{fr?"Faites pivoter la maquette, choisissez un étage et découvrez chaque bien avec sa catégorie, sa surface et son prix.":"Rotate the model, choose a floor and discover every home with its category, surface and price."}</p><a className="sx-btn sx-btn-light" href={langHref(`/projects/${project.slug}/model`,lang)}>{fr?"Ouvrir la maquette 3D":"Open the 3D model"}<i><ArrowUpRightIcon/></i></a></div>
    </section>

    <div id="units" className="sx-units"><UnitFinder projectName={project.name} units={project.units} lang={lang}/></div>

    {(plans.length>0||documents.length>0)&&<section className="sx-docs"><header className="sx-section-head" data-reveal><div><p className="sx-eye"><span/>{fr?"Documents & plans":"Documents & plans"}</p><h2 className="sx-display">{fr?"Le projet en détail.":"Every detail."}</h2></div></header><div className="sx-doc-grid">{documents.map(document=><a key={document.id} href={document.url} target="_blank" rel="noreferrer"><span>PDF · {fr?"Document":"Document"}</span><strong>{document.title||project.name}</strong><em>{fr?"Télécharger":"Download"} <ArrowDownIcon/></em></a>)}{plans.map(plan=><a key={plan.id} href={plan.url} target="_blank" rel="noreferrer"><span>{plan.kind.replace("PLAN_","")} · {fr?"Plan":"Plan"}</span><strong>{plan.title}</strong><em>{fr?"Ouvrir":"Open"} <ArrowUpRightIcon/></em></a>)}</div></section>}
    {videos.length>0&&<section className="sx-film"><header className="sx-section-head" data-reveal><div><p className="sx-eye"><span/>Film</p><h2 className="sx-display">{fr?"Découvrez la vision.":"See the vision."}</h2></div></header>{videos.map(video=><video className="sx-video" key={video.id} controls preload="metadata" poster={project.coverImage||undefined}><source src={video.url}/></video>)}</section>}

    <section className="sx-location" data-reveal>
      <div><p className="sx-eye sx-eye-light"><span/>{fr?"Localisation":"Location"}</p><h2 className="sx-display">{project.location}</h2><p>{fr?"Une adresse parfaitement connectée au rythme de Marrakech, où proximité et sérénité se rencontrent.":"Perfectly placed for the rhythm of Marrakech, with essential connections and a sense of calm."}</p>{project.latitude&&project.longitude&&<a className="sx-btn sx-btn-light" href={`https://www.google.com/maps?q=${project.latitude},${project.longitude}`} target="_blank" rel="noreferrer">{fr?"Ouvrir Google Maps":"Open in Google Maps"}<i><ArrowUpRightIcon/></i></a>}</div>
      <div className="sx-coords" aria-hidden="true">{project.latitude&&project.longitude?<><span>{project.latitude.toFixed(4)}° N</span><i/><span>{Math.abs(project.longitude).toFixed(4)}° W</span></>:<><span>MARRAKECH</span><i/><span>MAROC</span></>}</div>
    </section>

    <VisitBookingSection id="enquire" lang={lang} projects={[{id:project.id,name:project.name,location:project.location,coverImage:project.coverImage,units:project.units.map(unit=>({id:unit.id,label:`${unit.unitNumber} · ${unit.type} · ${unit.surface} m²`,status:unit.status}))}]}/>
    <FloatingContact lang={lang}/><Footer lang={lang}/></main>;
}
