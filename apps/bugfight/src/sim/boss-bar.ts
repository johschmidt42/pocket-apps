import { BIG_CATERPILLAR } from "../content/enemies.ts";
import type { BossChoice } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { BigCaterpillar, GameState } from "./state.ts";

/** The name card of a boss shows during its first cry and this long after it. */
export const BOSS_CARD_SECONDS = 1.2;

/** A cry of a boss for the displays: the lines and the rings that burst out of its mouth. */
export type BossCry = {
  /** The time since the start of the cry, in steps of `CRY_STEP` seconds, and the length of the cry. */
  seconds: number;
  length: number;
  /** The place of its mouth in the field, in steps of 10 units. */
  x: number;
  y: number;
};

/**
 * The boss of the field for the displays: the bar of its life at the top, its name card at the bottom right and the
 * effect of its cries.
 */
export type BossBar = {
  boss: BossChoice;
  /** Its hit points that are left, in percent: a whole number, so that the displays change only at each percent. */
  life: number;
  /** The hit points that it lost a moment ago, in percent: the bar shows them light, then they shrink to `life`. */
  trail: number;
  /** True for a moment after a hit: the bar flashes. */
  hit: boolean;
  phase: 1 | 2 | 3;
  /** The parts of its life (in percent) where its phases 2 and 3 start: the bar has a notch there. */
  notches: number[];
  /** True during its first cry and `BOSS_CARD_SECONDS` after it: then the field shows its name card. */
  card: boolean;
  /** Its cry now, or null. */
  cry: BossCry | null;
};

/**
 * The time of a cry goes to the displays in steps of this length: 30 pictures of the effect per second, but not a
 * new picture of the displays in each tick.
 */
const CRY_STEP = 1 / 30;
/** The steps of the place of a mouth for the displays. */
const PLACE_STEP = 10;
/** In its cry, its head is a little higher than in its other motions. */
const CRY_LIFT = 15;

/** The name card shows until this tick after the start of the fight: its entrance, its roar, and a moment more. */
const CARD_TICKS = ticksOf(
  BIG_CATERPILLAR.entrySeconds + BIG_CATERPILLAR.roarSeconds + BOSS_CARD_SECONDS,
);

const roundToStep = (value: number, size: number) => Math.round(value / size) * size;

/** Hit points as a whole percent of the full hit points. */
const percentOf = (hitPoints: number) =>
  Math.max(Math.ceil((hitPoints / BIG_CATERPILLAR.hitPoints) * 100), 0);

/**
 * The length of the cry of a state, or null for a state with no cry. All its cries look the same (the user's wish):
 * its roar at its entrance, its cry of rage at a new phase, and its cry that calls the small caterpillars.
 */
function cryLength(state: BigCaterpillar["state"]): number | null {
  switch (state) {
    case "roaring":
      return BIG_CATERPILLAR.roarSeconds;
    case "raging":
      return BIG_CATERPILLAR.rageSeconds;
    case "calling":
      return BIG_CATERPILLAR.callSeconds;
    case "waiting":
    case "entering":
    case "eating":
    case "rearing":
    case "spitting":
      return null;
  }
}

/**
 * The boss in the field, or null. Its bar shows from its first cry on: during its entrance, the field shows it alone.
 * When it is dead, its bar goes.
 */
export function bossBar(state: GameState): BossBar | null {
  for (const enemy of state.enemies) {
    if (enemy.kind !== "bigcaterpillar") continue;
    if (enemy.state === "waiting" || enemy.state === "entering") return null;
    const since = state.tick - state.round.startTick;
    const length = cryLength(enemy.state);
    return {
      boss: enemy.kind,
      life: percentOf(enemy.hitPoints),
      trail: percentOf(enemy.trail),
      hit: enemy.hitTicks > 0,
      phase: enemy.phase,
      notches: [BIG_CATERPILLAR.phases[2].from * 100, BIG_CATERPILLAR.phases[3].from * 100],
      card: enemy.state === "roaring" || since < CARD_TICKS,
      cry:
        length === null
          ? null
          : {
              seconds: roundToStep(enemy.stateTicks * TICK_SECONDS, CRY_STEP),
              length,
              x: roundToStep(enemy.x, PLACE_STEP),
              y: roundToStep(enemy.y + BIG_CATERPILLAR.mouthY + CRY_LIFT, PLACE_STEP),
            },
    };
  }
  return null;
}
