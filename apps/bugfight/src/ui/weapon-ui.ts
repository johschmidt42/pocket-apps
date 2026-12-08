import { dandelionOf, seedsOf, type WeaponName } from "../content/weapons.ts";
import { isShotStones, type Texts } from "./texts.ts";

/** The parts of the displays that are different for each weapon. The texts are in `texts.ts`. */
export type WeaponUi = {
  /** What a new level of the fire power gives, in a few words, for example "Double shot". */
  gain: (level: number, texts: Texts) => string;
};

/** True if this level adds a round (a stone or a seed) to each use. `roundsOf` gives the rounds of one use. */
function addsRound(level: number, roundsOf: (level: number) => { count: number }): boolean {
  return level > 1 && roundsOf(level).count > roundsOf(level - 1).count;
}

/** The displays of each weapon, in one record. A new weapon needs its entry here. The compiler shows a missing entry. */
export const WEAPON_UI: Record<WeaponName, WeaponUi> = {
  lens: {
    gain: (_, texts) => texts.hotterLens,
  },
  seeds: {
    // A level that adds a stone to each shot is a big step: it names the shot. Each other level makes the stones
    // stronger.
    gain: (level, texts) => {
      if (!addsRound(level, seedsOf)) return texts.strongerSeeds;
      const { count } = seedsOf(level);
      return isShotStones(count) ? texts.shots[count] : texts.moreSeeds;
    },
  },
  dandelion: {
    // The levels 4, 7 and 10 add a seed to each puff. Each other level makes the seeds stronger.
    gain: (level, texts) => (addsRound(level, dandelionOf) ? texts.moreFluff : texts.strongerFluff),
  },
  spray: {
    gain: (level, texts) => texts.gasStreams(level),
  },
};
