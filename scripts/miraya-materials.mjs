// Linear RGB from Residence_248_V12_ARCHVIZ.py. Blender's procedural
// ColorRamp / translucent shader graphs were not baked by its GLB exporter,
// leaving these materials with glTF's default white baseColorFactor.
// Constant PBR fallbacks preserve the authored palette without texture loads.
export const mirayaMaterialColors = {
  Rose_terracotta: [.43, .235, .18],
  Dark_brown_screens: [.095, .048, .026],
  Brushed_bronze_bands: [.23, .095, .038],
  Ivory_pool_paving: [.645, .595, .505], // mean of the source's two tile colors
  Lawn: [.0725, .1325, .033], // mean of the source's grass ColorRamp
  Palm_leaves: [.16, .29, .055],
  Palm_trunk: [.24, .17, .08],
  Shrub_deep: [.045, .115, .028],
  Shrub_light: [.18, .26, .058],
  Shrub_olive: [.10, .19, .035],
};
export function restoreMirayaMaterials(root) {
  const seen = new Set();
  root.traverse(object => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || seen.has(material)) continue;
      seen.add(material);
      const name = material.name.replace(/^Residence_248_V12_ARCHVIZ_/, '');
      const color = mirayaMaterialColors[name];
      if (color && material.color) material.color.setRGB(...color);
    }
  });
}
