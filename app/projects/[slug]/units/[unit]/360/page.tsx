
import { DirectionIcon } from "@/components/Icons";
import { BackLink } from "@/components/BackLink";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/db";
import { projects, units, unitTourTemplates } from "@/db/schema";
import { resolveUnitTour, readRooms } from "@/lib/unit-tour-types";
import { UnitTourRooms } from "@/components/UnitTourRooms";
import { HomeActions } from "@/components/HomeJourney";
import { getLang } from "@/lib/i18n";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{slug:string;unit:string}>;searchParams:Promise<{lang?:string}>}) {
 const {slug,unit}=await params;const lang=getLang((await searchParams).lang);const db=getDb();
 const [row]=await db.select({project:projects,unit:units}).from(units).innerJoin(projects,eq(units.projectId,projects.id)).where(and(eq(projects.slug,slug),eq(projects.published,true),eq(units.unitNumber,unit)));
 if(!row)notFound();
 const templates=await db.select().from(unitTourTemplates).where(eq(unitTourTemplates.projectId,row.project.id));
 const template=resolveUnitTour(slug,unit,row.unit.tourTemplateId,templates);
 return <main className="unit-tour-page"><BackLink fallback={`/projects/${slug}/model?lang=${lang}&unit=${encodeURIComponent(unit)}`} fr={lang==="fr"}/><p>{row.project.name} · 360°</p><h1>{unit}</h1><h2>{template?.name|| (lang==="fr"?"Visite intérieure":"Interior tour")}</h2>{template?<><p>{lang==="fr"?"Visite du type de logement · Choisissez une pièce":"Property type tour · Choose a room"}</p><UnitTourRooms rooms={readRooms(template.rooms)} project={{name:row.project.name,slug}} title={`${unit} · ${template.name}`} lang={lang}/></>:<p>{lang==="fr"?"Les pièces de ce logement sont en cours de préparation.":"The rooms for this property are being prepared."}</p>}{row.unit.tourUrl&&<a href={row.unit.tourUrl} target="_blank" rel="noopener noreferrer">{lang==="fr"?"Ouvrir la visite externe":"Open external tour"} <DirectionIcon direction="up-right"/></a>}<HomeActions project={slug} projectName={row.project.name} home={row.unit} fr={lang==="fr"}/></main>;
}
