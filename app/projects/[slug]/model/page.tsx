import { publicMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ModelViewer } from "@/components/ModelViewer";
import { getModelByProjectSlug } from "@/lib/data";
import { getLang, langHref } from "@/lib/i18n";
import { modelAsset } from "@/lib/viewer-assets";

export const dynamic = "force-dynamic";

export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
 const {slug}=await params,lang=getLang((await searchParams).lang),project=await getModelByProjectSlug(slug);
 if(!project)return {title:"Residence not found",robots:{index:false,follow:false}};
 return publicMetadata(`/projects/${slug}/model`,lang,`${project.name} — ${lang==="fr"?"Maquette 3D":"3D model"}`,lang==="fr"?`Découvrez ${project.name} à Marrakech avec ALTARYS GROUP.`:`Discover ${project.name} in Marrakech with ALTARYS GROUP.`);
}
export default async function ModelPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { slug } = await params;
  const lang = getLang((await searchParams).lang);
  const project = await getModelByProjectSlug(slug);
  if (!project) notFound();
  const model = project.model;
  if (!model) notFound();
  const asset = modelAsset(model.url, project.units.some((unit) => Boolean(unit.modelNode)));
  return <>{asset.url.endsWith(".gz") && <link rel="preload" as="fetch" href={asset.url} crossOrigin="anonymous"/>}<ModelViewer projectSlug={slug} url={model.url} title={model.title} projectName={project.name} coverImage={project.coverImage} backHref={langHref(`/projects/${slug}`, lang)} lang={lang} units={project.units} tourHref={project.hasTour ? langHref(`/projects/${slug}/360`, lang) : undefined} /></>;
}
