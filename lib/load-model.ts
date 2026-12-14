export async function loadCompressedModel(url: string, signal: AbortSignal, onProgress: (value: number) => void) {
  const response = await fetch(url, { signal, cache: "force-cache" });
  if (!response.ok || !response.body) throw new Error("Model download failed");
  const size = Number(response.headers.get("content-length")) || 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    if (size) onProgress(Math.min(80, Math.round(loaded / size * 80)));
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  onProgress(85);
  // Some hosts transparently decompress .gz assets; accept either encoding.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer;
  const body = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(body).arrayBuffer();
}
