import { describe, expect, it } from "vitest";
import {
  fileBaseName,
  fileNameFor,
  newReceiptFile,
  slugWords,
  takenNames,
  uniqueName,
  vendorSlug,
} from "./file-names.ts";
import { BOOK, MONITOR, OLD_BOOK } from "./test-data.ts";

describe("file names", () => {
  it("writes words without umlauts, accents and signs", () => {
    expect(slugWords("Bücher, Größe & Café!")).toEqual(["buecher", "groesse", "cafe"]);
    expect(slugWords("  ")).toEqual([]);
  });

  it("shortens the vendor: name in brackets, no legal form, at most two words", () => {
    expect(vendorSlug("Sczygiel & Pfrang KG (Edeka)")).toBe("edeka");
    expect(vendorSlug("Amazon EU S.à r.l.")).toBe("amazon-eu");
    expect(vendorSlug("Thalia Bücher GmbH")).toBe("thalia-buecher");
    expect(vendorSlug("Sehr Lange Firmenbezeichnung Und Mehr")).toBe("sehr-lange");
    expect(vendorSlug("Donaudampfschifffahrtsgesellschaft")).toBe("donaudampfschifffahr");
    expect(vendorSlug("")).toBe("");
  });

  it("puts the day, the vendor and the title together", () => {
    expect(fileBaseName({ date: "2026-12-09", vendor: "Edeka", title: "Wocheneinkauf" })).toBe(
      "2026-12-09-edeka-wocheneinkauf",
    );
    expect(fileBaseName({ date: "2026-12-09", vendor: "", title: "Kabel" })).toBe(
      "2026-12-09-kabel",
    );
    const long = "Ein sehr langer Titel mit vielen vielen Wörtern darin";
    expect(fileBaseName({ date: "2026-12-09", vendor: "", title: long })).toBe(
      "2026-12-09-ein-sehr-langer-titel-mit-vielen-vielen",
    );
  });

  it("adds a number to a name that another receipt has", () => {
    const taken = new Set(["a.pdf", "a-2.pdf"]);
    expect(uniqueName("a", "pdf", taken)).toBe("a-3.pdf");
    expect(uniqueName("b", "pdf", taken)).toBe("b.pdf");
    expect([...takenNames([BOOK, MONITOR, OLD_BOOK], "r1")]).toEqual(["beleg-r3.jpg"]);
  });

  it("names a picked file and a saved file", () => {
    const receipt = { date: "2026-03-15", vendor: "Thalia", title: "Fachbuch TypeScript" };
    expect(newReceiptFile(receipt, { name: "Scan.PNG", type: "image/png" }, new Set())).toEqual({
      name: "2026-03-15-thalia-fachbuch-typescript.png",
      originalName: "Scan.PNG",
      type: "image/png",
    });
    expect(fileNameFor(receipt, { name: "beleg-r1.pdf", type: "" }, new Set())).toBe(
      "2026-03-15-thalia-fachbuch-typescript.pdf",
    );
  });
});
