import { LanguageLink } from "@/components/LanguageLink";
import Image from "next/image";
import { AutoCloseMenu } from "./AutoCloseMenu";
import { ArrowUpRightIcon } from "./Icons";
import { langHref, ui, type Lang } from "@/lib/i18n";

export function Brand({ inverse = false, lang = "en" }: { inverse?: boolean; lang?: Lang }) {
  return <a href={langHref("/", lang)} className={`brand ${inverse ? "brand-inverse" : ""}`} aria-label="Altarys Group home"><Image className="brand-logo-mark" src="/altarys-mark.png" alt="" width={54} height={54} unoptimized/><span><strong>ALTARYS</strong><small>GROUP</small></span></a>;
}

export function Header({ dark = false, lang = "en", path = "/", modelPath, tourPath }: { dark?: boolean; lang?: Lang; path?: string; modelPath?: string; tourPath?: string }) {
  const t = ui[lang].nav;
  const projectPath = path.match(/^\/projects\/[^/?#]+/)?.[0];
  const modelHref = langHref(modelPath || (projectPath ? `${projectPath}/model` : "/projects"), lang);
  const menuLinks=[{href:langHref("/",lang),label:lang==="fr"?"Accueil":"Home"},{href:langHref("/projects",lang),label:t.residences},{href:modelHref,label:t.model},...(tourPath ? [{href:langHref(tourPath,lang),label:t.experience}] : []),{href:langHref("/#vision",lang),label:t.about},{href:langHref("/#contact",lang),label:t.contact},{href:langHref(path,"fr"),label:"Français"},{href:langHref(path,"en"),label:"English"}];
  return <><div className={`utility-bar ${dark ? "utility-dark" : ""}`}><span>MARRAKECH · MOROCCO</span><span>{lang === "fr" ? "CONSEIL IMMOBILIER PRIVÉ" : "PRIVATE PROPERTY ADVISORS"} · +212 6 49 22 68 88</span></div><header className={`site-header centered-header ${dark ? "site-header-dark" : ""}`}><nav className="nav-left" aria-label="Primary navigation"><a href={langHref("/projects", lang)}>{t.residences}</a><a href={langHref("/#vision", lang)}>{t.about}</a></nav><Brand inverse={dark} lang={lang}/><div className="header-end"><nav className="nav-right" aria-label="Secondary navigation"><a href={modelHref}>{t.model}</a>{tourPath && <a href={langHref(tourPath, lang)}>{t.experience}</a>}<a href={langHref("/#contact", lang)}>{t.contact}</a></nav><AutoCloseMenu className="mobile-menu" links={menuLinks}/><div className="language-switch" aria-label="Language"><LanguageLink lang="en" active={lang==="en"} href={langHref(path,"en")}>EN</LanguageLink><i/><LanguageLink lang="fr" active={lang==="fr"} href={langHref(path,"fr")}>FR</LanguageLink></div><a className="header-cta" href={langHref("/#contact", lang)}>{t.enquire}<span><ArrowUpRightIcon/></span></a></div></header></>;
}

export function FloatingContact({ lang = "en" }: { lang?: Lang }) {
  const fr=lang==="fr";
  return <aside className="floating-contact" aria-label={fr?"Contact rapide":"Quick contact"}>
    <span><i/>ALTARYS</span>
    <a href={langHref("/#contact",lang)} aria-label={fr?"Envoyer une demande":"Send an enquiry"}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5h16v11H8l-4 3v-14Z"/><path d="m7 9 5 3.5L17 9"/></svg></i><b>{fr?"DEMANDE":"ENQUIRE"}</b></a>
    <a href="tel:+212649226888" aria-label={fr?"Appeler Altarys":"Call Altarys"}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7.2 3.8 10 7l-1.8 2.3a14 14 0 0 0 6.5 6.5L17 14l3.2 2.8-1.4 3c-.4.8-1.3 1.2-2.2 1-7.1-1.6-11.8-6.3-13.4-13.4-.2-.9.2-1.8 1-2.2l3-1.4Z"/></svg></i><b>{fr?"APPELER":"CALL"}</b></a>
    <a href="https://wa.me/212649226888" target="_blank" rel="noreferrer" aria-label="WhatsApp"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z"/><path d="M8.4 7.8c.8 4 3.1 6.3 7.1 7.1"/></svg></i><b>WHATSAPP</b></a>
  </aside>;
}

export function Footer({ lang = "en" }: { lang?: Lang }) {
  const t = ui[lang].footer;
  return <footer className="footer"><div><Brand inverse lang={lang} /><p>{t.promise}</p></div><div><span>{t.explore}</span><a href={langHref("/projects", lang)}>{t.all}</a><a href={langHref("/privacy",lang)}>{lang==="fr"?"Confidentialité":"Privacy"}</a><a href={langHref("/#model", lang)}>{lang === "fr" ? "Maquettes 3D" : "3D models"}</a></div><div><span>{t.visit}</span><p>Rue Errouda & angle Rue El Azhari<br/>Guéliz, Marrakech</p><a href="tel:+212649226888">+212 6 49 22 68 88</a><a href="tel:+33767080788">+33 7 67 08 07 88</a><a href="mailto:contact@altarys-groupimmo.com">contact@altarys-groupimmo.com</a></div><small>© {new Date().getFullYear()} ALTARYS GROUP. {t.rights}</small></footer>;
}

export function formatMAD(value: number) { return new Intl.NumberFormat("fr-MA", { style: "currency", currency: "MAD", maximumFractionDigits: 0 }).format(value); }
export function formatProjectPrice(value: number, lang: Lang = "en") { return value > 0 ? formatMAD(value) : lang === "fr" ? "Sur demande" : "Price on request"; }
