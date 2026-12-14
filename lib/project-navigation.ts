export function projectTourPath(slug: string, hasPublishedTour: boolean) {
 if(hasPublishedTour)return `/projects/${slug}/360`;
 return slug === "miraya" ? "/projects/miraya/360/exterieur" : undefined;
}
export function unbrandedProjectTitle(title: string) {
 return title.replace(/(?:\s*[|—–-]\s*ALTARYS(?:\s+GROUP)?)+\s*$/i, "").trim() || title;
}
