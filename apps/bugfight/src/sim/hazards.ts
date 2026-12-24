import type { Wave } from "../content/waves.ts";
import { areEggsInDanger, showsEggHint, thiefPart } from "./egg-thieves.ts";
import { bottlePart, isBottleRunOn, showsBottleHint } from "./bottles.ts";
import { floodPart, isFloodRunning, showsFloodHint } from "./flood.ts";
import { honeyPart, isHoneyRunning, showsHoneyHint } from "./honey.ts";
import { frogPart, isFrogThere, showsFrogHint } from "./frog.ts";
import type { LessonHint } from "./lesson.ts";
import { isNuptialRunning, nuptialPart, showsNuptialHint, showsPerfectHint } from "./nuptial.ts";
import { isPopcornPopping, popcornPart, showsChainHint, showsPopcornHint } from "./popcorn.ts";
import { isPearlPlaying, pearlHint, pearlPart } from "./pearl.ts";
import { coalHint, coalPart, isCoalComing } from "./coal.ts";
import { arePuffballsComing, puffPart, showsPuffHint } from "./puffballs.ts";
import { isShowerRunning, rainPart, showsRainHint } from "./rain.ts";
import { areRollersComing, rollPart, showsRollHint, showsStrikeHint } from "./rollers.ts";
import type { GameState } from "./state.ts";
import { candleHint, candlePart, doCandlesBurn } from "./candles.ts";
import { areTrapsThere, trapHint } from "./mousetraps.ts";
import { isPoisonRunning, poisonHint, poisonPart } from "./poison.ts";
import { harvesterHint, harvesterPart, isHarvesterOn } from "./harvester.ts";
import { heatHint, heatPartOfLevel, isHeatOn } from "./heat.ts";
import { areBalesRolling, balesHint, balesPart } from "./bales.ts";
import { chestnutsHint, chestnutsPart, areChestnutsFalling } from "./chestnuts.ts";
import { kiteHint, kitePart, isKiteFlying } from "./kite.ts";
import { frostHint, frostPart, isFrostOn } from "./frost.ts";
import { trapPart } from "./trap-chain.ts";
import { isStormOn, showsStormHint, stormPart } from "./storm.ts";
import { feedingHint, feedingPart, isFeedingOn } from "./feeding.ts";
import { isPinwheelOn, pinwheelHint, pinwheelPart } from "./pinwheel.ts";
import { isOrganOn, organHint, organPart } from "./organ.ts";
import { areCurtainsOn, curtainHint, curtainPart } from "./glow-curtain.ts";
import { echoLakeHint, echoLakePart, isEchoLakeOn } from "./echo-lake.ts";
import { isSwatterComing, showsSwatterHint, swatterPart } from "./swatter.ts";

/**
 * What a hazard level tells the rules that all levels share. A new hazard needs: its name in `HAZARDS` and its wave in
 * `HAZARD_WAVES` (`content/campaign.ts`), its group in `Wave`, its kind in `enemy-kinds.ts`, and its entry here.
 */
type HazardSim = {
  /** True until the level is over: its things still come, or its end still plays. */
  running: (state: GameState) => boolean;
  /** The part of the level that is over, from 0 to 1: the bar at the top shows it. */
  part: (state: GameState) => number;
  /** The hint of the level now, or null. */
  hint: (state: GameState) => LessonHint | null;
  /** True if the ground stands still: things lie on it, or it moves in its own way. */
  stands: boolean;
};

/** The groups of a wave that are a hazard level. */
export const HAZARD_GROUPS = [
  "rain",
  "nuptial",
  "honey",
  "flood",
  "puffballs",
  "eggThieves",
  "rollers",
  "bottles",
  "swatter",
  "popcorn",
  "pearl",
  "frog",
  "storm",
  "mousetraps",
  "candles",
  "coal",
  "feeding",
  "poison",
  "heat",
  "pinwheel",
  "harvester",
  "bales",
  "organ",
  "glowCurtain",
  "echoLake",
  "chestnuts",
  "kite",
  "frost",
] as const satisfies readonly (keyof Wave)[];
type HazardGroup = (typeof HAZARD_GROUPS)[number];

/** A hint that shows while the test is true. */
const when =
  (shows: (state: GameState) => boolean, hint: LessonHint): HazardSim["hint"] =>
  (state) =>
    shows(state) ? hint : null;

const HAZARD_SIMS: Record<HazardGroup, HazardSim> = {
  // Won when the sun is out again after the rain.
  rain: {
    running: isShowerRunning,
    part: rainPart,
    hint: when(showsRainHint, "rain"),
    stands: false,
  },
  // Won when the last swarm is gone.
  nuptial: {
    running: isNuptialRunning,
    part: nuptialPart,
    hint: (state) =>
      showsPerfectHint(state) ? "perfect" : showsNuptialHint(state) ? "nuptial" : null,
    stands: false,
  },
  // Won when the last pass of the honeypot ants is gone.
  honey: {
    running: isHoneyRunning,
    part: honeyPart,
    hint: when(showsHoneyHint, "honey"),
    stands: false,
  },
  // Won when the last raft and the last jet are gone.
  flood: {
    running: isFloodRunning,
    part: floodPart,
    hint: when(showsFloodHint, "flood"),
    stands: false,
  },
  // Won when no puffball is left.
  puffballs: {
    running: arePuffballsComing,
    part: puffPart,
    hint: when(showsPuffHint, "puffballs"),
    stands: false,
  },
  // Won when all saved eggs are open. The leaves with the eggs do not move.
  eggThieves: {
    running: areEggsInDanger,
    part: thiefPart,
    hint: when(showsEggHint, "eggs"),
    stands: true,
  },
  // Won when all beetles are gone and no more come. The balls roll on the ground.
  rollers: {
    running: areRollersComing,
    part: rollPart,
    hint: (state) => (showsStrikeHint(state) ? "strike" : showsRollHint(state) ? "rollers" : null),
    stands: true,
  },
  // Won at the finish. The table goes exactly as far as the things on it.
  bottles: {
    running: isBottleRunOn,
    part: bottlePart,
    hint: when(showsBottleHint, "bottles"),
    stands: true,
  },
  // Won when the broken swatter lay there for a moment. The food lies on the blanket.
  swatter: {
    running: isSwatterComing,
    part: swatterPart,
    hint: when(showsSwatterHint, "swatter"),
    stands: true,
  },
  // Won when the fresh muffins gave their pollen. The muffins lie on the cloth.
  popcorn: {
    running: isPopcornPopping,
    part: popcornPart,
    hint: (state) => (showsChainHint(state) ? "chain" : showsPopcornHint(state) ? "popcorn" : null),
    stands: true,
  },
  // Won when the last picture is gone and Seven has its pollen. The plants lie on the still water.
  pearl: { running: isPearlPlaying, part: pearlPart, hint: pearlHint, stands: true },
  // Won when the last frog dived for a moment. The lily pads of the frog stay at their places.
  frog: {
    running: isFrogThere,
    part: frogPart,
    hint: when(showsFrogHint, "frog"),
    stands: true,
  },
  // Won when the rain stopped after the last lightning. The cattails stand in the water.
  storm: {
    running: isStormOn,
    part: stormPart,
    hint: when(showsStormHint, "storm"),
    stands: true,
  },
  // Won when the giant trap has the paw and its crumbs fell. The floor goes exactly as far as the traps on it.
  mousetraps: { running: areTrapsThere, part: trapPart, hint: trapHint, stands: true },
  // Won when all flames stood high at the end. The wheel hangs over the floor.
  candles: { running: doCandlesBurn, part: candlePart, hint: candleHint, stands: true },
  // Won when the last lump of the last load is gone. The lumps roll over the floor.
  coal: { running: isCoalComing, part: coalPart, hint: coalHint, stands: true },
  // Won when the goal is reached or the last swarm came, and no enemy is left. The pots stand on the bog bench.
  feeding: { running: isFeedingOn, part: feedingPart, hint: feedingHint, stands: true },
  // Won when the sprays are over and the last pest is gone. The ground of the tomato house stands still.
  poison: { running: isPoisonRunning, part: poisonPart, hint: poisonHint, stands: true },
  // Won when the last drop and the last guest are gone, and a cloud covers the sun.
  heat: { running: isHeatOn, part: heatPartOfLevel, hint: heatHint, stands: true },
  // Won when the last crowd is gone and the wheel flew away. Its stick is in the ground.
  pinwheel: { running: isPinwheelOn, part: pinwheelPart, hint: pinwheelHint, stands: true },
  // Won when the last fuse blew and the tank gave its seeds. The ground goes exactly as far as the machine drives.
  harvester: { running: isHarvesterOn, part: harvesterPart, hint: harvesterHint, stands: true },
  // Won when the last bale and the last guest are gone, and the storm is over. Seven flies on over the field.
  bales: { running: areBalesRolling, part: balesPart, hint: balesHint, stands: false },
  // Won when the last crowd is gone and the organ played its last piece. The pipes lie on the floor of the cave.
  organ: { running: isOrganOn, part: organPart, hint: organHint, stands: true },
  // Won when the last curtain and the last guest are gone. The level moves its ground itself.
  glowCurtain: { running: areCurtainsOn, part: curtainPart, hint: curtainHint, stands: true },
  // Won when the last rock, the last olm and the last guest are gone. The level moves its ground itself.
  echoLake: { running: isEchoLakeOn, part: echoLakePart, hint: echoLakeHint, stands: true },
  // Won when the giant husk is cracked and the last pest is gone. The feasts lie under the tree.
  chestnuts: {
    running: areChestnutsFalling,
    part: chestnutsPart,
    hint: chestnutsHint,
    stands: true,
  },
  // Won when the last crowd is gone and the kite flew away. The kite hangs from the top edge.
  kite: { running: isKiteFlying, part: kitePart, hint: kiteHint, stands: false },
  // Won when the sun is up and all ice is broken. The ice lies on the ground.
  frost: { running: isFrostOn, part: frostPart, hint: frostHint, stands: true },
};

/** The hazard of the wave now, or null in a level with waves, a lesson or a boss fight. */
export function hazardOf({ wave }: Pick<GameState, "wave">): HazardSim | null {
  const group = HAZARD_GROUPS.find((name) => wave[name] !== undefined);
  return group === undefined ? null : HAZARD_SIMS[group];
}
