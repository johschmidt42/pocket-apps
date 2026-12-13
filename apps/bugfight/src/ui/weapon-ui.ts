import { dandelionOf, type WeaponName } from "../content/weapons.ts";
import type { Texts } from "./texts.ts";

/** The parts of the displays that are different for each weapon. The texts are in `texts.ts`. */
export type WeaponUi = {
  /** What a new level of the fire power gives, in a few words, for example "Stronger seeds". */
  gain: (level: number, texts: Texts) => string;
};

/** True if this level adds a seed to each puff of the dandelion. */
function addsSeed(level: number): boolean {
  return level > 1 && dandelionOf(level).count > dandelionOf(level - 1).count;
}

/** The displays of each weapon, in one record. A new weapon needs its entry here. The compiler shows a missing entry. */
export const WEAPON_UI: Record<WeaponName, WeaponUi> = {
  lens: {
    gain: (_, texts) => texts.hotterLens,
  },
  seeds: {
    gain: (_, texts) => texts.strongerSeeds,
  },
  dandelion: {
    // The levels 4, 7 and 10 add a seed to each puff. Each other level makes the seeds stronger.
    gain: (level, texts) => (addsSeed(level) ? texts.moreFluff : texts.strongerFluff),
  },
  spray: {
    gain: (level, texts) => texts.gasStreams(level),
  },
};
