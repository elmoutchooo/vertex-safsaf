// Projects whose site-wide 360° tour is hidden: visitors only get the interior tours of each home.
const HIDDEN_PROJECT_TOURS = new Set(["targa-island"]);
export function hasProjectTour(slug: string, hasPublishedTour: boolean) {
 return hasPublishedTour && !HIDDEN_PROJECT_TOURS.has(slug);
}
export function projectTourPath(slug: string, hasPublishedTour: boolean) {
 if(hasProjectTour(slug, hasPublishedTour))return `/projects/${slug}/360`;
 return slug === "miraya" ? "/projects/miraya/360/exterieur" : undefined;
}
export function unbrandedProjectTitle(title: string) {
 return title.replace(/(?:\s*[|—–-]\s*ALTARYS(?:\s+GROUP)?)+\s*$/i, "").trim() || title;
}
