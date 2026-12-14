import type { BonusKind } from "./cleared-show.ts";
import { SHIELD } from "./shield-shape.ts";

/** The outline of the flower: eight petals around its middle. */
const PETALS = Array.from({ length: 8 }, (_, index) => {
  const at = (turn: number, reach: number) => {
    const angle = (index * Math.PI) / 4 + turn;
    return `${(Math.sin(angle) * reach).toFixed(2)} ${(-Math.cos(angle) * reach).toFixed(2)}`;
  };
  return `${index === 0 ? "M" : "L"} ${at(-0.39, 6.4)} C ${at(-0.36, 13.6)} ${at(0.36, 13.6)} ${at(0.39, 6.4)}`;
}).join(" ");

/**
 * The quiet, dark outline of a bonus that Seven did not get: it says that there is more in this level. The pouch has
 * none: only the talisman brings it.
 */
export function MissedBonus({ kind }: { kind: BonusKind }) {
  if (kind === "pouch") return null;
  return (
    <g
      transform="scale(0.8)"
      fill="#000"
      fillOpacity="0.28"
      stroke="#f4f7ee"
      strokeOpacity="0.2"
      strokeWidth="0.8"
      strokeLinejoin="round"
    >
      {kind === "noDamage" ? (
        <>
          <path d="M -6.4 -9.4 Q -6.6 -16 0 -16.4 Q 6.6 -16 6.4 -9.4" />
          <path d="M -2.6 -16 Q -4.4 -20 -7.4 -19.6 M 2.6 -16 Q 4.4 -20 7.4 -19.6" fill="none" />
          <path d={SHIELD} />
          <path d="M 0 -9 V 12.4" />
        </>
      ) : (
        <path fillRule="evenodd" d={`${PETALS} Z M 0 -4 A 4 4 0 1 0 0 4 A 4 4 0 1 0 0 -4 Z`} />
      )}
    </g>
  );
}
