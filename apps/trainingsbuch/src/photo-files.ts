import type { AiImage } from "@pocket-apps/core/ai";
import type { Result } from "./schema.ts";

const EXTENSIONS: Record<AiImage["mediaType"], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

/** The name of the extra file with the photo of a chat message, for example "chat-1a2b.jpg". */
export function photoFileName(turnId: string, image: AiImage): string {
  return `chat-${turnId}.${EXTENSIONS[image.mediaType]}`;
}

/** The photo as a file: the same bytes that the AI got. */
export function photoBlob(image: AiImage): Blob {
  const bytes = Uint8Array.from(atob(image.base64), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: image.mediaType });
}

/** The names of the extra files with the photos of the chats of these results. */
export function photoFilesOf(results: readonly Result[]): string[] {
  return results.flatMap((result) =>
    (result.aiChat ?? []).flatMap((turn) => (turn.photo?.file ? [turn.photo.file] : [])),
  );
}
