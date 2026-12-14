import type { Lang } from "./i18n";
const translations: Record<string,string> = {
 "Targa Island · Autour du lagon":"Targa Island · Around the lagoon",
 "Promenade au bord du lagon":"Lagoon promenade",
 "Passerelle tropicale":"Tropical footbridge",
 "Promenade dans les jardins":"Garden promenade",
 "Terrasse de transats":"Lagoon sun terrace",
 "Façade au crépuscule":"Residence at dusk",
};
// Translate only the supplied defaults; retain all administrator changes.
export function targaExteriorName(name:string,lang:Lang) {
 return lang === "en" ? translations[name] ?? name : name;
}
