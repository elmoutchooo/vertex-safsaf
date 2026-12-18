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
    intro:"Altarys Group is a Marrakech property developer. We are currently building three residences: Le Quai 57, next to Marrakech station, Targa Island, in the heart of Targa, and Altarys Palm Resort, on the Amizmiz road.",
    heroTitle:"Three residences in Marrakech.", discover:"See the residences", model:"Open the 3D model",
    residencesTitle:"The residences", homes:"Homes", surfaces:"Surfaces", from:"Price from", status:"Status", programme:"Programme", available:"available",
    viewProject:"View the residence", open3d:"3D model",
    digitalTitle:"Visit from wherever you are.", digitalText:"Each residence has an interactive 3D model: choose a building and a floor, then open any home to see its plan, surface, category and price. A 360° tour and live video visits with an advisor are also available.",
    galleryTitle:"Renderings", captions:["Palm Resort — main pool","Targa Island — courtyard","Palm Resort — pavilion","Targa Island — terraces","Palm Resort — garden walk","Targa Island — pool deck","Palm Resort — roof terrace"],
    officeTitle:"Our office", officeText:"Visits are by appointment, on site or at our office in Guéliz. Choose a time below and an advisor will confirm by e-mail.",
  },
  fr: {
    intro:"Altarys Group est un promoteur immobilier basé à Marrakech. Nous construisons actuellement trois résidences : Le Quai 57, à côté de la gare de Marrakech, Targa Island, au cœur de Targa, et Altarys Palm Resort, sur la route d’Amizmiz.",
    heroTitle:"Trois résidences à Marrakech.", discover:"Voir les résidences", model:"Ouvrir la maquette 3D",
    residencesTitle:"Les résidences", homes:"Logements", surfaces:"Surfaces", from:"Prix à partir de", status:"Statut", programme:"Programme", available:"disponibles",
    viewProject:"Voir la résidence", open3d:"Maquette 3D",
    digitalTitle:"Visitez d’où vous êtes.", digitalText:"Chaque résidence dispose d’une maquette 3D interactive : choisissez un bâtiment et un étage, puis ouvrez un logement pour voir son plan, sa surface, sa catégorie et son prix. Une visite 360° et des visites vidéo en direct avec un conseiller sont aussi disponibles.",
    galleryTitle:"Perspectives", captions:["Palm Resort — piscine principale","Targa Island — patio","Palm Resort — pavillon","Targa Island — terrasses","Palm Resort — allée du jardin","Targa Island — bord de piscine","Palm Resort — toit-terrasse"],
    officeTitle:"Notre bureau", officeText:"Les visites se font sur rendez-vous, sur site ou à notre bureau de Guéliz. Choisissez un créneau ci-dessous, un conseiller vous confirmera par e-mail.",
  }
} satisfies Record<Lang, Record<string, string | string[]>>;

const gallery = ["/miraya/exterior/piscine.webp","/targa/gallery/02.webp","/miraya/exterior/pavillon.webp","/targa/gallery/04.webp","/miraya/exterior/allee.webp","/targa/gallery/06.webp","/miraya/exterior/terrasse.webp"];

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = getLang((await searchParams).lang), fr = lang === "fr";
  const t = copy[lang];
  const projects = await listPublishedProjects();
  const ordered = [...projects.filter(p => p.featured), ...projects.filter(p => !p.featured)];
  const totalHomes = projects.reduce((total, item) => total + item.totalUnits, 0);
  const firstModel = ordered[0] ? `/projects/${ordered[0].slug}/model` : "/projects";
  const nf = new Intl.NumberFormat(fr ? "fr-FR" : "en-US");

  return <main className="sx-home">
    <Header overlay lang={lang} path="/" modelPath={firstModel}/>

    <section className="sx-hero" data-altarys-hero>
      <div className="sx-hero-media"><HeroBackgroundVideo/></div>
      <div className="sx-hero-shade" aria-hidden="true"/>
      <div className="sx-hero-inner">
        <h1 className="sx-hero-title">{t.heroTitle}</h1>
        <div className="sx-hero-foot">
          <p>{ordered.map(p => p.name).join(" · ")}{totalHomes > 0 && <> — {nf.format(totalHomes)} {fr ? "logements" : "homes"}</>}</p>
          <div className="sx-hero-actions">
            <a className="sx-btn sx-btn-light" href={langHref("/#residences", lang)}>{t.discover}</a>
            <a className="sx-btn sx-btn-ghost" href={langHref(firstModel, lang)}>{t.model}</a>
          </div>
        </div>
      </div>
    </section>

    <section className="sx-intro-home" id="vision" data-reveal>
      <p>{t.intro}</p>
    </section>

    <section className="sx-collection" id="residences">
      <h2 className="sx-h2" data-reveal>{t.residencesTitle}</h2>
      <div className="sx-residences">{ordered.map((project) => {
        const href = langHref(`/projects/${project.slug}`, lang);
        const surfaces = project.minSurface && project.maxSurface ? `${nf.format(project.minSurface)} – ${nf.format(project.maxSurface)} m²` : "—";
        return <article className="sx-residence" key={project.id} data-reveal>
          <a className="sx-residence-media" href={href} aria-label={project.name}>
            <Image src={project.coverImage || "/altarys-hero.webp"} alt={project.name} fill sizes="(max-width: 900px) 100vw, 60vw" loading="lazy" unoptimized/>
          </a>
          <div className="sx-residence-copy">
            <p className="sx-residence-place">{project.location}</p>
            <h3>{project.name}</h3>
            {project.shortDescription && <p className="sx-residence-text">{project.shortDescription}</p>}
            <dl className="sx-specs">
              <div><dt>{t.programme}</dt><dd>{project.propertyType.replaceAll("_", " ")}</dd></div>
              <div><dt>{t.homes}</dt><dd>{project.totalUnits} <span>· {project.availableUnits} {t.available}</span></dd></div>
              <div><dt>{t.surfaces}</dt><dd>{surfaces}</dd></div>
              <div><dt>{t.from}</dt><dd>{formatProjectPrice(project.startingPrice, lang)}</dd></div>
              <div><dt>{t.status}</dt><dd>{projectStatusLabel(project.projectStatus, lang)}</dd></div>
            </dl>
            <div className="sx-residence-actions">
              <a className="sx-btn sx-btn-dark" href={href}>{t.viewProject}</a>
              <a className="sx-link" href={langHref(`/projects/${project.slug}/model`, lang)}>{t.open3d}<ArrowUpRightIcon/></a>
            </div>
          </div>
        </article>;
      })}</div>
    </section>

    <section className="sx-digital" id="model">
      <div className="sx-digital-head" data-reveal>
        <h2 className="sx-h2">{t.digitalTitle}</h2>
        <p>{t.digitalText}</p>
      </div>
      <div className="sx-models">{ordered.map((project) => <a key={project.id} className="sx-model" href={langHref(`/projects/${project.slug}/model`, lang)} data-reveal>
        <span className="sx-model-img"><Image src={project.coverImage || "/altarys-hero.webp"} alt="" fill sizes="(max-width: 900px) 100vw, 50vw" loading="lazy" unoptimized/></span>
        <span className="sx-model-caption"><strong>{project.name}</strong><span>{fr ? "Maquette 3D" : "3D model"} <ArrowUpRightIcon/></span></span>
      </a>)}</div>
    </section>

    <section className="sx-gallery" aria-labelledby="sx-gallery-title">
      <h2 className="sx-h2" id="sx-gallery-title" data-reveal>{t.galleryTitle}</h2>
      <div className="sx-gallery-track">{gallery.map((src, index) => <figure key={src} className={`sx-gallery-item sx-gallery-item-${index % 3}`}><span><Image src={src} alt={(t.captions as string[])[index]} fill sizes="(max-width: 800px) 80vw, 34vw" loading="lazy" unoptimized/></span><figcaption>{(t.captions as string[])[index]}</figcaption></figure>)}</div>
    </section>

    <section className="sx-office" data-reveal>
      <h2 className="sx-h2">{t.officeTitle}</h2>
      <div><p>{t.officeText}</p><address>Rue Errouda & angle Rue El Azhari, Guéliz, Marrakech<br/><a href="tel:+212649226888">+212 6 49 22 68 88</a> · <a href="mailto:contact@altarys-groupimmo.com">contact@altarys-groupimmo.com</a></address></div>
    </section>

    <div id="contact" className="sx-booking-wrap"><VisitBookingSection projects={projects.map(p=>({id:p.id,name:p.name,location:p.location,coverImage:p.coverImage}))} lang={lang}/></div>
    <FloatingContact lang={lang}/><Footer lang={lang}/>
  </main>;
}
