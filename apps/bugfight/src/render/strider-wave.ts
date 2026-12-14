/** The ring of the wave: the angle of the middle of its gap, the whole angle of the gap, and its radius. */
export type WaveRing = { middle: number; gap: number; radius: number };
/** A point of a stripe of the wave: its angle on the ring, and half the width of the stripe there. */
export type WavePoint = { angle: number; half: number };

/** The points of a half circle at each end, and the angle between two points of the rest. */
const CAP_POINTS = 8;
const STEP = (2 * Math.PI) / 88;

/**
 * The points of one stripe of the wave, from one end of its gap round to the other one. Both ends are half circles (the
 * user, 2026-12-14: cut ends look silly). `widest`: half the width of the widest stripe of the wave at an angle, and
 * `part`: the part of it that this stripe has. All stripes have the same middle of their half circle: the light one lies
 * in the round end of the dark one. Empty while the ring is too small for its two ends.
 */
export function waveStripe(
  { middle, gap, radius }: WaveRing,
  widest: (angle: number) => number,
  part: number,
): WavePoint[] {
  const from = middle + gap / 2;
  const to = middle - gap / 2 + 2 * Math.PI;
  const first = from + widest(from) / radius;
  const last = to - widest(to) / radius;
  if (last <= first) return [];
  /** The half circle at the middle `at`: from its tip to its full width. `side`: -1 in front of the middle, 1 behind it. */
  const cap = (at: number, side: 1 | -1): WavePoint[] => {
    const half = widest(at) * part;
    return Array.from({ length: CAP_POINTS + 1 }, (_, index) => {
      const turn = (index / CAP_POINTS) * (Math.PI / 2);
      return {
        angle: at + (side * Math.cos(turn) * half) / radius,
        half: Math.sin(turn) * half,
      };
    });
  };
  const steps = Math.ceil((last - first) / STEP);
  const between = Array.from({ length: steps - 1 }, (_, index) => {
    const angle = first + ((index + 1) / steps) * (last - first);
    return { angle, half: widest(angle) * part };
  });
  return [...cap(first, -1), ...between, ...cap(last, 1).reverse()];
}
