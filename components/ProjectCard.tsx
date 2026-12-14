import Image from "next/image";
import { formatProjectPrice } from "./PublicShell";
import { ArrowUpRightIcon } from "./Icons";
import type { ProjectCardData } from "@/lib/data";
import { langHref, ui, type Lang } from "@/lib/i18n";

export function projectStatusLabel(status: string, lang: Lang) {
  const fr = lang === "fr";
  return status === "UNDER_CONSTRUCTION" ? (fr ? "En construction" : "Under construction") : status === "COMING_SOON" ? (fr ? "Bientôt" : "Coming soon") : (fr ? "Livré" : "Delivered");
}

export function ProjectCard({ project, index = 0, lang = "en" }: { project: ProjectCardData; index?: number; lang?: Lang }) {
  const t = ui[lang].card, href = langHref(`/projects/${project.slug}`, lang);
  return <article className="sx-card" data-reveal>
    <a className="sx-card-media" href={href} aria-label={project.name}>
      <Image src={project.coverImage || "/altarys-hero.webp"} alt={project.name} fill sizes="(max-width: 800px) 100vw, 45vw" loading="lazy" decoding="async" unoptimized/>
      <span className="sx-card-index">{String(index + 1).padStart(2, "0")}</span>
      <span className="sx-card-status">{projectStatusLabel(project.projectStatus, lang)}</span>
      <span className="sx-card-arrow"><ArrowUpRightIcon/></span>
    </a>
    <div className="sx-card-body">
      <p>{project.location}</p>
      <h3><a href={href}>{project.name}</a></h3>
      <dl>
        <div><dt>{project.startingPrice > 0 ? t.from : lang === "fr" ? "Prix" : "Price"}</dt><dd>{formatProjectPrice(project.startingPrice, lang)}</dd></div>
        <div><dt>{lang === "fr" ? "Disponibles" : "Available"}</dt><dd className={project.availableUnits ? "is-available" : ""}>{project.availableUnits ? project.availableUnits : t.reserved}</dd></div>
      </dl>
    </div>
  </article>;
}
