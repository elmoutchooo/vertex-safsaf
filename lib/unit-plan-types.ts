import duplexes from "./targa-duplex-plans.json";
import apartments from "./targa-apartment-plans.json";
import miraya from "./miraya-unit-plans.json";

export type UnitPlan = { kind: "apartment" | "duplex" | "villa"; type: number; templateKey: string; label?: string; planSrc?: string | null; schematic?: boolean };

export function unitPlan(slug: string, number: string): UnitPlan | null {
  if (slug === "miraya") {
    const key = (miraya.units as Record<string,string>)[number];
    return key ? (miraya.types as Record<string,UnitPlan>)[key] ?? null : null;
  }
  if (slug !== "targa-island") return null;
  const apartment = (apartments.units as Record<string, number>)[number];
  const duplex = (duplexes.units as Record<string, number>)[number];
  const type = apartment ?? duplex;
  if (!type) return null;
  const kind = apartment ? "apartment" as const : "duplex" as const;
  return { kind, type, templateKey: `${kind}-${type}` };
}
