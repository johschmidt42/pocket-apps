import type { SoundName } from "../content/sounds.ts";
import type { LevelResult } from "../game/game.ts";
import { easeOut, phase } from "./cleared-motion.ts";

/** The bonuses of a won level, in the order in which they come. */
export const BONUS_KINDS = ["noDamage", "allPollen", "pouch", "thistle"] as const;
/** The bonuses that only a talisman brings: without it, the show has no empty place for them. */
export const TALISMAN_BONUSES: readonly BonusKind[] = ["pouch", "thistle"];
export type BonusKind = (typeof BONUS_KINDS)[number];

/** A bonus in the show. `start` is the second in which its scene starts. Null: Seven did not get it in this level. */
export type ShownBonus = { kind: BonusKind; amount: number; start: number | null };
/** A sound of the show, and the second in which it plays. */
export type Cue = { at: number; sound: SoundName };

/** The plan of the screen after a won level: what comes when, in seconds. */
export type Show = {
  pollen: number;
  all: number;
  bonuses: ShownBonus[];
  /** True if Seven took no damage and left no grain: the ribbon "Perfect!" comes at the end. */
  perfect: boolean;
  /** The lid claps on the jar: the end of the count. */
  lid: number;
  /** All is still. */
  end: number;
  cues: Cue[];
};

/** The title hits the field, and the jar lands. */
export const TITLE_HIT = 0.18;
export const JAR_LANDS = 0.45;
/** The collected pollen fly into the jar. */
export const FILL = { start: 0.4, seconds: 0.65 };
/** A bonus starts after the one before. Its scenes overlap a little. */
const BONUS_EVERY = 0.56;
/**
 * The moments in the scene of a bonus, from its start: `act` is the one thing that tells what the bonus is (the shot
 * hits the shield, the flower opens, the pouch pops open). Then its grains fly into the jar.
 */
export const BONUS_SCENE = { act: 0.26, fly: 0.36, seconds: 0.4 };
/** The ribbon "Perfect!" comes after the lid. */
export const RIBBON_AFTER = 0.22;
/** The confetti flies after the lid. */
export const CONFETTI_SECONDS = 1.1;

/** The sound of each bonus, at the moment `BONUS_SCENE.act`. */
const BONUS_SOUNDS: Record<BonusKind, SoundName> = {
  noDamage: "bonusShield",
  allPollen: "bonusFlower",
  pouch: "corkPop",
  thistle: "corkPop",
};
/** The sounds of the title, the jar, the lid and the ribbon. */
const TITLE_SOUND: SoundName = "clearedTitle";
const FILL_SOUND: SoundName = "jarFill";
const LID_SOUND: SoundName = "confettiPop";
const PERFECT_SOUND: SoundName = "clearedPerfect";

/**
 * The show for the result of a level. `boss`: a boss fight has no bonus for all pollen, so the show has no empty place
 * for it. The bonuses of the talismans (`TALISMAN_BONUSES`) have no empty place either.
 */
export function showOf(result: LevelResult, boss: boolean): Show {
  const open: BonusKind[] = ["noDamage", ...(boss ? [] : ["allPollen" as const])];
  let next = FILL.start + FILL.seconds;
  const bonuses = BONUS_KINDS.filter((kind) => result[kind] > 0 || open.includes(kind)).map(
    (kind): ShownBonus => {
      const amount = result[kind];
      const start = amount > 0 ? next : null;
      if (start !== null) next += BONUS_EVERY;
      return { kind, amount, start };
    },
  );
  const starts = bonuses.flatMap(({ kind, start }) => (start === null ? [] : [{ kind, start }]));
  const last = starts.at(-1);
  const lid =
    last === undefined ? next + 0.1 : last.start + BONUS_SCENE.fly + BONUS_SCENE.seconds + 0.05;
  // A journey adds the bonuses of its levels: one bonus of one level does not make the whole part perfect.
  const perfect = result.part === null && result.noDamage > 0 && result.pollen >= result.all;
  return {
    pollen: result.pollen,
    all: result.all,
    bonuses,
    perfect,
    lid,
    end: lid + CONFETTI_SECONDS,
    cues: [
      { at: TITLE_HIT, sound: TITLE_SOUND },
      { at: FILL.start, sound: FILL_SOUND },
      ...starts.map(({ kind, start }) => ({
        at: start + BONUS_SCENE.act,
        sound: BONUS_SOUNDS[kind],
      })),
      { at: lid, sound: LID_SOUND },
      ...(perfect ? [{ at: lid + RIBBON_AFTER, sound: PERFECT_SOUND }] : []),
    ],
  };
}

/** The share of the collected pollen that is in the jar at this second. */
function filled(time: number): number {
  return easeOut(phase(time, FILL.start, FILL.seconds));
}

/** The share of the grains of a bonus that are in the jar at this second. The first grain needs half of the time. */
function landed(time: number, start: number): number {
  return phase(time, start + BONUS_SCENE.fly + BONUS_SCENE.seconds / 2, BONUS_SCENE.seconds / 2);
}

/** The collected pollen that the number on the label of the jar shows at this second. */
export function foundAt(show: Show, time: number): number {
  return Math.round(show.pollen * filled(time));
}

/** All grains in the jar at this second: the collected pollen and the bonuses that are there already. */
export function countAt(show: Show, time: number): number {
  return show.bonuses.reduce(
    (sum, { amount, start }) =>
      sum + (start === null ? 0 : Math.round(amount * landed(time, start))),
    foundAt(show, time),
  );
}

/** The level up to which the collected pollen of a level without a miss fill the jar. The bonuses go on top. */
const FULL = 0.86;

/** How full the jar is at this second, from 0 to 1. */
export function levelAt(show: Show, time: number): number {
  const all = Math.max(show.all, 1);
  const found = Math.min(show.pollen / all, 1) * filled(time);
  const extra = (countAt(show, time) - foundAt(show, time)) / all;
  return Math.min(found * FULL + extra * FULL, 1);
}
