// PDF files for a request to the AI, for example an invoice from an online shop.

import { fileToBase64 } from "./base64.ts";

/** A PDF file as base64 text, without the "data:" prefix. The name stays on the device. */
export type AiPdf = { base64: string };

/**
 * The largest PDF file for the AI: 10 MiB. Claude accepts up to 32 MB in one request, and base64
 * makes the file 4/3 as large. Thus a PDF of 10 MiB leaves space for photos in the same request.
 * An invoice has a few hundred KB.
 */
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export type PdfCheck = { kind: "ok"; pdf: AiPdf } | { kind: "wrong-type" } | { kind: "too-large" };

/** Reads a picked file (for example from `FileButton`) as a PDF for the AI. */
export async function pdfForAi(file: Blob): Promise<PdfCheck> {
  if (file.type !== "application/pdf") return { kind: "wrong-type" };
  if (file.size > MAX_PDF_BYTES) return { kind: "too-large" };
  return { kind: "ok", pdf: { base64: await fileToBase64(file) } };
}

/** The problem with a PDF file as a German sentence. */
export function pdfMessage(check: Exclude<PdfCheck, { kind: "ok" }>): string {
  switch (check.kind) {
    case "wrong-type":
      return "Die Datei ist kein PDF.";
    case "too-large":
      return "Das PDF ist größer als 10 MB. Bitte wähle eine kleinere Datei.";
  }
}
