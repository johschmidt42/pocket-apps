import { describe, expect, it, vi } from "vitest";
import { MAX_PDF_BYTES } from "../ai/index.ts";
import { fileSize, receiptFileMessage } from "./file-message.ts";

describe("receiptFileMessage", () => {
  it("puts a PDF file or a photo into the message", async () => {
    const pdf = new File(["%PDF"], "bon.pdf", { type: "application/pdf" });
    expect(await receiptFileMessage(pdf, "Lies das.")).toMatchObject({
      role: "user",
      text: "Lies das.",
      pdfs: [expect.anything()],
    });
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve({ width: 10, height: 10, close: () => undefined })),
    );
    const photo = new File(["png"], "bon.png", { type: "image/png" });
    expect(await receiptFileMessage(photo, "Lies das.")).toMatchObject({
      text: "Lies das.",
      images: [expect.anything()],
    });
  });

  it("gives a German sentence for a file that the AI cannot read", async () => {
    const large = new File(["x"], "bon.pdf", { type: "application/pdf" });
    Object.defineProperty(large, "size", { value: MAX_PDF_BYTES + 1 });
    expect(await receiptFileMessage(large, "")).toEqual(expect.any(String));
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.reject(new Error("broken"))),
    );
    const broken = new File(["x"], "bon.heic", { type: "image/heic" });
    expect(await receiptFileMessage(broken, "")).toEqual(expect.any(String));
    const word = new File(["x"], "bon.docx", { type: "application/msword" });
    expect(await receiptFileMessage(word, "")).toBe("Die KI liest nur Fotos und PDF-Dateien.");
  });
});

describe("fileSize", () => {
  it("writes KB or MB", () => {
    expect(fileSize(10)).toBe("1 KB");
    expect(fileSize(240 * 1024)).toBe("240 KB");
    expect(fileSize(3.4 * 1024 * 1024)).toBe("3,4 MB");
  });
});
