import { useId } from "react";
import type { BossCry } from "../sim/boss-bar.ts";
import { FIELD } from "../sim/field.ts";
import { cryPicture } from "./cry-shapes.ts";

/** How dark and how gray the scene gets during a cry. */
const SHADE = { dark: 0.5, gray: 0.85 };
/** The warm pale light of the rings, and the nearly white light of their spikes. */
const LIGHT = "#f4e6c6";
const BRIGHT = "#fffaf0";

/**
 * The cry of a boss over the field (see `cry-shapes.ts`): the scene gets dark and gray, and rings of light grow out of
 * its mouth. Each ring is a soft band of blurred streaks with sharp spikes. A screen reader reads that the boss cries
 * out.
 */
export function CryEffect({ cry, label }: { cry: BossCry; label: string }) {
  const id = useId();
  const picture = cryPicture(cry);
  const field = {
    x: -FIELD.width / 2,
    y: -FIELD.height / 2,
    width: FIELD.width,
    height: FIELD.height,
  };
  return (
    <svg
      viewBox={`${String(field.x)} ${String(field.y)} ${String(field.width)} ${String(field.height)}`}
      role="img"
      aria-label={label}
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <filter id={`${id}-band`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={`${id}-streak`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={`${id}-spike`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* The scene loses its colors and gets dark. */}
      <rect
        {...field}
        fill="#808080"
        opacity={SHADE.gray * picture.strength}
        className="mix-blend-saturation"
      />
      <rect {...field} fill="#070a10" opacity={SHADE.dark * picture.strength} />
      {/* The field has y up, the picture has y down. */}
      <g transform={`translate(${String(cry.x)} ${String(-cry.y)})`} opacity={picture.strength}>
        {picture.rings.map((ring) => (
          <g key={ring.id} opacity={ring.opacity}>
            {/* The band: a wide soft glow, and a bright core in it. */}
            <circle
              r={ring.radius}
              fill="none"
              stroke={LIGHT}
              strokeWidth={ring.band * 1.6}
              opacity="0.75"
              filter={`url(#${id}-band)`}
            />
            <circle
              r={ring.radius}
              fill="none"
              stroke={BRIGHT}
              strokeWidth={ring.band * 0.45}
              opacity="0.8"
              filter={`url(#${id}-streak)`}
            />
            <g fill={LIGHT} filter={`url(#${id}-streak)`}>
              {ring.streaks.map((streak) => (
                <polygon key={streak.id} points={streak.points} />
              ))}
            </g>
            <g fill={BRIGHT} filter={`url(#${id}-spike)`}>
              {ring.spikes.map((spike) => (
                <polygon key={spike.id} points={spike.points} />
              ))}
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
