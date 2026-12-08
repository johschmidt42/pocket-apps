import type { Group } from "./schema.ts";

/** The groups and the empty facts of a new data file: `[title, labels of the facts]`. */
const PRESETS: readonly (readonly [string, readonly string[]])[] = [
  ["Steuer", ["Umsatzsteuer-ID", "Steuernummer"]],
  ["Finanzamt", ["Name", "IBAN", "BIC"]],
  ["Geschäftskonto", ["Bank", "IBAN", "BIC"]],
  ["Kreditkarte", ["Bank", "IBAN"]],
  ["Steuerberater", ["Kanzlei", "Adresse", "Telefon", "E-Mail"]],
  ["Adresse", ["Wohnadresse"]],
  ["Auftritt im Netz", ["Website", "GitHub", "LinkedIn"]],
];

/**
 * The groups of a new data file. All values are empty: the user fills in what they need and
 * removes the rest. The IDs are fixed (`preset-<group>-<fact>`), so that two calls give equal data.
 */
export function presetGroups(): Group[] {
  return PRESETS.map(([title, labels], groupIndex) => ({
    id: `preset-${String(groupIndex + 1)}`,
    title,
    validFrom: null,
    earlier: [],
    facts: labels.map((label, factIndex) => ({
      id: `preset-${String(groupIndex + 1)}-${String(factIndex + 1)}`,
      label,
      value: "",
      validFrom: null,
      note: "",
      documents: [],
      earlier: [],
    })),
  }));
}
