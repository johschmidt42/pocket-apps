import type { ReactNode } from "react";
import { dandelionOf, seedsOf, type MagazineWeapon, type WeaponName } from "../content/weapons.ts";
import { ClockGauge } from "./clock-gauge.tsx";
import { DrumGauge } from "./drum-gauge.tsx";
import { isShotStones, type Texts } from "./texts.ts";

/**
 * The look of a magazine in the cockpit: the rounds in it, the rounds of a full magazine (more with the upgrade of the
 * workshop), and if the empty magazine locks the weapon.
 */
export type MagazineLook = (props: { rounds: number; full: number; locked: boolean }) => ReactNode;

/** The parts of the displays that are different for each weapon. The texts are in `texts.ts`. */
export type WeaponUi<W extends WeaponName> = {
  /** What a new level of the fire power gives, in a few words, for example "Double shot". */
  gain: (level: number, texts: Texts) => string;
  /** True if the stripe of this level is tall in the cockpit: the level is a big step. */
  tallStripe: (level: number) => boolean;
  /** The look of the magazine: the drum or the dandelion clock. `null` for a weapon with another kind of gauge. */
  magazineLook: W extends MagazineWeapon ? MagazineLook : null;
};

/** True if this level adds a round (a stone or a seed) to each use. `roundsOf` gives the rounds of one use. */
function addsRound(level: number, roundsOf: (level: number) => { count: number }): boolean {
  return level > 1 && roundsOf(level).count > roundsOf(level - 1).count;
}

/** A weapon whose levels are all the same step: no tall stripes. */
function noTallStripe(): boolean {
  return false;
}

/**
 * The displays of each weapon, in one record. A new weapon needs its entry here. The compiler shows a missing entry,
 * and a magazine without its look.
 */
export const WEAPON_UI: { [W in WeaponName]: WeaponUi<W> } = {
  lens: {
    gain: (_, texts) => texts.hotterLens,
    tallStripe: noTallStripe,
    magazineLook: null,
  },
  seeds: {
    // A level that adds a stone to each shot is a big step: it names the shot. Each other level makes the stones
    // stronger.
    gain: (level, texts) => {
      if (!addsRound(level, seedsOf)) return texts.strongerSeeds;
      const { count } = seedsOf(level);
      return isShotStones(count) ? texts.shots[count] : texts.moreSeeds;
    },
    tallStripe: (level) => addsRound(level, seedsOf),
    magazineLook: DrumGauge,
  },
  dandelion: {
    // The levels 4, 7 and 10 add a seed to each puff. Each other level makes the seeds stronger.
    gain: (level, texts) => (addsRound(level, dandelionOf) ? texts.moreFluff : texts.strongerFluff),
    tallStripe: (level) => addsRound(level, dandelionOf),
    magazineLook: ClockGauge,
  },
  spray: {
    gain: (level, texts) => texts.gasStreams(level),
    tallStripe: noTallStripe,
    magazineLook: null,
  },
};
