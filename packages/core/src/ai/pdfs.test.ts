import { describe, expect, it } from "vitest";
import { MAX_PDF_BYTES, pdfForAi, pdfMessage } from "./pdfs.ts";

describe("PDF files for the AI", () => {
  it("reads a PDF file as base64", async () => {
    const file = new File(["%PDF"], "Rechnung.pdf", { type: "application/pdf" });
    expect(await pdfForAi(file)).toEqual({ kind: "ok", pdf: { base64: "JVBERg==" } });
  });

  it("refuses other files and too large PDF files", async () => {
    expect(await pdfForAi(new Blob(["x"], { type: "image/png" }))).toEqual({ kind: "wrong-type" });
    const big = new Blob([new Uint8Array(MAX_PDF_BYTES + 1)], { type: "application/pdf" });
    expect(await pdfForAi(big)).toEqual({ kind: "too-large" });
    expect(pdfMessage({ kind: "wrong-type" })).toBe("Die Datei ist kein PDF.");
    expect(pdfMessage({ kind: "too-large" })).toBe(
      "Das PDF ist größer als 10 MB. Bitte wähle eine kleinere Datei.",
    );
  });
});
