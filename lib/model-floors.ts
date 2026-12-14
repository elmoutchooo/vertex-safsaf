import targa from "./targa-floor-map.json";
import miraya from "./miraya-floor-map.json";

export type UnitFloor = { parts: number[][]; polygons?: number[][][]; anchor: [number, number, number] };
export type FloorMap = {
  source: string;
  asset: string;
  assets?: Record<string, string>;
  floors: Record<string, [number, number]>;
  units: Record<string, Record<string, UnitFloor>>;
};
export function modelFloors(url: string): FloorMap | null {
  return url === targa.source ? targa as unknown as FloorMap : url === miraya.source ? miraya as unknown as FloorMap : null;
}
export function unitOnFloor(map: FloorMap | null, unitNumber: string, floor: string) {
  return map?.units[unitNumber.trim().toUpperCase()]?.[floor];
}
