import { publicMetadata } from "@/lib/seo";

import Image from "next/image";
import { Header, Footer, FloatingContact, formatProjectPrice } from "@/components/PublicShell";
import { projectStatusLabel } from "@/components/ProjectCard";
import { VisitBookingSection } from "@/components/VisitBookingSection";
import { HeroBackgroundVideo } from "@/components/HeroBackgroundVideo";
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
    heroKicker:"Private residences · Marrakech", heroA:"The art", heroB:"of living,", heroC:"elevated.",
    heroText:"Architect-led residences where light, privacy and the spirit of Marrakech are composed with the precision of a private address.",
    discover:"Discover the residences", model:"Explore in 3D", scroll:"Scroll",
    statResidences:"Signature residences", statAvailable:"Homes available", statFrom:"Entry price",
    marquee:["Private residences","Architecture-led living","Marrakech · Morocco","Interactive 3D","360° private visits"],
    visionEye:"The Altarys signature", visionTitle:"Not simply a place to live.", visionEm:"A place to become.",
    visionText:"We create rare addresses with a precise point of view: timeless architecture, generous landscapes and an uncompromising sense of detail, from the first sketch to the final key.",
    values:[["Architecture first","Every volume is drawn around light, views and privacy."],["Enduring materials","Noble finishes chosen to age beautifully."],["Local intelligence","A deep understanding of Marrakech and its rhythm."]],
    collectionEye:"The collection", collectionTitle:"Residences of character.", collectionText:"Two addresses, one exacting standard. Explore each residence, its plans and its live availability.",
    viewProject:"Discover", open3d:"3D model", from:"From", available:"available", allProjects:"All residences",
    digitalEye:"Visit before you arrive", digitalTitle:"The whole project,", digitalEm:"in your hands.",
    digitalText:"Our interactive tools let you understand every residence as if you were already there: rotate the architecture, choose a floor, open a plan, step inside.",
    tools:[["Interactive 3D model","Rotate the masterplan, select a floor and see every home with its category and price."],["360° immersive tour","Walk through the spaces in full-screen, room after room."],["Private video visit","A live guided visit with an advisor, wherever you are."]],
    journeyEye:"Your private journey", journeyTitle:"From first look to the right home.",
    steps:[["Explore","Discover the architecture, plans, images and project details."],["Compare","Floors, surfaces, prices and live availability, side by side."],["Visit","Tour in 3D or 360°, then meet an advisor on site."]],
    galleryEye:"Atmosphere", galleryTitle:"Light, water, stone.",
  },
  fr: {
    heroKicker:"Résidences privées · Marrakech", heroA:"L’art", heroB:"d’habiter,", heroC:"élevé.",
    heroText:"Des résidences d’architecte où la lumière, l’intimité et l’esprit de Marrakech sont composés avec la précision d’une adresse privée.",
    discover:"Découvrir les résidences", model:"Explorer en 3D", scroll:"Défiler",
    statResidences:"Résidences signature", statAvailable:"Biens disponibles", statFrom:"Prix d’entrée",
    marquee:["Résidences privées","Architecture d’auteur","Marrakech · Maroc","Maquette 3D interactive","Visites privées 360°"],
    visionEye:"La signature Altarys", visionTitle:"Plus qu’un lieu de vie.", visionEm:"Un lieu pour devenir.",
    visionText:"Nous créons des adresses rares avec un regard précis : architecture intemporelle, paysages généreux et sens absolu du détail, du premier croquis à la remise des clés.",
    values:[["L’architecture d’abord","Chaque volume est dessiné autour de la lumière, des vues et de l’intimité."],["Des matières durables","Des finitions nobles choisies pour bien vieillir."],["Une expertise locale","Une compréhension profonde de Marrakech et de son rythme."]],
    collectionEye:"La collection", collectionTitle:"Des résidences de caractère.", collectionText:"Deux adresses, une même exigence. Explorez chaque résidence, ses plans et ses disponibilités en temps réel.",
    viewProject:"Découvrir", open3d:"Maquette 3D", from:"À partir de", available:"disponibles", allProjects:"Toutes les résidences",
    digitalEye:"Visitez avant d’arriver", digitalTitle:"Le projet entier,", digitalEm:"entre vos mains.",
    digitalText:"Nos outils interactifs vous permettent de comprendre chaque résidence comme si vous y étiez : faites pivoter l’architecture, choisissez un étage, ouvrez un plan, entrez.",
    tools:[["Maquette 3D interactive","Faites pivoter le plan masse, choisissez un étage et voyez chaque bien avec sa catégorie et son prix."],["Visite immersive 360°","Parcourez les espaces en plein écran, pièce après pièce."],["Visite vidéo privée","Une visite guidée en direct avec un conseiller, où que vous soyez."]],
    journeyEye:"Votre parcours privé", journeyTitle:"Du premier regard au bien idéal.",
    steps:[["Explorer","Découvrez l’architecture, les plans, les images et les détails du projet."],["Comparer","Étages, surfaces, prix et disponibilités en direct, côte à côte."],["Visiter","Visitez en 3D ou 360°, puis rencontrez un conseiller sur place."]],
    galleryEye:"Atmosphère", galleryTitle:"Lumière, eau, pierre.",
  }
} satisfies Record<Lang, Record<string, string | string[] | string[][]>>;

const gallery = ["/miraya/exterior/piscine.webp","/targa/gallery/02.webp","/miraya/exterior/pavillon.webp","/targa/gallery/04.webp","/miraya/exterior/allee.webp","/targa/gallery/06.webp","/miraya/exterior/terrasse.webp"];

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = getLang((await searchParams).lang), fr = lang === "fr";
  const t = copy[lang];
  const projects = await listPublishedProjects();
  const ordered = [...projects.filter(p => p.featured), ...projects.filter(p => !p.featured)];
  const available = projects.reduce((total, item) => total + item.availableUnits, 0);
  const prices = projects.map(p => p.startingPrice).filter(price => price > 0);
  const entryPrice = prices.length ? Math.min(...prices) : 0;
  const firstModel = ordered[0] ? `/projects/${ordered[0].slug}/model` : "/projects";

  return <main className="sx-home">
    <Header overlay lang={lang} path="/" modelPath={firstModel}/>

    <section className="sx-hero" data-altarys-hero>
      <div className="sx-hero-media"><HeroBackgroundVideo/></div>
      <div className="sx-hero-shade" aria-hidden="true"/>
      <div className="sx-hero-lines" aria-hidden="true"><i/><i/><i/><i/></div>
      <div className="sx-hero-inner">
        <p className="sx-eye sx-eye-light"><span/>{t.heroKicker}</p>
        <h1 className="sx-hero-title"><span>{t.heroA}</span><span><em>{t.heroB}</em></span><span>{t.heroC}</span></h1>
        <div className="sx-hero-foot">
          <p>{t.heroText}</p>
          <div className="sx-hero-actions">
            <a className="sx-btn sx-btn-light" href={langHref("/#residences", lang)}>{t.discover}<i><ArrowUpRightIcon/></i></a>
            <a className="sx-btn sx-btn-ghost" href={langHref(firstModel, lang)}>{t.model}<i><ArrowUpRightIcon/></i></a>
          </div>
        </div>
      </div>
      <dl className="sx-hero-stats">
        <div><dt>{t.statResidences}</dt><dd>{String(projects.length).padStart(2, "0")}</dd></div>
        <div><dt>{t.statAvailable}</dt><dd>{available}</dd></div>
        {entryPrice > 0 && <div><dt>{t.statFrom}</dt><dd>{(entryPrice / 1000).toLocaleString(fr ? "fr-FR" : "en-US")}<small>K MAD</small></dd></div>}
      </dl>
      <a className="sx-hero-scroll" href="#vision" aria-label={t.scroll}><span>{t.scroll}</span><i/></a>
    </section>

    <div className="sx-marquee" aria-hidden="true"><div>{[...t.marquee, ...t.marquee, ...t.marquee].map((item, index) => <span key={index}>{item}<i>✦</i></span>)}</div></div>

    <section className="sx-vision" id="vision">
      <div className="sx-vision-head" data-reveal>
        <p className="sx-eye"><span/>{t.visionEye}</p>
        <h2 className="sx-display">{t.visionTitle}<br/><em>{t.visionEm}</em></h2>
      </div>
      <div className="sx-vision-body">
        <figure className="sx-vision-figure" data-reveal><Image src="/miraya/exterior/facade-v2.webp" alt="ALTARYS — architecture" fill sizes="(max-width: 900px) 100vw, 40vw" loading="lazy" unoptimized/><figcaption>Altarys Palm Resort · Marrakech</figcaption></figure>
        <div className="sx-vision-text" data-reveal>
          <p className="sx-lead">{t.visionText}</p>
          <ol className="sx-values">{(t.values as string[][]).map(([title, text], index) => <li key={title}><span>0{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol>
        </div>
      </div>
    </section>

    <section className="sx-collection" id="residences">
      <header className="sx-section-head" data-reveal>
        <div><p className="sx-eye"><span/>{t.collectionEye}</p><h2 className="sx-display">{t.collectionTitle}</h2></div>
        <p>{t.collectionText}</p>
      </header>
      <div className="sx-residences">{ordered.map((project, index) => {
        const href = langHref(`/projects/${project.slug}`, lang);
        return <article className="sx-residence" key={project.id} data-reveal>
          <a className="sx-residence-media" href={href} aria-label={project.name}>
            <Image src={project.coverImage || "/altarys-hero.webp"} alt={project.name} fill sizes="(max-width: 900px) 100vw, 60vw" loading={index ? "lazy" : "eager"} unoptimized/>
            <span className="sx-residence-status">{projectStatusLabel(project.projectStatus, lang)}</span>
          </a>
          <div className="sx-residence-copy">
            <span className="sx-residence-index">{String(index + 1).padStart(2, "0")}</span>
            <p className="sx-eye"><span/>{project.location}</p>
            <h3>{project.name}</h3>
            {project.shortDescription && <p className="sx-residence-text">{project.shortDescription}</p>}
            <dl>
              <div><dt>{t.from}</dt><dd>{formatProjectPrice(project.startingPrice, lang)}</dd></div>
              <div><dt>{fr ? "Biens" : "Homes"}</dt><dd>{project.availableUnits} <small>{t.available}</small></dd></div>
            </dl>
            <div className="sx-residence-actions">
              <a className="sx-btn sx-btn-dark" href={href}>{t.viewProject}<i><ArrowUpRightIcon/></i></a>
              <a className="sx-link" href={langHref(`/projects/${project.slug}/model`, lang)}>{t.open3d}<ArrowUpRightIcon/></a>
            </div>
          </div>
        </article>;
      })}</div>
    </section>

    <section className="sx-digital" id="model">
      <div className="sx-digital-head" data-reveal>
        <p className="sx-eye sx-eye-light"><span/>{t.digitalEye}</p>
        <h2 className="sx-display">{t.digitalTitle}<br/><em>{t.digitalEm}</em></h2>
        <p>{t.digitalText}</p>
      </div>
      <div className="sx-models">{ordered.map((project, index) => <a key={project.id} className="sx-model" href={langHref(`/projects/${project.slug}/model`, lang)} data-reveal>
        <Image src={project.coverImage || "/altarys-hero.webp"} alt="" fill sizes="(max-width: 900px) 100vw, 50vw" loading="lazy" unoptimized/>
        <span className="sx-model-tag">0{index + 1} · {fr ? "Maquette 3D" : "3D model"}</span>
        <div><small>{project.location}</small><strong>{project.name}</strong><span>{fr ? "Ouvrir la maquette" : "Open the model"}<ArrowUpRightIcon/></span></div>
      </a>)}</div>
      <ol className="sx-tools">{(t.tools as string[][]).map(([title, text], index) => <li key={title} data-reveal><span>0{index + 1}</span><strong>{title}</strong><p>{text}</p></li>)}</ol>
    </section>

    <section className="sx-gallery" aria-labelledby="sx-gallery-title">
      <header className="sx-section-head" data-reveal><div><p className="sx-eye"><span/>{t.galleryEye}</p><h2 className="sx-display" id="sx-gallery-title">{t.galleryTitle}</h2></div></header>
      <div className="sx-gallery-track">{gallery.map((src, index) => <figure key={src} className={`sx-gallery-item sx-gallery-item-${index % 3}`}><Image src={src} alt="" fill sizes="(max-width: 800px) 80vw, 34vw" loading="lazy" unoptimized/></figure>)}</div>
    </section>

    <section className="sx-journey">
      <header className="sx-section-head" data-reveal><div><p className="sx-eye"><span/>{t.journeyEye}</p><h2 className="sx-display">{t.journeyTitle}</h2></div></header>
      <ol className="sx-steps">{(t.steps as string[][]).map(([title, text], index) => {
        const links = [langHref("/projects", lang), langHref("/#residences", lang), langHref("/#contact", lang)];
        return <li key={title} data-reveal><a href={links[index]}><span className="sx-step-n">0{index + 1}</span><strong>{title}</strong><p>{text}</p><i><ArrowUpRightIcon/></i></a></li>;
      })}</ol>
    </section>

    <div id="contact" className="sx-booking-wrap"><VisitBookingSection projects={projects.map(p=>({id:p.id,name:p.name,location:p.location,coverImage:p.coverImage}))} lang={lang}/></div>
    <FloatingContact lang={lang}/><Footer lang={lang}/>
  </main>;
}
