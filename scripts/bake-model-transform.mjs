// Baking a reflection removes the negative object scale that tells the renderer
// to flip front faces. Preserve that correction in the triangle winding itself.
export function bakeModelTransform(geometry, matrix) {
  if (geometry.index) throw new Error('Expected non-indexed geometry');
  geometry.applyMatrix4(matrix);
  if (matrix.determinant() < 0) {
    for (const attribute of Object.values(geometry.attributes)) {
      for (let triangle = 0; triangle < attribute.count; triangle += 3) {
        for (let component = 0; component < attribute.itemSize; component++) {
          const a = (triangle + 1) * attribute.itemSize + component;
          const b = (triangle + 2) * attribute.itemSize + component;
          const value = attribute.array[a];
          attribute.array[a] = attribute.array[b];
          attribute.array[b] = value;
        }
      }
      attribute.needsUpdate = true;
    }
  }
  return geometry;
}
