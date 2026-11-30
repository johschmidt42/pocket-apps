import { MAX_LEVEL } from "../content/tuning.ts";
import type { WeaponName } from "../content/weapons.ts";
import { useTexts } from "./texts.ts";
import { WEAPON_UI } from "./weapon-ui.ts";

const LEVELS = Array.from({ length: MAX_LEVEL }, (_, index) => index + 1);
/** The width of one stripe with its gap, in the units of the picture. */
const STEP = 11;

/**
 * The level of the fire power: a big number and one slanted stripe for each level, as the stripes
 * on a uniform. With the "Kernspucker" and the "Pusteblume", the stripes of the levels that add a stone or a seed
 * are taller (`tallStripe` in `weapon-ui.ts`). Thus the player sees the next big step.
 */
export function LevelStripes({ level, weapon }: { level: number; weapon: WeaponName }) {
  const texts = useTexts();
  return (
    <div
      role="img"
      aria-label={texts.firePower(level, MAX_LEVEL)}
      className="flex flex-col gap-[0.2cqw]"
    >
      <p className="flex items-baseline gap-[0.5cqw] leading-none">
        <span className="text-[1.1cqw] tracking-widest text-[#b9c4b0]">{texts.level}</span>
        <span className="bg-[linear-gradient(180deg,#fff9c9,#ffd83a_45%,#ff7a1a)] bg-clip-text pr-[0.15em] text-[2.8cqw] text-transparent italic">
          {level}
        </span>
      </p>
      <svg viewBox="0 0 116 30" aria-hidden="true" className="w-[9cqw]">
        {LEVELS.map((stripe) => {
          const left = (stripe - 1) * STEP;
          const top = WEAPON_UI[weapon].tallStripe(stripe) ? 0 : 9;
          return (
            <polygon
              key={stripe}
              points={`${String(left + 6)},${String(top)} ${String(left + 14)},${String(top)} ${String(left + 8)},30 ${String(left)},30`}
              fill={stripe <= level ? "#ffb52e" : "#27322b"}
              stroke="#1a0d10"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
