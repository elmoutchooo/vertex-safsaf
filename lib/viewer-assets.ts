import variants from "./media-variants.json";
import fastPanoramas from "./panorama-delivery.json";

type ModelVariant = { compressed: string; optimized?: string; registered?: boolean };
const models: Record<string, ModelVariant> = variants.models;
const panoramas: Record<string, { preview: string; full: string; thumbnail?: string }> = { ...variants.panoramas, ...fastPanoramas };

// Match immutable upload URLs exactly: replacing a model in Admin must never
// accidentally select an older, similarly named cached version.
export function modelAsset(url: string, hasMappedUnits: boolean) {
  const variant = models[url];
  if (!variant) return { url, optimized: false };
  // Authored floor maps supersede paths saved against an older model revision.
  // These assets also contain GPU instances which must not be flattened.
  const optimized = (variant.registered || !hasMappedUnits) && Boolean(variant.optimized);
  return { url: optimized ? variant.optimized! : variant.compressed, optimized };
}

export function panoramaAssets(url: string) {
  return panoramas[url] || { preview: url, full: url };
}

// Try each source only once; a broken preview must not hide a working full image.
export function panoramaCandidates(url:string, previewFirst=true) {
  const assets=panoramaAssets(url);
  return [...new Set(previewFirst ? [assets.preview,assets.full,url] : [assets.full,url,assets.preview])].filter(Boolean);
}

export function panoramaThumbnail(url:string) {
  if(/^\/panoramas\/targa-type-1-lux-v3\//.test(url)) return url.replace(/\.(png|webp)$/, "-cover.webp");
  return panoramas[url]?.thumbnail || panoramaAssets(url).preview;
}
