type Heights = Record<string, [number, number]>;

export function stackLayers(floors: Heights, selected: string): string[] {
  if (!floors[selected]) return [];
  if (selected === "VILLAS") return [selected];
  return Object.keys(floors)
    .filter(name => name !== "VILLAS" && floors[name][0] <= floors[selected][0])
    .sort((a, b) => floors[a][0] - floors[b][0]);
}

// Preserve authored elevations across the stack; villas have their own site datum.
export function floorBase(floors: Heights, selected: string): number {
  if (selected === "VILLAS") return floors[selected]?.[0] ?? 0;
  const heights = Object.entries(floors).filter(([name]) => name !== "VILLAS").map(([, range]) => range[0]);
  return heights.length ? Math.min(...heights) : 0;
}

export function smoothStep(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
}
