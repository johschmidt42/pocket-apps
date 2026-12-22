// The picked file of a receipt: its message to the AI and its size on the screen.

import { imageForAi, imageMessage, pdfForAi, pdfMessage, type AiMessage } from "../ai/index.ts";

/** The size of a file for the screen: "240 KB" or "3,4 MB". */
export function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** The message to the AI with the file and `text`, or the problem with the file as a German sentence. */
export async function receiptFileMessage(file: File, text: string): Promise<AiMessage | string> {
  if (file.type === "application/pdf") {
    const check = await pdfForAi(file);
    if (check.kind !== "ok") return pdfMessage(check);
    return { role: "user", text, pdfs: [check.pdf] };
  }
  if (file.type.startsWith("image/")) {
    const check = await imageForAi(file);
    if (check.kind !== "ok") return imageMessage(check);
    return { role: "user", text, images: [check.image] };
  }
  return "Die KI liest nur Fotos und PDF-Dateien.";
}
