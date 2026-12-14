/** Authoring block IDs, never inferred from screen proximity or apartment area. */
export function residenceBlock(unitNumber: string) {
  return unitNumber.match(/^([ABC]\d+)-/)?.[1] ?? null;
}
