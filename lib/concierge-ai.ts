// Optional AI layer for the concierge. The model only rewrites, compares and recommends from facts
// computed here from the live database; it never sees the price of a reserved or sold home.
// Providers, in order: Cloudflare Workers AI binding (env.AI), then any OpenAI-compatible API
// (Groq by default, free tier) configured with ALTARYS_AI_API_KEY. Without either, returns null and
// the rule-based catalogue answer is used as before.
import type { CatalogProject, CatalogUnit } from "./concierge-catalog";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type AiEnv = {
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  ALTARYS_AI_API_KEY?: string;
  ALTARYS_AI_BASE_URL?: string;
  ALTARYS_AI_MODEL?: string;
  ALTARYS_AI_WORKERS_MODEL?: string;
};

const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_WORKERS_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const TIMEOUT_MS = 18000;

const num = (value: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(value)).replace(/ | /g, " ");
const available = (u: CatalogUnit) => u.status === "AVAILABLE";
const publicPrice = (u: CatalogUnit) => (available(u) && u.price > 0 ? u.price : 0);

export function aiConfigured(env: AiEnv) {
  return Boolean(env.AI || env.ALTARYS_AI_API_KEY);
}

/** Compact, price-safe summary of every residence: typologies, surfaces, prices, availability. */
export function catalogFacts(projects: (CatalogProject & { shortDescription?: string | null; amenities?: string[] })[], units: CatalogUnit[]) {
  return projects.map((p) => {
    const own = units.filter((u) => u.projectId === p.id);
    const count = (s: string) => own.filter((u) => u.status === s).length;
    const types = [...new Set(own.map((u) => u.type))].map((type) => {
      const list = own.filter((u) => u.type === type);
      const priced = list.filter((u) => publicPrice(u) > 0);
      const surfaces = list.map((u) => u.surface);
      const prices = priced.map(publicPrice);
      const rates = priced.map((u) => publicPrice(u) / u.surface);
      return `  - ${type}: ${list.filter(available).length} available of ${list.length}; ${Math.min(...surfaces)}–${Math.max(...surfaces)} m²` +
        (prices.length ? `; available prices ${num(Math.min(...prices))}–${num(Math.max(...prices))} MAD; ${num(Math.min(...rates))}–${num(Math.max(...rates))} MAD/m²` : "; price on request");
    });
    const from = own.filter((u) => publicPrice(u) > 0).map(publicPrice);
    return [
      `## ${p.name} — ${p.location} — page /projects/${p.slug}`,
      p.shortDescription ? `About: ${p.shortDescription}` : "",
      `Homes: ${own.length} total — ${count("AVAILABLE")} available, ${count("RESERVED")} reserved, ${count("SOLD")} sold. ${from.length ? `Starting price: ${num(Math.min(...from))} MAD.` : "Price on request."}`,
      p.amenities?.length ? `Amenities: ${p.amenities.join(", ")}` : "",
      "Typologies:",
      ...types,
    ].filter(Boolean).join("\n");
  }).join("\n\n");
}

function systemPrompt(facts: string, search: string | null, knowledge: string) {
  return `You are the private concierge of ALTARYS GROUP, a property developer in Marrakech. You help prospective buyers choose a home.

LANGUAGE: always reply in the language of the client's LAST message. French → French. English → English. Moroccan Darija (Latin letters, e.g. "ch7al", "bghit", "wach") → reply in Darija with Latin letters. Arabic script → Arabic.

FACTS (the only source of truth; prices exist only for AVAILABLE homes):
${facts}
${search ? `\nSEARCH RESULTS FOR THE LAST QUESTION (exact units from the database):\n${search}\n` : ""}${knowledge ? `\nDOCUMENTS:\n${knowledge}\n` : ""}
RULES:
- Use only the facts above. Never invent a price, surface, date, discount, payment plan, delivery date or amenity. If something is not in the facts, say so and offer an advisor.
- Never give or estimate the price of a reserved or sold home.
- If DOCUMENTS disagree with FACTS on prices, surfaces or availability, FACTS win (they are live).
- When the client asks for "the best", "which one", a comparison or a recommendation: compare with concrete numbers (price, surface, price per m², availability, location) and explain which fits which need (budget, family size, investment, city life vs resort). If their need is unclear, give a short recommendation and ask ONE question (budget, bedrooms or use).
- Use the conversation: "the best one", "this one", "the cheapest of them" refer to the homes you just listed.
- Style: warm, premium, concise (max ~140 words). Use short lines and "• " bullets for lists, **bold** for key numbers. No tables, no headings.
- Mention the relevant page path (e.g. /projects/le-quai-57) once when useful. Prices are in MAD.
- End with availability "to be confirmed with an advisor" only when you quote prices or availability.`;
}

async function callOpenAiCompatible(env: AiEnv, messages: { role: string; content: string }[]) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${(env.ALTARYS_AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${env.ALTARYS_AI_API_KEY}` },
      body: JSON.stringify({ model: env.ALTARYS_AI_MODEL || DEFAULT_MODEL, messages, temperature: 0.3, max_tokens: 700 }),
    });
    if (!response.ok) return null;
    const data = await response.json() as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } finally {
    clearTimeout(timer);
  }
}

async function callWorkersAi(env: AiEnv, messages: { role: string; content: string }[]) {
  const result = await env.AI!.run(env.ALTARYS_AI_WORKERS_MODEL || DEFAULT_WORKERS_MODEL, { messages, temperature: 0.3, max_tokens: 700 }) as { response?: string };
  return result?.response?.trim() || null;
}

/** Reply from the AI, or null when no provider is configured or the call fails. */
export async function aiAnswer(env: AiEnv, history: ChatTurn[], facts: string, search: string | null, knowledge: string) {
  if (!aiConfigured(env)) return null;
  const messages = [{ role: "system", content: systemPrompt(facts, search, knowledge) }, ...history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 2500) }))];
  try {
    const text = env.AI ? await callWorkersAi(env, messages) : await callOpenAiCompatible(env, messages);
    return text ? text.slice(0, 4000) : null;
  } catch {
    return null;
  }
}
