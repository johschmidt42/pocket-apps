import { describe, expect, it } from "vitest";
import { fileExtension, mediaType } from "./file-types.ts";

describe("file types", () => {
  it("gives the extension by the type, else by the name, else bin", () => {
    expect(fileExtension({ name: "x", type: "application/pdf" })).toBe("pdf");
    expect(fileExtension({ name: "Foto.HEIF", type: "" })).toBe("heif");
    expect(fileExtension({ name: "Datei", type: "" })).toBe("bin");
  });

  it("gives the type, else the type of the extension, else nothing", () => {
    expect(mediaType({ name: "beleg-1.bin", type: "image/png" })).toBe("image/png");
    expect(mediaType({ name: "beleg-1.webp", type: "" })).toBe("image/webp");
    expect(mediaType({ name: "beleg-1.bin", type: "" })).toBe("");
    expect(mediaType({ name: "beleg", type: "" })).toBe("");
  });
});
