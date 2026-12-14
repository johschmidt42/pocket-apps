import { useId } from "react";

/** The inside of the jar in the units of its picture: from this height at the top to its bottom. */
const INSIDE_TOP = 24;
const INSIDE_BOTTOM = 94;

/** The grains that glow in the pollen of the jar: their places in the units of its picture. */
const GRAINS: [number, number][] = [
  [22, 86],
  [40, 80],
  [56, 88],
  [30, 68],
  [50, 62],
  [24, 48],
  [44, 42],
  [58, 52],
  [36, 32],
];

/**
 * The picture of the jar of pollen: a glass with a lid, filled with golden pollen from its bottom. `share` (0 to 1) is
 * how full it is. The workshop shows the pollen of Seven in it. The end of a won level has its own jar (`cleared-jar.tsx`).
 */
export function JarPicture({
  share,
  label,
  className,
}: {
  share: number;
  /** What the jar shows, for screen readers. */
  label: string;
  className?: string;
}) {
  const ids = useId();
  const height = (INSIDE_BOTTOM - INSIDE_TOP) * Math.min(Math.max(share, 0), 1);
  return (
    <svg viewBox="0 0 80 100" role="img" aria-label={label} className={className}>
      <defs>
        <clipPath id={`${ids}-inside`}>
          <rect x="10" y={INSIDE_TOP} width="60" height={INSIDE_BOTTOM - INSIDE_TOP} rx="13" />
        </clipPath>
        <linearGradient id={`${ids}-pollen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset="0.35" stopColor="#ffcf3a" />
          <stop offset="1" stopColor="#ff9a1f" />
        </linearGradient>
      </defs>
      {/* The glass. */}
      <rect
        x="8"
        y="20"
        width="64"
        height="77"
        rx="15"
        fill="rgb(220 240 255 / 0.16)"
        stroke="#e8f4ff"
        strokeWidth="2.5"
      />
      {/* The pollen in it: it rises from the bottom. */}
      <g clipPath={`url(#${ids}-inside)`}>
        <rect
          x="10"
          y={INSIDE_BOTTOM - height}
          width="60"
          height={height}
          fill={`url(#${ids}-pollen)`}
        />
        {GRAINS.filter(([, y]) => y > INSIDE_BOTTOM - height + 3).map(([x, y]) => (
          <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r="2.2" fill="#fff9d8" />
        ))}
      </g>
      {/* The shine of the glass. */}
      <path
        d="M 16 34 Q 15 60 17 84"
        stroke="rgb(255 255 255 / 0.55)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* The neck and the lid. */}
      <rect
        x="18"
        y="12"
        width="44"
        height="10"
        rx="3"
        fill="rgb(220 240 255 / 0.2)"
        stroke="#e8f4ff"
        strokeWidth="2"
      />
      <rect
        x="13"
        y="3"
        width="54"
        height="12"
        rx="4"
        fill="#b0662a"
        stroke="#1a0d10"
        strokeWidth="2"
      />
      <path d="M 17 8 L 63 8" stroke="#d98c45" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
