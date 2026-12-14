"use client";
import { useSearchParams } from "next/navigation";
import { getLang, langHref } from "@/lib/i18n";
import { DirectionIcon } from "./Icons";
export function NotFoundContent() {
 const search=useSearchParams(),lang=getLang(search.get("lang")),fr=lang==="fr";
 return <main className="site-error"><div><span>ALTARYS GROUP · 404</span><h1>{fr?<>Cette adresse<br/><em>n’existe plus.</em></>:<>This address<br/><em>could not be found.</em></>}</h1><p>{fr?"Le projet recherché est peut-être encore en préparation ou n’est plus publié.":"The residence may still be in preparation or may no longer be published."}</p><div><a href={langHref("/projects",lang)}>{fr?"Voir les résidences":"View residences"} <i><DirectionIcon direction="up-right"/></i></a><a href={langHref("/",lang)}>{fr?"Retour à l’accueil":"Back to home"} <i><DirectionIcon direction="left"/></i></a></div></div></main>;
}
