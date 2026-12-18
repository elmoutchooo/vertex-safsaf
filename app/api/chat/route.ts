import { readBoundedJson } from "@/lib/bounded-json";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { findKnowledge } from "@/lib/knowledge-search";
import { catalogAnswer } from "@/lib/concierge-catalog";
import { aiAnswer, aiConfigured, catalogFacts, type AiEnv } from "@/lib/concierge-ai";
import { env } from "cloudflare:workers";
import { amenities, knowledgeBase, projectAmenities, projects, units } from "@/db/schema";

type ChatMessage = { role: "user" | "assistant"; content: string };
type RateRecord = { count: number; resetAt: number };
type Language = "fr" | "en" | "darija";

const rateWindow = new Map<string, RateRecord>();
const LIMIT = 24;
const WINDOW_MS = 10 * 60 * 1000;
const STOP_WORDS = new Set([
  "avec", "avoir", "cette", "dans", "des", "est", "les", "pour", "quel", "quelle", "sur", "une",
  "about", "are", "can", "for", "from", "have", "the", "this", "what", "which", "with",
  "ach", "bghit", "chi", "dyal", "fih", "hiya", "kayn", "kifach", "wach",
]);

function normalizeMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-12).flatMap((item): ChatMessage[] => {
    if (!item || typeof item !== "object") return [];
    const role = (item as { role?: unknown }).role;
    const content = typeof (item as { content?: unknown }).content === "string"
      ? (item as { content: string }).content.trim().slice(0, 1500)
      : "";
    return (role === "user" || role === "assistant") && content ? [{ role, content }] : [];
  });
}

function allowed(request: Request) {
  const key = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
  const now = Date.now();
  if (rateWindow.size > 2000) rateWindow.forEach((record, address) => { if (record.resetAt <= now) rateWindow.delete(address); });
  const current = rateWindow.get(key);
  if (!current || current.resetAt <= now) {
    rateWindow.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= LIMIT) return false;
  current.count += 1;
  return true;
}

function normalize(value: string) {
  return value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function tokens(value: string) {
  return new Set(normalize(value).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !STOP_WORDS.has(word)));
}

function detectLanguage(question: string): Language {
  const value = normalize(question);
  if (/[\u0600-\u06ff]/.test(question) || /\b(salam|slm|ch7al|chhal|fin|3ndkom|taman|bghina|bghit|n9dr|wach|kayn|kaynin|dyal|3tini|warini|chno|ach|rkhes|aghla|mo9arana|9aren|b9a|ba9i|byout|bit|mlyoun|flous|daba)\b/.test(value)) return "darija";
  if (/\b(hello|hi|price|prices|available|availability|bedroom|bedrooms|project|projects|where|tell|show|apartment|apartments|under|cheapest|compare|homes|how much|which|what)\b/.test(value)) return "en";
  return "fr";
}

/** Language of the last user message; short follow-ups ("the best one", "ok") keep the previous one. */
function conversationLanguage(history: ChatMessage[]): Language {
  const users = history.filter((message) => message.role === "user").map((message) => message.content);
  for (let index = users.length - 1; index >= 0; index--) {
    const text = users[index];
    const value = normalize(text);
    if (detectLanguage(text) !== "fr") return detectLanguage(text);
    if (/\b(the|and|is|are|of|for|with|one|best|which|what|how|me|my|it|this|that|please|thanks|yes|no)\b/.test(value)) return "en";
    if (/\b(le|la|les|des|un|une|est|pour|avec|quel|quelle|combien|merci|oui|non|je|vous)\b/.test(value) || value.split(/\s+/).length > 3) return "fr";
  }
  return "fr";
}

function money(value: number) {
  return `${new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 0 }).format(value)} MAD`;
}

function statusLabel(status: string, language: Language) {
  const labels: Record<Language, Record<string, string>> = {
    fr: { COMING_SOON: "Bientôt disponible", UNDER_CONSTRUCTION: "En construction", DELIVERED: "Livré", AVAILABLE: "disponible", RESERVED: "réservée", SOLD: "vendue" },
    en: { COMING_SOON: "Coming soon", UNDER_CONSTRUCTION: "Under construction", DELIVERED: "Delivered", AVAILABLE: "available", RESERVED: "reserved", SOLD: "sold" },
    darija: { COMING_SOON: "قريباً", UNDER_CONSTRUCTION: "قيد البناء", DELIVERED: "مسلّم", AVAILABLE: "متاحة", RESERVED: "محجوزة", SOLD: "مباعة" },
  };
  return labels[language][status] || status;
}

function score(query: Set<string>, value: string, weight = 1) {
  const haystack = tokens(value);
  let result = 0;
  query.forEach((word) => { if (haystack.has(word)) result += weight; });
  return result;
}

function includesAny(value: string, words: string[]) {
  return words.some((word) => value.includes(word));
}

/** AI reply grounded on the live catalogue, or null (no provider configured, or provider error). */
async function aiConciergeAnswer(history: ChatMessage[]) {
  const aiEnv = env as unknown as AiEnv;
  if (!aiConfigured(aiEnv)) return null;
  const question = history[history.length - 1].content;
  const db = getDb();
  const [projectRows, knowledgeRows, amenityRows] = await Promise.all([
    db.select().from(projects).where(eq(projects.published, true)).orderBy(desc(projects.featured), desc(projects.updatedAt)).limit(40),
    db.select().from(knowledgeBase).where(eq(knowledgeBase.published, true)).orderBy(desc(knowledgeBase.updatedAt)).limit(500),
    db.select({ projectId: projectAmenities.projectId, name: amenities.name }).from(projectAmenities).innerJoin(amenities, eq(projectAmenities.amenityId, amenities.id)),
  ]);
  if (!projectRows.length) return null;
  const unitRows = await db.select().from(units).where(inArray(units.projectId, projectRows.map((project) => project.id))).limit(2000);
  const facts = catalogFacts(projectRows.map((project) => ({ ...project, amenities: amenityRows.filter((row) => row.projectId === project.id).map((row) => row.name) })), unitRows);
  // Exact unit-level matches for the question (and the previous one, for follow-ups like "the best one").
  const previousQuestion = [...history].reverse().slice(1).find((message) => message.role === "user")?.content;
  const search = catalogAnswer(question, detectLanguage(question), projectRows, unitRows) ?? (previousQuestion ? catalogAnswer(previousQuestion, detectLanguage(previousQuestion), projectRows, unitRows) : null);
  // Documents can hold older commercial figures: only use them when the question is not about the live catalogue.
  const knowledge = search ? "" : findKnowledge(question, knowledgeRows).slice(0, 2).map(({ entry, text }) => `${entry.title}: ${text}`).join("\n\n");
  return aiAnswer(aiEnv, history, facts, search, knowledge, conversationLanguage(history));
}

async function knowledgeAnswer(question: string) {
  const language = detectLanguage(question);
  const normalizedQuestion = normalize(question);
  const queryTokens = tokens(question);
  const db = getDb();
  const [projectRows, knowledgeRows] = await Promise.all([
    db.select().from(projects).where(eq(projects.published, true)).orderBy(desc(projects.featured), desc(projects.updatedAt)).limit(40),
    db.select().from(knowledgeBase).where(eq(knowledgeBase.published, true)).orderBy(desc(knowledgeBase.updatedAt)).limit(500),
  ]);
  const unitRows = projectRows.length
    ? await db.select().from(units).where(inArray(units.projectId, projectRows.map((project) => project.id))).limit(1000)
    : [];

  // Live catalogue first: projects, typologies, prices, availability, budgets and comparisons.
  const catalog = catalogAnswer(question, language, projectRows, unitRows);
  if (catalog) return catalog;

  const directUnit = unitRows.find((unit) => normalize(question).includes(normalize(unit.unitNumber)));
  if (directUnit) {
    const project = projectRows.find((item) => item.id === directUnit.projectId);
    const page = project ? `/projects/${project.slug}` : "/projects";
    const enDetails = [directUnit.type, `floor ${directUnit.floor}`, `${directUnit.surface} m²`, directUnit.bedrooms > 0 ? `${directUnit.bedrooms} bedrooms` : "", directUnit.bathrooms > 0 ? `${directUnit.bathrooms} bathrooms` : "", directUnit.status !== "AVAILABLE" ? "" : directUnit.price > 0 ? money(directUnit.price) : "price on request"].filter(Boolean).join(", ");
    const frDetails = [directUnit.type, `étage ${directUnit.floor}`, `${directUnit.surface} m²`, directUnit.bedrooms > 0 ? `${directUnit.bedrooms} chambres` : "", directUnit.bathrooms > 0 ? `${directUnit.bathrooms} salles de bain` : "", directUnit.status !== "AVAILABLE" ? "" : directUnit.price > 0 ? money(directUnit.price) : "prix sur demande"].filter(Boolean).join(", ");
    const darijaDetails = [directUnit.type, `الطابق ${directUnit.floor}`, `${directUnit.surface} م²`, directUnit.bedrooms > 0 ? `${directUnit.bedrooms} غرف` : "", directUnit.status !== "AVAILABLE" ? "" : directUnit.price > 0 ? money(directUnit.price) : "الثمن عند الطلب"].filter(Boolean).join("، ");
    if (language === "en") return `Unit ${directUnit.unitNumber} is ${statusLabel(directUnit.status, language)}: ${enDetails}. Availability must be confirmed by an advisor. ${page}`;
    if (language === "darija") return `الوحدة ${directUnit.unitNumber} حالياً ${statusLabel(directUnit.status, language)}: ${darijaDetails}. التأكيد النهائي كيديرو المستشار. ${page}`;
    return `L’unité ${directUnit.unitNumber} est ${statusLabel(directUnit.status, language)} : ${frDetails}. La disponibilité doit être confirmée par un conseiller. ${page}`;
  }

  const rankedProjects = projectRows.map((project) => ({
    project,
    score: score(queryTokens, `${project.name} ${project.slug}`, 4) + score(queryTokens, `${project.location} ${project.propertyType}`, 2),
  })).sort((a, b) => b.score - a.score);
  const matchedProject = rankedProjects[0]?.score > 0 ? rankedProjects[0].project : null;
  const passages = findKnowledge(question, knowledgeRows, matchedProject ? [matchedProject.name, matchedProject.slug] : []);
  const inventoryQuestion = /\b(prix|price|prices|tarif|tarifs|disponible|disponibles|disponibilite|available|availability|stock|vendu|reserved|sold|taman)\b/.test(normalizedQuestion);
  const documentAnswer = () => passages.map(({entry,text}) => `${entry.title}\n${text}`).join("\n\n");
  if (passages.length && matchedProject?.slug !== "miraya" && (!matchedProject || !inventoryQuestion)) return documentAnswer();
  if (matchedProject) {
    const projectUnits = unitRows.filter((unit) => unit.projectId === matchedProject.id);
    const available = projectUnits.filter((unit) => unit.status === "AVAILABLE").length;
    const reserved = projectUnits.filter((unit) => unit.status === "RESERVED").length;
    const sold = projectUnits.filter((unit) => unit.status === "SOLD").length;
    const path = `/projects/${matchedProject.slug}`;
    if (language === "en") return `${matchedProject.name} — ${matchedProject.location}. ${matchedProject.shortDescription || matchedProject.description || matchedProject.propertyType} Status: ${statusLabel(matchedProject.projectStatus, language)}. ${matchedProject.startingPrice <= 0 ? "Price on request" : `Starting from ${money(matchedProject.startingPrice)}`}. Inventory: ${available} available, ${reserved} reserved and ${sold} sold. Availability must be confirmed by an advisor. ${path}`;
    if (language === "darija") return `${matchedProject.name} فـ${matchedProject.location}. ${matchedProject.shortDescription || matchedProject.description || matchedProject.propertyType} الحالة: ${statusLabel(matchedProject.projectStatus, language)}. ${matchedProject.startingPrice <= 0 ? "الثمن عند الطلب" : `الثمن كيبدا من ${money(matchedProject.startingPrice)}`}. الوحدات: ${available} متاحة، ${reserved} محجوزة و${sold} مباعة. التأكيد النهائي كيديرو المستشار. ${path}`;
    return `${matchedProject.name} — ${matchedProject.location}. ${matchedProject.shortDescription || matchedProject.description || matchedProject.propertyType} Statut : ${statusLabel(matchedProject.projectStatus, language)}. ${matchedProject.startingPrice <= 0 ? "Prix sur demande" : `À partir de ${money(matchedProject.startingPrice)}`}. Stock : ${available} disponibles, ${reserved} réservées et ${sold} vendues. La disponibilité doit être confirmée par un conseiller. ${path}`;
  }

  const asksProjects = includesAny(normalizedQuestion, ["projet", "project", "residence", "résidence", "مشروع"]);
  if (asksProjects && projectRows.length) {
    const list = projectRows.slice(0, 8).map((project) => {
      const available = unitRows.filter((unit) => unit.projectId === project.id && unit.status === "AVAILABLE").length;
      return `• ${project.name} — ${project.location}, ${project.startingPrice <= 0 ? (language === "fr" ? "Prix sur demande" : language === "darija" ? "الثمن عند الطلب" : "Price on request") : money(project.startingPrice)}, ${available} ${statusLabel("AVAILABLE", language)} — /projects/${project.slug}`;
    }).join("\n");
    if (language === "en") return `Our currently published residences:\n${list}\nAvailability is subject to advisor confirmation.`;
    if (language === "darija") return `هاد المشاريع المنشورة حالياً:\n${list}\nالتوفر النهائي كيأكدّو المستشار.`;
    return `Nos résidences actuellement publiées :\n${list}\nLes disponibilités doivent être confirmées par un conseiller.`;
  }

  const greeting = includesAny(normalizedQuestion, ["bonjour", "bonsoir", "hello", "salut", "salam", "slm", "مرحبا", "السلام"]);
  if (greeting) {
    if (language === "en") return "Welcome to ALTARYS GROUP. Ask me about a residence, price, location, unit number or current availability.";
    if (language === "darija") return "مرحبا بك فـALTARYS GROUP. سولني على أي مشروع، الثمن، الموقع، رقم الوحدة أو التوفر.";
    return "Bienvenue chez ALTARYS GROUP. Demandez-moi un projet, un prix, une localisation, un numéro d’unité ou une disponibilité.";
  }

  if (language === "en") return "I could not find this information in the published ALTARYS knowledge base. Please ask about a specific residence or contact a property advisor.";
  if (language === "darija") return "مالقيتش هاد المعلومة فـKnowledge Base المنشورة. عطيني اسم المشروع أو تواصل مع مستشار عقاري.";
  return "Je n’ai pas trouvé cette information dans la base de connaissances publiée. Précisez le nom du projet ou contactez un conseiller immobilier.";
}

export async function POST(request: Request) {
  const headers = { "cache-control": "no-store", "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" };
  try {
    if (!allowed(request)) return new Response(JSON.stringify({ error: "Too many messages. Please wait a few minutes and try again." }), { status: 429, headers });
    const body = await readBoundedJson(request,30000) as { messages?: unknown };
    const messages = normalizeMessages(body.messages);
    if (!messages.length || messages[messages.length - 1].role !== "user") return new Response(JSON.stringify({ error: "Please enter a question." }), { status: 400, headers });
    const ai = await aiConciergeAnswer(messages);
    if (ai) return new Response(JSON.stringify({ answer: ai, source: "ai" }), { status: 200, headers });
    const answer = await knowledgeAnswer(messages[messages.length - 1].content);
    return new Response(JSON.stringify({ answer, source: "knowledge_base" }), { status: 200, headers });
  } catch(error) {
    if(error instanceof Response)return error;
    return new Response(JSON.stringify({ error: "The concierge is temporarily unavailable. Please try again shortly." }), { status: 500, headers });
  }
}
