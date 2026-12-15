import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { PETALS } from "./flower-shape.ts";
import { MissedBonus } from "./missed-bonus.tsx";
import { SHIELD } from "./shield-shape.ts";

const OUTLINE = "#1a0d10";
/** Only the part of the box that the symbols fill: they are as large as possible in the small pill. */
const VIEW = "-14 -16 28 28";
const GOT = "size-[2.4cqw] drop-shadow-[0_0.1cqw_0.15cqw_rgb(0_0_0/0.7)]";
/** A missed bonus is a brighter outline than on the end screen: on the dark map it must still show. */
const MISSED = "size-[2.4cqw] [&>g]:[stroke-opacity:0.5]";
/** The seven spots on the shield: three on each wing cover and one in the middle. */
const SPOTS: [number, number, number][] = [
  [0, -5.4, 2.2],
  [-5.4, -2.8, 2],
  [5.4, -2.8, 2],
  [-5.4, 3, 1.9],
  [5.4, 3, 1.9],
  [-2.6, 7.4, 1.6],
  [2.6, 7.4, 1.6],
];

/** The shield of the bonus for no damage, small and still: the back of Seven, with his head over it. */
function Shield({ color }: { color: SevenColor }) {
  const { shell, spots } = SHELL_COLORS[color];
  return (
    <g transform="scale(0.8)" stroke={OUTLINE} strokeLinejoin="round">
      <path
        d="M -6.4 -9.4 Q -6.6 -16 0 -16.4 Q 6.6 -16 6.4 -9.4 Z"
        fill="#24222c"
        strokeWidth="1.4"
      />
      <path d={SHIELD} fill={shell} strokeWidth="1.6" />
      {SPOTS.map(([x, y, r]) => (
        <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r={r} fill={spots} stroke="none" />
      ))}
      <path d="M 0 -9 V 12.4" strokeWidth="1.2" />
      <path
        d="M -6.6 -6 Q -5 -8 -2 -8.2"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.6"
        strokeWidth="1.3"
      />
    </g>
  );
}

/** The open flower of the bonus for all pollen, small and still: white petals around a golden middle. */
function Flower() {
  return (
    <g transform="scale(0.8)" stroke={OUTLINE} strokeLinejoin="round">
      <path d={`${PETALS} Z`} fill="#fff7e6" strokeWidth="1.5" />
      <circle r="5" fill="#ffc21a" strokeWidth="1.3" />
      <circle cx="-1.4" cy="-1.6" r="1.4" fill="#fff6bd" stroke="none" />
    </g>
  );
}

/**
 * The two bonuses of a won level under its button on the map (the user's wish, 2026-12-15): the shield for no damage
 * and the flower for all pollen, as on the screen after a level. A bonus that Seven got shows in its colors, and one
 * that he did not get yet is a quiet outline: the player sees what he can still get. A boss fight has no bonus for all
 * pollen.
 */
export function BonusMarks({
  noDamage,
  allPollen,
  boss,
  color,
}: {
  noDamage: boolean;
  allPollen: boolean;
  boss: boolean;
  color: SevenColor;
}) {
  return (
    <div className="absolute top-[88%] left-1/2 flex -translate-x-1/2 gap-[0.2cqw] rounded-full bg-[rgb(8_14_10/0.6)] px-[0.4cqw] py-[0.15cqw]">
      <svg
        viewBox={VIEW}
        data-testid={noDamage ? "no-damage" : "no-damage-missed"}
        className={noDamage ? GOT : MISSED}
      >
        {noDamage ? <Shield color={color} /> : <MissedBonus kind="noDamage" />}
      </svg>
      {!boss && (
        <svg
          viewBox={VIEW}
          data-testid={allPollen ? "all-pollen" : "all-pollen-missed"}
          className={allPollen ? GOT : MISSED}
        >
          {allPollen ? <Flower /> : <MissedBonus kind="allPollen" />}
        </svg>
      )}
    </div>
  );
}
