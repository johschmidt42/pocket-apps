import type { ReactNode } from "react";
import type { Setting, Step } from "../content/rounds.ts";

/** The number of marks of each step: one, two or three. */
const MARKS: Record<Step, number> = { low: 1, normal: 2, high: 3 };

/** The places of one, two or three marks side by side in the box of 40 by 40 units. */
const PLACES: Record<number, number[]> = { 1: [20], 2: [13, 27], 3: [8, 20, 32] };

/** An ant from above: a small dark-red body of three parts. */
function ant(x: number): ReactNode {
  return (
    <g fill="#c2452a" stroke="#1a0508" strokeWidth="1">
      <circle cx={x} cy="12" r="3.2" />
      <circle cx={x} cy="19" r="3" />
      <ellipse cx={x} cy="28" rx="4.2" ry="5.5" />
    </g>
  );
}

/** A shield: the hit points of the enemies. */
function shield(x: number): ReactNode {
  return (
    <path
      d={`M${String(x - 5.5)} 11 L${String(x)} 8 L${String(x + 5.5)} 11 L${String(x + 5)} 22 Q${String(x)} 31 ${String(x - 5)} 22 Z`}
      fill="#9fb2c4"
      stroke="#1a2430"
      strokeWidth="1.4"
    />
  );
}

/** A grain of pollen. */
function grain(x: number): ReactNode {
  return <circle cx={x} cy="20" r="5" fill="#ffd83a" stroke="#7a4a00" strokeWidth="1.4" />;
}

/**
 * The soap bubble of a drop: a light circle with a shine, as the drops float in the game. As large as a grain of
 * pollen: three bigger bubbles touched each other and the edges of their button (the user saw it).
 */
function bubble(x: number): ReactNode {
  return (
    <g>
      <circle
        cx={x}
        cy="19"
        r="5"
        fill="rgb(190 240 255 / 0.35)"
        stroke="#bff3ff"
        strokeWidth="1.4"
      />
      <path
        d={`M${String(x - 2.8)} 17.6 A3 3 0 0 1 ${String(x - 0.4)} 15.6`}
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const MARK_OF: Record<Setting, (x: number) => ReactNode> = {
  amount: ant,
  toughness: shield,
  pollen: grain,
  drops: bubble,
};

/** The icon of a step of a setting: one, two or three ants, shields, grains of pollen or bubbles. */
export function stepIcon(setting: Setting, step: Step): ReactNode {
  const mark = MARK_OF[setting];
  return (PLACES[MARKS[step]] ?? []).map((x) => <g key={x}>{mark(x)}</g>);
}
