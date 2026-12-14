declare const FixedLengthStream: { new(size: number): { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } };

export const MAX_MEDIA_BYTES = 95 * 1024 * 1024;

type UploadBucket = { put(key: string, body: ReadableStream, options: unknown): Promise<unknown>; delete(key: string): Promise<unknown> };

// R2 requires a known-length stream. Count bytes before they reach that stream,
// so a forged header cannot bypass the limit or commit a truncated object.
export async function storeMediaUpload(bucket: UploadBucket, key: string, body: ReadableStream<Uint8Array>, size: number, options: unknown) {
  if (!Number.isSafeInteger(size) || size <= 0) throw Response.json({ error: "Invalid file size" }, { status: 400 });
  if (size > MAX_MEDIA_BYTES) throw Response.json({ error: "File too large (95MB maximum)." }, { status: 413 });
  let received = 0;
  let validationError: Response | undefined;
  const fixed = new FixedLengthStream(size);
  const abort = new AbortController();
  const counted = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > MAX_MEDIA_BYTES || received > size) {
        validationError = Response.json({ error: received > MAX_MEDIA_BYTES ? "File too large (95MB maximum)." : "File size does not match the upload." }, { status: received > MAX_MEDIA_BYTES ? 413 : 400 });
        throw validationError;
      }
      controller.enqueue(chunk);
    },
    flush() {
      if (received !== size) {
        validationError = Response.json({ error: "Incomplete upload. Please retry." }, { status: 400 });
        throw validationError;
      }
    },
  });
  const transfer = body.pipeThrough(counted).pipeTo(fixed.writable, { signal: abort.signal });
  const save = Promise.resolve().then(() => bucket.put(key, fixed.readable, options)).catch(error => { abort.abort(error); throw error; });
  const results = await Promise.allSettled([transfer, save]);
  const failure = results.find(result => result.status === "rejected");
  if (failure?.status === "rejected") {
    await bucket.delete(key).catch(() => { console.error("Failed to clean up rejected media upload", key); });
    throw validationError || failure.reason;
  }
  return received;
}
