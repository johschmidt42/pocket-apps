import { easeOut, onBow, phase, type Point } from "./cleared-motion.ts";

/** One grain: where it comes from, how high its bow is, and the share of the flight after which it starts. */
export type Grain = { id: number; from: Point; lift: number; late: number };

/**
 * Grains of pollen that fly in a bow into the mouth of the jar. `share` is how far the whole flight is, from 0 to 1. Each
 * grain needs half of it: the last one starts in its middle.
 */
export function FlyingGrains({
  grains,
  to,
  share,
}: {
  grains: readonly Grain[];
  to: Point;
  share: number;
}) {
  if (share <= 0 || share >= 1) return null;
  return grains.map(({ id, from, lift, late }) => {
    const way = phase(share, late / 2, 0.5);
    if (way <= 0 || way >= 1) return null;
    const { x, y } = onBow(from, to, lift, way);
    const before = onBow(from, to, lift, Math.max(way - 0.12, 0));
    const size = 1.7 * easeOut(Math.min(way * 4, 1));
    return (
      <g key={id}>
        {/* Its tail of light. */}
        <path
          d={`M ${String(before.x)} ${String(before.y)} L ${String(x)} ${String(y)}`}
          stroke="#ffe879"
          strokeWidth={size * 1.3}
          strokeLinecap="round"
          opacity="0.35"
        />
        <circle cx={x} cy={y} r={size} fill="#ffc62e" stroke="#1a0d10" strokeWidth="0.6" />
        <circle cx={x - size * 0.3} cy={y - size * 0.3} r={size * 0.35} fill="#fffbe0" />
      </g>
    );
  });
}
