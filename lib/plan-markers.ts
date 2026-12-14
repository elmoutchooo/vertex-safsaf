export type PlanPoint = { id: number; x: number; y: number };
/** Screen-space labels only. Leader lines always retain the original plan position. */
export function arrangePlanMarkers(points: PlanPoint[], width: number, height: number, spacing = 28) {
  const placed: PlanPoint[] = [];
  return points.map(point => {
    let best = { ...point };
    let found = false;
    for (let radius = 0; radius <= spacing * 6 && !found; radius += spacing) {
      const count = radius ? Math.ceil(2 * Math.PI * radius / spacing) : 1;
      for (let step = 0; step < count; step++) {
        const angle = step * 2 * Math.PI / count;
        const x = point.x + Math.cos(angle) * radius;
        const y = point.y + Math.sin(angle) * radius;
        if (x < spacing / 2 || y < spacing / 2 || x > width - spacing / 2 || y > height - spacing / 2) continue;
        if (placed.every(other => Math.hypot(other.x - x, other.y - y) >= spacing - 1)) {
          best = { ...point, x, y }; found = true; break;
        }
      }
    }
    placed.push(best);
    return { ...best, anchorX: point.x, anchorY: point.y };
  });
}
