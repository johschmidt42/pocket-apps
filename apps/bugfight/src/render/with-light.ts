/**
 * A color of `#rrggbb` with `light` times its brightness. No `context.filter`: the browser makes a layer of the whole
 * canvas for each piece then, and the game stood still for 2 to 5 seconds at the start of two boss fights (2026-12-13).
 */
export function withLight(color: string, light: number): string {
  const channel = (from: number) =>
    String(Math.min(Math.round(parseInt(color.slice(from, from + 2), 16) * light), 255));
  return `rgb(${channel(1)}, ${channel(3)}, ${channel(5)})`;
}
