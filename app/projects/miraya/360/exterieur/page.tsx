import { publicMetadata } from "@/lib/seo";
import {notFound} from 'next/navigation';
import {PanoramaViewer} from '@/components/PanoramaViewer';
import {getProjectBySlug} from '@/lib/data';
import {getLang} from '@/lib/i18n';
import {mirayaExterior} from '@/lib/miraya-exterior';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<{lang?:string}>}) {const lang=getLang((await searchParams).lang);return publicMetadata("/projects/miraya/360/exterieur",lang,lang==="fr"?"Altarys Palm Resort — Promenade extérieure 360°":"Altarys Palm Resort — Outdoor 360° tour",lang==="fr"?"Découvrez les extérieurs de Altarys Palm Resort en visite panoramique illustrative.":"Discover Altarys Palm Resort’s outdoor spaces in an illustrative panoramic tour.");}
export default async function ExteriorTour({searchParams}:{searchParams:Promise<{lang?:string}>}){
 if(!await getProjectBySlug('miraya'))notFound();
 const lang=getLang((await searchParams).lang);
 return <PanoramaViewer data={mirayaExterior(lang)} lang={lang} balancedFov illustrative/>;
}
