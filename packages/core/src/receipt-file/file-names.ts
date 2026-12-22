// Readable names for the extra files, for example "2026-12-09-edeka.pdf".

/** The words of a text in lowercase, without umlauts and accents: "Bücher & Co." → ["buecher", "co"]. */
export function slugWords(text: string): string[] {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
}

/** `base.extension`, or `base-2.extension` and so on if another file has the name. */
export function uniqueName(base: string, extension: string, taken: ReadonlySet<string>): string {
  let name = `${base}.${extension}`;
  for (let number = 2; taken.has(name); number++) name = `${base}-${String(number)}.${extension}`;
  return name;
}
