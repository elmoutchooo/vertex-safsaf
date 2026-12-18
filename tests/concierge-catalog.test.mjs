import test from "node:test";
import assert from "node:assert/strict";
import { catalogAnswer, mentionedUnits } from "../lib/concierge-catalog.ts";

const projects = [
  { id: 1, name: "TARGA ISLAND", slug: "targa-island", location: "Targa, Marrakech", startingPrice: 648000, projectStatus: "UNDER_CONSTRUCTION" },
  { id: 4, name: "Le Quai 57", slug: "le-quai-57", location: "Marrakech, quartier de la Gare", startingPrice: 988845, projectStatus: "UNDER_CONSTRUCTION" },
  { id: 3, name: "Altarys Palm Resort", slug: "miraya", location: "Route d’Amizmiz, Marrakech", startingPrice: 774000, projectStatus: "UNDER_CONSTRUCTION" },
];
const u = (projectId, unitNumber, type, surface, bedrooms, price, status = "AVAILABLE", floor = "R+1") => ({ projectId, unitNumber, type, floor, surface, bedrooms, price, status });
const units = [
  u(1, "A1-A-08", "Appartement", 39, 0, 648000),
  u(1, "D-01", "Duplex", 120, 0, 2100000),
  u(4, "LQ-01", "Appartement 1 chambre", 50, 1, 987654, "SOLD"),
  u(4, "LQ-02", "Appartement 1 chambre", 78.43, 1, 1123980),
  u(4, "LQ-05", "Appartement 1 chambre", 92.75, 1, 1306150),
  u(4, "LQ-10", "Appartement 2 chambres", 60, 2, 1555555, "RESERVED"),
  u(4, "LQ-11", "Appartement 2 chambres", 70, 2, 1400000),
  u(3, "A1-A03", "Appartement 2 chambres", 84, 2, 1554000),
  u(3, "V1", "Villa", 360, 0, 7000000),
  u(3, "V10", "Villa", 360, 0, 7000000),
];
const ask = (q, lang = "fr") => catalogAnswer(q, lang, projects, units);

test("never shows the price of a reserved or sold home", () => {
  for (const q of ["Le Quai 57", "LQ-01", "LQ-10", "2 chambres", "compare LQ-10 et LQ-11", "tout ce qui est réservé au quai", "le plus cher au Quai 57"]) {
    const answer = ask(q) ?? "";
    assert.doesNotMatch(answer, /987 654|1 555 555/, q);
  }
});

test("project name alone gives typologies, counts and starting price", () => {
  const answer = ask("Le Quai 57");
  assert.match(answer, /5 logements au total : 3 disponibles, 1 réservés, 1 vendus/);
  assert.match(answer, /Appartement 2 chambres : 1 disponibles \/ 2/);
  assert.match(answer, /Dès 1 123 980 MAD/);
});

test("budget search returns only available homes under the budget", () => {
  const answer = ask("appartement moins de 1,2 million");
  assert.match(answer, /2 logements disponibles/);
  assert.match(answer, /A1-A-08/);
  assert.match(answer, /LQ-02/);
  assert.doesNotMatch(answer, /LQ-05|V1/);
});

test("compares two units with the price and surface gap", () => {
  const answer = ask("LQ-02 vs LQ-05");
  assert.match(answer, /Écart : 14,32 m² · 182 170 MAD/);
});

test("matches unit numbers on word boundaries (V1 is not V10)", () => {
  assert.deepEqual(mentionedUnits("et la villa V10 ?", units).map((x) => x.unitNumber), ["V10"]);
});

test("compares a typology across residences and explains Targa's missing bedroom counts", () => {
  const answer = ask("comparer les 2 chambres");
  assert.match(answer, /Le Quai 57 : 1 disponibles/);
  assert.match(answer, /Altarys Palm Resort : 1 disponibles/);
  assert.match(answer, /Targa Island/);
});

test("answers in Darija and English", () => {
  assert.match(ask("ch7al taman dyal villa", "darija"), /Kaynin 2 logement disponible/);
  assert.match(ask("cheapest duplex", "en"), /Cheapest \(1 available\)/);
});

test("lets unrelated questions fall through to the knowledge base", () => {
  assert.equal(ask("horaires du bureau de vente"), null);
});

test("AI facts never contain the price of a reserved or sold home and flag missing bedroom counts", async () => {
  const { catalogFacts } = await import("../lib/concierge-ai.ts");
  const facts = catalogFacts(projects, units);
  assert.doesNotMatch(facts, /987 654|1 555 555/);
  assert.match(facts, /Le Quai 57.*\n.*Homes: 5 total — 3 available, 1 reserved, 1 sold\. Starting price: 1 123 980 MAD\./);
  assert.match(facts, /Appartement \(number of bedrooms not specified — never state one\)/);
  assert.doesNotMatch(facts, /Villa \(number of bedrooms/);
});
