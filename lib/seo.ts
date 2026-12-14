import type { Metadata } from "next";
import { langHref, type Lang } from "./i18n";
import { SITE_ORIGIN } from "./site-origin";
export { SITE_ORIGIN };
export function languageAlternates(path: string, lang: Lang): Metadata["alternates"] {
  return { canonical: `${SITE_ORIGIN}${langHref(path, lang)}`, languages: { en: `${SITE_ORIGIN}${langHref(path, "en")}`, fr: `${SITE_ORIGIN}${langHref(path, "fr")}`, "x-default": `${SITE_ORIGIN}${langHref(path, "en")}` } };
}
export function publicMetadata(path: string, lang: Lang, title: string, description: string): Metadata {
  return { title, description, alternates: languageAlternates(path, lang), openGraph: { title, description, url: `${SITE_ORIGIN}${langHref(path, lang)}`, locale: lang === "fr" ? "fr_FR" : "en_GB", alternateLocale: lang === "fr" ? "en_GB" : "fr_FR", images: ["/og.png"] }, twitter: { card: "summary_large_image", title, description, images: ["/og.png"] } };
}
