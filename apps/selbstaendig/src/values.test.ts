import { describe, expect, it } from "vitest";
import {
  copyText,
  dayError,
  dayLimits,
  formatDay,
  formatIban,
  isLink,
  linkError,
  linkText,
  previewText,
  rangeText,
  shownValue,
  todayIso,
  toLink,
  valueKind,
} from "./values.ts";

describe("isLink", () => {
  it("accepts web addresses with http or https", () => {
    expect(isLink("https://www.finanzamt.bayern.de/Wuerzburg/")).toBe(true);
    expect(isLink("http://example.com")).toBe(true);
    expect(isLink("HTTPS://example.com")).toBe(true);
  });

  it("rejects other texts", () => {
    expect(isLink("")).toBe(false);
    expect(isLink("www.example.com")).toBe(false);
    expect(isLink("javascript:alert(1)")).toBe(false);
    expect(isLink("mailto:a@example.com")).toBe(false);
    expect(isLink("https://example.com/a b")).toBe(false);
    expect(isLink("https://")).toBe(false);
  });
});

describe("toLink", () => {
  it("keeps a full web address", () => {
    expect(toLink(" https://example.dev/a ")).toBe("https://example.dev/a");
  });

  it("adds https:// to a text that looks like a web address", () => {
    expect(toLink("github.com/example")).toBe("https://github.com/example");
    expect(toLink("www.linkedin.com/in/example/")).toBe("https://www.linkedin.com/in/example/");
    expect(toLink("Example.DE")).toBe("https://Example.DE");
  });

  it("gives nothing for other texts", () => {
    expect(toLink("")).toBeNull();
    expect(toLink("Max.Mustermann")).toBeNull();
    expect(toLink("ich@example.com")).toBeNull();
    expect(toLink("example.com und mehr")).toBeNull();
    expect(toLink("javascript:alert(1)")).toBeNull();
  });
});

describe("valueKind", () => {
  it("finds an IBAN with or without spaces, in upper or lower case", () => {
    expect(valueKind("DE02120300000000202051")).toBe("iban");
    expect(valueKind(" de02 1203 0000 0000 2020 51 ")).toBe("iban");
    expect(valueKind("GB82WEST12345698765432")).toBe("iban");
  });

  it("does not read a text with wrong check digits as an IBAN", () => {
    expect(valueKind("DE03120300000000202051")).toBe("text");
    expect(valueKind("AB12CUSTOMERNUMBER99")).toBe("text");
  });

  it("finds a web address and an e-mail address", () => {
    expect(valueKind("https://github.com/example")).toBe("link");
    expect(valueKind("github.com/example")).toBe("link");
    expect(valueKind("kanzlei@example.com")).toBe("email");
  });

  it("reads all other values as text", () => {
    expect(valueKind("DE123456789")).toBe("text");
    expect(valueKind("257/123/45678")).toBe("text");
    expect(valueKind("Beispielstraße 12\n12345 Musterstadt")).toBe("text");
    expect(valueKind("")).toBe("text");
  });
});

describe("formatIban, shownValue and copyText", () => {
  it("shows an IBAN in groups of four", () => {
    expect(formatIban("de02120300000000202051")).toBe("DE02 1203 0000 0000 2020 51");
    expect(formatIban("")).toBe("");
    expect(shownValue("DE02 12030000 0000202051")).toBe("DE02 1203 0000 0000 2020 51");
  });

  it("copies an IBAN without spaces", () => {
    expect(copyText("de02 1203 0000 0000 2020 51")).toBe("DE02120300000000202051");
  });

  it("shows a web address without the scheme and the slash at the end", () => {
    expect(linkText("https://example.dev/")).toBe("example.dev");
    expect(linkText("HTTP://example.dev/a/b")).toBe("example.dev/a/b");
  });

  it("gives each value in one line for the closed group", () => {
    expect(previewText("https://github.com/name/")).toBe("github.com/name");
    expect(previewText("Neue Straße 7 \n 12345 Musterstadt")).toBe(
      "Neue Straße 7, 12345 Musterstadt",
    );
    expect(previewText("de02120300000000202051")).toBe("DE02 1203 0000 0000 2020 51");
    expect(previewText("  ")).toBe("");
  });

  it("shows and copies other values without spaces at the ends", () => {
    expect(shownValue("  257/123/45678 ")).toBe("257/123/45678");
    expect(copyText(" Musterbank ")).toBe("Musterbank");
  });
});

describe("dates", () => {
  it("shows an ISO day as a German date", () => {
    expect(formatDay("2024-01-23")).toBe("23.01.2024");
  });

  it("gives today as an ISO day of the device", () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("names the time of an earlier value", () => {
    expect(rangeText("2024-02-01", "2026-09-01")).toBe("01.02.2024 bis 01.09.2026");
    expect(rangeText(null, "2026-09-01")).toBe("bis 01.09.2026");
    expect(rangeText("2024-02-01", null)).toBe("ab 01.02.2024");
    expect(rangeText(null, null)).toBe("");
  });
});

describe("linkError", () => {
  it("accepts an empty field and a web address, also without https://", () => {
    expect(linkError("")).toBeNull();
    expect(linkError("  ")).toBeNull();
    expect(linkError("https://example.com/brief.pdf")).toBeNull();
    expect(linkError("example.com/brief")).toBeNull();
  });

  it("tells what to type for a text that is no web address", () => {
    expect(linkError("im Ordner Finanzamt")).toBe(
      "Gib eine Web-Adresse ein, zum Beispiel https://example.com, oder lass das Feld leer.",
    );
  });
});

describe("dayLimits", () => {
  // The first days, the newest first.
  const DAYS = ["2027-03-01", "2026-10-27", "2023-12-05"];

  it("gives the next older and the next newer day", () => {
    expect(dayLimits(DAYS, 0)).toEqual({ min: "2026-10-27", max: null });
    expect(dayLimits(DAYS, 1)).toEqual({ min: "2023-12-05", max: "2027-03-01" });
    expect(dayLimits(DAYS, 2)).toEqual({ min: null, max: "2026-10-27" });
  });

  it("skips a day that is not known", () => {
    const days = [null, null, "2024-01-01", null, "2020-01-01"];

    expect(dayLimits(days, 0)).toEqual({ min: "2024-01-01", max: null });
    expect(dayLimits(days, 3)).toEqual({ min: "2020-01-01", max: "2024-01-01" });
    expect(dayLimits(days, 1)).toEqual({ min: "2024-01-01", max: null });
    expect(dayLimits([null], 0)).toEqual({ min: null, max: null });
  });
});

describe("dayError", () => {
  it("accepts a day between the limits, and a day or a limit that is not known", () => {
    expect(dayError(null, "2024-01-01", "2025-01-01", "Stand")).toBeNull();
    expect(dayError("2024-06-01", "2024-01-01", "2025-01-01", "Stand")).toBeNull();
    expect(dayError("2024-01-01", "2024-01-01", "2024-01-01", "Wert")).toBeNull();
    expect(dayError("2030-01-01", null, null, "Wert")).toBeNull();
  });

  it("tells why a day is outside its limits", () => {
    expect(dayError("2023-12-31", "2024-01-01", null, "Stand")).toBe(
      "Der Stand davor gilt seit 01.01.2024. Wähle diesen Tag oder einen späteren.",
    );
    expect(dayError("2025-01-02", null, "2025-01-01", "Wert")).toBe(
      "Der nächste Wert gilt seit 01.01.2025. Wähle diesen Tag oder einen früheren.",
    );
  });
});
