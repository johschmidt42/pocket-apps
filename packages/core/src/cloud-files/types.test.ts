import { describe, expect, it } from "vitest";
import { cloudFileName } from "./types.ts";

describe("cloudFileName", () => {
  it("replaces the signs that a cloud or Windows forbids in a name", () => {
    expect(cloudFileName('Rechnung 3/2026: "Mai" <neu>?*|\\x.pdf')).toBe(
      "Rechnung 3_2026_ _Mai_ _neu_____x.pdf",
    );
    expect(cloudFileName("Notiz. . ")).toBe("Notiz");
    expect(cloudFileName("...")).toBe("Datei");
    expect(cloudFileName("Brief.pdf")).toBe("Brief.pdf");
  });
});
