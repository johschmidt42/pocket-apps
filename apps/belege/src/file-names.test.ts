import { describe, expect, it } from "vitest";
import { fileBaseName, takenNames, vendorSlug } from "./file-names.ts";
import { BOOK, MONITOR, OLD_BOOK } from "./test-data.ts";

describe("file names", () => {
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

  it("gives the names of the files of the other receipts", () => {
    expect([...takenNames([BOOK, MONITOR, OLD_BOOK], "r1")]).toEqual(["beleg-r3.jpg"]);
  });
});
