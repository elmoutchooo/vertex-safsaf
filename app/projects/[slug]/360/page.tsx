import { getProjectBySlug } from "@/lib/data";
import { publicMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { PanoramaViewer } from "@/components/PanoramaViewer";
import { getTourByProjectSlug } from "@/lib/data";
import { getLang } from "@/lib/i18n";
import { panoramaAssets } from "@/lib/viewer-assets";
import { targaExteriorName } from "@/lib/targa-exterior";
export const dynamic = "force-dynamic";
export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
 const {slug}=await params,lang=getLang((await searchParams).lang),project=await getProjectBySlug(slug);
 if(!project)return {title:"Residence not found",robots:{index:false,follow:false}};
 return publicMetadata(`/projects/${slug}/360`,lang,`${project.name} — ${lang==="fr"?"Visite 360°":"360° tour"}`,lang==="fr"?`Découvrez ${project.name} à Marrakech avec ALTARYS GROUP.`:`Discover ${project.name} in Marrakech with ALTARYS GROUP.`);
}
export default async function TourPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}) {
  const {slug} = await params;
  const lang = getLang((await searchParams).lang);
  const stored = await getTourByProjectSlug(slug);
  const data = stored && slug === "targa-island" ? {...stored, tour:{...stored.tour,name:targaExteriorName(stored.tour.name,lang)}, scenes:stored.scenes.map(scene=>({...scene,name:targaExteriorName(scene.name,lang)}))} : stored;
  if (!data || !data.scenes.length) notFound();
  return <><link rel="preload" as="image" href={panoramaAssets(data.scenes[0].panoramaUrl).preview} crossOrigin="anonymous"/><PanoramaViewer data={data} lang={lang} balancedFov fullViewport={slug === "targa-island"}/></>;
}
