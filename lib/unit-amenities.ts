// Confirmed by the project owner. Pool footprints await a marked plan.
const targaPrivatePools = new Set(["DUP-F-05", "DUP-F-06", "DUP-F-07"]);
export function hasPlannedPrivatePool(project:string, unit:string) {
 const normalized=unit.trim().toUpperCase().replace(/^DUP-F-0?(\d+)$/,(_,number)=>`DUP-F-${String(number).padStart(2,"0")}`);
 return project==="targa-island" && targaPrivatePools.has(normalized);
}
