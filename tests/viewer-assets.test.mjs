import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import { loadCompressedModel } from "../lib/load-model.ts";

const variants = JSON.parse(await readFile(new URL("../lib/media-variants.json", import.meta.url), "utf8"));
const fastPanoramas = JSON.parse(await readFile(new URL("../lib/panorama-delivery.json", import.meta.url), "utf8"));
const source = await readFile(new URL("../lib/viewer-assets.ts", import.meta.url), "utf8");
const moduleSource = stripTypeScriptTypes(source.replace('import variants from "./media-variants.json";', `const variants = ${JSON.stringify(variants)};`).replace('import fastPanoramas from "./panorama-delivery.json";', `const fastPanoramas = ${JSON.stringify(fastPanoramas)};`));
const { modelAsset, panoramaAssets, panoramaCandidates, panoramaThumbnail } = await import(`data:text/javascript;base64,${Buffer.from(moduleSource).toString("base64")}`);

test("mapped units retain the original model hierarchy and new uploads never reuse stale variants", () => {
  for (const [url, variant] of Object.entries(variants.models)) {
    assert.equal(modelAsset(url, true).url, variant.compressed);
    assert.equal(modelAsset(url, true).optimized, Boolean(variant.registered && variant.optimized));
    assert.equal(modelAsset(url, false).url, variant.optimized || variant.compressed);
    const newUpload = url + "?revision=replacement";
    assert.deepEqual(modelAsset(newUpload, false), { url: newUpload, optimized: false });
  }
  assert.deepEqual(panoramaAssets("/new-panorama.png"), { preview: "/new-panorama.png", full: "/new-panorama.png" });
});

test("all compressed models decode byte-for-byte through the browser loading path", async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const variant of Object.values(variants.models)) {
      for (const path of [variant.compressed, variant.optimized].filter(Boolean)) {
        const compressed = await readFile(new URL(`../public${path}`, import.meta.url));
        const original = gunzipSync(compressed);
        assert.equal(original.toString("ascii", 0, 4), "glTF");
        assert.equal(original.readUInt32LE(8), original.length);
        assert.ok(compressed.length < original.length, "compressed variants must save bytes");
        globalThis.fetch = async () => new Response(compressed, { headers: { "content-length": String(compressed.length) } });
        const progress = [];
        const decoded = await loadCompressedModel(path, new AbortController().signal, (value) => progress.push(value));
        assert.deepEqual(Buffer.from(decoded), original);
        assert.equal(progress.at(-1), 85);
        // Hosts may already decode Content-Encoding before handing bytes to fetch.
        globalThis.fetch = async () => new Response(original);
        assert.deepEqual(Buffer.from(await loadCompressedModel(path, new AbortController().signal, () => {})), original);
      }
    }
  } finally { globalThis.fetch = originalFetch; }
});

test("failed downloads reject so the viewer can fall back to the source model", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("missing", { status: 404 });
    await assert.rejects(loadCompressedModel("/missing.gz", new AbortController().signal, () => {}), /download failed/);
  } finally { globalThis.fetch = originalFetch; }
});

test("panorama candidates keep originals and skip duplicate failed sources", () => {
  const [original,assets]=Object.entries(variants.panoramas)[0];
  assert.deepEqual(panoramaCandidates(original),[...new Set([assets.preview,assets.full,original])]);
  assert.deepEqual(panoramaCandidates(original,false),[...new Set([assets.full,original,assets.preview])]);
  assert.deepEqual(panoramaCandidates('/uploads/new.webp'),['/uploads/new.webp']);
  assert.equal(panoramaThumbnail('/panoramas/targa-type-1-lux-v3/salon.webp'),'/panoramas/targa-type-1-lux-v3/salon-cover.webp');
});

test("every bundled panorama variant is a nonempty image", async () => {
  for (const assets of Object.values(variants.panoramas)) for (const path of Object.values(assets)) {
    if(path.startsWith('/api/'))continue;
    const image=await readFile(new URL(`../public${path}`,import.meta.url));
    assert.ok(image.length>1000,`Empty panorama variant: ${path}`);
    assert.equal(image.toString('ascii',0,4),'RIFF');
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.equal(image.readUInt32LE(4)+8,image.length,`Truncated panorama: ${path}`);
  }
});

test("room tiles use small thumbnails and every progressive panorama asset exists", async () => {
 for (const [original, assets] of Object.entries(fastPanoramas)) {
  if (!original.startsWith("/panoramas/targa-type-1-lux-v3/")) assert.equal(panoramaThumbnail(original), assets.thumbnail);
  assert.deepEqual(panoramaCandidates(original), [...new Set([assets.preview, assets.full, original])]);
  for (const path of Object.values(assets)) {
   const bytes = await readFile(new URL(`../public${path}`, import.meta.url));
   assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
   assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  }
  const thumb = await readFile(new URL(`../public${assets.thumbnail}`, import.meta.url));
  assert.ok(thumb.length < 80000, `Thumbnail exceeds mobile budget: ${original}`);
 }
});

test("faster delivery retains previously repaired panorama content", () => {
 for (const [original, assets] of Object.entries(variants.panoramas)) {
  if (fastPanoramas[assets.full]) assert.deepEqual(panoramaAssets(original), fastPanoramas[assets.full]);
 }
});
