import { LanguageLink } from "@/components/LanguageLink";
import Image from "next/image";
import { AutoCloseMenu } from "./AutoCloseMenu";
import { ArrowUpRightIcon } from "./Icons";
import { HeaderScrollState } from "./HeaderScrollState";
import { langHref, ui, type Lang } from "@/lib/i18n";

export function Brand({ inverse = false, lang = "en" }: { inverse?: boolean; lang?: Lang }) {
  return <a href={langHref("/", lang)} className={`sx-brand ${inverse ? "sx-brand-inverse" : ""}`} aria-label="Altarys Group home"><Image src="/altarys-mark.png" alt="" width={40} height={40} unoptimized/><span><strong>ALTARYS</strong><small>GROUP · MARRAKECH</small></span></a>;
}

export function Header({ dark = false, overlay = false, lang = "en", path = "/", modelPath, tourPath }: { dark?: boolean; overlay?: boolean; lang?: Lang; path?: string; modelPath?: string; tourPath?: string }) {
  const t = ui[lang].nav, fr = lang === "fr";
  const projectPath = path.match(/^\/projects\/[^/?#]+/)?.[0];
  const modelHref = langHref(modelPath || (projectPath ? `${projectPath}/model` : "/#model"), lang);
  const links = [
    { href: langHref("/projects", lang), label: t.residences },
    { href: modelHref, label: t.model },
    ...(tourPath ? [{ href: langHref(tourPath, lang), label: t.experience }] : []),
    { href: langHref("/#vision", lang), label: t.about },
    { href: langHref("/#contact", lang), label: t.contact },
  ];
  const menuLinks = [{ href: langHref("/", lang), label: fr ? "Accueil" : "Home" }, ...links, { href: langHref(path, "fr"), label: "Français" }, { href: langHref(path, "en"), label: "English" }];
  return <>
    <HeaderScrollState/>
    <header className={`sx-header ${overlay ? "sx-header-overlay" : ""} ${dark ? "sx-header-dark" : ""}`}>
      <Brand inverse={overlay || dark} lang={lang}/>
      <nav className="sx-nav" aria-label="Primary navigation">{links.map(link => <a key={link.label} href={link.href}>{link.label}</a>)}</nav>
      <div className="sx-header-end">
        <div className="sx-lang" aria-label="Language"><LanguageLink lang="en" active={lang === "en"} href={langHref(path, "en")}>EN</LanguageLink><LanguageLink lang="fr" active={lang === "fr"} href={langHref(path, "fr")}>FR</LanguageLink></div>
        <a className="sx-header-cta" href={langHref("/#contact", lang)}><span>{fr ? "Rendez-vous privé" : "Private viewing"}</span><i><ArrowUpRightIcon/></i></a>
        <AutoCloseMenu className="sx-menu" links={menuLinks}/>
      </div>
    </header>
  </>;
}

export function FloatingContact({ lang = "en" }: { lang?: Lang }) {
  const fr = lang === "fr";
  return <aside className="sx-dock" aria-label={fr ? "Contact rapide" : "Quick contact"}>
    <a href="https://wa.me/212649226888" target="_blank" rel="noreferrer" aria-label="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z"/><path d="M8.4 7.8c.8 4 3.1 6.3 7.1 7.1"/></svg><b>WhatsApp</b></a>
    <a href="tel:+212649226888" aria-label={fr ? "Appeler Altarys" : "Call Altarys"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 3.8 10 7l-1.8 2.3a14 14 0 0 0 6.5 6.5L17 14l3.2 2.8-1.4 3c-.4.8-1.3 1.2-2.2 1-7.1-1.6-11.8-6.3-13.4-13.4-.2-.9.2-1.8 1-2.2l3-1.4Z"/></svg><b>{fr ? "Appeler" : "Call"}</b></a>
    <a href={langHref("/#contact", lang)} aria-label={fr ? "Envoyer une demande" : "Send an enquiry"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H8l-4 3v-14Z"/><path d="m7 9 5 3.5L17 9"/></svg><b>{fr ? "Demande" : "Enquire"}</b></a>
  </aside>;
}

export function Footer({ lang = "en" }: { lang?: Lang }) {
  const t = ui[lang].footer, fr = lang === "fr";
  return <footer className="sx-footer">
    <div className="sx-footer-call">
      <p className="sx-eye">{fr ? "Votre prochaine adresse" : "Your next address"}</p>
      <h2>{fr ? <>Habiter <em>l’exception.</em></> : <>Live the <em>exceptional.</em></>}</h2>
      <a className="sx-btn sx-btn-light" href={langHref("/#contact", lang)}>{fr ? "Parler à un conseiller" : "Speak with an advisor"}<i><ArrowUpRightIcon/></i></a>
    </div>
    <div className="sx-footer-grid">
      <div className="sx-footer-brand"><Brand inverse lang={lang}/><p>{t.promise}</p></div>
      <div><span>{t.explore}</span><a href={langHref("/projects", lang)}>{t.all}</a><a href={langHref("/#model", lang)}>{fr ? "Maquettes 3D" : "3D models"}</a><a href={langHref("/#contact", lang)}>{fr ? "Visite sur place" : "On-site visit"}</a><a href={langHref("/privacy", lang)}>{fr ? "Confidentialité" : "Privacy"}</a></div>
      <div><span>{t.visit}</span><p>Rue Errouda & angle Rue El Azhari<br/>Guéliz, Marrakech</p></div>
      <div><span>{fr ? "Contact" : "Contact"}</span><a href="tel:+212649226888">+212 6 49 22 68 88</a><a href="tel:+33767080788">+33 7 67 08 07 88</a><a href="mailto:contact@altarys-groupimmo.com">contact@altarys-groupimmo.com</a></div>
    </div>
    <div className="sx-footer-base"><small>© {new Date().getFullYear()} ALTARYS GROUP. {t.rights}</small><strong aria-hidden="true">ALTARYS</strong></div>
  </footer>;
}

export function formatMAD(value: number) { return new Intl.NumberFormat("fr-MA", { style: "currency", currency: "MAD", maximumFractionDigits: 0 }).format(value); }
export function formatProjectPrice(value: number, lang: Lang = "en") { return value > 0 ? formatMAD(value) : lang === "fr" ? "Sur demande" : "Price on request"; }
