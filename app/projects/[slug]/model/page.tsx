import { hasProjectTour } from "@/lib/project-navigation";
import { publicMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ModelViewer } from "@/components/ModelViewer";
import { Quai57Viewer } from "@/components/Quai57Viewer";
import { getProjectBySlug } from "@/lib/data";
import { getModelByProjectSlug } from "@/lib/data";
import { getLang, langHref } from "@/lib/i18n";
import { modelAsset } from "@/lib/viewer-assets";

export const dynamic = "force-dynamic";

export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
 const {slug}=await params,lang=getLang((await searchParams).lang);
 if(slug==="le-quai-57")return publicMetadata(`/projects/${slug}/model`,lang,`Le Quai 57 — ${lang==="fr"?"Maquette 3D":"3D model"}`,lang==="fr"?"Explorez les 57 appartements du Quai 57 en 3D : étages, surfaces, prix et disponibilités.":"Explore the 57 apartments of Le Quai 57 in 3D: floors, surfaces, prices and availability.");
 const project=await getModelByProjectSlug(slug);
 if(!project)return {title:"Residence not found",robots:{index:false,follow:false}};
 return publicMetadata(`/projects/${slug}/model`,lang,`${project.name} — ${lang==="fr"?"Maquette 3D":"3D model"}`,lang==="fr"?`Découvrez ${project.name} à Marrakech avec ALTARYS GROUP.`:`Discover ${project.name} in Marrakech with ALTARYS GROUP.`);
}
export default async function ModelPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { slug } = await params;
  const lang = getLang((await searchParams).lang);
  if (slug === "le-quai-57") {
    const residence = await getProjectBySlug(slug);
    if (!residence) notFound();
    const units = residence.units.map(u => ({ unitNumber: u.unitNumber, floor: u.floor, type: u.type, price: u.price, status: u.status, interiorSurface: u.interiorSurface ?? null, terraceSurface: u.terraceSurface ?? null, surface: u.surface }));
    return <Quai57Viewer units={units} lang={lang} backHref={langHref(`/projects/${slug}`, lang)} enquireHref={langHref(`/projects/${slug}`, lang) + "#enquire"} home={langHref("/", lang)}/>;
  }
  const project = await getModelByProjectSlug(slug);
  if (!project) notFound();
  const model = project.model;
  if (!model) notFound();
  const asset = modelAsset(model.url, project.units.some((unit) => Boolean(unit.modelNode)));
  return <>{asset.url.endsWith(".gz") && <link rel="preload" as="fetch" href={asset.url} crossOrigin="anonymous"/>}<ModelViewer projectSlug={slug} url={model.url} title={model.title} projectName={project.name} coverImage={project.coverImage} backHref={langHref(`/projects/${slug}`, lang)} lang={lang} units={project.units} tourHref={hasProjectTour(slug, project.hasTour) ? langHref(`/projects/${slug}/360`, lang) : undefined} /></>;
}
