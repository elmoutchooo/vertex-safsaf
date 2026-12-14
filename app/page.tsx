import { publicMetadata } from "@/lib/seo";

import { DirectionIcon } from "@/components/Icons";
import { LanguageLink } from "@/components/LanguageLink";
import Image from "next/image";
import { Footer, FloatingContact } from "@/components/PublicShell";
import { ProjectCard } from "@/components/ProjectCard";
import { VisitBookingSection } from "@/components/VisitBookingSection";
import { HeroBackgroundVideo } from "@/components/HeroBackgroundVideo";
import { HeroDayNightToggle } from "@/components/HeroDayNightToggle";
import { ArchitecturalDivider } from "@/components/ArchitecturalDivider";
import { AutoCloseMenu } from "@/components/AutoCloseMenu";
import { ArrowUpRightIcon } from "@/components/Icons";
import { listPublishedProjects } from "@/lib/data";
import { getLang, langHref, type Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({searchParams}:{searchParams:Promise<{lang?:string}>}) {
  const lang=getLang((await searchParams).lang), fr=lang==="fr";
  return publicMetadata("/",lang,fr?"Résidences d’exception à Marrakech":"Exceptional living in Marrakech",fr?"Découvrez les résidences ALTARYS à Marrakech, les biens disponibles, les maquettes 3D et les visites virtuelles 360°.":"Discover ALTARYS residences in Marrakech, available properties, interactive 3D models and 360° virtual tours.");
}

const copy = {
  en: {
    navProjects:"Residences",navVision:"Vision",navModel:"3D Model",navTour:"360° Tour",navContact:"Contact",enquire:"Private enquiry",
    heroKicker:"Independent real estate developer · Marrakech",heroA:"Architecture",heroB:"of distinction.",heroText:"Exceptional residences where bold architecture, noble materials and the spirit of Marrakech become one.",discover:"Discover our residences",experience:"Enter the experience",scroll:"Scroll to explore",
    marquee:["Private residences","Architecture-led living","Marrakech, Morocco","Immersive discovery"],
    manifestoEye:"The Altarys signature",manifestoTitle:"Not simply a place to live.",manifestoEm:"A place to become.",manifestoText:"We create rare residential addresses with a precise point of view—timeless architecture, considered landscapes and an uncompromising sense of detail.",
    featuredEye:"Featured residence",featuredText:"A singular expression of modern Marrakech living, shaped around light, privacy and beautifully resolved space.",viewProject:"Explore the residence",availability:"Available properties",
    digitalEye:"Digital architecture",digitalTitle:"Hold the entire project",digitalEm:"in your hands.",digitalText:"Rotate, zoom and explore the architectural model from every angle.",openModel:"Open interactive 3D",
    tourEye:"Immersive visit",tourTitle:"Step inside.",tourEm:"Before you arrive.",tourText:"Move naturally between spaces through a full-screen 360° private visit.",openTour:"Launch 360° tour",
    collectionEye:"The collection",collectionTitle:"Residences of character.",allProjects:"View all residences",
    philosophyEye:"Our philosophy",philosophyTitle:"Every line considered.\nEvery detail intentional.",philosophyText:"From the first architectural gesture to the final finish, ALTARYS brings together creative ambition, exacting execution and a deep understanding of place.",values:["Architecture first","Enduring quality","Local intelligence"],
    buyerEye:"Your private journey",buyerTitle:"From first look to the right property.",buyerIntro:"Everything you need to understand the residence, compare available properties and move forward with confidence.",buyerStepTitles:["Explore the residence","Choose your property","Arrange a private visit"],buyerStepTexts:["Discover the architecture, plans, images and project details.","Compare floors, surfaces, prices and live availability.","Tour in 3D or 360°, then speak directly with an advisor."],buyerStepCtas:["View residence","See availability","Book a visit"],
    contactEye:"Contact our team",contactTitle:"Your next address\nstarts here.",contactText:"Tell us what you are looking for. An ALTARYS property advisor will contact you personally and discreetly."
  },
  fr: {
    navProjects:"Résidences",navVision:"Vision",navModel:"Maquette 3D",navTour:"Visite 360°",navContact:"Contact",enquire:"Demande privée",
    heroKicker:"Développeur immobilier indépendant · Marrakech",heroA:"L’architecture",heroB:"comme distinction.",heroText:"Des résidences d’exception où architecture audacieuse, matières nobles et esprit de Marrakech ne font plus qu’un.",discover:"Découvrir nos résidences",experience:"Entrer dans l’expérience",scroll:"Défiler pour explorer",
    marquee:["Résidences privées","Architecture d’auteur","Marrakech, Maroc","Découverte immersive"],
    manifestoEye:"La signature Altarys",manifestoTitle:"Plus qu’un lieu de vie.",manifestoEm:"Un lieu pour devenir.",manifestoText:"Nous créons des adresses résidentielles rares avec un regard précis—architecture intemporelle, paysages maîtrisés et sens absolu du détail.",
    featuredEye:"Résidence signature",featuredText:"Une expression singulière de l’art de vivre contemporain à Marrakech, pensée autour de la lumière, de l’intimité et de l’espace.",viewProject:"Explorer la résidence",availability:"Biens disponibles",
    digitalEye:"Architecture digitale",digitalTitle:"Le projet entier",digitalEm:"entre vos mains.",digitalText:"Faites pivoter, zoomez et explorez la maquette architecturale sous tous ses angles.",openModel:"Ouvrir la maquette 3D",
    tourEye:"Visite immersive",tourTitle:"Entrez.",tourEm:"Avant même d’arriver.",tourText:"Parcourez naturellement chaque espace grâce à une visite privée 360° plein écran.",openTour:"Lancer la visite 360°",
    collectionEye:"La collection",collectionTitle:"Des résidences de caractère.",allProjects:"Voir toutes les résidences",
    philosophyEye:"Notre philosophie",philosophyTitle:"Chaque ligne réfléchie.\nChaque détail intentionnel.",philosophyText:"Du premier geste architectural à la dernière finition, ALTARYS réunit ambition créative, exécution rigoureuse et compréhension profonde du lieu.",values:["L’architecture d’abord","Une qualité durable","Une expertise locale"],
    buyerEye:"Votre parcours privé",buyerTitle:"Du premier regard au bien idéal.",buyerIntro:"Tout ce qu’il faut pour comprendre la résidence, comparer les biens disponibles et avancer en toute confiance.",buyerStepTitles:["Explorer la résidence","Choisir votre bien","Organiser une visite privée"],buyerStepTexts:["Découvrez l’architecture, les plans, les images et les détails du projet.","Comparez étages, surfaces, prix et disponibilités en direct.","Visitez en 3D ou 360°, puis échangez directement avec un conseiller."],buyerStepCtas:["Voir la résidence","Voir les disponibilités","Réserver une visite"],
    contactEye:"Échangeons sur votre projet",contactTitle:"Votre prochaine adresse\ncommence ici.",contactText:"Partagez-nous votre recherche. Un conseiller ALTARYS vous contactera personnellement et en toute discrétion."
  }
} satisfies Record<Lang, Record<string, string | string[]>>;

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = getLang((await searchParams).lang);
  const t = copy[lang];
  const projects = await listPublishedProjects();
  const featured = projects.filter((item) => item.featured);
  const collection = [...featured, ...projects.filter((item) => !item.featured)].slice(0, 3);
  const signature = collection[0] || projects[0];
  const available = projects.reduce((total, item) => total + item.availableUnits, 0);
  const singleProject = projects.length === 1 && Boolean(signature);
  const heroImage = signature?.coverImage || "/altarys-hero.webp";
  const heroHref = signature && singleProject ? `/projects/${signature.slug}` : "/projects";
  const heroTitle = singleProject && signature ? signature.name : String(t.heroA);
  const heroAccent = singleProject && signature ? signature.location : String(t.heroB);
  const heroText = singleProject && signature ? (signature.shortDescription || t.featuredText) : t.heroText;
  const modelHref = langHref("/#model", lang);
  const marquee = singleProject && signature
    ? [signature.name, signature.location, (t.marquee as string[])[3], (t.marquee as string[])[1]]
    : t.marquee as string[];

  return <main className="alt-home">
    <section className="alt-hero alt-hero-era" data-altarys-hero>
      <HeroBackgroundVideo/>
      <div className="alt-era-overlay"/><div className="alt-era-vignette"/><div className="alt-era-grid" aria-hidden="true"><i/><i/><i/></div>
      <header className="alt-era-nav">
        <a className="alt-era-mini-brand" href={langHref("/",lang)}><Image src="/altarys-mark.png" alt="" width={34} height={34} unoptimized/><span><strong>ALTARYS</strong><small>GROUP</small></span></a>
        <nav><a href={langHref("/projects",lang)}>{t.navProjects}</a><a href={modelHref}>{t.navModel}</a></nav>
        <div className="alt-era-nav-end"><a href={langHref("/#visite",lang)}>{lang==="fr"?"Réserver une visite":"Book a visit"}</a><div className="alt-lang"><LanguageLink lang="en" active={lang==="en"} href="/?lang=en">EN</LanguageLink><i/><LanguageLink lang="fr" active={lang==="fr"} href="/?lang=fr">FR</LanguageLink></div></div>
        <AutoCloseMenu className="alt-era-menu" links={[{href:langHref("/projects",lang),label:String(t.navProjects)},{href:modelHref,label:String(t.navModel)},{href:langHref("/#visite",lang),label:lang==="fr"?"Visite sur place":"On-site visit"},{href:langHref("/#contact",lang),label:String(t.navContact)},{href:langHref("/","fr"),label:"Français"},{href:langHref("/","en"),label:"English"}]}/>
      </header>

      <a className="alt-era-seal" href={langHref("/#vision",lang)}><span>ALTARYS · GROUP · MARRAKECH ·</span><Image src="/altarys-mark.png" alt="ALTARYS" width={46} height={46} unoptimized/></a>
      <div className="alt-era-count"><strong>{String(projects.length).padStart(2,"0")}</strong><i/></div>

      <div className="alt-era-heading"><p>{singleProject && signature ? signature.propertyType : t.heroKicker}</p><h1>{heroTitle}</h1><em>{heroAccent}</em></div>

      <div className="alt-era-side-copy"><span>{lang === "fr" ? "Un lieu" : "A place"}</span><p>{heroText}</p></div>
      <div className="alt-era-side-action"><span>{lang === "fr" ? "À découvrir" : "To remember"}</span><a href={langHref(heroHref,lang)}>{singleProject ? t.viewProject : t.discover}<i><ArrowUpRightIcon/></i></a></div>
      <aside className="alt-era-availability"><strong>{String(available).padStart(2,"0")}</strong><span>{t.availability}</span></aside>

      <HeroDayNightToggle dayLabel={lang === "fr" ? "Jour" : "Day"} nightLabel={lang === "fr" ? "Nuit" : "Night"}/>
      <div className="alt-era-scroll"><span>{t.scroll}</span><i/></div>
    </section>

    <section className="alt-marquee"><div>{[...marquee,...marquee].map((item,index)=><span key={`${item}-${index}`}>{item}<i>✦</i></span>)}</div></section>
    <ArchitecturalDivider variant="waves" tone="burgundy-paper"/>

    <section className="alt-manifesto" id="vision">
      <div className="alt-manifesto-title"><p className="alt-eye">{t.manifestoEye}</p><h2>{t.manifestoTitle}<br/><em>{t.manifestoEm}</em></h2></div>
      <figure className="alt-manifesto-visual"><Image src={heroImage} alt="ALTARYS architectural detail" fill sizes="(max-width:800px) 86vw, 31vw" loading="lazy" decoding="async" unoptimized/><figcaption><strong>01</strong><span>{signature?.location || "Marrakech"}</span></figcaption></figure>
      <div className="alt-manifesto-note"><span>A</span><p>{t.manifestoText}</p><a href={langHref("/#philosophy",lang)}>{t.navVision} <i><DirectionIcon direction="down-right"/></i></a></div>
    </section>
    <ArchitecturalDivider variant="bubble" tone="paper-signature"/>

    {signature&&singleProject&&<section className="alt-signature">
      <div className="alt-signature-image"><Image src={signature.coverImage||"/altarys-hero.webp"} alt={signature.name} fill sizes="100vw" loading="lazy" decoding="async" unoptimized/><div/></div>
      <div className="alt-signature-top"><span>02</span><p>{t.featuredEye}</p><small>{signature.location}</small></div>
      <div className="alt-signature-copy"><h2>{signature.name}</h2><p>{t.featuredText}</p><div className="alt-signature-specs"><span><strong>{signature.propertyType.replaceAll("_"," ")}</strong><small>{lang === "fr" ? "Typologie" : "Typology"}</small></span><span><strong>{String(signature.availableUnits).padStart(2,"0")}</strong><small>{t.availability}</small></span><span><strong>360°</strong><small>{lang === "fr" ? "Visite immersive" : "Immersive visit"}</small></span></div><div className="alt-signature-actions"><a href={langHref(`/projects/${signature.slug}`,lang)}>{t.viewProject}<i><ArrowUpRightIcon/></i></a></div></div>
      <span className="alt-signature-ghost">RESIDENCE</span>
    </section>}
    {signature&&singleProject&&<ArchitecturalDivider variant="waves" tone="dark-dark" compact/>}

    <section className="alt-model-selection" id="model" aria-labelledby="model-heading">
      <div className="alt-model-selection-head"><div><p className="alt-eye">{t.digitalEye}</p><h2 id="model-heading">{lang === "fr" ? "Choisissez votre résidence." : "Choose your residence."}</h2></div><p>{lang === "fr" ? "Targa Island ou Altarys Palm Resort : découvrez chaque projet en 3D, puis explorez ses appartements et duplex." : "Targa Island or Altarys Palm Resort: discover each project in 3D, then explore its apartments and duplexes."}</p></div>
      <div className="alt-model-options">{projects.map((project, index) => <a className="alt-model-option" key={project.id} href={langHref(`/projects/${project.slug}/model`, lang)}>
        <Image src={project.coverImage || "/altarys-hero.webp"} alt={project.name} fill sizes="(max-width: 800px) 100vw, 50vw" loading="lazy" unoptimized/>
        <span className="alt-model-option-index">0{index + 1} / MAQUETTE 3D</span>
        <div className="alt-model-option-copy"><span>{project.location}</span><h3>{project.name}</h3><p>{t.openModel}<ArrowUpRightIcon/></p></div>
      </a>)}</div>
    </section>
    <ArchitecturalDivider variant="waves" tone={projects.length > 1 ? "digital-collection" : "digital-paper"}/>

    {projects.length > 1 && <section className="alt-collection"><div className="alt-collection-head"><div><p className="alt-eye">{t.collectionEye}</p><h2>{t.collectionTitle}</h2></div><a href={langHref("/projects",lang)}>{t.allProjects}<span><ArrowUpRightIcon/></span></a></div><div className="project-grid">{collection.map((project,index)=><ProjectCard key={project.id} project={project} index={index} lang={lang}/>)}</div></section>}
    {projects.length > 1 && <ArchitecturalDivider variant="bubble" tone="light-light" compact/>}

    <section className="alt-buyer-path">
      <div className="alt-buyer-path-head"><div><p className="alt-eye">{t.buyerEye}</p><h2>{t.buyerTitle}</h2></div><p>{t.buyerIntro}</p></div>
      <div className="alt-buyer-steps">{(t.buyerStepTitles as string[]).map((title,index)=>{const links=[langHref(heroHref,lang),langHref(heroHref,lang),langHref("/#visite",lang)];return <a href={links[index]} key={title}><span>0{index+1}</span><div><strong>{title}</strong><p>{(t.buyerStepTexts as string[])[index]}</p></div><small>{(t.buyerStepCtas as string[])[index]} <i><ArrowUpRightIcon/></i></small></a>})}</div>
    </section>
    <ArchitecturalDivider variant="waves" tone="light-light" compact/>

    <section className="alt-philosophy" id="philosophy"><div className="alt-philosophy-mark">A</div><div><p className="alt-eye">{t.philosophyEye}</p><h2>{String(t.philosophyTitle).split("\n").map((line,index)=><span key={line}>{line}{index===0&&<br/>}</span>)}</h2></div><div><p>{t.philosophyText}</p><div>{(t.values as string[]).map((value,index)=><span key={value}><i>0{index+1}</i>{value}</span>)}</div></div></section>
    <ArchitecturalDivider variant="bubble" tone="paper-booking"/>

    <div id="contact" style={{scrollMarginTop:100}}><VisitBookingSection projects={projects.map(p=>({id:p.id,name:p.name,location:p.location,coverImage:p.coverImage}))} lang={lang}/></div>
    <ArchitecturalDivider variant="bubble" tone="booking-contact"/>
    <FloatingContact lang={lang}/><Footer lang={lang}/>
  </main>;
}
