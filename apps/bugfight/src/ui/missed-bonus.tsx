import { TALISMAN_BONUSES, type BonusKind } from "./cleared-show.ts";
import { PETALS } from "./flower-shape.ts";
import { SHIELD } from "./shield-shape.ts";

/**
 * The quiet, dark outline of a bonus that Seven did not get: it says that there is more in this level. The bonuses of the
 * talismans (`TALISMAN_BONUSES`) have none: only the talisman brings each.
 */
export function MissedBonus({ kind }: { kind: BonusKind }) {
  if (TALISMAN_BONUSES.includes(kind)) return null;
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
