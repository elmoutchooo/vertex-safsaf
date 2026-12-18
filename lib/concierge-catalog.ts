// Concierge "catalogue": answers questions about residences, typologies, prices, availability and
// comparisons straight from the live projects/units tables. Pure functions, no network.
// Public rule kept everywhere: the price of a reserved or sold home is never shown.

export type CatalogLanguage = "fr" | "en" | "darija";
export type CatalogProject = { id: number; name: string; slug: string; location: string; startingPrice: number; projectStatus: string };
export type CatalogUnit = { projectId: number; unitNumber: string; type: string; floor: string; surface: number; bedrooms: number; price: number; status: string };

type Filters = {
  projects: CatalogProject[];
  kind?: "villa" | "duplex" | "apartment";
  bedrooms?: number;
  maxPrice?: number;
  minPrice?: number;
  minSurface?: number;
  maxSurface?: number;
};

const ALIASES: Record<string, string[]> = {
  "le-quai-57": ["quai", "q57", "quai57", "gare"],
  "targa-island": ["targa", "island"],
  miraya: ["palm", "miraya", "amizmiz", "resort"],
};

const WORD_NUMBERS: Record<string, number> = { un: 1, une: 1, one: 1, wahed: 1, wa7ed: 1, deux: 2, two: 2, jouj: 2, zouj: 2, joj: 2, trois: 3, three: 3, tlata: 3, tlat: 3, quatre: 4, four: 4, rb3a: 4 };

export function normalizeText(value: string) {
  return value.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ");
}

const has = (q: string, re: RegExp) => re.test(q);

const T = {
  fr: {
    available: "disponibles", reserved: "réservés", sold: "vendus", homes: "logements", from: "dès", perM2: "MAD/m²",
    noPrice: "prix sur demande", link: "Voir", none: "Aucun logement disponible ne correspond à ces critères pour le moment.",
    confirm: "Disponibilités et prix à confirmer avec un conseiller.", total: "au total", cheapest: "Le moins cher", priciest: "Le plus cher",
    found: (n: number) => `${n} logement${n > 1 ? "s" : ""} disponible${n > 1 ? "s" : ""} correspond${n > 1 ? "ent" : ""} :`,
    more: (n: number) => `… et ${n} autre${n > 1 ? "s" : ""}.`,
    compareTitle: "Comparatif des résidences (logements disponibles) :",
    compareTypo: (label: string) => `Comparatif — ${label} (logements disponibles) :`,
    overview: "Nos résidences et leurs disponibilités :",
    floor: "étage", bedrooms: (n: number) => `${n} chambre${n > 1 ? "s" : ""}`, villas: "Villas", duplex: "Duplex", apartments: "Appartements",
    unitHidden: "prix communiqué par un conseiller", diff: "Écart",
    noBedrooms: "Le nombre de chambres n’est pas renseigné pour Targa Island : je l’ai donc laissée de côté.",
  },
  en: {
    available: "available", reserved: "reserved", sold: "sold", homes: "homes", from: "from", perM2: "MAD/m²",
    noPrice: "price on request", link: "See", none: "No available home matches these criteria right now.",
    confirm: "Availability and prices to be confirmed with an advisor.", total: "in total", cheapest: "Cheapest", priciest: "Most expensive",
    found: (n: number) => `${n} available home${n > 1 ? "s" : ""} match${n > 1 ? "" : "es"}:`,
    more: (n: number) => `… and ${n} more.`,
    compareTitle: "Residences compared (available homes):",
    compareTypo: (label: string) => `Compared — ${label} (available homes):`,
    overview: "Our residences and their availability:",
    floor: "floor", bedrooms: (n: number) => `${n} bedroom${n > 1 ? "s" : ""}`, villas: "Villas", duplex: "Duplexes", apartments: "Apartments",
    unitHidden: "price shared by an advisor", diff: "Difference",
    noBedrooms: "Targa Island does not list bedroom counts, so it is left out here.",
  },
  darija: {
    available: "disponibles", reserved: "réservés", sold: "vendus", homes: "logements", from: "mn", perM2: "DH/m²",
    noPrice: "taman 3la demande", link: "Chouf", none: "Ma kayn 7ta logement disponible kayjawb had les critères daba.",
    confirm: "Les prix w la disponibilité khasshom ytconfirmaw m3a conseiller.", total: "f lmjmou3", cheapest: "Rkhes wa7ed", priciest: "Aghla wa7ed",
    found: (n: number) => `Kaynin ${n} logement disponible kayjawbo:`,
    more: (n: number) => `… w ${n} akhrin.`,
    compareTitle: "Mo9arana bin les résidences (logements disponibles):",
    compareTypo: (label: string) => `Mo9arana — ${label} (logements disponibles):`,
    overview: "Les résidences dyalna w chno ba9i fihom:",
    floor: "tab9a", bedrooms: (n: number) => `${n} bit`, villas: "Villas", duplex: "Duplex", apartments: "Appartements",
    unitHidden: "taman kay3tih conseiller", diff: "Lfar9",
    noBedrooms: "Targa Island ma fihch 3adad lbyout f la base, dakchi 3lach ma dkhlatch hna.",
  },
};

function money(value: number) {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(value)).replace(/ | /g, " ")} MAD`;
}
const m2 = (value: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value)} m²`;
const num = (value: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(value)).replace(/\u202f|\u00a0/g, " ");
const perM2 = (u: CatalogUnit) => (u.price > 0 && u.surface > 0 ? u.price / u.surface : 0);
const round100 = (v: number) => Math.round(v / 100) * 100;
const publicPrice = (u: CatalogUnit) => (u.status === "AVAILABLE" && u.price > 0 ? u.price : 0);
const range = (values: number[], fmt: (v: number) => string) => {
  if (!values.length) return "";
  const lo = Math.min(...values), hi = Math.max(...values);
  return lo === hi ? fmt(lo) : `${fmt(lo)} – ${fmt(hi)}`;
};

function kindOf(u: CatalogUnit): "villa" | "duplex" | "apartment" {
  const t = normalizeText(u.type);
  return t.includes("villa") ? "villa" : t.includes("duplex") ? "duplex" : "apartment";
}

/** Unit numbers mentioned in the question, longest first, matched on word boundaries. */
export function mentionedUnits(question: string, units: CatalogUnit[]) {
  const q = ` ${normalizeText(question).replace(/[^a-z0-9-]+/g, " ")} `;
  const found: CatalogUnit[] = [];
  const sorted = [...units].sort((a, b) => b.unitNumber.length - a.unitNumber.length);
  let rest = q;
  for (const u of sorted) {
    const key = normalizeText(u.unitNumber).replace(/[^a-z0-9-]+/g, " ").trim();
    if (key.length < 2) continue;
    const re = new RegExp(`(^|[^a-z0-9-])${key.replace(/[-]/g, "\\-")}(?=$|[^a-z0-9-])`);
    if (re.test(rest)) { found.push(u); rest = rest.replace(re, "$1 "); }
  }
  return found;
}

function mentionedProjects(q: string, projects: CatalogProject[]) {
  return projects.filter((p) => {
    const words = [...(ALIASES[p.slug] ?? []), normalizeText(p.slug)];
    return words.some((w) => new RegExp(`(^|[^a-z0-9])${w}(?=$|[^a-z0-9])`).test(q));
  });
}

function parseAmount(raw: string, unit: string | undefined) {
  const n = Number(raw.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  if (unit && /^(m|million|millions|mlyoun|mliyon|melyoun|mlyon|mio)$/.test(unit)) return n * 1_000_000;
  if (unit && /^(k|mille|alf)$/.test(unit)) return n * 1000;
  return n;
}

function parseFilters(q: string, projects: CatalogProject[]): Filters {
  const f: Filters = { projects: mentionedProjects(q, projects) };
  if (has(q, /villa/)) f.kind = "villa";
  else if (has(q, /duplex/)) f.kind = "duplex";
  else if (has(q, /appartement|apartment|appart|flat|chi9a|chqa|sh9a/)) f.kind = "apartment";
  const bed = q.match(/(\d|un|une|one|deux|two|trois|three|quatre|four|wahed|wa7ed|jouj|zouj|joj|tlata|tlat|rb3a)\s*-?\s*(chambres?|ch\b|bedrooms?|beds?|bed\b|byout|biout|bit\b|pieces?)/);
  if (bed) f.bedrooms = /\d/.test(bed[1]) ? Number(bed[1]) : WORD_NUMBERS[bed[1]];
  // Surfaces: "80 m2", "100 m²", "120 metres"
  const surf = q.match(/(\d{2,3})(?:[.,]\d+)?\s*(m2|m²|m\b|metres?|metre carre)/);
  if (surf) {
    const v = Number(surf[1]);
    const before = q.slice(0, surf.index);
    if (/(moins de|max|maximum|under|below|less than|ta7t|9el men|a9al)\s*$/.test(before)) f.maxSurface = v;
    else if (/(plus de|au moins|min|minimum|over|above|more than|kter men|fou9)\s*$/.test(before)) f.minSurface = v;
    else { f.minSurface = Math.floor(v * 0.85); f.maxSurface = Math.ceil(v * 1.15); }
  }
  // Budget: "1 million", "1,5m", "800k", "900 000", "800 mille dh"
  const qNoSurface = surf ? q.replace(surf[0], " ") : q;
  const amounts = [...qNoSurface.matchAll(/(\d+(?:[ .]\d{3})*(?:[.,]\d+)?)\s*(millions?|mlyoun|mliyon|melyoun|mlyon|mio|m\b|k\b|mille|alf)?\s*(dh|mad|dirhams?)?/g)]
    .map((m) => ({ value: parseAmount(m[1].replace(/\.(?=\d{3}\b)/g, ""), m[2]), index: m.index ?? 0, explicit: Boolean(m[2] || m[3]) }))
    .filter((a) => a.value >= 100_000 || (a.explicit && a.value >= 1000));
  if (amounts.length) {
    const lo = amounts.length > 1 ? Math.min(...amounts.map((a) => a.value)) : 0;
    const hi = Math.max(...amounts.map((a) => a.value));
    const before = qNoSurface.slice(0, amounts[0].index);
    if (amounts.length > 1 && has(q, /entre|between|bin/)) { f.minPrice = lo; f.maxPrice = hi; }
    else if (/(plus de|au moins|minimum|min|over|above|more than|kter men|fou9)\s*$/.test(before)) f.minPrice = hi;
    else f.maxPrice = hi;
  }
  return f;
}

function matches(u: CatalogUnit, f: Filters) {
  if (f.projects.length && !f.projects.some((p) => p.id === u.projectId)) return false;
  if (f.kind && kindOf(u) !== f.kind) return false;
  if (f.bedrooms && u.bedrooms !== f.bedrooms) return false;
  if (f.minSurface && u.surface < f.minSurface) return false;
  if (f.maxSurface && u.surface > f.maxSurface) return false;
  const price = publicPrice(u);
  if ((f.maxPrice || f.minPrice) && !price) return false;
  if (f.maxPrice && price > f.maxPrice) return false;
  if (f.minPrice && price < f.minPrice) return false;
  return true;
}

function typologyLabel(f: Filters, t: (typeof T)[CatalogLanguage]) {
  if (f.kind === "villa") return t.villas;
  if (f.bedrooms) return t.bedrooms(f.bedrooms);
  if (f.kind === "duplex") return t.duplex;
  return t.apartments;
}

const floorText = (floor: string, t: (typeof T)[CatalogLanguage]) => (/etage|floor|rdc|r\+/i.test(normalizeText(floor)) ? floor : `${t.floor} ${floor}`);

function priceWithRate(u: CatalogUnit, t: (typeof T)[CatalogLanguage]) {
  const price = publicPrice(u);
  return price ? `${money(price)} (≈ ${num(round100(perM2(u)))} ${t.perM2})` : "";
}

function unitLine(u: CatalogUnit, p: CatalogProject | undefined, t: (typeof T)[CatalogLanguage]) {
  const price = publicPrice(u);
  const bits = [`${u.unitNumber}`, u.type, floorText(u.floor, t), m2(u.surface), price ? priceWithRate(u, t) : t.noPrice];
  return `• ${p?.name ?? ""} · ${bits.join(" · ")}`;
}

function counts(list: CatalogUnit[]) {
  return {
    total: list.length,
    available: list.filter((u) => u.status === "AVAILABLE").length,
    reserved: list.filter((u) => u.status === "RESERVED").length,
    sold: list.filter((u) => u.status === "SOLD").length,
  };
}

function projectDetail(p: CatalogProject, units: CatalogUnit[], t: (typeof T)[CatalogLanguage]) {
  const own = units.filter((u) => u.projectId === p.id);
  const c = counts(own);
  const types = [...new Set(own.map((u) => u.type))];
  const lines = types.map((type) => {
    const list = own.filter((u) => u.type === type);
    const k = counts(list);
    const priced = list.filter((u) => publicPrice(u) > 0);
    const from = priced.length ? `${t.from} ${money(Math.min(...priced.map(publicPrice)))}` : k.available ? t.noPrice : "—";
    const rate = priced.length ? ` · ≈ ${range(priced.map((u) => round100(perM2(u))), (v) => new Intl.NumberFormat("fr-FR").format(v).replace(/ | /g, " "))} ${t.perM2}` : "";
    return `• ${type} : ${k.available} ${t.available} / ${k.total} · ${range(list.map((u) => u.surface), m2)} · ${from}${rate}`;
  });
  const from = own.filter((u) => publicPrice(u) > 0);
  const head = `${p.name} — ${p.location}\n${c.total} ${t.homes} ${t.total} : ${c.available} ${t.available}, ${c.reserved} ${t.reserved}, ${c.sold} ${t.sold}.${from.length ? ` ${t.from[0].toUpperCase()}${t.from.slice(1)} ${money(Math.min(...from.map(publicPrice)))}.` : ""}`;
  return `${head}\n${lines.join("\n")}\n/projects/${p.slug}`;
}

function overview(projects: CatalogProject[], units: CatalogUnit[], t: (typeof T)[CatalogLanguage]) {
  const lines = projects.map((p) => {
    const own = units.filter((u) => u.projectId === p.id);
    const c = counts(own);
    const priced = own.filter((u) => publicPrice(u) > 0);
    const from = priced.length ? `${t.from} ${money(Math.min(...priced.map(publicPrice)))}` : t.noPrice;
    return `• ${p.name} (${p.location}) : ${c.available} ${t.available}, ${c.reserved} ${t.reserved}, ${c.sold} ${t.sold} — ${from} — /projects/${p.slug}`;
  });
  return `${t.overview}\n${lines.join("\n")}`;
}

function compareProjects(projects: CatalogProject[], units: CatalogUnit[], f: Filters, t: (typeof T)[CatalogLanguage], typed: boolean) {
  const scope = f.projects.length ? f.projects : projects;
  const lines: string[] = [];
  for (const p of scope) {
    const list = units.filter((u) => u.projectId === p.id && u.status === "AVAILABLE" && matches(u, { ...f, projects: [] }));
    if (!list.length) continue;
    const priced = list.filter((u) => publicPrice(u) > 0);
    const price = priced.length ? `${range(priced.map(publicPrice), money)}` : t.noPrice;
    const rate = priced.length ? ` · ≈ ${`${num(round100(priced.reduce((s, u) => s + perM2(u), 0) / priced.length))} ${t.perM2}`}` : "";
    lines.push(`• ${p.name} : ${list.length} ${t.available} · ${range(list.map((u) => u.surface), m2)} · ${price}${rate}`);
  }
  if (!lines.length) return t.none;
  const note = f.bedrooms && scope.some((p) => p.slug === "targa-island") ? `\n${t.noBedrooms}` : "";
  return `${typed ? t.compareTypo(typologyLabel(f, t)) : t.compareTitle}\n${lines.join("\n")}${note}\n${t.confirm}`;
}

function compareUnits(list: CatalogUnit[], projects: CatalogProject[], t: (typeof T)[CatalogLanguage]) {
  const [a, b] = list;
  const lines = list.slice(0, 4).map((u) => unitLine(u, projects.find((p) => p.id === u.projectId), t));
  const pa = publicPrice(a), pb = publicPrice(b);
  const diffs = [`${t.diff} : ${m2(Math.abs(a.surface - b.surface))}`];
  if (pa && pb) diffs.push(money(Math.abs(pa - pb)), `${num(Math.abs(round100(perM2(a)) - round100(perM2(b))))} ${t.perM2}`);
  const status = list.filter((u) => u.status !== "AVAILABLE").map((u) => `${u.unitNumber} : ${u.status === "RESERVED" ? t.reserved : t.sold}`);
  return `${lines.join("\n")}\n${diffs.join(" · ")}${status.length ? `\n${status.join(" · ")}` : ""}\n${t.confirm}`;
}

function search(projects: CatalogProject[], units: CatalogUnit[], f: Filters, t: (typeof T)[CatalogLanguage], order: "asc" | "desc", limit = 6, extreme = false) {
  const list = units.filter((u) => u.status === "AVAILABLE" && matches(u, f));
  if (!list.length) return t.none;
  list.sort((a, b) => (order === "asc" ? 1 : -1) * ((publicPrice(a) || Infinity) - (publicPrice(b) || Infinity)) || a.surface - b.surface);
  const shown = list.slice(0, limit).map((u) => unitLine(u, projects.find((p) => p.id === u.projectId), t));
  const more = list.length > limit ? `\n${t.more(list.length - limit)}` : "";
  const note = f.bedrooms && !f.projects.length ? `\n${t.noBedrooms}` : "";
  const links = [...new Set(list.map((u) => projects.find((p) => p.id === u.projectId)?.slug).filter(Boolean))].map((s) => `/projects/${s}`).join(" · ");
  const head = extreme ? `${order === "asc" ? t.cheapest : t.priciest} (${list.length} ${t.available}) :` : t.found(list.length);
  return `${head}\n${shown.join("\n")}${more}${note}\n${links}\n${t.confirm}`;
}

/** True when the question is just the residence's name ("Le Quai 57", "Targa ?"). */
function onlyProjectWords(q: string, p: CatalogProject) {
  const known = new Set([...(ALIASES[p.slug] ?? []), ...normalizeText(`${p.name} ${p.slug}`).split(/[^a-z0-9]+/), "le", "la", "les", "projet", "project", "residence", "the", "de", "du"]);
  return q.split(/[^a-z0-9]+/).filter(Boolean).every((w) => known.has(w));
}

/** Returns an answer when the question is about the catalogue, otherwise null. */
export function catalogAnswer(question: string, language: CatalogLanguage, projects: CatalogProject[], units: CatalogUnit[]): string | null {
  const t = T[language];
  const q = normalizeText(question);
  const unitHits = mentionedUnits(question, units);
  if (unitHits.length >= 2) return compareUnits(unitHits, projects, t);
  if (unitHits.length === 1) {
    const u = unitHits[0], p = projects.find((item) => item.id === u.projectId);
    const state = u.status === "AVAILABLE" ? t.available : u.status === "RESERVED" ? t.reserved : t.sold;
    const price = publicPrice(u);
    const priceText = price ? priceWithRate(u, t) : u.status === "AVAILABLE" ? t.noPrice : t.unitHidden;
    return `${p?.name ?? ""} · ${u.unitNumber} — ${state.replace(/s$/, "")}\n${u.type} · ${floorText(u.floor, t)} · ${m2(u.surface)}${u.bedrooms ? ` · ${t.bedrooms(u.bedrooms)}` : ""}\n${priceText}\n/projects/${p?.slug ?? ""}\n${t.confirm}`;
  }

  const f = parseFilters(q, projects);
  const compare = has(q, /compar|difference|differen|\bvs\b|versus|mo9ar|m9ar|9aren|qaren|qarn|far9|fr9|farq/);
  const cheapest = has(q, /moins cher|pas cher|plus bas|cheapest|lowest|cheaper|rkhes|rkhas|arkhas|rkhis/);
  const priciest = has(q, /plus cher|most expensive|highest|aghla|ghali/);
  const price = has(q, /prix|price|tarif|combien|ch7al|chhal|ch7l|taman|tamn|tmn|cost|cout|budget|flous/);
  const availability = has(q, /dispo|reserv|vendu|sold|available|stock|reste|b9a|ba9i|ba9in|mabi3|mbyou3|mabyou3|7ajz|hjz|libre/);
  const list = has(q, /liste|lesquels|lesquelles|quels|quelles|which|show|affiche|montre|3tini|warini|wrini|list|chno kayn|ach kayn|chkoun/);
  const typed = Boolean(f.kind || f.bedrooms);
  const filtered = Boolean(f.maxPrice || f.minPrice || f.minSurface || f.maxSurface);
  const general = has(q, /projets|residences|projects|tous|toutes|kolchi|ga3|all|mcharia|machari3/);

  if (compare) return compareProjects(projects, units, f, t, typed);
  if (cheapest || priciest) return search(projects, units, f, t, cheapest ? "asc" : "desc", 3, true);
  if (filtered || typed) return search(projects, units, f, t, "asc");
  if (f.projects.length === 1 && (price || availability || list || typed || onlyProjectWords(q, f.projects[0]))) return projectDetail(f.projects[0], units, t);
  if (f.projects.length > 1) return compareProjects(projects, units, f, t, typed);
  if (price && general) return projects.map((p) => projectDetail(p, units, t)).join("\n\n");
  if (availability || price || (general && list)) return `${overview(projects, units, t)}\n${t.confirm}`;
  return null;
}
