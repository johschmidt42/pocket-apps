import type { PhaseNumber } from "../content/enemies.ts";
import { BOSS_INFO, type BossChoice } from "../content/waves.ts";
import { antQueenCry } from "./antqueen.ts";
import { bigCaterpillarCry } from "./bigcaterpillar.ts";
import { seedCrackerCry } from "./seedcracker.ts";
import { cutterCry } from "./giantcutter.ts";
import { bulletAntCry } from "./bulletant.ts";
import { stagCry } from "./stagbeetle.ts";
import { giantMosquitoCry } from "./giantmosquito.ts";
import { waspQueenCry } from "./waspqueen.ts";
import { centipedeCry } from "./centipede.ts";
import { caddisCry } from "./caddis.ts";
import { deathwatchCry } from "./deathwatch.ts";
import { walkingLeafCry } from "./walkingleaf.ts";
import { harvestmanCry } from "./harvestman.ts";
import { flylordCry } from "./flylord.ts";
import { ironCry } from "./ironwoodlouse.ts";
import { greenKnightCry } from "./greenknight-body.ts";
import { greatWeaverCry } from "./greatweaver-body.ts";
import { mantisCry } from "./mantis.ts";
import { thornKingCry } from "./thornking-body.ts";
import { roachKingCry } from "./roachking.ts";
import { dragonflyCry } from "./dragonfly-body.ts";
import { atlasMothCry } from "./atlasmoth-body.ts";
import { countCry } from "./count-body.ts";
import { blackBikerCry } from "./blackbiker-body.ts";
import { fogCrowCry } from "./fogcrow-body.ts";
import { divaCry } from "./diva-body.ts";
import { watchmanCry } from "./watchman-body.ts";
import { drillmasterCry } from "./drillmaster-body.ts";
import { isBoss, isDesperate, isEntering, phaseStarts, type Boss } from "./boss.ts";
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
  phase: PhaseNumber;
  /** True in the last third of its phases (`isDesperate`): the bar throbs. */
  desperate: boolean;
  /**
   * The parts of its life (in percent) where its phases after the first start: the bar has a notch there. A mini boss
   * has 2 notches, the boss of a chapter 4.
   */
  notches: number[];
  /** True during its roar and `cardSeconds` (`BOSS_RULES`) after it: then the field shows its name card. */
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
    case "bigcaterpillar":
      return bigCaterpillarCry(boss);
    case "seedcracker":
      return seedCrackerCry(boss);
    case "giantcutter":
      return cutterCry(boss);
    case "bulletant":
      return bulletAntCry(boss);
    case "antqueen":
      return antQueenCry(boss);
    case "centipede":
      return centipedeCry(boss);
    case "harvestman":
      return harvestmanCry(boss);
    case "stagbeetle":
      return stagCry(boss);
    case "ironwoodlouse":
      return ironCry(boss);
    case "mantis":
      return mantisCry(boss);
    case "greenknight":
      return greenKnightCry(boss);
    case "greatweaver":
      return greatWeaverCry(boss);
    case "thornking":
      return thornKingCry(boss);
    case "flylord":
      return flylordCry(boss);
    case "roachking":
      return roachKingCry(boss);
    case "caddis":
      return caddisCry(boss);
    case "deathwatch":
      return deathwatchCry(boss);
    case "walkingleaf":
      return walkingLeafCry(boss);
    case "dragonfly":
      return dragonflyCry(boss);
    case "atlasmoth":
      return atlasMothCry(boss);
    case "count":
      return countCry(boss);
    case "blackbiker":
      return blackBikerCry(boss);
    case "fogcrow":
      return fogCrowCry(boss);
    case "diva":
      return divaCry(boss);
    case "watchman":
      return watchmanCry(boss);
    case "drillmaster":
      return drillmasterCry(boss);
    case "giantmosquito":
      return giantMosquitoCry(boss);
    case "waspqueen":
      return waspQueenCry(boss);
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
  const length = cryLengthOf(boss);
  const mouth = mouthOf(boss);
  return {
    boss: boss.kind,
    life: percentOf(boss.hitPoints),
    trail: percentOf(boss.trail),
    hit: boss.hitTicks > 0,
    phase: boss.phase,
    desperate: isDesperate(boss),
    notches: phaseStarts(boss).map((start) => start * 100),
    card: boss.cardTicks > 0,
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
