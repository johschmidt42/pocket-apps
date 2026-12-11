import { describe, expect, it } from "vitest";
import { firstReceiptFile, isReceiptFile, pastedFile } from "./file-drop.ts";

describe("file drop", () => {
  it("takes only photos and PDF files", () => {
    expect(isReceiptFile({ type: "application/pdf" })).toBe(true);
    expect(isReceiptFile({ type: "image/png" })).toBe(true);
    expect(isReceiptFile({ type: "application/msword" })).toBe(false);
  });

  it("finds the first photo or PDF file of a list", () => {
    const word = new File(["x"], "brief.docx", { type: "application/msword" });
    const scan = new File(["x"], "scan.png", { type: "image/png" });
    expect(firstReceiptFile([word, scan])).toBe(scan);
    expect(firstReceiptFile([word])).toBeNull();
    expect(firstReceiptFile(null)).toBeNull();
  });

  it("takes a pasted file only from a clipboard without a text", () => {
    const shot = new File(["x"], "image.png", { type: "image/png" });
    expect(pastedFile({ types: ["Files"], files: [shot] as unknown as FileList })).toBe(shot);
    expect(
      pastedFile({ types: ["text/plain", "Files"], files: [shot] as unknown as FileList }),
    ).toBeNull();
    expect(pastedFile(null)).toBeNull();
  });
});
