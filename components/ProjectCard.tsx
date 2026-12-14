import Image from "next/image";
import { formatProjectPrice } from "./PublicShell";
import { ArrowUpRightIcon } from "./Icons";
import type { ProjectCardData } from "@/lib/data";
import { langHref, ui, type Lang } from "@/lib/i18n";

export function ProjectCard({ project, index = 0, lang = "en" }: { project: ProjectCardData; index?: number; lang?: Lang }) {
  const t = ui[lang].card; const href = langHref(`/projects/${project.slug}`, lang);
  const status = project.projectStatus === "UNDER_CONSTRUCTION" ? (lang === "fr" ? "EN CONSTRUCTION" : "UNDER CONSTRUCTION") : project.projectStatus === "COMING_SOON" ? (lang === "fr" ? "BIENTÔT" : "COMING SOON") : (lang === "fr" ? "LIVRÉ" : "DELIVERED");
  return <article className="project-card"><a className="project-image" href={href}><Image src={project.coverImage || "/altarys-hero.webp"} alt={project.name} fill sizes="(max-width: 800px) 100vw, 33vw" loading="lazy" decoding="async" unoptimized/><span className="project-number">{String(index + 1).padStart(2,"0")}</span><span className="project-status">{status}</span><span className="project-arrow"><ArrowUpRightIcon/></span></a><div className="project-info"><div><p>{project.location}</p><h3><a href={href}>{project.name}</a></h3></div><div><span>{project.startingPrice > 0 ? `${t.from} ` : ""}{formatProjectPrice(project.startingPrice, lang)}</span><span className={project.availableUnits ? "available" : "soldout"}>{project.availableUnits ? `${project.availableUnits} ${t.available}` : t.reserved}</span></div></div></article>;
}
