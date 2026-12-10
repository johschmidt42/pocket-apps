// Base64 text of a file, for an image or a PDF in a request to the AI.

/** The number of bytes for each call of `String.fromCharCode()`. */
const CHUNK_BYTES = 0x8000;

/** The bytes of a file as base64 text, without the "data:" prefix. */
export async function fileToBase64(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";
  // In parts: a very long argument list for String.fromCharCode() can fail.
  for (let start = 0; start < bytes.length; start += CHUNK_BYTES) {
    text += String.fromCharCode(...bytes.subarray(start, start + CHUNK_BYTES));
  }
  return btoa(text);
}
