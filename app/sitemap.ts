import type { MetadataRoute } from "next";
import { listPublishedProjects } from "@/lib/data";
import { SITE_ORIGIN } from "@/lib/seo";
import { langHref } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 const projects=await listPublishedProjects();
 const paths=["/","/projects","/privacy",...projects.map(project=>`/projects/${project.slug}`)];
 return paths.flatMap(path=>(["en","fr"] as const).map(lang=>({url:`${SITE_ORIGIN}${langHref(path,lang)}`,alternates:{languages:{en:`${SITE_ORIGIN}${langHref(path,"en")}`,fr:`${SITE_ORIGIN}${langHref(path,"fr")}`}}})));
}
