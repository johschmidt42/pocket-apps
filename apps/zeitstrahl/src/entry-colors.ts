import type { EntryColor } from "./schema.ts";

export type EntryColorStyle = {
  /** The German name for the color choice, for example "Blau". */
  label: string;
  /** The color for SVG attributes (`fill`, `stroke`). */
  svg: string;
  /** The tint and the border of a card. The border gets stronger while the card is active. */
  card: string;
  /** The border of the description bubble. */
  bubble: string;
  /** The dot of the color choice in the dialog. */
  swatch: string;
};

/**
 * The look of each entry color: the chart colors `--chart-1` to `--chart-8`. The class names are
 * complete, because Tailwind finds only complete class names.
 */
export const ENTRY_COLOR_STYLES: Record<EntryColor, EntryColorStyle> = {
  blue: {
    label: "Blau",
    svg: "var(--chart-1)",
    card: "border-chart-1/30 bg-chart-1/8 group-hover/card:border-chart-1/60",
    bubble: "border-chart-1/40",
    swatch: "bg-chart-1",
  },
  orange: {
    label: "Orange",
    svg: "var(--chart-2)",
    card: "border-chart-2/30 bg-chart-2/8 group-hover/card:border-chart-2/60",
    bubble: "border-chart-2/40",
    swatch: "bg-chart-2",
  },
  green: {
    label: "Grün",
    svg: "var(--chart-3)",
    card: "border-chart-3/30 bg-chart-3/8 group-hover/card:border-chart-3/60",
    bubble: "border-chart-3/40",
    swatch: "bg-chart-3",
  },
  yellow: {
    label: "Gelb",
    svg: "var(--chart-4)",
    card: "border-chart-4/30 bg-chart-4/8 group-hover/card:border-chart-4/60",
    bubble: "border-chart-4/40",
    swatch: "bg-chart-4",
  },
  pink: {
    label: "Rosa",
    svg: "var(--chart-5)",
    card: "border-chart-5/30 bg-chart-5/8 group-hover/card:border-chart-5/60",
    bubble: "border-chart-5/40",
    swatch: "bg-chart-5",
  },
  darkgreen: {
    label: "Dunkelgrün",
    svg: "var(--chart-6)",
    card: "border-chart-6/30 bg-chart-6/8 group-hover/card:border-chart-6/60",
    bubble: "border-chart-6/40",
    swatch: "bg-chart-6",
  },
  purple: {
    label: "Lila",
    svg: "var(--chart-7)",
    card: "border-chart-7/30 bg-chart-7/8 group-hover/card:border-chart-7/60",
    bubble: "border-chart-7/40",
    swatch: "bg-chart-7",
  },
  red: {
    label: "Rot",
    svg: "var(--chart-8)",
    card: "border-chart-8/30 bg-chart-8/8 group-hover/card:border-chart-8/60",
    bubble: "border-chart-8/40",
    swatch: "bg-chart-8",
  },
};
