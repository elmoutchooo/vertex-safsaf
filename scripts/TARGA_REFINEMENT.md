# Targa surface refinement

`refine-targa-surfaces.mjs` reads the immutable premium V40 source and produces an intermediate in `.sites-runtime/refinement`. It rounds verified cuboids with a bevel up to 25 mm (1195 solids), preserving their bounds and all unit HIT geometry. Eight deterministic hemisphere rays per vertex bake short-range occlusion against a BVH of axis-aligned opaque authored cuboids. This is approximate contact shading, not a global-illumination lightmap. Colour attenuation is capped at 30%; glass, leaves and lights are excluded.

Rebuild:

```sh
node scripts/refine-targa-surfaces.mjs
node scripts/optimize-targa-glb.mjs .sites-runtime/refinement/targa-refined-source.glb .sites-runtime/refinement/targa-refined.glb
node scripts/prepare-targa-floors.mjs .sites-runtime/refinement/targa-refined-source.glb.gz public/models/targa-refined-floors-v41.glb.gz
```

Gzip the optimized intermediate to `public/models/targa-refined-v41.glb.gz`. Preserve material names and vertex colour attributes. Both authored Targa upload references use this registered display asset; the unit/floor associations remain in the original floor map. AI-generated stone and wood albedo textures use world-space projection and mipmaps without changing the authored palette or baking lighting into the colour image. Their source and prompts are recorded in `public/materials/targa/provenance.json`.
