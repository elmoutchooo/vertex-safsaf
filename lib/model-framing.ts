/** Perspective fit includes corner depth, unlike diagonal-only approximations. */
export function framingDistance(size: number[], direction: number[], aspect: number, fov: number, fillX = .88, fillY = .65) {
  const norm = Math.hypot(...direction);
  const [dx,dy,dz] = direction.map(v => v / norm);
  const horizontal = Math.hypot(dx,dz);
  const right = [dz/horizontal,0,-dx/horizontal];
  const up = [-dy*dx/horizontal,horizontal,-dy*dz/horizontal];
  const tangent = Math.tan(fov / 2);
  let distance = 0;
  for (const x of [-size[0]/2,size[0]/2]) for (const y of [-size[1]/2,size[1]/2]) for (const z of [-size[2]/2,size[2]/2]) {
    const depth = x*dx+y*dy+z*dz;
    distance = Math.max(distance, depth + Math.abs(x*right[0]+z*right[2])/(tangent*aspect*fillX), depth + Math.abs(x*up[0]+y*up[1]+z*up[2])/(tangent*fillY));
  }
  return distance;
}

/** Orient the long side into portrait screens and across landscape screens. */
export function architecturalHeading(aspect: number): [number, number, number] {
  const portrait = Math.max(0, Math.min(1, (1.25 - aspect) / .55));
  return [.20 + .80 * portrait, .65 + .65 * portrait, 1 - .80 * portrait];
}
