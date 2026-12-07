/**
 * A random ID of 16 hex digits, for example "3f9a0c4b7e21d8a5", for an item in a data file.
 * Unlike `crypto.randomUUID()`, it works also without a secure context.
 */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
