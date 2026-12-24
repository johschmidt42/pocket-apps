/** The chart colors in palette order. Full class names, so that Tailwind finds them. */
const COLORS = [
  { badge: "bg-chart-1/15 text-chart-1", stroke: "var(--chart-1)" },
  { badge: "bg-chart-2/15 text-chart-2", stroke: "var(--chart-2)" },
  { badge: "bg-chart-3/15 text-chart-3", stroke: "var(--chart-3)" },
  { badge: "bg-chart-4/15 text-chart-4", stroke: "var(--chart-4)" },
  { badge: "bg-chart-5/15 text-chart-5", stroke: "var(--chart-5)" },
  { badge: "bg-chart-6/15 text-chart-6", stroke: "var(--chart-6)" },
  { badge: "bg-chart-7/15 text-chart-7", stroke: "var(--chart-7)" },
  { badge: "bg-chart-8/15 text-chart-8", stroke: "var(--chart-8)" },
] as const;

const OTHER = { badge: "bg-muted text-muted-foreground", stroke: "var(--chart-other)" };

/** The color of the account at this place in the data (0 = first). */
export function accountColor(index: number): { badge: string; stroke: string } {
  return COLORS[index] ?? OTHER;
}
