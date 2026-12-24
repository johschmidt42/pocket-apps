/** The chart colors in palette order. Full class names, so that Tailwind finds them. */
const COLORS = [
  { dot: "bg-chart-1", fill: "fill-chart-1" },
  { dot: "bg-chart-2", fill: "fill-chart-2" },
  { dot: "bg-chart-3", fill: "fill-chart-3" },
  { dot: "bg-chart-4", fill: "fill-chart-4" },
  { dot: "bg-chart-5", fill: "fill-chart-5" },
  { dot: "bg-chart-6", fill: "fill-chart-6" },
  { dot: "bg-chart-7", fill: "fill-chart-7" },
  { dot: "bg-chart-8", fill: "fill-chart-8" },
] as const;

const OTHER = { dot: "bg-chart-other", fill: "fill-chart-other" };

/** The color of the security at this place in the data (0 = first). */
export function securityColor(index: number): { dot: string; fill: string } {
  return COLORS[index] ?? OTHER;
}
