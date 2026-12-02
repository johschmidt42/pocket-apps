import { BOSS_RULES } from "../content/enemies.ts";
import { BOSS_INFO, type BossChoice } from "../content/waves.ts";
import { bigCaterpillarCry } from "./bigcaterpillar.ts";
import { isBoss, isEntering, type Boss } from "./boss.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState } from "./state.ts";

/** A cry of a boss for the displays: the rings that burst out of its mouth. */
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
  /** True during its roar and `BOSS_RULES.cardSeconds` after it: then the field shows its name card. */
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

const roundToStep = (value: number, size: number) => Math.round(value / size) * size;

/**
 * The length of the cry of a boss now, in seconds, or null if it does not cry now. All cries of a boss look the same:
 * its roar, its cries of rage and its other cries.
 */
export function cryLengthOf(boss: Boss): number | null {
  switch (boss.kind) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- each new boss adds its case: the switch is exhaustive, with one boss it has one case
    case "bigcaterpillar":
      return bigCaterpillarCry(boss);
  }
}

/** The place of the mouth of a boss, for the effects of its cries and of a hit on its weak spot. */
export function mouthOf(boss: Boss): { x: number; y: number } {
  return { x: boss.x, y: boss.y + BOSS_INFO[boss.kind].mouthY };
}

/**
 * The boss in the field, or null. Its bar shows from its roar on: during its entrance, the field shows it alone. When
 * it is dead, its bar goes.
 */
export function bossBar(state: GameState): BossBar | null {
  const boss = state.enemies.find(isBoss);
  if (boss === undefined || isEntering(boss)) return null;
  const info = BOSS_INFO[boss.kind];
  const percentOf = (hitPoints: number) =>
    Math.max(Math.ceil((hitPoints / info.hitPoints) * 100), 0);
  // The name card: from the start of the fight over its entrance and its roar, and a moment more.
  const cardTicks = ticksOf(info.entrySeconds + info.roarSeconds + BOSS_RULES.cardSeconds);
  const length = cryLengthOf(boss);
  const mouth = mouthOf(boss);
  return {
    boss: boss.kind,
    life: percentOf(boss.hitPoints),
    trail: percentOf(boss.trail),
    hit: boss.hitTicks > 0,
    phase: boss.phase,
    notches: [info.phases[2].from * 100, info.phases[3].from * 100],
    card: boss.state === "roaring" || state.tick - state.round.startTick < cardTicks,
    cry:
      length === null
        ? null
        : {
            seconds: roundToStep(boss.stateTicks * TICK_SECONDS, CRY_STEP),
            length,
            x: roundToStep(mouth.x, PLACE_STEP),
            y: roundToStep(mouth.y + CRY_LIFT, PLACE_STEP),
          },
  };
}
