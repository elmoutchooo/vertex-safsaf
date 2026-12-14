# Plan-derived apartment panoramas

These assets are rendered from one Blender scene per plan type, using Cycles and a true equirectangular camera. They are proposed furnishing visualizations, not photographs or an as-built survey. Unspecified dimensions and the 2.70 m ceiling height are assumptions. Outdoor surroundings remain neutral.

`type-1.json` and `type-2.json` retain the base scene exported from `lib/apartment-interior.ts`, including subsequent placement corrections for the Type 1 kitchen stools and bathroom fittings, plus the Type 2 alcove slab and duplicate wall correction. `render.py` adds materials, furnishing details, lighting and room camera positions. The script also saves editable Blender scenes.

Reproduce with Blender 4.2:

```
blender --background --factory-startup --python scripts/interior-render/render.py -- 1
blender --background --factory-startup --python scripts/interior-render/render.py -- 2
```

An optional second argument limits rendering to one room slug. `DRAFT=1` produces quick review images. Final outputs are 4096 × 2048 panoramas and separate perspective cover images. Panorama cameras remain level; the viewer's initial pitch provides the downward view.

The public tour resolver upgrades only known built-in assets. Custom uploads, other projects and plan-to-unit associations are preserved.

For the existing render-v1 assets, `python scripts/interior-render/encode-web.py` creates lossless WebP delivery assets. The script checks every decoded pixel against the PNG source and updates the exact-URL transport mapping. Source PNGs remain available for fallback.

The render-v2 layer in `luxury.py` adds shared procedural walnut, travertine, textiles and bronze, remodelled furnishings and indirect lighting. Final Cycles renders use 24 samples with adaptive sampling and denoising. These are illustrative CGI proposals, not photos or exact as-built representations. Source plan geometry stays unchanged. `RENDER_THREADS` limits CPU usage. Candidate render-v2 output is not included in the delivery encoder or live tour resolver.

## Luxury candidate status
The luxury model layer is a work-in-progress CGI proposal. It does not match the approved photorealistic reference quality. Candidate review renders are isolated under `review-only/` and are not connected to live tours. The live render-v1 images and unit associations remain unchanged. Do not publish these candidates as a completed photorealistic tour.
