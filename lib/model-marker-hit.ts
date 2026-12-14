type Marker = { id: number; x: number; y: number; visible: boolean };

/** Resolve overlapping 44px touch targets to the nearest visible unit anchor. */
export function nearestMarker(markers: Marker[], x: number, y: number): number | null {
  let nearest: number | null = null;
  let distance = Infinity;
  for (const marker of markers) {
    if (!marker.visible || Math.abs(marker.x - x) > 22 || Math.abs(marker.y - y) > 22) continue;
    const squared = (marker.x - x) ** 2 + (marker.y - y) ** 2;
    if (squared < distance) { distance = squared; nearest = marker.id; }
  }
  return nearest;
}
