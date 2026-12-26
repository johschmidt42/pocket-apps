import { CRAB_SPIDER } from "../content/hunters.ts";
import { crabspider, CRAB_SPIDER_COLORS } from "../models/crabspider.ts";
import { robberfly, ROBBER_FLY_COLORS } from "../models/robberfly.ts";
import { cicada, CICADA_COLORS } from "../models/cicada.ts";
import { swellOf } from "../sim/cicadas.ts";
import { isBare as isWithoutPetal } from "../sim/crabspiders.ts";
import { aphid } from "../models/aphid.ts";
import { raindrop } from "../models/raindrop.ts";
import { Color } from "three";
import { ant } from "../models/ant.ts";
import { fireant } from "../models/fireant.ts";
import { leafcutter } from "../models/leafcutter.ts";
import { woodant } from "../models/woodant.ts";
import { armyant } from "../models/armyant.ts";
import { kamikaze } from "../models/kamikaze.ts";
import { trapjaw } from "../models/trapjaw.ts";
import { clod, fallTurn, RICH_PICTURE } from "../models/clod.ts";
import { clamp } from "../models/pose.ts";
import { anopheles } from "../models/anopheles.ts";
import { argiope } from "../models/argiope.ts";
import { beetle } from "../models/beetle.ts";
import { bombardier } from "../models/bombardier.ts";
import { mortar } from "../models/mortar.ts";
import { carpenter } from "../models/carpenter.ts";
import { caterpillar } from "../models/caterpillar.ts";
import { chafer } from "../models/chafer.ts";
import { earwig } from "../models/earwig.ts";
import { firefly } from "../models/firefly.ts";
import { glowworm } from "../models/glowworm.ts";
import { eggsac } from "../models/eggsac.ts";
import { mother } from "../models/mother.ts";
import { spiderling } from "../models/spiderling.ts";
import { bigCaterpillar } from "../models/bigcaterpillar.ts";
import { antQueen } from "../models/antqueen.ts";
import { soldier } from "../models/soldier.ts";
import { drone } from "../models/drone.ts";
import { honeypot } from "../models/honeypot.ts";
import { raft } from "../models/raft.ts";
import { bottle } from "../models/bottle.ts";
import { chaser } from "../models/chaser.ts";
import { puffball } from "../models/puffball.ts";
import { thief } from "../models/thief.ts";
import { roller, ROLLER_DEATH_SECONDS } from "../models/roller.ts";
import { ROLL_PICTURES, rollBall } from "../models/rollball.ts";
import { ROLL_BALL, ROLLERS } from "../content/rollers.ts";
import { rollBodyOf } from "../sim/rollers.ts";
import { lazyfly } from "../models/lazyfly.ts";
import { kernel } from "../models/kernel.ts";
import { lump } from "../models/lump.ts";
import { waterPearl } from "../models/waterpearl.ts";
import { pondTile } from "../models/pondtile.ts";
import { danceMidge } from "../models/dancemidge.ts";
import { cattail } from "../models/cattail.ts";
import { cleg } from "../models/cleg.ts";
import { cricket, CRICKET_COLORS } from "../models/cricket.ts";
import { hawkmoth, HAWKMOTH_COLORS } from "../models/hawkmoth.ts";
import { mealybug, MEALYBUG_COLORS } from "../models/mealybug.ts";
import { herder } from "../models/herder.ts";
import { owlbutterfly, OWL_COLORS } from "../models/owlbutterfly.ts";
import { clickbeetle, CLICK_BEETLE_COLORS } from "../models/clickbeetle.ts";
import { spitter, SPITTER_COLORS } from "../models/spitter.ts";
import { whipspider, WHIP_SPIDER_COLORS } from "../models/whipspider.ts";
import { locust, LOCUST_COLORS } from "../models/locust.ts";
import { springtail, SPRINGTAIL_COLORS, SPRINGTAIL_DYES } from "../models/springtail.ts";
import { cavecricket, CAVE_CRICKET_COLORS } from "../models/cavecricket.ts";
import { trapdoor, TRAPDOOR_COLORS } from "../models/trapdoor.ts";
import { admiral, ADMIRAL_COLORS } from "../models/admiral.ts";
import { acornweevil, ACORN_WEEVIL_COLORS } from "../models/acornweevil.ts";
import { WINTER_MOTH_COLORS, wintermoth, wintermothfemale } from "../models/wintermoth.ts";
import { ACORN_WEEVIL } from "../content/autumn-fliers.ts";
import { heightOfWeevil, isOnAcorn } from "../sim/acornweevils.ts";
import { heightOfFemale } from "../sim/wintermoths.ts";
import { heightOfSpringtail } from "../sim/springtails.ts";
import { leapPart } from "../sim/cavecrickets.ts";
import { lidOpen } from "../sim/trapdoors.ts";
import { ivybee, IVY_BEE_COLORS } from "../models/ivybee.ts";
import { cranefly, CRANE_FLY_COLORS } from "../models/cranefly.ts";
import { CLICK_BEETLE } from "../content/hoppers.ts";
import {
  flinchOfClickBeetle,
  heightOfClickBeetle,
  shakenClickBeetle,
  tossPart,
} from "../sim/clickbeetles.ts";
import { heightOfLocust } from "../sim/locusts.ts";
import { fallOf, waxLeft } from "../sim/mealybugs.ts";
import { openness } from "../sim/owlbutterflies.ts";
import { cricketHop } from "../sim/crickets.ts";
import { midge } from "../models/midge.ts";
import { waternut } from "../models/waternut.ts";
import { CATTAIL } from "../content/storm.ts";
import { cattailUnder } from "../sim/storm.ts";
import { KERNEL, KERNEL_SIZES } from "../content/popcorn.ts";
import { isSplitting, kernelBodyOf, kernelHeight } from "../sim/popcorn.ts";
import { anglesOf } from "../sim/roll-turn.ts";
import { thiefWarning } from "../sim/egg-thieves.ts";
import { PUFFBALL } from "../content/puffballs.ts";
import { puffBodyOf } from "../sim/puffballs.ts";
import { RAFT } from "../content/flood.ts";
import { seedCracker } from "../models/seedcracker.ts";
import { bigSeed } from "../models/bigseed.ts";
import { giantCutter } from "../models/giantcutter.ts";
import { leafBlade } from "../models/leafblade.ts";
import { bulletAnt } from "../models/bulletant.ts";
import { stagBeetle } from "../models/stagbeetle.ts";
import { stagBranch } from "../models/stagbranch.ts";
import { IRON_DEATH_SECONDS, ironWoodlouse } from "../models/ironwoodlouse.ts";
import { ironPart } from "../models/ironpart.ts";
import {
  cracksOf,
  isBare,
  isIronBall,
  isIronOpen,
  isSoftPlate,
  softness,
} from "../sim/iron-armor.ts";
import { flylord } from "../models/flylord.ts";
import { roachKing } from "../models/roachking.ts";
import { roachKingHead } from "../models/roachkinghead.ts";
import { courtier } from "../models/courtier.ts";
import { pupa } from "../models/pupa.ts";
import { FLYLORD } from "../content/flylord.ts";
import { ROACH_KING } from "../content/roachking.ts";
import { peekPart } from "../sim/roachking-court.ts";
import { confusionPart } from "../sim/roachkinghead.ts";
import { chokePart, flopHeight } from "../sim/flylord.ts";
import { dragonfly, DRAGONFLY_DEATH_SECONDS } from "../models/dragonfly.ts";
import { isLarva } from "../sim/dragonfly-body.ts";
import { paperWall } from "../models/paperwall.ts";
import { waspGuard } from "../models/waspguard.ts";
import { waspQueen } from "../models/waspqueen.ts";
import { PAPER_WALL, WASP_QUEEN } from "../content/waspqueen.ts";
import { GIANT_MOSQUITO } from "../content/giantmosquito.ts";
import { eggRaft } from "../models/eggraft.ts";
import { giantMosquito } from "../models/giantmosquito.ts";
import { hatchling } from "../models/hatchling.ts";
import { atlasMoth } from "../models/atlasmoth.ts";
import { bikerBee } from "../models/bikerbee.ts";
import { bikerPost } from "../models/bikerpost.ts";
import { blackBiker } from "../models/blackbiker.ts";
import { crowThing } from "../models/crowthing.ts";
import { fogCrow } from "../models/fogcrow.ts";
import { CROW_THING, CROW_TREASURE, FOG_CROW } from "../content/fogcrow.ts";
import { fogCrowHeight, fogCrowOpacity } from "../sim/fogcrow.ts";
import { BIKER_POST } from "../content/blackbiker.ts";
import { bikerHeight, bikerLean, bikerOpacity, bikerSlip } from "../sim/blackbiker-body.ts";
import { rollPart } from "../sim/blackbiker-post.ts";
import { watchCrystal } from "../models/watchcrystal.ts";
import { watchman } from "../models/watchman.ts";
import { crystalGrown } from "../sim/watch-crystals.ts";
import { watchmanRise } from "../sim/watchman-body.ts";
import { crystalRing } from "../sim/watchman.ts";
import { cobraPose } from "../sim/atlasmoth-body.ts";
import { atlasMothHeight } from "../sim/atlasmoth.ts";
import { DIVA_CHOIR } from "../content/diva.ts";
import { drillmaster } from "../models/drillmaster.ts";
import { drillGrub } from "../models/drillgrub.ts";
import { drillLog } from "../models/drilllog.ts";
import { drillHeight, drillOpacity, drillSpin } from "../sim/drillmaster-body.ts";
import { logLife, logRadius } from "../sim/drillmaster-things.ts";
import { diva } from "../models/diva.ts";
import { divaChoir } from "../models/divachoir.ts";
import { count } from "../models/count.ts";
import { countBat } from "../models/countbat.ts";
import { countMoth } from "../models/countmoth.ts";
import { countHeight } from "../sim/count-body.ts";
import { countCarried } from "../sim/count-guests.ts";
import { divaHeight, divaLook } from "../sim/diva-body.ts";
import { wriggler } from "../models/wriggler.ts";
import { isOnlyImage } from "../sim/giantmosquito.ts";
import { greenKnight } from "../models/greenknight.ts";
import { knightShield } from "../models/knightshield.ts";
import { knightSquire } from "../models/knightsquire.ts";
import { greatWeaver } from "../models/greatweaver.ts";
import { weaverCocoon, weaverling, weaverNet } from "../models/weaverprey.ts";
import { youngOn, weaverSunk } from "../sim/greatweaver-body.ts";
import { cocoonRipe, thrownPart } from "../sim/greatweaver-prey.ts";
import { thornKing } from "../models/thornking.ts";
import { thornWaves } from "../sim/thornking-body.ts";
import { mantis } from "../models/mantis.ts";
import { mantisNymph } from "../models/mantisnymph.ts";
import { ootheca } from "../models/ootheca.ts";
import { KNIGHT_SHIELD } from "../content/greenknight.ts";
import { WEAVER_NET, type WeaverLook } from "../content/greatweaver.ts";
import { THORN_KING } from "../content/thornking.ts";
import { isKnightAloft } from "../sim/greenknight-body.ts";
import { plateStage } from "../sim/greenknight-armor.ts";
import { shieldClear } from "../sim/greenknight-court.ts";
import { ripeOf } from "../sim/mantis-brood.ts";
import { DOUBLE_FADE_SECONDS, ripeness } from "../sim/mosquito-brood.ts";
import { isUnderCap } from "../sim/waspqueen.ts";
import { PAPER_COLORS } from "./waspqueen-effects.ts";
import { LAYER } from "./stage.ts";
import { centipede } from "../models/centipede.ts";
import { centipedeSegment } from "../models/centipedesegment.ts";
import { caddis } from "../models/caddis.ts";
import { deathwatch } from "../models/deathwatch.ts";
import { walkingLeaf } from "../models/walkingleaf.ts";
import { fallenLeaf } from "../models/fallenleaf.ts";
import { leafNymph } from "../models/leafnymph.ts";
import { FALLEN_LEAF, WALKING_LEAF } from "../content/walkingleaf.ts";
import { isHiding } from "../sim/walkingleaf.ts";
import { eggHeight, eggRipe, leafOpacity } from "../sim/walkingleaf-brood.ts";
import { aimOf } from "../sim/walkingleaf-hide.ts";
import { deathwatchPart } from "../models/deathwatch-part.ts";
import { clockTremble } from "./deathwatch-pose.ts";
import { caddisNet, caddisPart, caddisThing } from "../models/caddis-parts.ts";
import { caddisHeadTurn, caddisSize } from "./caddis-pose.ts";
import { harvestman, LEG, LEG_CREAM, LEG_DARK, SHELL, SHELL_DARK } from "../models/harvestman.ts";
import { harvestmanFoot } from "../models/harvestmanfoot.ts";
import { bodySize } from "./harvestman-pose.ts";
import { STAG_BEETLE } from "../content/stagbeetle.ts";
import { BULLET_ANT, GIANT_CUTTER } from "../content/minibosses.ts";
import { princess } from "../models/princess.ts";
import { bearer } from "../models/bearer.ts";
import { guard } from "../models/guard.ts";
import { slotOf } from "../sim/bearers.ts";
import {
  NEST,
  type EnemyKindName,
  ANT_QUEEN,
  BOSS_RULES,
  EGGSAC,
  SEED_CRACKER,
} from "../content/enemies.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { isDesperate, type Boss } from "../sim/boss.ts";
import type { Figure, FigureInput } from "../models/model.ts";
import { cuckoowasp } from "../models/cuckoowasp.ts";
import { harlequin, HARLEQUIN_DEATH_SECONDS, harlequinLead } from "../models/harlequin.ts";
import { hornet } from "../models/hornet.ts";
import { housefly, HOUSEFLY_DEATH_SECONDS } from "../models/housefly.ts";
import { fruitfly } from "../models/fruitfly.ts";
import { greenbottle, GREENBOTTLE_DEATH_SECONDS } from "../models/greenbottle.ts";
import { eggcluster } from "../models/eggcluster.ts";
import { divingbeetle, DIVINGBEETLE_DEATH_SECONDS } from "../models/divingbeetle.ts";
import { waterscorpion, WATERSCORPION_DEATH_SECONDS } from "../models/waterscorpion.ts";
import { DIVING_BEETLE } from "../content/ambush.ts";
import { beetleHeight } from "../sim/divingbeetles.ts";
import { whirligig, WHIRLIGIG_DEATH_SECONDS } from "../models/whirligig.ts";
import { strider, STRIDER_DEATH_SECONDS } from "../models/strider.ts";
import { damselfly, DAMSELFLY_COLORS, DAMSELFLY_DEATH_SECONDS } from "../models/damselfly.ts";
import { woodlouse } from "../models/woodlouse.ts";
import { cockroach, COCKROACH_DEATH_SECONDS } from "../models/cockroach.ts";
import { CELLAR_SPIDER } from "../content/longlegs.ts";
import { cellarspider, CELLAR_SPIDER_DEATH_SECONDS } from "../models/cellarspider.ts";
import { millipede, MILLIPEDE_DEATH_SECONDS } from "../models/millipede.ts";
import { heightOfSpider } from "../sim/cellarspiders.ts";
import { mayfly, MAYFLY_COLORS, MAYFLY_DEATH_SECONDS } from "../models/mayfly.ts";
import { MEAL_MOTH_COLORS, MEAL_MOTH_DEATH_SECONDS, mealmoth } from "../models/mealmoth.ts";
import { silverfish, SILVERFISH_COLORS, SILVERFISH_DEATH_SECONDS } from "../models/silverfish.ts";
import { fungusgnat, FUNGUS_GNAT_COLORS } from "../models/fungusgnat.ts";
import { potatobeetle, POTATO_BEETLE_COLORS } from "../models/potatobeetle.ts";
import { froghopper, FROGHOPPER_COLORS } from "../models/froghopper.ts";
import { SOIL_Y } from "../sim/fungusgnats.ts";
import { heightOfHopper } from "../sim/froghoppers.ts";
import { STRIDER } from "../content/swimmers.ts";
import { leapOfStrider } from "../sim/striders.ts";
import { EGG_CLUSTER, GREENBOTTLE } from "../content/flies.ts";
import { isCharging } from "../sim/houseflies.ts";
import { hoverfly } from "../models/hoverfly.ts";
import { mosquito } from "../models/mosquito.ts";
import { peacock } from "../models/peacock.ts";
import { processionary } from "../models/processionary.ts";
import { nest } from "../models/nest.ts";
import { stinkbug } from "../models/stinkbug.ts";
import { wasp } from "../models/wasp.ts";
import { weaver } from "../models/weaver.ts";
import { platesOf } from "../sim/beetles.ts";
import { isChained, type OnThread } from "../sim/caterpillars.ts";
import { isArmored } from "../sim/earwigs.ts";
import { isAngry } from "../sim/fireants.ts";
import { lightOf } from "../sim/fireflies.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { glowOf, openingOf } from "../sim/glowworms.ts";
import type { Heading, Point } from "../sim/enemy-helpers.ts";
import { lineOf, type EnemyOf } from "../sim/enemy-kinds.ts";
import { raftWarning } from "../sim/flood.ts";
import { honeyWarning } from "../sim/honey.ts";
import type { Pilot } from "../sim/harlequins.ts";
import type { Dragonfly, FogCrow, GreatWeaver, PetalTint } from "../sim/state.ts";
import { isHornetHunting } from "../sim/hornets.ts";
import { ANCHOR_TOP } from "../sim/webs.ts";
import { isHunting } from "../sim/wasps.ts";
import { JEWEL_SPLINTERS } from "./guest-effects.ts";
import type { Burst } from "./particles.ts";

/**
 * The look of each kind of enemy, in one record: its figure, its motions, its turn and its splinters. The record
 * connects the kinds to the parts of the picture that all enemies share: `enemies-view.ts` (the figures in the game),
 * `showcase-view.ts` (the figures on the title screen) and `effects.ts` (the splinters of a dead enemy).
 *
 * A new kind of enemy needs: its model file in `models/`, its figure in the gallery list `FIGURES` in
 * `models/figures.ts` and its entry here. The compiler shows each missing field.
 */

/** The direction of a figure that the player sees from above. */
export type Facing = {
  /** The enemy in the sim, with the direction of its front. */
  front: Heading;
  /** True in an attack: then the direction is fixed, and the figure turns to it at once. Else it turns slowly. */
  atOnce: boolean;
};

/** The part of the input of the animator that only some kinds have. */
export type KindInput = Pick<
  FigureInput,
  | "plates"
  | "breath"
  | "arm"
  | "wear"
  | "angry"
  | "follower"
  | "light"
  | "ripe"
  | "fall"
  | "gait"
  | "open"
  | "rollX"
  | "rollY"
  | "roll"
  | "pale"
  | "earth"
  | "hurt"
  | "fat"
  | "sick"
  | "stolen"
  | "iron"
  | "mantis"
  | "diva"
  | "knight"
  | "weaver"
  | "thorns"
  | "shades"
  | "tilt"
  | "toss"
  | "legs"
>;

/**
 * The look of one kind of enemy. Each field is required: the author of a new kind decides each one. `null` means that
 * the kind has nothing special there.
 */
export type EnemyLook<K extends EnemyKindName> = {
  figure: Figure;
  /** The motion of the figure for the state of the enemy. A waiting enemy has no picture. */
  motion: (enemy: EnemyOf<K>) => string;
  /** These motions show an attack. A hit in the gas must not hide them. */
  attackMotions: readonly string[];
  /** The input of the animator that only this kind has, for example the plates of a beetle. */
  input: ((enemy: EnemyOf<K>) => KindInput) | null;
  /**
   * For a kind that the player sees from above: the direction of its figure. The view turns the figure in the plane of
   * the screen. `null` for a kind that hangs upright and shows its face.
   */
  seenFromAbove: ((enemy: EnemyOf<K>) => Facing) | null;
  /**
   * For a kind with a light (the fireflies): its lantern now, at `time` seconds of the game. `null` for a kind with no
   * light. `render/lanterns-view.ts` draws the glow.
   */
  lantern: ((enemy: EnemyOf<K>, time: number) => Lantern) | null;
  /**
   * For a kind that does not fly and has a carrier of its own, drawn out of its figure: the carrier now, or `null` while
   * it has none. `null` for a kind with no such carrier. The orb weavers draw their own threads in the web view.
   */
  carrier: ((enemy: EnemyOf<K>) => Carrier | null) | null;
  /** The splinters of a dead enemy, in the colors of its body. */
  splinters: Burst;
  /**
   * Optional: the depth of the figure in the picture, on top of the order of the ids. The carriers of the queen of
   * the ants fly behind her cap or in front of it. Without it, 0.
   */
  depth?: (enemy: EnemyOf<K>) => number;
  /**
   * Optional: the size of the figure, as a factor. The queen of the ants and her carriers are smaller while they come
   * up out of her tunnel (far from the camera). Without it, 1.
   */
  size?: (enemy: EnemyOf<K>) => number;
  /** Optional: how clear the figure is, from 0 to 1 (see `FigureView.fade`). Without it, 1. */
  opacity?: (enemy: EnemyOf<K>) => number;
  /** Optional: the color that the figure takes on (see `FigureView.dye`), and the time for it in seconds. */
  dye?: (enemy: EnemyOf<K>) => { color: Color; seconds: number };
  /** Optional: the length of its motion "death", if it is longer than `DEATH_SECONDS` in `enemies-view.ts`. */
  deathSeconds?: number;
  /**
   * Optional: true for a kind that a view of its own draws in the game: the bottles of the bottle run, and the fruit flies,
   * which are too many for a figure each (`fruitflies-view.ts`). The figure is only for the gallery and the setup.
   */
  ownView?: true;
};

/** The colors of a crab spider: of a dull yellow, a cream and a dull rose petal, and its white without a petal. */
const CRAB_DYES: Record<PetalTint, Color> = {
  0: new Color("#e2b94f"),
  1: new Color("#e9dfba"),
  2: new Color("#d48f8d"),
};
const CRAB_WHITE = new Color("#f3efe2");

/**
 * The carrier of an enemy that does not fly (the rule of DESIGN.md): a thread from a point over the field to the enemy
 * (the web view draws it), or a tall blade of grass under it (the blades view draws it).
 */
export type Carrier = { kind: "thread"; from: Point } | { kind: "blade" };

/** The light of a lantern on an enemy: its place relative to the middle of the enemy, and its light from 0 to 1. */
export type Lantern = { dx: number; dy: number; light: number };

/**
 * How far the queen of the ants came up out of her tunnel at the height `rise` (`AntQueen.rise`): 0 deep in it, 1 at
 * the foot of its ramp and higher.
 */
export function upFromTunnel(rise: number): number {
  const { riseFrom, crawl } = ANT_QUEEN.hall;
  return clamp((rise - riseFrom) / (crawl.rise - riseFrom), 0, 1);
}

/**
 * How clear the queen of the ants and her carriers are at the height `rise`. Deep in her tunnel, they are a faint
 * veil. They get clearer as they come up. They are clear at the foot of its ramp (the user's wish, 2026-12-08).
 */
export function outOfTheDark(rise: number): number {
  return VEIL + (1 - VEIL) * upFromTunnel(rise) ** 1.6;
}

/** The queen deep in her tunnel is only a faint veil. */
const VEIL = 0.12;

/** The size of a part of the giant centipede at the height `up`: 1 on the floor, smaller while it goes under the leaves. */
function sizeInLeaves(up: number): number {
  return 0.84 + 0.16 * up;
}

/** How clear a part of the giant centipede is at the height `up`: the leaves cover it, then it is out of sight. */
function clearInLeaves(up: number): number {
  return clamp((up - 0.3) / 0.35, 0, 1);
}

/** How far the mist is that hides the giant mosquito for a moment, from 0 to 1: she becomes four in it. */
function misted(boss: { stateTicks: number }): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / GIANT_MOSQUITO.mirror.mistSeconds, 0, 1);
}

/** The lantern of a firefly is this far behind its middle, along its flight. */
const LANTERN_BACK = 19;

/** The lantern of a female of the fireflies is this far under her middle: her last segments. */
const GLOWWORM_LANTERN = -24;

/**
 * The input of the animator that all bosses share: a hit flashes it and makes it flinch (`hurt`, fully on its weak
 * spot, a little else), and a shot that bounced off makes it shine (`blocked`).
 */
function bossInput(boss: Boss): { hurt: number; blocked: number; mad: number } {
  const flinch = ticksOf(BOSS_RULES.flinchSeconds);
  return {
    hurt: (boss.hitTicks / flinch) * (boss.hitWeak ? 1 : 0.35),
    blocked: boss.blockTicks / flinch,
    // In the last third of its phases, a boss loses its mind (`face()` in `models/boss-face.ts`).
    mad: isDesperate(boss) ? 1 : 0,
  };
}

/** The directions of the crystals of the Blind Watchman: small turns, so that the light of their picture stays right. */
const CRYSTAL_FRONTS = [
  { aimX: 0.3, aimY: 0.954 },
  { aimX: -0.35, aimY: 0.937 },
  { aimX: 0, aimY: 1 },
];
/** The states in which the Fog Crow turns her head to the side and looks at Seven with one eye. */
const CROW_LOOKS: ReadonlySet<FogCrow["state"]> = new Set([
  "noticing",
  "roaring",
  "raging",
  "watching",
  "landed",
  "picking",
  "tossing",
  "calling",
  "craving",
]);

/** The side of her head that the Fog Crow shows: 1 the right one, -1 the left one, 0 from above. */
function crowFaceSide(boss: FogCrow): number {
  if (!CROW_LOOKS.has(boss.state)) return 0;
  return (boss.attacks + boss.fired) % 2 === 0 ? 1 : -1;
}

/** The shiny thing in the beak of the Fog Crow: its number in `CROW_TREASURE` from 1, or 0. */
function crowHolds(boss: FogCrow): number {
  const next = (boss.thrown % CROW_TREASURE.length) + 1;
  const { pickSeconds, releaseSeconds } = FOG_CROW.toss;
  const after = (seconds: number) => boss.stateTicks >= ticksOf(seconds);
  if (boss.state === "picking") return after(pickSeconds * 0.5) ? next : 0;
  if (boss.state === "tossing") return after(releaseSeconds) ? 0 : next;
  // The bottle cap of her entrance.
  return boss.state === "noticing" && after(FOG_CROW.entrance.noticeSeconds * 0.3) ? next : 0;
}

/** High in the air, the Green Knight is this much larger: he comes near the camera. Then he is out of the picture. */
const KNIGHT_HIGH = 1.5;

/** Near the camera, the Great Weaver is this much larger. */
const WEAVER_HIGH = 1;
/** Deep in the shaft, she is this small, and in a hole of her web she is a little smaller. */
const WEAVER_DEEP = 0.5;
const WEAVER_SUNK = 0.14;

/** How large the Great Weaver is, without her height: deep in the shaft and in a hole she is far away. */
function weaverDepth(boss: GreatWeaver): number {
  const up = isWeaverComing(boss) ? WEAVER_DEEP + (1 - WEAVER_DEEP) * boss.up ** 0.8 : 1;
  return up * (1 - WEAVER_SUNK * weaverSunk(boss));
}

const isWeaverComing = ({ state }: GreatWeaver) => state === "waiting" || state === "entering";

/** Where her feet are, for her figure: from the field to her right side and to the end of her back. */
function weaverLook(boss: GreatWeaver): WeaverLook {
  // Out of the shaft and near the camera, her feet are where her figure puts them. In a hole her body sinks, but her feet stay.
  const size = isWeaverComing(boss) ? 1 : weaverDepth(boss);
  return {
    feet: boss.feet.map(({ x, y, lift }) => {
      const dx = (x - boss.x) / size;
      const dy = (y - boss.y) / size;
      return {
        x: dy * boss.aimX - dx * boss.aimY,
        y: -(dx * boss.aimX + dy * boss.aimY),
        lift,
      };
    }),
    air: boss.air,
    sunk: weaverSunk(boss),
    young: youngOn(boss),
  };
}

/** How clear the Green Knight is: high in his leap he goes out of the picture, and he comes back as he falls. */
function knightClear({ air }: { air: number }): number {
  return clamp((0.8 - air) / 0.3, 0, 1);
}

/** In a leap, the praying mantis looks larger by this part at her highest place. */
const MANTIS_HIGH = 0.3;

/** In a leap, the Iron Woodlouse looks larger by this part at its highest place: it is near the camera. */
const IRON_HIGH = 0.35;

/** The motion for each state of the sim, as a function. The compiler shows a state that has no motion. */
function byState<S extends string>(motions: Record<S, string>): (enemy: { state: S }) => string {
  return (enemy) => motions[enemy.state];
}

/** The motion of the Diva for each state. */
const DIVA_MOTIONS: Record<EnemyOf<"diva">["state"], string> = {
  waiting: "bud",
  entering: "bud",
  noticing: "unfold",
  roaring: "roar",
  raging: "rage",
  resting: "sit",
  singing: "aria",
  faltering: "cough",
  breathing: "breathe",
  belting: "belt",
  choking: "choke",
  lifting: "lift",
  flying: "fly",
  landing: "land",
  calling: "call",
  aiming: "aim",
  diving: "dive",
  dizzy: "dizzy",
};

/** The motion of the Deathwatch for each state. */
const DEATHWATCH_MOTIONS: Record<EnemyOf<"deathwatch">["state"], string> = {
  waiting: "inside",
  entering: "inside",
  noticing: "inside",
  roaring: "roar",
  raging: "rage",
  inside: "inside",
  knocking: "inside",
  peeking: "peek",
  lovesick: "love",
  ducking: "inside",
  listening: "inside",
  corking: "inside",
  spouting: "inside",
  bursting: "tick",
  ticking: "tick",
  striking: "strike",
  tearing: "tearoff",
  rising: "fly",
  hovering: "fly",
  humming: "hum",
  ramming: "ram",
  stuck: "stuck",
  centering: "fly",
  chiming: "chime",
  boarding: "fly",
  riding: "ride",
  dizzy: "dizzy",
  falling: "fall",
  feigning: "lie",
  exposed: "twitch",
  waking: "wake",
};

/** The splinters of a dead ant, in the colors of its body. They fall. The other kinds change only some values. */
const SPLINTERS: Burst = {
  count: 12,
  colors: [new Color("#b04a2b"), new Color("#7d2f1c"), new Color("#3a1a12")],
  slowest: 120,
  fastest: 420,
  size: 6,
  seconds: 0.55,
  fall: 700,
};

/** The motion of a caterpillar on its thread, also of the peacock caterpillar: a short fuse is a chain, a fast swell. */
function onThreadMotion(enemy: OnThread): string {
  if (enemy.state !== "fusing") return "hover";
  return isChained(enemy) ? "chain" : "fuse";
}

/** The motion of a spider in its web for each of its states: the orb weaver and the wasp spider. */
const WEB_SPIDER_MOTION = byState({
  waiting: "lower",
  lowering: "lower",
  spinning: "spin",
  sitting: "sit",
  threatening: "threat",
  dropping: "bite",
  biting: "bite",
  climbing: "climb",
  running: "spin",
  mending: "mend",
});

/** Deep in the water, the larva is under the lily pads of its arena (`dragonfly-marks-view.ts`). */
const UNDER_PADS = LAYER.mark - 66;

/** The motion of the Emperor Dragonfly in each state. (Its cry of rage as a larva has its own motion.) */
const DRAGONFLY_MOTIONS = {
  waiting: "submerge",
  entering: "submerge",
  noticing: "submerge",
  roaring: "roar",
  raging: "rage",
  floating: "swim",
  masking: "aim",
  shooting: "shoot",
  snapping: "fold",
  stuck: "strain",
  reeling: "fold",
  sucking: "suck",
  jetting: "jet",
  diving: "submerge",
  stalking: "submerge",
  boiling: "submerge",
  surging: "surge",
  swimming: "swim",
  climbing: "climb",
  cracking: "crack",
  hatching: "hatch",
  unfolding: "unfold",
  starting: "hover",
  hovering: "hover",
  tracking: "track",
  locked: "pull",
  striking: "strike",
  stopping: "stop",
  settling: "settle",
  basking: "bask",
  darting: "dart",
  glaring: "glare",
  backing: "back",
  going: "dart",
  beating: "beat",
} satisfies Record<Dragonfly["state"], string>;

/** The motions of a harlequin ladybug, and of its leader ("commanding" is only his). */
const SQUAD_MOTIONS = {
  waiting: "hover",
  showing: "airshow",
  joining: "roll",
  holding: "hover",
  signaling: "warn",
  diving: "plunge",
  aiming: "aim",
  firing: "shoot",
  looping: "airshow",
  confused: "reel",
};

/** A harlequin in its formation turns slowly to Seven. In all its flights, the figure follows its curve at once. */
const facingOfPilot = (pilot: Pilot): Facing => ({
  front: pilot,
  atOnce: pilot.state !== "holding" && pilot.state !== "signaling",
});

/** A cuckoo wasp as a ball and on its back does not turn: the ball rolls, and the dizzy one rocks. */
const UPRIGHT = { aimX: 0, aimY: 1 };
/** The motion of a water scorpion for each of its states, and for a twitch in its sleep. */
const SCORPION_MOTION = byState({
  waiting: "sleep",
  drifting: "sleep",
  twitching: "twitch",
  raising: "lift",
  striking: "strike",
  folding: "retract",
  swimming: "swim",
});
/** The motion of a woodlouse for each of its states. */
const LOUSE_MOTION = byState({
  waiting: "walk",
  walking: "walk",
  winding: "windup",
  rolling: "roll",
  resting: "balled",
  opening: "unroll",
});
const TWITCHING = { state: "twitching" } as const;

/** The flash of a ball after a hit, in seconds. */
const CLINK_SECONDS = 0.22;

/** The colors of the paper of a wasp nest: grey, light and dark. */
export const PAPER = [new Color("#b9b3a6"), new Color("#d3cdbf"), new Color("#8c8576")];

/** Under the threads of her web: the Great Weaver on her way up out of the shaft. */
const WEAVER_UNDER_WEB = LAYER.mark - 40;
/** How high a net or a cocoon of the Great Weaver flies, from 0 to 1. */
const weaverBow = (thing: { state: string; stateTicks: number }) =>
  thing.state === "flying" ? Math.sin(Math.PI * thrownPart(thing)) : 0;
/** The colors of her gray silk. */
const WEAVER_SILK = [new Color("#8f9893"), new Color("#626b67"), new Color("#aeb5b0")];

const ENEMY_LOOKS: { [K in EnemyKindName]: EnemyLook<K> } = {
  ant: {
    figure: ant,
    motion: byState({ waiting: "hover", entering: "enter", formation: "hover", spitting: "spit" }),
    attackMotions: ["spit"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,

    splinters: SPLINTERS,
  },
  carpenter: {
    figure: carpenter,
    motion: byState({
      waiting: "hover",
      entering: "enter",
      formation: "hover",
      spitting: "spit",
      rage: "rage",
      diving: "plunge",
      returning: "enter",
    }),
    attackMotions: ["spit", "rage", "plunge"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,

    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#2d2b33"), new Color("#6e2a20"), new Color("#141318")],
    },
  },
  fireant: {
    figure: fireant,
    motion: byState({ waiting: "hover", entering: "enter", formation: "hover", spitting: "spit" }),
    attackMotions: ["spit"],
    // An angry fire ant trembles, shows its stinger and blinks.
    input: (enemy) => ({ angry: isAngry(enemy) }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Fire red and its dark back part.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#ff4d1a"), new Color("#1f0c08"), new Color("#ff9a3c")],
    },
  },
  leafcutter: {
    figure: leafcutter,
    motion: byState({ waiting: "hover", entering: "enter", formation: "hover", spitting: "spit" }),
    attackMotions: ["spit"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Rust brown, and green bits of a leaf.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#b5651d"), new Color("#5f9e3a"), new Color("#4a240c")],
    },
  },
  woodant: {
    figure: woodant,
    motion: byState({
      waiting: "hover",
      entering: "enter",
      formation: "hover",
      aiming: "aim",
      spraying: "spray",
    }),
    attackMotions: ["aim", "spray"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Deep red, its black head and back part, and drops of pale acid.
    splinters: {
      ...SPLINTERS,
      count: 12,
      colors: [new Color("#a8301c"), new Color("#17100d"), new Color("#e8e27a")],
    },
  },
  armyant: {
    figure: armyant,
    motion: byState({ waiting: "hover", marching: "march" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Amber brown, and its dark jaws.
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [new Color("#a8642a"), new Color("#5a3012"), new Color("#24120a")],
    },
  },
  kamikaze: {
    figure: kamikaze,
    motion: byState({
      waiting: "hover",
      entering: "enter",
      formation: "hover",
      swelling: "swell",
      diving: "dive",
    }),
    attackMotions: ["swell", "dive"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Ochre, and drops of yellow poison.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#b8862e"), new Color("#ffd92a"), new Color("#7a4a14")],
    },
  },
  hoverfly: {
    figure: hoverfly,
    motion: byState({
      waiting: "hover",
      entering: "enter",
      formation: "hover",
      darting: "enter",
      shadowing: "shadow",
      warning: "warn",
      shooting: "shoot",
      returning: "enter",
    }),
    attackMotions: ["shadow", "warn", "shoot"],
    input: null,
    // Over Seven, its head points straight down at once: there its drops fall.
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state === "warning" || enemy.state === "shooting",
    }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.6,
    // Its costume: orange and black, and the bronze of the fly under it.
    splinters: {
      ...SPLINTERS,
      count: 13,
      colors: [new Color("#ffb21e"), new Color("#1e1a1c"), new Color("#6f6a2c")],
    },
  },
  trapjaw: {
    figure: trapjaw,
    motion: byState({
      waiting: "hover",
      entering: "enter",
      floating: "hover",
      cocking: "cock",
      jumping: "jump",
      bracing: "brace",
      snapping: "snap",
      resting: "hover",
      returning: "jump",
    }),
    attackMotions: ["cock", "jump", "brace", "snap"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Dark chestnut, and its black jaws.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#6a3218"), new Color("#3a1a0c"), new Color("#1c0c06")],
    },
  },
  mosquito: {
    figure: mosquito,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      aiming: "aim",
      warning: "warn",
      diving: "dive",
      returning: "hover",
    }),
    attackMotions: ["aim", "warn", "dive"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: lineOf(enemy) !== null }),
    carrier: null,
    lantern: null,
    // Dark and white, as its stripes.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#2a3142"), new Color("#eef0e6"), new Color("#15151c")],
    },
  },
  anopheles: {
    figure: anopheles,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      aiming: "aim",
      warning: "warn",
      diving: "dive",
      kinking: "warn",
      plunging: "dive",
      returning: "hover",
    }),
    attackMotions: ["aim", "warn", "dive"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: lineOf(enemy) !== null }),
    carrier: null,
    lantern: null,
    // Brown, as its body and its wings.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#5b4636"), new Color("#f1e9da"), new Color("#3a2a20")],
    },
  },
  caterpillar: {
    figure: caterpillar,
    motion: onThreadMotion,
    attackMotions: ["fuse", "chain"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // The bits of a caterpillar that bursts: green and yellow.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#86cf45"), new Color("#5e9e2f"), new Color("#ffd23a")],
    },
  },
  peacock: {
    figure: peacock,
    motion: onThreadMotion,
    attackMotions: ["fuse", "chain"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Black and white, as its body and its dots.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#1f1c22"), new Color("#3b3742"), new Color("#f1eff4")],
    },
  },
  glowworm: {
    figure: glowworm,
    motion: byState({
      waiting: "climb",
      climbing: "climb",
      glowing: "glow",
      opening: "glow",
      calling: "call",
    }),
    attackMotions: ["call"],
    input: (enemy) => ({
      light: glowOf(enemy, enemy.stateTicks * TICK_SECONDS),
      open: openingOf(enemy),
    }),
    seenFromAbove: null,
    // She sits on the tip of a tall blade of grass.
    carrier: (enemy) => (enemy.state === "waiting" ? null : { kind: "blade" }),
    lantern: (enemy, time) => ({ dx: 0, dy: GLOWWORM_LANTERN, light: glowOf(enemy, time) }),
    // Dark brown and the yellow-green of her lantern.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#4a3a30"), new Color("#e8d9a0"), new Color("#e8ff6a")],
    },
  },
  firefly: {
    figure: firefly,
    motion: () => "hover",
    attackMotions: [],
    // The sim gives the light of its lantern.
    input: (enemy) => ({ light: lightOf(enemy) }),
    // Its direction of flight turns smoothly: the figure follows it at once, and the glow stays on the lantern.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    // Dark brown, pink and the yellow-green of its lantern.
    carrier: null,
    lantern: (enemy) => ({
      dx: -enemy.aimX * LANTERN_BACK,
      dy: -enemy.aimY * LANTERN_BACK,
      light: lightOf(enemy),
    }),

    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#3a2a22"), new Color("#ef8a72"), new Color("#e8ff6a")],
    },
  },
  processionary: {
    figure: processionary,
    motion: byState({ waiting: "crawl", crawling: "crawl", bristling: "bristle" }),
    attackMotions: ["bristle"],
    // Only the head of a chain has a face.
    input: (caterpillar) => ({ follower: !caterpillar.head }),
    // It follows its thread: its figure turns with the thread at once.
    seenFromAbove: (caterpillar) => ({ front: caterpillar, atOnce: true }),
    carrier: null,
    lantern: null,
    // Grey body, white hair and orange warts.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#8f9096"), new Color("#f4f1e8"), new Color("#c4622c")],
    },
  },
  earwig: {
    figure: earwig,
    motion: byState({
      waiting: "crawl",
      entering: "crawl",
      clinging: "cling",
      crawling: "crawl",
      snapping: "snap",
      sweeping: "sweep",
      returning: "crawl",
    }),
    attackMotions: ["snap", "sweep"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: !isArmored(enemy) }),
    carrier: null,
    lantern: null,
    // Brown pieces of its armor and bright bits of its fans.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#9a5228"), new Color("#3b1d12"), new Color("#f2e7cf")],
    },
  },
  beetle: {
    figure: beetle,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      warning: "warn",
      ramming: "ram",
      stuck: "stuck",
      climbing: "hover",
    }),
    attackMotions: ["warn", "ram"],
    input: (enemy) => ({ plates: platesOf(enemy) }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: lineOf(enemy) !== null }),
    carrier: null,
    lantern: null,
    // Its soft, light body and dark legs.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#e8b99a"), new Color("#c98f70"), new Color("#3a1708")],
    },
  },
  chafer: {
    figure: chafer,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      floating: "hover",
      warning: "warn",
      dropping: "drop",
      returning: "hover",
    }),
    attackMotions: ["warn", "drop"],
    input: null,
    // Its head points down, to Seven: the direction of its drop.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    // Bits of its metallic green shell and its pale wings.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#2a9d55"), new Color("#d4ffe2"), new Color("#1f6a3c")],
    },
  },
  guard: {
    figure: guard,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      floating: "hover",
      curling: "curl",
      rolling: "roll",
      dazed: "dazed",
      returning: "hover",
    }),
    // A hit on a ball or on its armor does not stop its motion.
    attackMotions: ["curl", "roll", "dazed"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Bits of its steel armor and of its pale body.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#7d8894"), new Color("#c99a62"), new Color("#545d68")],
    },
  },
  bombardier: {
    figure: bombardier,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      aiming: "aim",
      recoiling: "recoil",
    }),
    attackMotions: ["aim", "recoil"],
    input: null,
    // After the bang, it stays turned to its shot. While it aims, it turns to Seven with the normal speed.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "recoiling" }),
    carrier: null,
    lantern: null,
    // Its orange head, its dark blue covers and their light ribs.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#e0621c"), new Color("#1b2446"), new Color("#4a6aa8")],
    },
  },
  mortar: {
    figure: mortar,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      aiming: "aim",
      recoiling: "recoil",
    }),
    attackMotions: ["aim", "recoil"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "recoiling" }),
    carrier: null,
    lantern: null,
    // Its dark red head, its olive covers and its iron barrel.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#9a3418"), new Color("#33401f"), new Color("#3b3530")],
    },
  },
  stinkbug: {
    figure: stinkbug,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      cruising: "hover",
      charging: "charge",
      releasing: "release",
    }),
    attackMotions: ["charge", "release"],
    input: null,
    // It turns to Seven with the normal speed: a heavy bug.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    // Its marbled brown shield, its pale bands and its dark body.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#8a6a3c"), new Color("#efe2bb"), new Color("#2a1d14")],
    },
  },
  nest: {
    figure: nest,
    motion: byState({ waiting: "hang", lowering: "hang", hanging: "hang", hatching: "hatch" }),
    attackMotions: ["hatch"],
    input: (enemy) => ({ wear: 1 - enemy.hitPoints / NEST.hitPoints }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // A wasp nest breaks: a big burst of paper scraps that flutter down slowly.
    splinters: {
      count: 70,
      colors: PAPER,
      slowest: 120,
      fastest: 620,
      size: 9,
      seconds: 1.3,
      fall: 260,
    },
  },
  wasp: {
    figure: wasp,
    motion: byState({
      waiting: "hover",
      emerging: "emerge",
      hovering: "hover",
      buzzing: "buzz",
      hunting: "hunt",
      looping: "hunt",
    }),
    attackMotions: ["emerge", "buzz", "hunt"],
    input: (enemy) => ({ angry: enemy.angry }),
    // Its direction is its flight: the figure follows its curve at once.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: isHunting(enemy) }),
    carrier: null,
    lantern: null,
    // Yellow and black, and bits of its amber wings.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#ffc61a"), new Color("#1c1a20"), new Color("#f7e6b4")],
    },
  },
  hornet: {
    figure: hornet,
    motion: byState({
      waiting: "hover",
      patrolling: "hover",
      buzzing: "buzz",
      hunting: "hunt",
      turning: "hunt",
      returning: "hunt",
    }),
    attackMotions: ["buzz", "hunt"],
    input: null,
    // As the wasp: its direction is its flight, and the figure follows its curve at once.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: isHornetHunting(enemy) }),
    carrier: null,
    lantern: null,
    // Gold and chestnut brown, and bits of its brown wings.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#f2ac16"), new Color("#6a2817"), new Color("#e0b37a")],
    },
  },
  harlequinlead: {
    figure: harlequinLead,
    motion: byState({ ...SQUAD_MOTIONS, commanding: "command" }),
    // A hit does not hide his flights, his warnings and his burst.
    attackMotions: ["roll", "warn", "plunge", "aim", "shoot", "command"],
    input: (enemy) => ({ angry: enemy.furious }),
    seenFromAbove: facingOfPilot,
    carrier: null,
    lantern: null,
    deathSeconds: HARLEQUIN_DEATH_SECONDS,
    // Black and orange, and bits of his white scarf.
    splinters: {
      ...SPLINTERS,
      count: 20,
      colors: [new Color("#26222e"), new Color("#ff7416"), new Color("#fdf8ee")],
    },
  },
  harlequin: {
    figure: harlequin,
    motion: byState(SQUAD_MOTIONS),
    attackMotions: ["roll", "warn", "plunge", "aim", "shoot", "reel"],
    input: (enemy) => ({ angry: enemy.furious }),
    seenFromAbove: facingOfPilot,
    carrier: null,
    lantern: null,
    deathSeconds: HARLEQUIN_DEATH_SECONDS,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#ff8a1c"), new Color("#1d1a22"), new Color("#fff3d6")],
    },
  },
  cuckoowasp: {
    figure: cuckoowasp,
    motion: byState({
      waiting: "fly",
      entering: "fly",
      gliding: "fly",
      aiming: "aim",
      balled: "roll",
      dizzy: "dizzy",
      recovering: "fly",
    }),
    attackMotions: ["aim", "roll"],
    input: (enemy) => ({
      roll: anglesOf(enemy.turn),
      hurt: clamp(1 - enemy.clinkTicks / ticksOf(CLINK_SECONDS), 0, 1),
    }),
    seenFromAbove: (enemy) =>
      enemy.state === "balled" || enemy.state === "dizzy"
        ? { front: { x: enemy.x, y: enemy.y, ...UPRIGHT }, atOnce: true }
        : { front: enemy, atOnce: true },
    carrier: null,
    lantern: null,
    // It breaks as a jewel.
    splinters: JEWEL_SPLINTERS,
  },
  housefly: {
    figure: housefly,
    motion: byState({
      waiting: "hover",
      flying: "hover",
      hanging: "hover",
      landing: "land",
      rubbing: "rub",
      jumping: "jump",
      winded: "winded",
      warning: "warn",
      charging: "rush",
      leaving: "rush",
    }),
    attackMotions: ["warn", "rush"],
    input: null,
    // It turns at once: its dashes are sharp.
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: isCharging(enemy) || enemy.state === "flying" || enemy.state === "leaving",
    }),
    carrier: null,
    lantern: null,
    deathSeconds: HOUSEFLY_DEATH_SECONDS,
    // Grey bits of its body and red bits of its eyes.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#8b92a0"), new Color("#d2381f"), new Color("#e3edf2")],
    },
  },
  fruitfly: {
    figure: fruitfly,
    motion: () => "hover",
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    // Only a few crumbs: many of them die at once.
    splinters: {
      ...SPLINTERS,
      count: 4,
      colors: [new Color("#f0bd62"), new Color("#d88f3c"), new Color("#e5231b")],
      size: 4,
      slowest: 60,
      fastest: 240,
      seconds: 0.4,
    },
  },
  greenbottle: {
    figure: greenbottle,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      turning: "hover",
      running: "hover",
      opening: "bay",
    }),
    attackMotions: ["bay"],
    input: (enemy) => ({
      ripe:
        enemy.state === "opening" ? enemy.stateTicks / ticksOf(GREENBOTTLE.openSeconds * 0.6) : 0,
    }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state !== "turning" }),
    carrier: null,
    lantern: null,
    deathSeconds: GREENBOTTLE_DEATH_SECONDS,
    // Bits of its green shell. The wet splash comes when it pops (`fly-effects.ts`).
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#23a65c"), new Color("#b8d94a"), new Color("#0d6b58")],
    },
  },
  eggcluster: {
    figure: eggcluster,
    motion: () => "fall",
    attackMotions: [],
    // It is ripe at the ground.
    input: (enemy) => ({ ripe: clamp(1 - (enemy.y - EGG_CLUSTER.ground) / 330, 0, 1) }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Pale bits of eggs.
    splinters: {
      ...SPLINTERS,
      count: 12,
      colors: [new Color("#f6efd8"), new Color("#e3d5ae"), new Color("#ff8ab8")],
      size: 7,
      fastest: 380,
    },
  },
  // The diving beetle: a shade under the water, then large and near to the camera in its leap. `ambush-view.ts` draws its
  // bubbles, its shadow and the light on its store of air.
  divingbeetle: {
    figure: divingbeetle,
    motion: byState({
      waiting: "plunge",
      plunging: "plunge",
      hunting: "hunt",
      bubbling: "lurk",
      leaping: "leap",
      swimming: "swim",
      sinking: "hunt",
      rising: "surface",
      breathing: "breathe",
    }),
    attackMotions: ["leap", "surface", "breathe"],
    input: (enemy) => ({ hurt: enemy.hurtTicks / ticksOf(DIVING_BEETLE.hurtSeconds) }),
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state !== "rising" && enemy.state !== "breathing",
    }),
    carrier: null,
    lantern: null,
    // A shade swims under the leaves and under all the others, a leaping one is over them.
    depth: (enemy) =>
      enemy.depth > 0 ? -0.45 * enemy.id - 40 * enemy.depth : 30 * beetleHeight(enemy),
    size: (enemy) =>
      1 +
      beetleHeight(enemy) *
        (enemy.state === "plunging" ? DIVING_BEETLE.entrySize - 1 : DIVING_BEETLE.leapSize),
    // A shade, but a dark one: the player must see it on the dark water, also at night.
    opacity: (enemy) => 1 + 0.75 * enemy.depth,
    deathSeconds: DIVINGBEETLE_DEATH_SECONDS,
    // Bits of its olive covers and of its pale rim.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#4c4a26"), new Color("#c9b768"), new Color("#2f2f1a")],
      size: 7,
    },
  },
  // The water scorpion: a leaf among leaves (`drift-leaves-view.ts`), until it lifts its front legs.
  waterscorpion: {
    figure: waterscorpion,
    motion: (enemy) => SCORPION_MOTION(enemy.twitchTicks > 0 ? TWITCHING : enemy),
    attackMotions: ["twitch", "lift", "strike", "retract"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state !== "swimming" }),
    carrier: null,
    lantern: null,
    // Asleep, it lies between the leaves; awake, it is over them.
    depth: (enemy) => (enemy.state === "drifting" ? -0.45 * enemy.id : 0),
    deathSeconds: WATERSCORPION_DEATH_SECONDS,
    // Scraps of a dead leaf, and the red of its body.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#7d6138"), new Color("#b39460"), new Color("#b5482a")],
      fall: 260,
    },
  },
  whirligig: {
    figure: whirligig,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      whirling: "hover",
      diving: "submerge",
      loosing: "spin",
      skipping: "skip",
    }),
    attackMotions: ["spin", "skip"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    deathSeconds: WHIRLIGIG_DEATH_SECONDS,
    // Bits of its black shell, with the shine of the lacquer.
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [new Color("#1c2340"), new Color("#56639a"), new Color("#e8c25a")],
      size: 5,
      fastest: 340,
      seconds: 0.45,
    },
  },
  strider: {
    figure: strider,
    motion: (enemy) => {
      switch (enemy.state) {
        case "waiting":
        case "standing":
          return "hover";
        case "entering":
        case "jerking":
          return "row";
        // Its legs are up until its knock.
        case "raising":
          return enemy.stateTicks < enemy.lastTicks ? "lift" : "knock";
        case "crouching":
          return "crouch";
        case "leaping":
          return "leap";
        case "landed":
          return "land";
      }
    },
    attackMotions: ["lift", "knock", "crouch", "leap", "land"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "leaping" }),
    carrier: null,
    lantern: null,
    // High in its leap, it is nearer to the camera.
    size: (enemy) => 1 + STRIDER.leap.high * leapOfStrider(enemy),
    deathSeconds: STRIDER_DEATH_SECONDS,
    // Bits of its brown back and its silver hair.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#7b5836"), new Color("#f0b45c"), new Color("#dfe9e4")],
    },
  },
  damselfly: {
    figure: damselfly,
    motion: byState({
      waiting: "hover",
      entering: "jerk",
      hanging: "hover",
      jerking: "jerk",
      dodging: "dodge",
      winded: "winded",
      joining: "jerk",
      circling: "wheel",
      darting: "dart",
      returning: "hover",
    }),
    attackMotions: ["dodge", "wheel", "dart"],
    input: ({ breath }) => ({ breath }),
    // In its wheel and in its dart, its head follows its way at once.
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state === "circling" || enemy.state === "darting",
    }),
    carrier: null,
    lantern: null,
    deathSeconds: DAMSELFLY_DEATH_SECONDS,
    // Bits of its blue metal and of its dark wings.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [
        new Color(DAMSELFLY_COLORS.chest),
        new Color(DAMSELFLY_COLORS.wing),
        new Color(DAMSELFLY_COLORS.sheen),
      ],
      fall: 260,
    },
  },
  mayfly: {
    figure: mayfly,
    motion: byState({
      waiting: "hover",
      rising: "hover",
      dancing: "hover",
      moulting: "hover",
      hanging: "flare",
      falling: "fall",
      resting: "hover",
      climbing: "hover",
      gathering: "hover",
    }),
    attackMotions: ["flare", "fall"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    deathSeconds: MAYFLY_DEATH_SECONDS,
    // Pale scales of its wings: they sail down slowly.
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [new Color(MAYFLY_COLORS.wing), new Color(MAYFLY_COLORS.body)],
      fastest: 260,
      size: 5,
      fall: 120,
    },
  },
  woodlouse: {
    figure: woodlouse,
    // A ball that rolls at Seven has a pink rim.
    motion: (louse) => (louse.bowling && louse.state === "rolling" ? "bowl" : LOUSE_MOTION(louse)),
    attackMotions: ["windup", "bowl", "roll", "balled", "unroll"],
    input: (louse) => ({
      roll: anglesOf(louse.turn),
      hurt: clamp(1 - louse.clinkTicks / ticksOf(CLINK_SECONDS), 0, 1),
      pale: louse.pale,
    }),
    // A ball does not turn to its way: it rolls, and the light on it stays.
    seenFromAbove: (louse) =>
      louse.state === "walking" || louse.state === "opening"
        ? { front: louse, atOnce: false }
        : { front: { x: louse.x, y: louse.y, ...UPRIGHT }, atOnce: true },
    carrier: null,
    lantern: null,
    // Pieces of its plates.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#6f8db0"), new Color("#a9c6df"), new Color("#2c3a52")],
      size: 7,
    },
  },
  cockroach: {
    figure: cockroach,
    motion: byState({
      waiting: "run",
      squeezing: "squeeze",
      stopping: "feel",
      dashing: "run",
      panicking: "panic",
      shivering: "shiver",
      rushing: "rush",
      headless: "headless",
      peeking: "feel",
      marching: "run",
      fetching: "run",
      pulling: "panic",
      leaving: "panic",
    }),
    attackMotions: ["shiver", "rush", "headless", "squeeze"],
    input: (roach) => ({ shades: roach.duty === "servant" }),
    // One of the court that looks out of its pipe: only its antennas and its head show.
    size: (roach) => (roach.duty === "file" ? 0.45 + 0.55 * peekPart(roach) ** 2 : 1),
    seenFromAbove: (roach) => ({ front: roach, atOnce: true }),
    carrier: null,
    lantern: null,
    deathSeconds: COCKROACH_DEATH_SECONDS,
    splinters: {
      ...SPLINTERS,
      count: 9,
      colors: [new Color("#b4602c"), new Color("#e79a52"), new Color("#3a1a12")],
    },
  },
  cellarspider: {
    figure: cellarspider,
    motion: byState({
      waiting: "lower",
      lowering: "lower",
      hanging: "hover",
      striding: "stride",
      whirling: "whirl",
      dizzy: "dizzy",
      winding: "lasso",
      roping: "rope",
    }),
    attackMotions: ["lower", "whirl", "lasso", "stride"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    // Its thread, its web and its silk have a view of their own (`cellarspiders-view.ts`).
    carrier: null,
    lantern: null,
    // High up on its thread, it is nearer to the camera.
    size: (enemy) => 1 + (CELLAR_SPIDER.high - 1) * heightOfSpider(enemy),
    deathSeconds: CELLAR_SPIDER_DEATH_SECONDS,
    // Bits of its pale body and its dark knees.
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#d9c7a6"), new Color("#7d6450"), new Color("#3a2430")],
    },
  },
  millipede: {
    figure: millipede,
    motion: (enemy) => {
      switch (enemy.state) {
        case "waiting":
        case "crawling":
        case "bursting":
          return "hover";
        case "curled":
          return "roll";
      }
    },
    attackMotions: ["spray"],
    input: () => ({ follower: false }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    deathSeconds: MILLIPEDE_DEATH_SECONDS,
    // Splinters of its black shell and its pale rings.
    splinters: {
      ...SPLINTERS,
      count: 9,
      colors: [new Color("#3b2c4d"), new Color("#57447a"), new Color("#f0dcae")],
    },
  },
  mealmoth: {
    figure: mealmoth,
    motion: byState({
      waiting: "hover",
      circling: "hover",
      lured: "dazzled",
      lining: "gather",
      diving: "dive",
    }),
    attackMotions: ["gather", "dive"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    deathSeconds: MEAL_MOTH_DEATH_SECONDS,
    // The scales of its wings: they sail down as dust.
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [new Color(MEAL_MOTH_COLORS.copperLight), new Color(MEAL_MOTH_COLORS.silver)],
      fastest: 220,
      size: 4.5,
      fall: 90,
    },
  },
  silverfish: {
    figure: silverfish,
    motion: byState({ waiting: "hover", swimming: "hover" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    ownView: true,
    deathSeconds: SILVERFISH_DEATH_SECONDS,
    // Drops of silver.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color(SILVERFISH_COLORS.silver), new Color(SILVERFISH_COLORS.light)],
      fastest: 330,
      size: 5,
      fall: 260,
    },
  },
  fungusgnat: {
    figure: fungusgnat,
    motion: byState({
      waiting: "hover",
      warning: "ascend",
      rising: "ascend",
      turning: "hover",
      hovering: "hover",
      quivering: "quiver",
      diving: "plunge",
    }),
    attackMotions: ["quiver", "plunge"],
    input: null,
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state === "rising" || enemy.state === "quivering" || enemy.state === "diving",
    }),
    carrier: null,
    lantern: null,
    // Larger than life: the user found the gnats hard to see (104.0).
    size: () => 1.35,
    // In the soil, it has no picture. Out of the soil, it fades in.
    opacity: (enemy) =>
      enemy.state === "warning" ? 0 : Math.min(1, Math.max(0, (enemy.y - SOIL_Y - 30) / 70)),
    // Bits of its dark body and its smoky wings.
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [new Color(FUNGUS_GNAT_COLORS.body), new Color(FUNGUS_GNAT_COLORS.wing)],
      size: 4,
      fall: 300,
    },
  },
  potatobeetle: {
    figure: potatobeetle,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      playing: "hover",
      holding: "hold",
      touching: "touch",
      winding: "windup",
      smashing: "smash",
      dazed: "dazed",
    }),
    attackMotions: ["hold", "touch", "windup", "smash", "dazed"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    // It plays a part in each picture of its game: its stripes and its sweatband must be easy to see.
    size: () => 1.3,
    deathSeconds: 0.7,
    // Bits of its striped covers and its orange shield.
    splinters: {
      ...SPLINTERS,
      count: 11,
      colors: [
        new Color(POTATO_BEETLE_COLORS.cover),
        new Color(POTATO_BEETLE_COLORS.stripe),
        new Color(POTATO_BEETLE_COLORS.shield),
      ],
    },
  },
  froghopper: {
    figure: froghopper,
    motion: byState({
      waiting: "leap",
      sitting: "sit",
      crouching: "crouch",
      leaping: "leap",
      landing: "land",
    }),
    attackMotions: ["crouch", "leap"],
    input: null,
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state === "leaping" || enemy.state === "crouching",
    }),
    carrier: null,
    lantern: null,
    // High in its leap, it is nearer to the camera.
    size: (enemy) => 1 + 0.55 * heightOfHopper(enemy),
    deathSeconds: 0.75,
    // Splinters of its brown wing covers and its cream bands.
    splinters: {
      ...SPLINTERS,
      count: 11,
      colors: [
        new Color(FROGHOPPER_COLORS.wing),
        new Color(FROGHOPPER_COLORS.band),
        new Color(FROGHOPPER_COLORS.head),
      ],
    },
  },
  weaver: {
    figure: weaver,
    motion: WEB_SPIDER_MOTION,
    attackMotions: ["threat", "bite"],
    input: null,
    // On its thread and on its web, it runs fast: the figure follows its way at once. In its hub, it turns slowly to
    // Seven.
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state !== "sitting" && enemy.state !== "mending",
    }),
    carrier: null,
    lantern: null,
    // Its rust brown back body, its pale cross and its dark legs.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#8a4b26"), new Color("#f3e6c4"), new Color("#24140d")],
    },
  },
  argiope: {
    figure: argiope,
    motion: WEB_SPIDER_MOTION,
    attackMotions: ["threat", "bite"],
    input: null,
    seenFromAbove: (enemy) => ({
      front: enemy,
      atOnce: enemy.state !== "sitting" && enemy.state !== "mending",
    }),
    carrier: null,
    lantern: null,
    // Its yellow, black and white bands.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#f2c623"), new Color("#1c1714"), new Color("#f7f4ea")],
    },
  },
  mother: {
    figure: mother,
    // She hangs on her thread all the time.
    motion: () => "lower",
    attackMotions: [],
    input: null,
    // Her head points down along her thread: the figure follows it at once.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    // She hangs on her thread from its point over the top edge.
    carrier: (enemy) =>
      enemy.state === "waiting"
        ? null
        : { kind: "thread", from: { x: enemy.anchorX, y: ANCHOR_TOP } },
    lantern: null,
    // Grey-brown, her pale stripe and her dark legs.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#7a6a5a"), new Color("#d9ccb4"), new Color("#2a221c")],
    },
  },
  eggsac: {
    figure: eggsac,
    motion: () => "ripen",
    attackMotions: [],
    input: (enemy) => ({
      ripe: Math.min((enemy.stateTicks * TICK_SECONDS) / EGGSAC.ripeSeconds, 1),
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Bits of white silk.
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [new Color("#f4f1e6"), new Color("#e2ddd0"), new Color("#cfc6a8")],
      fall: 200,
    },
  },
  spiderling: {
    figure: spiderling,
    motion: () => "crawl",
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    // Yellow and dark.
    splinters: {
      ...SPLINTERS,
      count: 6,
      size: 4,
      colors: [new Color("#f0c93a"), new Color("#2a221c"), new Color("#efe0a8")],
    },
  },
  // The boss of the tutorial: it eats, rears up and spits. In its second phase, it looks angry.
  bigcaterpillar: {
    figure: bigCaterpillar,
    motion: byState({
      waiting: "eat",
      entering: "eat",
      noticing: "notice",
      roaring: "roar",
      raging: "rage",
      calling: "drum",
      eating: "eat",
      rearing: "rear",
      spitting: "spit",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: ["eat", "notice", "roar", "rage", "drum", "rear", "spit"],
    input: (boss) => ({
      angry: boss.phase > 1,
      swing: boss.swing,
      // A hit on its weak spot makes it flinch fully, another hit only a little.
      ...bossInput(boss),
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Many green bits and pieces of its leaf.
    splinters: {
      ...SPLINTERS,
      count: 40,
      size: 10,
      fastest: 560,
      seconds: 0.9,
      colors: [new Color("#8fcf5a"), new Color("#6aa83d"), new Color("#4e8f3a")],
    },
  },
  // The mini boss of chapter 1: it hovers, squeezes, tosses, slams and leaps. In its leap it gets larger: it is near
  // the camera at the top of its jump.
  seedcracker: {
    figure: seedCracker,
    motion: byState({
      waiting: "munch",
      entering: "munch",
      noticing: "notice",
      rising: "surface",
      roaring: "roar",
      raging: "roar",
      hovering: "idle",
      squeezing: "squeeze",
      cracked: "crack",
      winding: "wind",
      tossed: "toss",
      slamming: "slam",
      shaking: "shake",
      crouching: "crouch",
      leaping: "leap",
      dazed: "dazed",
      returning: "idle",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: [
      "idle",
      "munch",
      "notice",
      "rise",
      "roar",
      "squeeze",
      "crack",
      "wind",
      "toss",
      "slam",
      "shake",
      "crouch",
      "leap",
      "dazed",
    ],
    input: (boss) => ({ angry: boss.phase > 1, ...bossInput(boss) }),
    // On its pile it is smaller (far from the camera, on the floor); in its leap it is larger (near the camera).
    size: (boss) =>
      (1 + SEED_CRACKER.leap.high * boss.lift) *
      (1 - SEED_CRACKER.entrance.sitting * (1 - boss.up)),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Golden grains, the red-brown of its head and dark bits of its body.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 10,
      fastest: 600,
      seconds: 1,
      colors: [
        new Color("#d9a955"),
        new Color("#ffd27a"),
        new Color("#c4532a"),
        new Color("#fff1c8"),
        new Color("#a3401f"),
      ],
    },
  },
  // A big seed spins in its flight: the player sees it from above, turned by its spin.
  bigseed: {
    figure: bigSeed,
    motion: byState({ flying: "fly" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (seed) => ({
      front: { x: seed.x, y: seed.y, aimX: Math.cos(seed.spin), aimY: Math.sin(seed.spin) },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // It cracks into golden pieces.
    splinters: {
      ...SPLINTERS,
      count: 14,
      size: 7,
      colors: [new Color("#d9a955"), new Color("#b07c34"), new Color("#fff1c8")],
    },
  },
  // A prototype of a mini boss: she glides, fans out and throws her leaf blades, cuts new ones, and spins. On her pile
  // in her entrance she is smaller (far from the camera).
  giantcutter: {
    figure: giantCutter,
    motion: byState({
      waiting: "cutleaf",
      entering: "cutleaf",
      noticing: "notice",
      rising: "surface",
      roaring: "roar",
      raging: "roar",
      gliding: "idle",
      winding: "wind",
      throwing: "throw",
      whetting: "whet",
      spinning: "spin",
      whirling: "spin",
      dizzy: "dizzy",
      returning: "idle",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: [
      "idle",
      "cutleaf",
      "notice",
      "rise",
      "roar",
      "wind",
      "throw",
      "whet",
      "spin",
      "dizzy",
    ],
    input: (boss) => ({ angry: boss.phase > 1, ...bossInput(boss) }),
    size: (boss) => 1 - GIANT_CUTTER.entrance.sitting * (1 - boss.up),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Green bits of leaves, the rust of her head and dark bits of her body.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 10,
      fastest: 600,
      seconds: 1,
      colors: [
        new Color("#6aa83d"),
        new Color("#a6d870"),
        new Color("#d9733a"),
        new Color("#fff1c8"),
        new Color("#b4562a"),
      ],
    },
  },
  // A leaf blade of the giant leafcutter whirls in its flight: the player sees it from above, turned by its spin.
  leafblade: {
    figure: leafBlade,
    motion: byState({ flying: "fly" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (blade) => ({
      front: { x: blade.x, y: blade.y, aimX: Math.cos(blade.spin), aimY: Math.sin(blade.spin) },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // It tears into green bits.
    splinters: {
      ...SPLINTERS,
      count: 12,
      size: 6,
      colors: [new Color("#8fcf52"), new Color("#6aa83d"), new Color("#e2f5c4")],
    },
  },
  // A prototype of a mini boss: the player sees her from above, her head along her way (at once while she aims and
  // sprints). On the floor in her entrance she is smaller.
  bulletant: {
    figure: bulletAnt,
    motion: byState({
      waiting: "lurk",
      entering: "lurk",
      noticing: "notice",
      rising: "surface",
      roaring: "roar",
      raging: "roar",
      stalking: "idle",
      aiming: "aim",
      sprinting: "sprint",
      turning: "turn",
      returning: "idle",
      panting: "pant",
      rearing: "rear",
      spraying: "spray",
    }),
    attackMotions: [
      "idle",
      "lurk",
      "notice",
      "rise",
      "roar",
      "aim",
      "sprint",
      "turn",
      "pant",
      "rear",
      "spray",
    ],
    input: (boss) => ({ angry: boss.phase > 1, ...bossInput(boss) }),
    size: (boss) => 1 - BULLET_ANT.entrance.sitting * (1 - boss.up),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY },
      atOnce: lineOf(boss) !== null,
    }),
    carrier: null,
    lantern: null,
    // Pieces of her black armor with a red shine, and pink drops of venom: bright pieces show on the dark floor.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 10,
      fastest: 600,
      seconds: 1,
      colors: [
        new Color("#ff7ab8"),
        new Color("#ffb0d4"),
        new Color("#c4452a"),
        new Color("#fff1c8"),
        new Color("#5a2a22"),
      ],
    },
  },
  // The boss of chapter 2: the player sees him from above. His figure has its head at -y: its front is his back.
  stagbeetle: {
    figure: stagBeetle,
    motion: byState({
      waiting: "lick",
      entering: "lick",
      noticing: "notice",
      rising: "surface",
      roaring: "roar",
      raging: "roar",
      walking: "idle",
      opening: "open",
      lunging: "lunge",
      biting: "snap",
      stuck: "stuck",
      returning: "idle",
      hooking: "hook",
      tossing: "toss",
      centering: "idle",
      rearing: "rear",
      stamping: "stamp",
      dipping: "dip",
      flinging: "fling",
      unfolding: "unfold",
      leaving: "fly",
      aiming: "fly",
      charging: "fly",
      arriving: "fly",
      folding: "retract",
    }),
    // No hit hides a motion of the boss: he has no motion "hit". He flinches through his input (`hurt`).
    attackMotions: stagBeetle.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      plates: boss.plates,
      // In his last phase, the fork of one antler is broken off.
      wear: boss.phase === 5 ? 1 : 0,
      ...bossInput(boss),
    }),
    size: (boss) => 1 - STAG_BEETLE.entrance.sitting * (1 - boss.up),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: lineOf(boss) !== null,
    }),
    carrier: null,
    lantern: null,
    // Pieces of his antlers and his chestnut covers, splinters of wood, and drops of sap.
    splinters: {
      ...SPLINTERS,
      count: 52,
      size: 11,
      fastest: 640,
      seconds: 1.1,
      colors: [
        new Color("#b9502a"),
        new Color("#8a3b18"),
        new Color("#f0cfa0"),
        new Color("#e08a3c"),
        new Color("#3d2a2c"),
      ],
    },
  },
  waspqueen: {
    figure: waspQueen,
    motion: byState({
      waiting: "climb",
      entering: "climb",
      noticing: "climb",
      rising: "climb",
      saluting: "salute",
      roaring: "roar",
      raging: "roar",
      hovering: "idle",
      aiming: "guard",
      lunging: "lunge",
      feinting: "lunge",
      recovering: "brake",
      returning: "idle",
      panting: "pant",
      curling: "curl",
      stinging: "shoot",
      raising: "lift",
      parrying: "parry",
      conducting: "conduct",
      building: "build",
      commanding: "command",
    }),
    // No hit hides a motion of the boss: she has no motion "hit". She flinches through her input (`hurt`).
    attackMotions: waspQueen.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      // Her crown breaks, then her wings tear, then her crown is gone.
      wear: Math.max(0, boss.phase - 2),
      ...bossInput(boss),
    }),
    size: (boss) => 1 - WASP_QUEEN.entrance.sitting * (1 - boss.up),
    // Under the cap of her cell, only the cap shows.
    opacity: (boss) => (isUnderCap(boss) ? 0 : 1),
    // She flies over her walls and her guard.
    depth: () => 20,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: lineOf(boss) !== null,
    }),
    carrier: null,
    lantern: null,
    // Her body becomes gray paper that tears: the scraps blow away. A few chips of black and yellow are between them.
    splinters: {
      ...SPLINTERS,
      count: 60,
      size: 12,
      fastest: 620,
      seconds: 1.5,
      fall: 120,
      colors: [...PAPER_COLORS, new Color("#2a2226"), new Color("#f2b21b")],
    },
  },
  // One wasp of her guard.
  waspguard: {
    figure: waspGuard,
    motion: byState({
      waiting: "hatch",
      hatching: "hatch",
      flying: "idle",
      aiming: "aim",
      thrusting: "thrust",
    }),
    attackMotions: ["hatch", "aim", "thrust"],
    input: null,
    seenFromAbove: (enemy) => ({
      front: { x: enemy.x, y: enemy.y, aimX: -enemy.aimX, aimY: -enemy.aimY },
      atOnce: enemy.state === "thrusting",
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#f2b21b"), new Color("#2a2226"), new Color("#cfc6b6")],
    },
  },
  // The boss of chapter 4. In her entrance only her mirror image shows (`mosquito-mirror-view.ts`). Then she comes down to
  // the water: she gets smaller, because she was near the camera.
  giantmosquito: {
    figure: giantMosquito,
    motion: byState({
      waiting: "idle",
      entering: "idle",
      descending: "descend",
      roaring: "roar",
      raging: "roar",
      hovering: "idle",
      aiming: "aim",
      striking: "stab",
      stuck: "trapped",
      returning: "idle",
      opening: "needles",
      shooting: "shoot",
      gathering: "glide",
      gliding: "glide",
      raising: "fan",
      slapping: "slap",
      breathing: "breathe",
      singing: "sing",
      misting: "breathe",
      dancing: "idle",
      posing: "aim",
      thrusting: "stab",
      dizzy: "dizzy",
      sinking: "aim",
      drinking: "drink",
      spilling: "dizzy",
      threading: "aim",
      sewing: "sew",
      panting: "dizzy",
    }),
    attackMotions: giantMosquito.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      // Her eggs show, then they are gone, then her wings lose their scales, then they tear.
      wear: boss.phase === 5 ? 3 : boss.phase === 4 ? 2 : boss.phase === 1 ? 0 : 1,
      ripe: boss.belly,
      stolen: boss.stolen,
      ...bossInput(boss),
    }),
    size: (boss) => (boss.state === "descending" ? 1 + 0.75 * (1 - boss.up) ** 1.5 : 1),
    opacity: (boss) =>
      isOnlyImage(boss)
        ? 0
        : boss.state === "descending"
          ? Math.min(boss.up * 2.2, 1)
          : boss.state === "misting"
            ? 1 - 0.75 * Math.sin(misted(boss) * Math.PI)
            : 1,
    depth: () => 20,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state !== "hovering",
    }),
    carrier: null,
    lantern: null,
    // Her shell in black and silver: the juice of her belly is a fountain of its own (`giantmosquito-effects.ts`).
    splinters: {
      ...SPLINTERS,
      count: 26,
      size: 9,
      fastest: 420,
      seconds: 1.1,
      colors: [new Color("#191c2b"), new Color("#343a55"), new Color("#dfe7f5")],
    },
  },
  // Her doubles: the same figure, a little pale, with the light of the mist. They have no mirror image.
  mosquitodouble: {
    figure: giantMosquito,
    motion: byState({
      waiting: "idle",
      dancing: "idle",
      posing: "aim",
      thrusting: "stab",
      fading: "idle",
    }),
    attackMotions: giantMosquito.motions.map((motion) => motion.name),
    input: () => ({ angry: true, wear: 2 }),
    opacity: (double) =>
      double.state === "fading"
        ? Math.max(1 - (double.stateTicks * TICK_SECONDS) / DOUBLE_FADE_SECONDS, 0)
        : 1,
    depth: () => 10,
    seenFromAbove: (double) => ({
      front: { x: double.x, y: double.y, aimX: -double.aimX, aimY: -double.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 40,
      size: 7,
      colors: [new Color("#2b3048"), new Color("#8f9cba"), new Color("#dfe7f5")],
    },
    deathSeconds: 0.15,
  },
  eggraft: {
    figure: eggRaft,
    motion: byState({ waiting: "swim", falling: "fall", swimming: "swim" }),
    attackMotions: ["fall"],
    input: (raft) => ({ ripe: ripeness(raft) }),
    depth: () => -40,
    seenFromAbove: (raft) => ({
      front: { x: raft.x, y: raft.y, aimX: Math.cos(raft.turn), aimY: Math.sin(raft.turn) },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [new Color("#4b4463"), new Color("#6d6690"), new Color("#c9c3e6")],
    },
  },
  wriggler: {
    figure: wriggler,
    motion: byState({ waiting: "swim", swimming: "swim", hanging: "hang" }),
    attackMotions: ["swim", "hang"],
    input: null,
    depth: () => -40,
    seenFromAbove: (larva) => ({ front: larva, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#d9a37c"), new Color("#a8694e"), new Color("#f5dcc4")],
    },
  },
  hatchling: {
    figure: hatchling,
    motion: byState({
      waiting: "dry",
      drying: "dry",
      rising: "hover",
      aiming: "aim",
      warning: "warn",
      stinging: "dive",
    }),
    attackMotions: ["dry", "aim", "warn", "dive"],
    input: null,
    seenFromAbove: (young) => ({ front: young, atOnce: lineOf(young) !== null }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#7f86b8"), new Color("#ffffff"), new Color("#ffd0d6")],
    },
  },
  mantis: {
    figure: mantis,
    motion: byState({
      waiting: "stem",
      entering: "stem",
      noticing: "notice",
      rising: "unfold",
      roaring: "roar",
      raging: "rage",
      lurking: "pray",
      walking: "walk",
      aligning: "walk",
      cocking: "cock",
      striking: "strike",
      recovering: "recover",
      leaping: "leap",
      rearing: "rear",
      rattling: "rattle",
      closing: "close",
      laying: "lay",
      grooming: "groom",
    }),
    // No hit hides a motion of the boss: she flinches through her input (`hurt`).
    attackMotions: mantis.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      // She loses the tip of an antenna in phase 4, and the tip of a wing cover in phase 5.
      wear: boss.phase === 5 ? 2 : boss.phase === 4 ? 1 : 0,
      mantis: { head: boss.head, reach: boss.reach, air: boss.air },
      ...bossInput(boss),
    }),
    // In a leap she is near the camera.
    size: (boss) => 1 + MANTIS_HIGH * boss.air,
    depth: () => 20,
    // Her head is at -y of her figure.
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 26,
      size: 9,
      seconds: 1.1,
      colors: [new Color("#6f9036"), new Color("#465f22"), new Color("#a9bd62")],
    },
  },
  ootheca: {
    figure: ootheca,
    motion: byState({ waiting: "grow", growing: "grow", ripening: "rest" }),
    attackMotions: ["grow"],
    input: (egg) => ({ ripe: ripeOf(egg) }),
    depth: () => -30,
    seenFromAbove: (egg) => ({
      front: { x: egg.x, y: egg.y, aimX: egg.aimX, aimY: egg.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#cdb88c"), new Color("#9c8458"), new Color("#ece0bf")],
    },
  },
  mantisnymph: {
    figure: mantisNymph,
    motion: (nymph) => (nymph.delayTicks > 0 ? "hatch" : "hop"),
    attackMotions: ["hop", "hatch"],
    input: null,
    seenFromAbove: (nymph) => ({ front: nymph, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 8,
      size: 4,
      colors: [new Color("#a9c46a"), new Color("#6f8c3c"), new Color("#2b2a22")],
    },
  },
  // The boss of chapter 7. His plates crack and break off (`plateStage()`), and in phase 5 one of his lances is broken.
  greenknight: {
    figure: greenKnight,
    motion: byState({
      waiting: "fly",
      entering: "fly",
      noticing: "notice",
      greeting: "greet",
      roaring: "roar",
      raging: "rage",
      guarding: "guard",
      saluting: "salute-fast",
      leveling: "level",
      riding: "ride",
      wheeling: "ride",
      returning: "tired",
      tumbling: "tumble",
      fallen: "fallen",
      crouching: "crouch",
      soaring: "fly",
      landed: "land",
      hopping: "hop",
      winding: "wind",
      swinging: "swing",
      stuck: "stuck",
      reeling: "reel",
      lifting: "lift",
      singing: "sing",
      calling: "call",
      aiming: "aim",
      kneeling: "kneel",
    }),
    // No hit hides a motion of the boss: he flinches through his input (`hurt`).
    attackMotions: greenKnight.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      wear: boss.phase === 5 ? 1 : 0,
      knight: {
        head: boss.head,
        air: boss.air,
        plates: {
          helm: plateStage(boss, "helm"),
          collar: plateStage(boss, "collar"),
          right: plateStage(boss, "right"),
          left: plateStage(boss, "left"),
          croup: plateStage(boss, "croup"),
        },
      },
      ...bossInput(boss),
    }),
    size: (boss) => 1 + KNIGHT_HIGH * boss.air ** 1.5,
    opacity: knightClear,
    depth: (boss) => 20 + (isKnightAloft(boss) ? 60 : 60 * boss.air),
    // His head is at -y of his figure.
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 30,
      size: 9,
      seconds: 1.2,
      colors: [new Color("#4d7f31"), new Color("#46543a"), new Color("#7d6430")],
    },
  },
  knightsquire: {
    figure: knightSquire,
    motion: byState({ waiting: "leap", hopping: "leap", saluting: "salute", resting: "sit" }),
    attackMotions: ["leap", "salute"],
    input: null,
    size: (squire) => 1 + 0.35 * squire.air,
    depth: (squire) => 4 + 20 * squire.air,
    seenFromAbove: (squire) => ({ front: squire, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 12,
      size: 5,
      colors: [new Color("#86ad4c"), new Color("#4d5a41"), new Color("#6a4a2a")],
    },
  },
  // The boss of chapter 8. Her web, her shadow and her thread are in `greatweaver-web-view.ts` and `greatweaver-marks-view.ts`.
  greatweaver: {
    figure: greatWeaver,
    motion: byState({
      waiting: "stand",
      entering: "stand",
      noticing: "notice",
      roaring: "roar",
      raging: "rage",
      standing: "stand",
      walking: "stand",
      plucking: "pluck",
      ringing: "pluck",
      bracing: "brace",
      rushing: "rush",
      braking: "stand",
      panting: "pant",
      hanging: "hang",
      throwing: "throw",
      mending: "spin",
      crouching: "crouch",
      soaring: "soar",
      landed: "land",
      pouring: "shake",
    }),
    // No hit hides a motion of the boss: she flinches through her input (`hurt`).
    attackMotions: greatWeaver.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      weaver: weaverLook(boss),
      ...bossInput(boss),
    }),
    size: (boss) => weaverDepth(boss) * (1 + WEAVER_HIGH * boss.air),
    // Near the camera she does not cover the field. Deep in the shaft, the dark has her.
    opacity: (boss) =>
      isWeaverComing(boss) ? clamp(boss.up * 1.7 - 0.08, 0, 1) : 1 - 0.62 * boss.air ** 2,
    depth: (boss) =>
      isWeaverComing(boss) && boss.up < 0.82 ? WEAVER_UNDER_WEB : 20 + 130 * boss.air,
    // Her head is at -y of her figure.
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 20,
      size: 7,
      seconds: 1.2,
      colors: [new Color("#4b382c"), new Color("#a3917a"), new Color("#7d2f1c")],
    },
  },
  weavernet: {
    figure: weaverNet,
    motion: byState({ waiting: "fly", flying: "fly", lying: "lie", fading: "fade" }),
    attackMotions: ["fly", "fade"],
    input: null,
    size: (net) => 1 + 0.8 * weaverBow(net),
    depth: (net) => (net.state === "flying" ? 40 : -30),
    opacity: (net) =>
      net.state === "fading"
        ? 1 - clamp(net.stateTicks / ticksOf(WEAVER_NET.fadeSeconds), 0, 1)
        : 1,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: { ...SPLINTERS, count: 14, colors: WEAVER_SILK },
  },
  weavercocoon: {
    figure: weaverCocoon,
    motion: byState({ waiting: "fly", flying: "fly", ripening: "ripen" }),
    attackMotions: ["fly"],
    input: (cocoon) => ({ ripe: cocoonRipe(cocoon) }),
    size: (cocoon) => 1 + 0.8 * weaverBow(cocoon),
    depth: (cocoon) => (cocoon.state === "flying" ? 40 : -20),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: { ...SPLINTERS, count: 18, colors: WEAVER_SILK },
  },
  weaverling: {
    figure: weaverling,
    motion: byState({
      waiting: "run",
      running: "run",
      scattering: "run",
      hunting: "run",
      leaving: "run",
    }),
    attackMotions: [],
    input: null,
    // While it waits, it still sits on her back.
    opacity: (young) => (young.delayTicks > 0 ? 0 : clamp(young.stateTicks / ticksOf(0.12), 0, 1)),
    seenFromAbove: (young) => ({ front: young, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 7,
      size: 4,
      colors: [new Color("#a3917a"), new Color("#7d2f1c"), new Color("#241a15")],
    },
  },
  knightshield: {
    figure: knightShield,
    motion: byState({
      waiting: "hold",
      held: "hold",
      stowed: "hold",
      flying: "spin",
      homing: "spin",
    }),
    attackMotions: ["spin"],
    input: (shield) => ({ wear: 1 - shield.hitPoints / KNIGHT_SHIELD.hitPoints }),
    opacity: shieldClear,
    // In front of his lances.
    depth: () => 60,
    seenFromAbove: (shield) => ({ front: shield, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 24,
      size: 9,
      seconds: 1,
      colors: [new Color("#46543a"), new Color("#7d6430"), new Color("#76856a")],
    },
  },
  // The end boss of chapter 9. The sim gives the shape of his body: his snout, his spines, his ball and the leaves over him.
  thornking: {
    figure: thornKing,
    motion: byState({
      waiting: "doze",
      entering: "doze",
      noticing: "notice",
      roaring: "roar",
      raging: "rage",
      guarding: "guard",
      crawling: "crawl",
      sniffing: "sniff",
      sneezing: "sneeze",
      dazed: "dazed",
      heaving: "heave",
      shivering: "shiver",
      rippling: "ripple",
      curling: "curl",
      rolling: "roll",
      bouncing: "bounce",
      tumbling: "tumble",
      flipped: "flipped",
      uncurling: "uncurl",
      sinking: "sink",
      hunting: "hunt",
      homing: "hunt",
      breaching: "breach",
      flinging: "scoop",
      panting: "pant",
    }),
    // No hit hides a motion of the boss: he flinches through his input (`hurt`).
    attackMotions: thornKing.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      thorns: {
        ...{ head: boss.head, snout: boss.snout, quills: boss.quills, waves: thornWaves(boss) },
        ...{
          curl: boss.curl,
          roll: boss.roll,
          belly: boss.belly,
          dug: boss.dug,
          cover: boss.cover,
        },
        tickle: boss.state === "sniffing" ? boss.tickle / THORN_KING.sniff.tickle : 0,
        glow: boss.phase === 5 ? 1 : 0,
      },
      ...bossInput(boss),
    }),
    // His head is at -y of his figure.
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 34,
      size: 9,
      seconds: 1.3,
      colors: [new Color("#33241b"), new Color("#8a6d4c"), new Color("#7a3a20")],
    },
  },
  // The second mini boss of chapter 6. Its snake heads rear from the tips of its fore wings (`cobraPose()`), and its
  // wings are torn in phase 3.
  atlasmoth: {
    figure: atlasMoth,
    motion: byState({
      waiting: "rest",
      entering: "rest",
      noticing: "wake",
      rising: "takeoff",
      roaring: "roar",
      raging: "rage",
      hovering: "hover",
      returning: "hover",
      lifting: "gather",
      beating: "flap",
      rearing: "hood",
      striking: "hood",
      recoiling: "hood",
      shivering: "shiver",
      shadowing: "soar",
      falling: "drop",
      displaying: "display",
      circling: "circle",
      aiming: "aim",
      diving: "plunge",
      grounded: "crash",
      lured: "flutter",
      fluttering: "flutter",
      dazed: "dazed",
    }),
    attackMotions: atlasMoth.motions.map((motion) => motion.name),
    input: (boss) => {
      const cobra = cobraPose(boss);
      return {
        angry: boss.phase > 1,
        wear: boss.phase === 3 ? 1 : 0,
        tilt: cobra?.side ?? 0,
        open: cobra?.rear ?? 0,
        arm: cobra?.turn ?? 0,
        ...bossInput(boss),
      };
    },
    size: atlasMothHeight,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state === "diving" || boss.state === "striking",
    }),
    carrier: null,
    lantern: null,
    // Pieces of its red brown wings, of its cream bands and of its lilac tips.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 11,
      fastest: 640,
      seconds: 1.2,
      fall: 160,
      colors: [
        new Color("#8c3a22"),
        new Color("#c0603a"),
        new Color("#ecdcb8"),
        new Color("#c9a0b2"),
        new Color("#d8a24e"),
      ],
    },
  },
  // The second mini boss of chapter 7. In its jump over the post, it is near the camera; in its hole, it is small.
  blackbiker: {
    figure: blackBiker,
    motion: byState({
      waiting: "idle",
      entering: "idle",
      noticing: "arrive",
      roaring: "roar",
      raging: "rage",
      idling: "idle",
      revving: "rev",
      racing: "race",
      braking: "brake",
      skidding: "skid",
      crashed: "crash",
      aiming: "rev",
      ramming: "ram",
      parking: "rev",
      burning: "burn",
      landing: "race",
      gnawing: "gnaw",
      inside: "peek",
      looking: "peek",
      whistling: "whistle",
    }),
    attackMotions: blackBiker.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      tilt: bikerLean(boss),
      wear: bikerSlip(boss),
      open: boss.phase === 3 ? 1 : 0,
      ...bossInput(boss),
    }),
    size: bikerHeight,
    opacity: bikerOpacity,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state !== "idling",
    }),
    carrier: null,
    lantern: null,
    // Pieces of black lacquer, of violet wings and of leather, and some studs.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 11,
      fastest: 660,
      seconds: 1.2,
      fall: 160,
      colors: [
        new Color("#211c2b"),
        new Color("#584b80"),
        new Color("#8f82b8"),
        new Color("#4a2f26"),
        new Color("#b9b4bd"),
      ],
    },
  },
  // The first mini boss of chapter 8. His head looks at the noise, and his feelers point at it.
  watchman: {
    figure: watchman,
    motion: byState({
      waiting: "sit",
      entering: "sit",
      noticing: "wake",
      roaring: "roar",
      raging: "rage",
      standing: "idle",
      listening: "listen",
      charging: "charge",
      braking: "brake",
      bumped: "dizzy",
      stunned: "back",
      returning: "idle",
      stomping: "stomp",
      groping: "grope",
      echoing: "echo",
      toppling: "rage",
    }),
    attackMotions: watchman.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      gait: boss.gait,
      watchman: { right: boss.right, left: boss.left, rise: watchmanRise(boss) },
      ...bossInput(boss),
    }),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Pieces of amber glass, thin dark legs, and some splinters of crystal.
    splinters: {
      ...SPLINTERS,
      count: 48,
      size: 11,
      fastest: 660,
      seconds: 1.3,
      fall: 180,
      colors: [
        new Color("#c47a3c"),
        new Color("#9a5426"),
        new Color("#5c2d17"),
        new Color("#e0ab74"),
        new Color("#9cc4b6"),
      ],
    },
  },
  // The crystals of his hall stand on the floor, under all other enemies.
  watchcrystal: {
    figure: watchCrystal,
    motion: byState({ waiting: "stand", standing: "stand", gone: "stand", growing: "stand" }),
    attackMotions: [],
    input: (crystal) => ({ open: crystalGrown(crystal), light: crystalRing(crystal) }),
    depth: () => -60,
    seenFromAbove: (crystal) => ({
      // Each one looks to another side: they are not copies.
      front: {
        x: crystal.x,
        y: crystal.y,
        ...(CRYSTAL_FRONTS[crystal.place % 3] ?? { aimX: 0, aimY: 1 }),
      },
      atOnce: true,
    }),
    deathSeconds: 0.6,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 40,
      size: 12,
      fastest: 560,
      seconds: 1,
      fall: 220,
      colors: [
        new Color("#8fb8ab"),
        new Color("#c4ddd2"),
        new Color("#4f7d73"),
        new Color("#6f9c90"),
      ],
    },
  },
  // The post of its fence lies on the ground, under all other enemies.
  bikerpost: {
    figure: bikerPost,
    motion: byState({ waiting: "lie", lying: "lie", rolling: "lie" }),
    attackMotions: [],
    input: (post) => ({
      wear: 1 - post.hitPoints / BIKER_POST.hitPoints,
      earth: post.gnawed.reduce((bits, hole) => bits + 2 ** hole, 0),
      ripe: post.occupied ? 1 : 0,
      rollX: (1 - rollPart(post)) * 9,
    }),
    depth: () => -60,
    seenFromAbove: (post) => ({
      front: { x: post.x, y: post.y, aimX: -Math.sin(post.angle), aimY: Math.cos(post.angle) },
      atOnce: true,
    }),
    deathSeconds: 0.6,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 40,
      size: 12,
      fastest: 560,
      seconds: 1,
      fall: 220,
      colors: [
        new Color("#8d8577"),
        new Color("#b7ad99"),
        new Color("#c9a071"),
        new Color("#5d5549"),
      ],
    },
  },
  // A small bee of its gang.
  // The second mini boss of chapter 8. Out of the field, only his shadow shows (`count-marks-view.ts`).
  count: {
    figure: count,
    motion: byState({
      waiting: "count-rest",
      entering: "count-rest",
      noticing: "count-wake",
      rising: "count-unfurl",
      roaring: "roar",
      raging: "rage",
      hovering: "hover",
      inhaling: "count-inhale",
      crying: "count-cry",
      pointing: "count-point",
      striking: "count-dive",
      landing: "hover",
      puzzled: "count-puzzled",
      wrapping: "count-shroud",
      closed: "count-shroud",
      sweeping: "count-sweep",
      bared: "count-bared",
      leaving: "count-climb",
      shadowing: "count-swoop",
      swooping: "count-swoop",
      tracking: "count-point",
      lunging: "count-dive",
      panting: "count-pant",
      calling: "count-call",
      climbing: "count-climb",
      hanging: "count-hang",
      loosening: "count-loosen",
      falling: "count-plunge",
      kneeling: "count-kneel",
      reeling: "count-reel",
      stunned: "count-stunned",
      returning: "hover",
    }),
    attackMotions: count.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      wear: boss.phase === 3 ? 1 : 0,
      tilt: boss.side,
      ...bossInput(boss),
    }),
    size: countHeight,
    opacity: (boss) => (boss.state === "shadowing" ? 0 : 1),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Shreds of his cape, wine red and dusky, and tufts of silver fur.
    splinters: {
      ...SPLINTERS,
      count: 46,
      size: 12,
      fastest: 620,
      seconds: 1.3,
      fall: 140,
      colors: [
        new Color("#8a1a2c"),
        new Color("#5a1020"),
        new Color("#6e4a56"),
        new Color("#cfc6bb"),
      ],
    },
  },
  // A friend: it does no harm. Its dust is in `count-marks-view.ts`.
  countmoth: {
    figure: countMoth,
    motion: () => "fly",
    attackMotions: [],
    input: null,
    size: () => 1.9,
    seenFromAbove: (moth) => ({
      front: { x: moth.x, y: moth.y, ...countCarried(moth) },
      atOnce: false,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 16,
      size: 7,
      fall: 60,
      seconds: 0.9,
      colors: [new Color("#e8a05a"), new Color("#c97a42"), new Color("#f3dcb6")],
    },
  },
  countbat: {
    figure: countBat,
    motion: () => "fly",
    attackMotions: [],
    input: null,
    size: () => 1.45,
    seenFromAbove: (bat) => ({
      front: { x: bat.x, y: bat.y, aimX: -bat.aimX, aimY: -bat.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 9,
      size: 6,
      colors: [new Color("#4a3038"), new Color("#7d4a5c"), new Color("#2a1c22")],
    },
  },
  bikerbee: {
    figure: bikerBee,
    motion: byState({
      waiting: "circle",
      riding: "ride",
      wheeling: "circle",
      aiming: "aim",
      darting: "dart",
    }),
    attackMotions: ["aim", "dart"],
    input: null,
    size: () => 1.75,
    seenFromAbove: (bee) => ({
      front: { x: bee.x, y: bee.y, aimX: -bee.aimX, aimY: -bee.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#211c2b"), new Color("#584b80"), new Color("#9c3a38")],
    },
  },
  // The first mini boss of chapter 7. In the closed bud she is small. At the start of phase 3, she rips off her old shell.
  diva: {
    figure: diva,
    motion: (boss) =>
      boss.state === "raging" && boss.phase === 3 ? "moult" : DIVA_MOTIONS[boss.state],
    attackMotions: diva.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      diva: divaLook(boss),
      ...bossInput(boss),
    }),
    size: divaHeight,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state === "diving" || boss.state === "flying",
    }),
    carrier: null,
    lantern: null,
    // Pieces of her shell, of old gold, and of her clear wings.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 11,
      fastest: 640,
      seconds: 1.2,
      fall: 160,
      colors: [
        new Color("#a9c98f"),
        new Color("#cfe3b2"),
        new Color("#b48d3e"),
        new Color("#2c4a37"),
        new Color("#e8dfb8"),
      ],
    },
  },
  // The old shells of her chorus. Their blades of grass come from the side edges of the field.
  divachoir: {
    figure: divaChoir,
    motion: (shell) => (shell.ring > 0 ? "aria" : "hang"),
    attackMotions: ["aria"],
    input: (shell) => ({ ripe: 1 - shell.ring / DIVA_CHOIR.reach }),
    seenFromAbove: (shell) => ({
      front: { x: shell.x, y: shell.y, aimX: shell.x > 0 ? -1 : 1, aimY: -0.22 },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 16,
      size: 8,
      colors: [new Color("#9a7544"), new Color("#bf9a62"), new Color("#6d4e2a")],
    },
  },
  // The first mini boss of chapter 9. In the wood he is gone: `drillmaster-marks-view.ts` shows the tip of his drill.
  drillmaster: {
    figure: drillmaster,
    motion: byState({
      waiting: "idle",
      entering: "idle",
      noticing: "climb",
      roaring: "roar",
      raging: "rage",
      hovering: "idle",
      flying: "idle",
      setting: "bore",
      tunneling: "idle",
      seaming: "idle",
      bulging: "idle",
      bursting: "burst",
      jamming: "stuck",
      stuck: "stuck",
      sawing: "saw",
      loading: "load",
      knocking: "knock",
      breaking: "pry",
      rising: "idle",
      aiming: "dive",
      diving: "dive",
    }),
    attackMotions: drillmaster.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      open: drillSpin(boss),
      ripe: boss.deep ? 1 : 0,
      ...bossInput(boss),
    }),
    size: drillHeight,
    opacity: drillOpacity,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state === "setting" || boss.state === "bursting" || boss.state === "stuck",
    }),
    carrier: null,
    lantern: null,
    // Pieces of his shell in black and ochre, of his amber wings, of steel and of the red pencil.
    splinters: {
      ...SPLINTERS,
      count: 46,
      size: 11,
      fastest: 660,
      seconds: 1.2,
      fall: 160,
      colors: [
        new Color("#25201e"),
        new Color("#a98a47"),
        new Color("#6b4c2a"),
        new Color("#8d8c90"),
        new Color("#8c3a30"),
      ],
    },
  },
  // A grub in one of his holes: under him, over the hole.
  drillgrub: {
    figure: drillGrub,
    motion: byState({
      waiting: "sit",
      peeking: "peek",
      sitting: "sit",
      chewing: "chew",
      hiding: "hide",
    }),
    attackMotions: ["chew"],
    input: null,
    size: () => 1.5,
    depth: () => -40,
    seenFromAbove: (grub) => ({
      front: { x: grub.x, y: grub.y, aimX: -grub.aimX, aimY: -grub.aimY },
      atOnce: false,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#bda27c"), new Color("#8f7551"), new Color("#6a3d22")],
    },
  },
  // A log that rolls: it lies across its way, on the ground.
  drilllog: {
    figure: drillLog,
    motion: byState({ waiting: "rock", rocking: "rock", rolling: "roll" }),
    attackMotions: ["rock"],
    input: (log) => ({
      earth: log.piece === "core" ? 0 : log.piece === "solid" ? 1 : 2,
      wear: 1 - log.hitPoints / logLife(log),
      rollX: log.way / logRadius(log),
    }),
    depth: () => -50,
    seenFromAbove: (log) => ({
      front: { x: log.x, y: log.y, aimX: -log.aimX, aimY: -log.aimY },
      atOnce: true,
    }),
    deathSeconds: 0.4,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 34,
      size: 12,
      fastest: 520,
      seconds: 0.9,
      fall: 260,
      colors: [new Color("#a98359"), new Color("#c39f72"), new Color("#6d6052")],
    },
  },
  // One hexagon of her paper walls: the less life it has, the more torn it is.
  paperwall: {
    figure: paperWall,
    motion: byState({ waiting: "unfold", building: "unfold", sinking: "idle" }),
    attackMotions: ["unfold"],
    input: (enemy) => ({ wear: Math.floor(3 * (1 - enemy.hitPoints / PAPER_WALL.hitPoints)) }),
    depth: () => -30,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 16,
      size: 9,
      seconds: 0.9,
      fall: 260,
      colors: PAPER_COLORS,
    },
  },
  // The head of the giant centipede. Its segments are enemies of their own.
  centipede: {
    figure: centipede,
    motion: byState({
      waiting: "gnaw",
      entering: "gnaw",
      noticing: "notice",
      rising: "run",
      roaring: "roar",
      raging: "roar",
      returning: "crawl",
      crawling: "crawl",
      tensing: "tense",
      running: "run",
      rearing: "rear",
      spitting: "spit",
      gaping: "gape",
      eyeing: "tense",
      circling: "run",
      closing: "tense",
      biting: "bite",
      reeling: "reel",
      dizzy: "dizzy",
      digging: "run",
      hunting: "run",
      lurking: "run",
      bursting: "run",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: centipede.motions.map((motion) => motion.name),
    input: (boss) => ({ angry: boss.phase > 1, follower: false, ...bossInput(boss) }),
    // Its front part rises to the camera: it gets larger. Under the leaves, it is smaller and then out of sight.
    size: (boss) => (1 + 0.2 * boss.raised) * sizeInLeaves(boss.up),
    opacity: (boss) => clearInLeaves(boss.up),
    // Its head lies over its body.
    depth: (boss) => 14 + 40 * boss.raised,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.speed > 200,
    }),
    carrier: null,
    lantern: null,
    // Pieces of its red-brown armor, its orange legs, and drops of its pink venom.
    splinters: {
      ...SPLINTERS,
      count: 48,
      size: 10,
      fastest: 640,
      seconds: 1.1,
      colors: [
        new Color("#b23a1c"),
        new Color("#7d2413"),
        new Color("#d56a26"),
        new Color("#ea7f4a"),
        new Color("#ff2e88"),
      ],
    },
  },
  // A segment of its body: it follows the head, its legs move in a wave.
  centipedesegment: {
    figure: centipedeSegment,
    motion: byState({ waiting: "crawl", calm: "crawl", crawling: "crawl" }),
    attackMotions: ["crawl"],
    input: (segment) => ({
      gait: segment.gait,
      ripe: segment.glow,
      wear: segment.tail ? 1 : 0,
    }),
    size: (segment) => (1 + 0.16 * segment.raised) * sizeInLeaves(segment.up),
    opacity: (segment) => clearInLeaves(segment.up),
    // The plates lie over each other as the tiles of a roof: the front one is on top.
    depth: (segment) => -4 * segment.place + 30 * segment.raised,
    seenFromAbove: (segment) => ({
      front: { x: segment.x, y: segment.y, aimX: -segment.aimX, aimY: -segment.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 16,
      size: 8,
      colors: [new Color("#97301a"), new Color("#4a130c"), new Color("#d56a26")],
    },
  },
  // The body of the harvestman. It hangs high over the field: `harvestman-legs-view.ts` draws its legs.
  harvestman: {
    figure: harvestman,
    motion: byState({
      waiting: "hang",
      entering: "hang",
      noticing: "hang",
      descending: "notice",
      roaring: "roar",
      raging: "roar",
      strolling: "hang",
      stamping: "stamp",
      sweeping: "sweep",
      walking: "run",
      hunting: "hunt",
      plunging: "drop",
      springing: "hunt",
      sitting: "sit",
      rising: "hang",
      swelling: "swell",
      squirting: "spit",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: harvestman.motions.map((motion) => motion.name),
    input: (boss) => ({ angry: boss.phase > 1, follower: false, ...bossInput(boss) }),
    // High over the field, it is nearer to the camera.
    size: (boss) => bodySize(boss.height),
    // When it hangs over Seven, the player sees him through it.
    opacity: (boss) => 1 - 0.55 * boss.over,
    depth: (boss) => (boss.over > 0 ? 350 : 90),
    // It always looks down to Seven: its eyes follow him.
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Pieces of its round rust-brown body, and drops of its pink stink.
    splinters: {
      ...SPLINTERS,
      count: 48,
      size: 10,
      fastest: 640,
      seconds: 1.1,
      colors: [
        new Color(SHELL),
        new Color(SHELL_DARK),
        new Color(LEG_CREAM),
        new Color("#e59a55"),
        new Color("#ff2e88"),
      ],
    },
  },
  // The Deathwatch. `deathwatch-view.ts` draws its barrel, its clock and its pendulum.
  deathwatch: {
    figure: deathwatch,
    motion: (boss) =>
      boss.state === "raging" && boss.barrel !== null ? "inside" : DEATHWATCH_MOTIONS[boss.state],
    attackMotions: deathwatch.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      wear: boss.state === "raging" ? boss.phase - 2 : boss.phase - 1,
      ripe: clockTremble(boss),
      ...bossInput(boss),
    }),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Splinters of oak, its checkered hairs and pieces of its hood.
    splinters: {
      ...SPLINTERS,
      count: 56,
      size: 11,
      fastest: 700,
      seconds: 1.1,
      colors: [
        new Color("#c79a66"),
        new Color("#6d4630"),
        new Color("#cbbd98"),
        new Color("#57372a"),
        new Color("#a9b4bd"),
      ],
    },
  },
  // Its barrel, the hands of its clock, its cork and its pendulum: painted pictures of `deathwatch-view.ts`.
  deathwatchpart: {
    figure: deathwatchPart,
    motion: () => "rest",
    attackMotions: ["rest"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 12,
      size: 7,
      colors: [new Color("#d9b98a"), new Color("#b08a5c")],
    },
    ownView: true,
  },
  // The head of the Master Builder. `caddis-view.ts` draws its house, its soft body and all its things.
  caddis: {
    figure: caddis,
    motion: byState({
      waiting: "work",
      entering: "work",
      noticing: "notice",
      rising: "tuck",
      roaring: "roar",
      raging: "rage",
      crawling: "crawl",
      turning: "crawl",
      mending: "spin",
      winding: "wind",
      throwing: "throw",
      tucking: "tuck",
      rolling: "tuck",
      knocking: "tuck",
      dizzy: "dizzy",
      spinning: "spin",
      building: "spin",
      wrecking: "throw",
      swimming: "swim",
      coiling: "coil",
      darting: "dart",
      panting: "pant",
      backing: "coil",
      kicking: "kick",
      capping: "tuck",
      hiding: "wind",
      dazed: "dizzy",
      shelling: "tuck",
      whirling: "tuck",
    }),
    attackMotions: caddis.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      follower: false,
      turn: caddisHeadTurn(boss),
      ...bossInput(boss),
    }),
    size: caddisSize,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Rags of its cocoon, and all that it built with.
    splinters: {
      ...SPLINTERS,
      count: 60,
      size: 11,
      fastest: 700,
      seconds: 1.1,
      colors: [
        new Color("#fffdf4"),
        new Color("#ece2cb"),
        new Color("#b3a58c"),
        new Color("#5d7186"),
        new Color("#5f9ff0"),
        new Color("#8e4a36"),
      ],
    },
  },
  // The second mini boss of chapter 5. In phase 2 this is his body: the crown sits on his neck. In phase 3 his head is on the
  // wrong way round. His long antennas are in `roachking-feelers.ts`.
  roachking: {
    figure: roachKing,
    motion: byState({
      waiting: "sleep",
      entering: "sleep",
      noticing: "wake",
      rising: "strut",
      roaring: "roar",
      raging: "rage",
      strutting: "strut",
      winding: "lift",
      whipping: "whip",
      tangled: "tangled",
      rummaging: "rummage",
      throwing: "throw",
      commanding: "command",
      stamping: "stamp",
      cowering: "cower",
      pawing: "paw",
      charging: "run",
      dizzy: "dizzy",
      idling: "scratch",
      spreading: "spread",
      fluttering: "flutter",
      upended: "upended",
      returning: "strut",
    }),
    attackMotions: roachKing.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      follower: boss.beheaded,
      tilt: boss.side,
      // He loses his cloak when his head comes back.
      wear: boss.phase === 3 && !boss.beheaded ? 1 : (boss.phase - 1) / 3,
      ...bossInput(boss),
    }),
    size: (boss) => 1 - ROACH_KING.entrance.sitting * (1 - boss.up),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: boss.state === "charging" || boss.state === "fluttering",
    }),
    carrier: null,
    lantern: null,
    // Pieces of his brown shell, of his blue bag and of his silver crown.
    splinters: {
      ...SPLINTERS,
      count: 46,
      size: 11,
      fastest: 700,
      seconds: 1.1,
      colors: [
        new Color("#8a4322"),
        new Color("#3a1a12"),
        new Color("#e2955a"),
        new Color("#2c62b8"),
        new Color("#b9c4cc"),
      ],
    },
  },
  // His head in phase 2: it stands on its antennas and always looks down the screen, so that the player can read its face.
  roachkinghead: {
    figure: roachKingHead,
    motion: byState({
      waiting: "stand",
      popping: "pop",
      standing: "stand",
      hopping: "hop",
      pointing: "point",
      confused: "confused",
      blinded: "blinded",
      cursing: "curse",
      returning: "pop",
    }),
    attackMotions: roachKingHead.motions.map((motion) => motion.name),
    input: (head) => ({ sick: confusionPart(head) }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      size: 8,
      colors: [new Color("#b9632f"), new Color("#e2955a"), new Color("#26100b")],
    },
  },
  // The columns of its house, its soft body, its things and its nets: painted pictures of `caddis-view.ts`.
  caddispart: {
    figure: caddisPart,
    motion: () => "rest",
    attackMotions: ["rest"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 10,
      size: 7,
      colors: [new Color("#f3e6c6"), new Color("#cfae86")],
    },
    ownView: true,
  },
  caddisthing: {
    figure: caddisThing,
    motion: () => "rest",
    attackMotions: ["rest"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 12,
      size: 6,
      fastest: 360,
      colors: [new Color("#b3a58c"), new Color("#5d7186"), new Color("#d9c7a0")],
    },
    ownView: true,
  },
  caddisnet: {
    figure: caddisNet,
    motion: () => "rest",
    attackMotions: ["rest"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      size: 5,
      fastest: 300,
      colors: [new Color("#ffffff"), new Color("#f6f3e4"), new Color("#cfe3dc")],
    },
    ownView: true,
  },
  // A foot of the harvestman: a target. `harvestman-legs-view.ts` draws it with its leg, so it has no size here.
  harvestmanfoot: {
    figure: harvestmanFoot,
    motion: () => "stand",
    attackMotions: ["stand"],
    input: null,
    size: () => 0,
    seenFromAbove: (foot) => ({ front: foot, atOnce: true }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      size: 8,
      colors: [new Color(LEG), new Color(LEG_CREAM), new Color(LEG_DARK)],
    },
  },
  // A piece of bark that the stag beetle throws: it turns along its spin, and it bursts into splinters of wood.
  // The boss of chapter 5. The player sees it from above, and broadside: its head is to the left or to the right. As a ball it
  // has no head: then it stands upright, and only its skin turns.
  ironwoodlouse: {
    figure: ironWoodlouse,
    motion: byState({
      waiting: "ball",
      entering: "ball",
      noticing: "notice",
      rising: "walk",
      roaring: "roar",
      raging: "roar",
      walking: "walk",
      turning: "turn",
      curling: "curl",
      winding: "ball",
      rolling: "ball",
      homing: "ball",
      dizzy: "dizzy",
      unrolling: "curl",
      rearing: "rear",
      slamming: "slam",
      shaking: "brace",
      spiking: "spike",
      bracing: "brace",
      throwing: "walk",
      spreading: "wall",
      pushing: "wall",
      retreating: "wall",
      straining: "moult",
      leaping: "ball",
      knocking: "knock",
      bending: "walk",
      drinking: "drink",
      choking: "choke",
      heating: "ball",
      wheeling: "ball",
      cooling: "dizzy",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: ironWoodlouse.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      roll: anglesOf(boss.roll),
      iron: {
        curl: boss.curl,
        bend: boss.bend,
        spread: boss.spread,
        open: isIronOpen(boss) ? 1 : 0,
        heat: boss.heat,
        plates: boss.plates.map((plate, index) => ({
          cracks: cracksOf(plate),
          bare: isBare(plate),
          soft: isSoftPlate(boss, index) ? softness(boss) : 0,
        })),
      },
      ...bossInput(boss),
    }),
    // In the air, it is near the camera.
    size: (boss) => 1 + IRON_HIGH * boss.air,
    seenFromAbove: (boss) => ({
      // On its back it lies broadside at once, also while its sim still opens the ball.
      front:
        isIronBall(boss) && boss.state !== "dizzy" && boss.state !== "cooling"
          ? { x: boss.x, y: boss.y, aimX: 0, aimY: 1 }
          : { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    deathSeconds: IRON_DEATH_SECONDS,
    // Pieces of steel and flakes of rust.
    splinters: {
      ...SPLINTERS,
      count: 48,
      size: 12,
      fastest: 720,
      seconds: 1.1,
      colors: [
        new Color("#7d97b4"),
        new Color("#b9d0e4"),
        new Color("#3c4a60"),
        new Color("#c4672f"),
      ],
    },
  },
  ironpart: {
    figure: ironPart,
    motion: (part) =>
      part.state === "flying" ? "fly" : part.plate === 0 ? "shellfront" : "shellback",
    attackMotions: ["shellfront", "shellback"],
    input: null,
    seenFromAbove: (part) => ({
      front: { x: part.x, y: part.y, aimX: Math.cos(part.spin), aimY: Math.sin(part.spin) },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 22,
      size: 9,
      colors: [new Color("#7d97b4"), new Color("#3c4a60"), new Color("#c4672f")],
    },
  },
  stagbranch: {
    figure: stagBranch,
    motion: byState({ flying: "fly" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (branch) => ({
      front: {
        x: branch.x,
        y: branch.y,
        aimX: Math.cos(branch.spin),
        aimY: Math.sin(branch.spin),
      },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 22,
      size: 8,
      colors: [new Color("#6b5140"), new Color("#c9a27a"), new Color("#f0d7b0")],
    },
  },
  // The first mini boss of chapter 3: his body grows with his fat. In his jump, he is near the camera.
  flylord: {
    figure: flylord,
    motion: byState({
      waiting: "feast",
      entering: "feast",
      noticing: "notice",
      rising: "takeoff",
      roaring: "roar",
      raging: "gorge",
      hovering: "idle",
      returning: "takeoff",
      landing: "land",
      eating: "slurp",
      burping: "burp",
      choking: "choke",
      sick: "sick",
      squatting: "squat",
      leaping: "leap",
      flat: "flop",
      tucking: "tuck",
      rolling: "roll",
      dizzy: "stuck",
      gulping: "gulp",
      lobbing: "lob",
      twitching: "twitch",
      dashing: "dash",
      aiming: "aim",
      spitting: "idle",
      knocking: "knock",
    }),
    attackMotions: flylord.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      fat: boss.fat,
      sick: chokePart(boss),
      rollX: boss.spin,
      // He loses his crown at the start of phase 2, and his collar at the start of phase 3.
      wear: (boss.phase - 1) / 2,
      ...bossInput(boss),
    }),
    size: (boss) =>
      1 - FLYLORD.entrance.sitting * (1 - boss.up) + FLYLORD.flop.high * flopHeight(boss),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: lineOf(boss) !== null,
    }),
    carrier: null,
    lantern: null,
    // Pieces of his blue metal, and much cream.
    splinters: {
      ...SPLINTERS,
      count: 56,
      size: 11,
      fastest: 680,
      seconds: 1.1,
      colors: [
        new Color("#1b2f5e"),
        new Color("#5f93d6"),
        new Color("#fdf1dc"),
        new Color("#f4e3c4"),
        new Color("#9c1730"),
      ],
    },
  },
  // The first mini boss of chapter 4: first the larva in the water, then the dragonfly (one figure with two bodies). The sim
  // turns it, so the figure follows at once.
  dragonfly: {
    figure: dragonfly,
    motion: (boss) =>
      boss.state === "raging" && isLarva(boss) ? "swell" : DRAGONFLY_MOTIONS[boss.state],
    attackMotions: dragonfly.motions.map((motion) => motion.name),
    input: (boss) => ({ angry: boss.phase > 1, arm: boss.arm, ...bossInput(boss) }),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    depth: (boss) => (boss.deep > 0.5 ? UNDER_PADS : 0),
    carrier: null,
    lantern: null,
    deathSeconds: DRAGONFLY_DEATH_SECONDS,
    // Blue and green pieces of its armor, and clear pieces of its wings.
    splinters: {
      ...SPLINTERS,
      count: 34,
      size: 9,
      fastest: 520,
      seconds: 1,
      colors: [
        new Color("#2aa5e8"),
        new Color("#9be4ff"),
        new Color("#7fc23a"),
        new Color("#d8f4f4"),
      ],
    },
  },
  // His courtiers fly around him, then they dart at Seven.
  courtier: {
    figure: courtier,
    motion: byState({ circling: "hover", hatching: "hatch", blinking: "warn", darting: "dash" }),
    attackMotions: ["warn", "dash"],
    input: null,
    seenFromAbove: (enemy) => ({
      front: { x: enemy.x, y: enemy.y, aimX: -enemy.aimX, aimY: -enemy.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#2f9e58"), new Color("#a6f0b8"), new Color("#f4f1ea")],
    },
  },
  // His pupae lie across their way: they roll.
  pupa: {
    figure: pupa,
    motion: byState({ rolling: "roll", trembling: "ripen" }),
    attackMotions: ["ripen"],
    input: (enemy) => ({ rollX: -enemy.spin }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 20,
      size: 9,
      colors: [new Color("#8a4423"), new Color("#cf8350"), new Color("#fdf1dc")],
    },
  },
  antqueen: {
    figure: antQueen,
    motion: byState({
      waiting: "idle",
      entering: "idle",
      roaring: "roar",
      raging: "roar",
      commanding: "command",
      flying: "idle",
      idle: "idle",
      returning: "idle",
      bending: "spray",
      spraying: "spray",
      swelling: "swell",
      bursting: "burst",
      aiming: "aim",
      ramming: "ram",
      // Her smash: she stops, swells and bursts, as in her ring.
      halting: "swell",
      blasting: "burst",
      winding: "swell",
      whirling: "whirl",
      falling: "stuck",
      away: "stuck",
      rising: "idle",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: [
      "idle",
      "roar",
      "command",
      "spray",
      "swell",
      "burst",
      "whirl",
      "aim",
      "ram",
      "stuck",
    ],
    input: (queen) => ({ angry: queen.phase > 1, tilt: queen.tilt, ...bossInput(queen) }),
    size: (queen) => queen.rise,
    opacity: (queen) => outOfTheDark(queen.rise),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Bright pieces, as the bits of the leaf of the big caterpillar (the user liked its blast): her glowing skin
    // (red-orange in her anger), her pale skin, the gold of her crown, and a few pieces of her red armor. Dark pieces
    // alone did not show on the dark floor of the ant nest.
    splinters: {
      ...SPLINTERS,
      count: 44,
      size: 10,
      fastest: 600,
      seconds: 1,
      colors: [
        new Color("#e2582c"),
        new Color("#ff8a3d"),
        new Color("#f4e2b8"),
        new Color("#ffc23a"),
        new Color("#b8402a"),
      ],
    },
  },
  soldier: {
    figure: soldier,
    motion: byState({
      waiting: "hover",
      out: "enter",
      returning: "enter",
      aiming: "rage",
      diving: "plunge",
    }),
    attackMotions: ["rage", "plunge"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#8a2c1c"), new Color("#a83a24"), new Color("#3a1a12")],
    },
  },
  bearer: {
    figure: bearer,
    motion: byState({
      arriving: "enter",
      carrying: "hover",
      rushing: "rush",
      fleeing: "enter",
    }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#c99a62"), new Color("#a0703f"), new Color("#5a3a20")],
    },
    // The back carriers fly behind her cap, the front carriers in front of it.
    depth: (carrier) => slotOf(carrier.slot).depth,
    size: (carrier) => carrier.rise,
    opacity: (carrier) => outOfTheDark(carrier.rise),
  },
  aphid: {
    figure: aphid,
    motion: byState({ waiting: "hover", entering: "hover", floating: "hover" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Soft green bits.
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#9ad45a"), new Color("#c9ec8f"), new Color("#6fae3a")],
    },
  },
  clod: {
    figure: clod,
    motion: byState({ loose: "fall", falling: "fall" }),
    attackMotions: [],
    // Each rock has its own size and its own turn.
    input: (enemy) => ({
      size: enemy.size,
      turn: fallTurn(enemy.look, enemy.stateTicks * TICK_SECONDS),
      // A rich rock shows its veins of pollen; the others are of one of the other kinds of earth.
      earth: enemy.rich ? RICH_PICTURE : Math.floor(enemy.look * RICH_PICTURE),
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Crumbs of loam and pebbles that fly wide.
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [new Color("#6e5038"), new Color("#8c6a4c"), new Color("#8e8a82")],
      size: 6,
      fastest: 420,
    },
  },
  raindrop: {
    figure: raindrop,
    motion: byState({ falling: "fall" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // A splash of water: many small drops that fly wide and fall.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#4fa9ec"), new Color("#9fd8ff"), new Color("#e8f6ff")],
      size: 5,
      fastest: 480,
      fall: 900,
    },
  },
  // The members of the nuptial flight fly fast on their paths: they always show the motion of the fast flight.
  drone: {
    figure: drone,
    motion: byState({ waiting: "enter", flying: "enter" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [new Color("#3b2a26"), new Color("#24191a"), new Color("#d9dde6")],
    },
    // A male is a little smaller than a flying ant of the waves.
    size: () => 0.85,
  },
  princess: {
    figure: princess,
    motion: byState({ waiting: "enter", flying: "enter" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#d4912e"), new Color("#9a5a1c"), new Color("#fff1c9")],
    },
    // A young queen is much larger than a male: the player sees her at the end of the chain.
    size: () => 1.45,
  },
  // A honeypot ant flies slowly on its path: it shows the motion of the flight. When it bursts, honey splashes.
  honeypot: {
    figure: honeypot,
    motion: byState({ waiting: "enter", flying: "enter" }),
    attackMotions: [],
    // The warning before its drops: the ball of honey swells and blinks.
    input: (ant) => ({ ripe: honeyWarning(ant) }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 26,
      colors: [
        new Color("#eca83a"),
        new Color("#ffd27a"),
        new Color("#a8743e"),
        new Color("#fff3cc"),
      ],
      size: 7,
    },
    // Much larger than a flying ant: a big, slow target.
    size: () => 1.7,
  },
  // A raft of fire ants turns on the water by itself. It loses its outer ants with its hit points, and its ants rear up
  // before they spit. When it falls apart, water splashes.
  raft: {
    figure: raft,
    motion: () => "drift",
    attackMotions: [],
    input: (enemy) => ({
      wear: 1 - enemy.hitPoints / RAFT.hitPoints,
      ripe: raftWarning(enemy),
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 34,
      colors: [
        new Color("#e8481f"),
        new Color("#2a0f0a"),
        new Color("#f6ecd2"),
        new Color("#a8dcf0"),
      ],
      size: 7,
      fastest: 520,
    },
    size: () => 1.12,
  },
  // A puffball rolls through the air in the wind. The smaller ones are the same figure, smaller. When it bursts, scraps
  // of its white skin fly; its cloud of spores comes with its pieces (`puff-burst` in `effects.ts`).
  puffball: {
    figure: puffball,
    motion: () => "fly",
    attackMotions: [],
    input: (enemy) => ({ rollX: enemy.rollX, rollY: enemy.rollY }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color("#f4ecdb"), new Color("#e2d2b4"), new Color("#b98d5c")],
      size: 7,
      fastest: 380,
    },
    size: (enemy) => puffBodyOf(enemy.size).radius / PUFFBALL.radius,
  },
  // The bottle run: `bottles-view.ts` draws the bottles as glass. Their splinters come from `bottle-effects.ts`.
  bottle: {
    figure: bottle,
    motion: () => "stand",
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [new Color("#e8f8ff"), new Color("#a9d8ea")],
    },
    ownView: true,
  },
  // The racing wasp of the bottle run: it looks up the way.
  chaser: {
    figure: chaser,
    motion: byState({
      coming: "hunt",
      hunting: "hover",
      buzzing: "buzz",
      dashing: "hunt",
      leaving: "hover",
    }),
    attackMotions: ["buzz"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#ffc61a"), new Color("#1c1a20"), new Color("#2fa8a0")],
    },
  },
  // A golden ground beetle runs over the ground: its figure turns with its way. `eggs-view.ts` draws the egg in its jaws.
  thief: {
    figure: thief,
    motion: byState({
      running: "run",
      grabbing: "grab",
      carrying: "carry",
      hunting: "run",
      leaving: "run",
    }),
    attackMotions: ["grab"],
    input: (enemy) => ({ ripe: thiefWarning(enemy) }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    // Its green and gold covers, its copper neck shield.
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color("#2f9a52"), new Color("#d9a52c"), new Color("#b5622a")],
      size: 7,
      fastest: 480,
    },
  },
  // A ball roller stands behind its ball with its head away from it. It is over the ball: its hind legs lie on it.
  roller: {
    figure: roller,
    motion: byState({ pushing: "push", startled: "startled", running: "run" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    depth: () => ROLL_BALL.radius + 14,
    deathSeconds: ROLLER_DEATH_SECONDS,
    // Chips of its dark covers.
    splinters: {
      ...SPLINTERS,
      count: 9,
      colors: [new Color("#39435e"), new Color("#8fa3c8"), new Color("#23283c")],
      size: 6,
    },
  },
  rollball: {
    figure: rollBall,
    motion: () => "roll",
    attackMotions: [],
    input: (ball) => ({
      roll: anglesOf(ball.turn),
      earth: ball.id % ROLL_PICTURES.length,
      hurt: ball.shakenTicks / ticksOf(ROLLERS.push.shakenSeconds),
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    size: (ball) => rollBodyOf(ball.size).radius / ROLL_BALL.radius,
    // It never breaks. The list needs its crumbs.
    splinters: { ...SPLINTERS, colors: [new Color("#8a6040"), new Color("#5c3d28")] },
  },
  // A lazy fly turns with its way. On the food, it sits under the flies in the air. `swatter-view.ts` draws a squashed one.
  lazyfly: {
    figure: lazyfly,
    motion: byState({ flying: "fly", sitting: "sit", leaving: "leave" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    depth: (enemy) => (enemy.state === "sitting" ? -20 : 0),
    // Its belly, its wings, and the cream that it ate.
    splinters: {
      ...SPLINTERS,
      count: 13,
      colors: [new Color("#5f7396"), new Color("#dfeaf2"), new Color("#fff6e4")],
      size: 6,
    },
  },
  // A hot kernel of corn. `popcorn-view.ts` draws its glow, its smoke and the popcorn that it pops into.
  kernel: {
    figure: kernel,
    motion: () => "fly",
    attackMotions: [],
    input: (enemy) => ({
      earth: KERNEL_SIZES.indexOf(enemy.size),
      ripe: isSplitting(enemy) ? 1 : 0,
      wear: 1 - enemy.hitPoints / kernelBodyOf(enemy.size).hitPoints,
    }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // Scraps of its red shell.
    splinters: {
      ...SPLINTERS,
      count: 6,
      colors: [new Color("#b5351b"), new Color("#e8622a"), new Color("#4a1a12")],
      size: 5,
    },
    // It jumps up to the camera out of the pan.
    size: (enemy) =>
      (kernelBodyOf(enemy.size).radius / KERNEL.radius) * (1 + 0.8 * kernelHeight(enemy)),
  },
  // A lump out of the coal chute: `coal-view.ts` draws it, and `coal-effects.ts` its chips and its dust.
  lump: {
    figure: lump,
    motion: () => "roll",
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    ownView: true,
    splinters: {
      ...SPLINTERS,
      count: 3,
      colors: [new Color("#6d7c9e"), new Color("#a9b8d6"), new Color("#3b4560")],
      size: 5,
    },
  },
  // The water pearl and the plants of its level: `pearl-view.ts` draws them.
  pearl: {
    figure: waterPearl,
    motion: () => "roll",
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    ownView: true,
    splinters: { ...SPLINTERS, colors: [new Color("#a9e4ff"), new Color("#f0fcff")] },
  },
  pondtile: {
    figure: pondTile,
    motion: () => "float",
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    ownView: true,
    // Bits of leaves and of white petals: a stone broke it.
    splinters: {
      ...SPLINTERS,
      colors: [new Color("#8fd04e"), new Color("#4f9436"), new Color("#eef3ff")],
      size: 9,
      fall: 260,
    },
  },
  // It dances with its head up, and it turns down to Seven as it sinks.
  dancemidge: {
    figure: danceMidge,
    motion: byState({ coming: "dance", dancing: "dance", sinking: "sink" }),
    attackMotions: [],
    input: null,
    seenFromAbove: ({ x, y, state }) => ({
      front: { x, y, aimX: x, aimY: y + (state === "sinking" ? -100 : 100) },
      atOnce: false,
    }),
    carrier: null,
    lantern: null,
    // Bits of its green back, its pale rings and its wings.
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [new Color("#4f9a62"), new Color("#b9ecc0"), new Color("#d8f2f4")],
      size: 5,
    },
  },
  // A midge of a swarm of the pond: small, with few parts, because many fly at the same time.
  midge: {
    figure: midge,
    motion: () => "fly",
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 6,
      colors: [new Color("#c8d46a"), new Color("#eef6f2"), new Color("#e9d9a6")],
      size: 4,
    },
  },
  // A water caltrop rocks on the water. A stone dents it only a little.
  waternut: {
    figure: waternut,
    motion: () => "drift",
    attackMotions: [],
    input: (nut) => ({ hurt: nut.bump }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 9,
      colors: [new Color("#4b3344"), new Color("#f2d9c4"), new Color("#b58a6a")],
      size: 7,
    },
  },
  // A cattail: its fluff looks out with each hit. `storm-view.ts` draws its light and the lightning.
  cattail: {
    figure: cattail,
    motion: () => "stand",
    attackMotions: [],
    input: (rod) => ({ wear: 1 - rod.hitPoints / CATTAIL.hitPoints, hurt: rod.lean }),
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    depth: () => -30,
    // It grows out of the water up to the camera.
    size: (rod) => 1 - 0.55 * cattailUnder(rod),
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [new Color("#6e3f22"), new Color("#f7ecd4"), new Color("#5f8f3c")],
      size: 6,
    },
  },
  // A cleg turns with its way: the player sees where it flies, and leads it.
  cleg: {
    figure: cleg,
    motion: () => "fly",
    attackMotions: [],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 13,
      colors: [new Color("#6d6a66"), new Color("#3fae5a"), new Color("#cfc7b4")],
      size: 6,
    },
  },
  // A house cricket of the mousetraps: in its hop, it comes up to the camera.
  cricket: {
    figure: cricket,
    motion: byState({ hopping: "hop", resting: "sit", nibbling: "nibble" }),
    attackMotions: [],
    input: null,
    seenFromAbove: (one) => ({
      front: { x: one.x, y: one.y, aimX: Math.cos(one.aim), aimY: Math.sin(one.aim) },
      atOnce: false,
    }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.8,
    size: (one) => 1.12 + 0.3 * Math.sin(cricketHop(one) * Math.PI),
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [
        new Color(CRICKET_COLORS.straw),
        new Color(CRICKET_COLORS.band),
        new Color(CRICKET_COLORS.crumb),
      ],
      size: 6,
    },
  },
  // A death's-head hawkmoth of the candles.
  hawkmoth: {
    figure: hawkmoth,
    motion: byState({ flying: "fly", fanning: "flap" }),
    attackMotions: [],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    deathSeconds: 0.9,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [
        new Color(HAWKMOTH_COLORS.wingLight),
        new Color(HAWKMOTH_COLORS.yellow),
        new Color(HAWKMOTH_COLORS.skull),
      ],
      size: 6,
      fall: 120,
    },
  },
  // The first mini boss of chapter 6, seen from above: a leaf among the fallen leaves while she hides (under them), larger
  // and over all things while the warm air lifts her in her glide. On the floor in her entrance she is smaller.
  walkingleaf: {
    figure: walkingLeaf,
    motion: byState({
      waiting: "hide",
      entering: "hide",
      noticing: "notice",
      rising: "standup",
      roaring: "roar",
      raging: "roar",
      walking: "idle",
      returning: "idle",
      gathering: "gather",
      hiding: "hide",
      shuffling: "shuffle",
      startled: "startled",
      winding: "wind",
      throwing: "throw",
      curling: "curl",
      flicking: "flick",
      lifting: "soar",
      gliding: "soar",
      landed: "landed",
    }),
    // No hit hides a motion of the boss: it has no motion "hit". It flinches through its input (`hurt`).
    attackMotions: walkingLeaf.motions.map((motion) => motion.name),
    input: (boss) => ({ angry: boss.phase > 1, ...bossInput(boss) }),
    size: (boss) =>
      (1 + WALKING_LEAF.glide.high * boss.lift) *
      (1 - WALKING_LEAF.entrance.sitting * (1 - boss.up)),
    depth: (boss) => (isHiding(boss) || boss.state === "entering" ? -30 : 10 + 60 * boss.lift),
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Green and dry bits of her leaf, and its brown veins.
    splinters: {
      ...SPLINTERS,
      count: 48,
      size: 10,
      fastest: 600,
      seconds: 1,
      colors: [
        new Color("#86a94a"),
        new Color("#b6cf7a"),
        new Color("#b8935a"),
        new Color("#6f5230"),
        new Color("#fff1c8"),
      ],
    },
  },
  // A fallen leaf of the orchids: it lies on the floor and sways in the wind. A stone tears holes into it.
  fallenleaf: {
    figure: fallenLeaf,
    motion: () => "rest",
    attackMotions: [],
    input: (leaf) => ({ earth: leaf.look, wear: 1 - leaf.hitPoints / FALLEN_LEAF.hitPoints }),
    size: (leaf) => leaf.size,
    opacity: leafOpacity,
    depth: () => -30,
    seenFromAbove: (leaf) => ({
      front: { x: leaf.x, y: leaf.y, ...aimOf(leaf.turn) },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // It tears into dry bits.
    splinters: {
      ...SPLINTERS,
      count: 14,
      size: 7,
      colors: [new Color("#86a94a"), new Color("#b8935a"), new Color("#7a5a34")],
    },
  },
  // An egg of the Walking Leaf, larger at the top of its arc, and the nymph that hatches from it.
  leafnymph: {
    figure: leafNymph,
    motion: byState({ flying: "egg", lying: "egg", running: "run" }),
    attackMotions: [],
    input: (nymph) => ({ ripe: eggRipe(nymph) }),
    size: (nymph) => 1 + 0.5 * eggHeight(nymph),
    depth: (nymph) => 30 * eggHeight(nymph),
    seenFromAbove: (nymph) => ({
      front: { x: nymph.x, y: nymph.y, aimX: nymph.aimX, aimY: nymph.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Bits of its brown shell, or of its red-brown body.
    splinters: {
      ...SPLINTERS,
      count: 12,
      size: 6,
      colors: [new Color("#6e4a2a"), new Color("#d8c89a"), new Color("#9a4428")],
    },
  },
  // The swarms of the greenhouse (chapter 6).
  mealybug: {
    figure: mealybug,
    motion: byState({
      waiting: "hang",
      entering: "hang",
      formation: "hang",
      flicking: "flick",
      falling: "fall",
      fallen: "fall",
    }),
    attackMotions: ["flick"],
    // Its wax gets less with each hit, and it falls when its ant dies.
    input: (bug) => ({ wear: 1 - waxLeft(bug), fall: fallOf(bug) }),
    seenFromAbove: null,
    // Its carrier is its ant: an enemy of its own.
    carrier: null,
    lantern: null,
    // It fades while it falls to the floor, far under the camera.
    opacity: (bug) => 1 - fallOf(bug) ** 2,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [
        new Color(MEALYBUG_COLORS.wax),
        new Color(MEALYBUG_COLORS.body),
        new Color(MEALYBUG_COLORS.waxShade),
      ],
      size: 7,
      fall: 260,
    },
  },
  herder: {
    figure: herder,
    motion: byState({
      waiting: "carry",
      carrying: "carry",
      rage: "rage",
      diving: "plunge",
      returning: "enter",
      free: "hover",
      spitting: "spit",
    }),
    attackMotions: ["spit", "rage", "plunge"],
    input: null,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    // It holds its bug from above: its legs lie over the wool.
    depth: (ant) => (ant.state === "carrying" ? 25 : 0),
    splinters: {
      ...SPLINTERS,
      count: 10,
      colors: [new Color("#3a3236"), new Color("#2a2428"), new Color("#5c4e48")],
    },
  },
  owlbutterfly: {
    figure: owlbutterfly,
    motion: byState({
      waiting: "glide",
      entering: "glide",
      gliding: "glide",
      fluttering: "flutter",
      open: "spread",
      closing: "glide",
    }),
    attackMotions: ["flutter", "spread"],
    input: (owl) => ({ open: openness(owl) }),
    // From above: it turns its head along its loop, and to Seven at once when it opens.
    seenFromAbove: (owl) => ({ front: owl, atOnce: owl.state === "open" }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.9,
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [new Color(OWL_COLORS.bark), new Color(OWL_COLORS.root), new Color(OWL_COLORS.band)],
      size: 6,
      fall: 120,
    },
  },
  crabspider: {
    figure: crabspider,
    motion: byState({
      waiting: "lurk",
      riding: "lurk",
      rearing: "rear",
      leaping: "leap",
      snapping: "snap",
      reeling: "reel",
      exposed: "dangle",
      climbing: "reel",
    }),
    attackMotions: ["rear", "leap", "snap"],
    input: null,
    // From above: its head looks at Seven. It climbs head first.
    seenFromAbove: (crab) => ({
      front:
        crab.state === "reeling" || crab.state === "climbing"
          ? { x: crab.x, y: crab.y, aimX: crab.anchorX - crab.x, aimY: crab.anchorY - crab.y + 1 }
          : crab,
      atOnce: crab.state === "rearing" || crab.state === "leaping",
    }),
    // It leaps from its petal on a thread. Without a petal, its thread comes from over the top edge.
    carrier: (crab) =>
      crab.state === "waiting" || crab.state === "riding" || crab.state === "rearing"
        ? null
        : { kind: "thread", from: { x: crab.anchorX, y: crab.anchorY } },
    lantern: null,
    // It takes the color of its petal, as the real one does in some days. In the open, it is white.
    dye: (crab) =>
      isWithoutPetal(crab)
        ? { color: CRAB_WHITE, seconds: 0.5 }
        : { color: CRAB_DYES[crab.tint], seconds: CRAB_SPIDER.dyeSeconds },
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 13,
      colors: [
        new Color(CRAB_SPIDER_COLORS.yellow),
        new Color(CRAB_SPIDER_COLORS.light),
        new Color(CRAB_SPIDER_COLORS.band),
      ],
    },
  },
  robberfly: {
    figure: robberfly,
    motion: byState({
      waiting: "hover",
      flying: "hover",
      hovering: "hover",
      aiming: "aim",
      locked: "lock",
      striking: "strike",
      turning: "brake",
    }),
    attackMotions: ["aim", "lock", "strike", "brake"],
    input: null,
    // From above: its beard points along its aim line.
    seenFromAbove: (fly) => ({
      front: fly,
      atOnce: fly.state === "locked" || fly.state === "striking",
    }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.75,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [
        new Color(ROBBER_FLY_COLORS.chestLight),
        new Color(ROBBER_FLY_COLORS.tail),
        new Color(ROBBER_FLY_COLORS.beard),
      ],
    },
  },
  cicada: {
    figure: cicada,
    motion: byState({
      waiting: "sit",
      coming: "sit",
      sitting: "sit",
      swelling: "swell",
      singing: "sing",
      hushed: "sulk",
      fleeing: "fly",
    }),
    attackMotions: ["swell", "sing", "sulk"],
    input: (bug) => ({ open: swellOf(bug) }),
    // From above: on its stalk, its head points down to Seven. In the air, it points along its flight.
    seenFromAbove: (bug) => ({ front: bug, atOnce: false }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.9,
    splinters: {
      ...SPLINTERS,
      count: 16,
      colors: [
        new Color(CICADA_COLORS.backLight),
        new Color(CICADA_COLORS.mark),
        new Color(CICADA_COLORS.wing),
      ],
      size: 7,
    },
  },
  // Two guests of the sunflower field (chapter 7).
  locust: {
    figure: locust,
    motion: byState({
      waiting: "fly",
      flying: "fly",
      landing: "fly",
      chewing: "chew",
      leaving: "fly",
    }),
    attackMotions: ["chew"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    size: (enemy) => 1.08 + 0.14 * heightOfLocust(enemy),
    depth: (enemy) => 40 * heightOfLocust(enemy),
    deathSeconds: 0.5,
    // Bits of its sand yellow shell and its spotted wings.
    splinters: {
      ...SPLINTERS,
      count: 7,
      colors: [
        new Color(LOCUST_COLORS.body),
        new Color(LOCUST_COLORS.wing),
        new Color(LOCUST_COLORS.spot),
      ],
      size: 5,
    },
  },
  clickbeetle: {
    figure: clickbeetle,
    motion: byState({
      waiting: "hover",
      entering: "hover",
      hovering: "hover",
      aiming: "aim",
      diving: "dive",
      tumbling: "tumble",
      lying: "lie",
      bending: "bend",
      flipping: "flip",
    }),
    attackMotions: ["aim", "dive", "tumble", "lie", "bend", "flip"],
    input: (enemy) => ({
      hurt: flinchOfClickBeetle(enemy),
      shaken: shakenClickBeetle(enemy),
      ...(enemy.state === "tumbling" || enemy.state === "flipping"
        ? { toss: tossPart(enemy) }
        : {}),
    }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "diving" }),
    carrier: null,
    lantern: null,
    // High in its flip, it is near the camera.
    size: (enemy) => 1.35 * (1 + CLICK_BEETLE.toss.high * heightOfClickBeetle(enemy)),
    depth: (enemy) => 60 * heightOfClickBeetle(enemy),
    deathSeconds: 0.8,
    // Splinters of its bronze shell and its pale belly.
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [
        new Color(CLICK_BEETLE_COLORS.cover),
        new Color(CLICK_BEETLE_COLORS.ridge),
        new Color(CLICK_BEETLE_COLORS.belly),
      ],
    },
  },
  // Three guests of the cave (chapter 8).
  springtail: {
    figure: springtail,
    motion: byState({
      waiting: "walk",
      walking: "walk",
      crouching: "crouch",
      flying: "flip",
      dizzy: "dizzy",
    }),
    attackMotions: ["crouch", "flip", "dizzy"],
    input: (enemy) => (enemy.state === "flying" ? { toss: enemy.stateTicks / enemy.hopTicks } : {}),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "flying" }),
    carrier: null,
    lantern: null,
    size: (enemy) => 1.16 + 0.5 * heightOfSpringtail(enemy),
    depth: (enemy) => 50 * heightOfSpringtail(enemy),
    dye: (enemy) => ({ color: SPRINGTAIL_TINTS[enemy.tint], seconds: 0.01 }),
    deathSeconds: 0.5,
    splinters: {
      ...SPLINTERS,
      count: 6,
      colors: [
        new Color(SPRINGTAIL_COLORS.body),
        new Color(SPRINGTAIL_COLORS.light),
        new Color(SPRINGTAIL_COLORS.fork),
      ],
      size: 5,
    },
  },
  cavecricket: {
    figure: cavecricket,
    motion: byState({
      waiting: "walk",
      entering: "walk",
      feeling: "feel",
      crouching: "crouch",
      leaping: "leap",
      clinging: "cling",
    }),
    attackMotions: ["crouch", "leap", "cling"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "leaping" }),
    carrier: null,
    lantern: null,
    // In the middle of its leap, it is nearer to the camera.
    size: (enemy) =>
      1.24 + (enemy.state === "leaping" ? 0.2 * Math.sin(leapPart(enemy) * Math.PI) : 0),
    depth: (enemy) => (enemy.state === "leaping" ? 60 : 0),
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 15,
      colors: [
        new Color(CAVE_CRICKET_COLORS.body),
        new Color(CAVE_CRICKET_COLORS.band),
        new Color(CAVE_CRICKET_COLORS.thigh),
      ],
    },
  },
  trapdoor: {
    figure: trapdoor,
    motion: byState({
      waiting: "lurk",
      digging: "lurk",
      lurking: "lurk",
      trembling: "lurk",
      lunging: "lunge",
      shooting: "shoot",
      dazed: "dazed",
      retreating: "retreat",
      closing: "retreat",
      sinking: "lurk",
    }),
    attackMotions: ["lunge", "shoot", "dazed", "retreat"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "lunging" }),
    carrier: null,
    lantern: null,
    // It comes up out of its hole, and it goes down into it.
    size: (enemy) => 1.32 * (0.55 + 0.45 * lidOpen(enemy)),
    opacity: lidOpen,
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [
        new Color(TRAPDOOR_COLORS.chest),
        new Color(TRAPDOOR_COLORS.leg),
        new Color(TRAPDOOR_COLORS.belly),
      ],
    },
  },
  // Two spiders of the cave (chapter 8). The slabs, the whips and the ribbons are in `spinners-view.ts`.
  whipspider: {
    figure: whipspider,
    motion: byState({
      waiting: "lurk",
      coming: "lurk",
      feeling: "lurk",
      coiling: "coil",
      cracking: "lash",
      limp: "tired",
    }),
    attackMotions: ["coil", "lash", "tired"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.95,
    splinters: {
      ...SPLINTERS,
      count: 18,
      colors: [
        new Color(WHIP_SPIDER_COLORS.back),
        new Color(WHIP_SPIDER_COLORS.ring),
        new Color(WHIP_SPIDER_COLORS.spine),
      ],
    },
  },
  // Three guests of the autumn garden (chapter 9). The winter moth has two figures: the male and the female.
  admiral: {
    figure: admiral,
    motion: byState({
      waiting: "reel",
      reeling: "reel",
      puffing: "puff",
      thrown: "hiccup",
      whizzing: "whizz",
      spinning: "top",
    }),
    attackMotions: ["puff", "hiccup", "whizz", "top"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    size: () => 1.02,
    depth: () => 45,
    deathSeconds: 0.9,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [
        new Color(ADMIRAL_COLORS.band),
        new Color(ADMIRAL_COLORS.velvet),
        new Color(ADMIRAL_COLORS.rim),
      ],
    },
  },
  acornweevil: {
    figure: acornweevil,
    motion: byState({
      waiting: "fly",
      flying: "fly",
      sitting: "sit",
      boring: "bore",
      spinning: "top",
      stuck: "jammed",
      fallen: "fallen",
      riding: "onacorn",
      aiming: "aim",
      rolling: "roll",
    }),
    attackMotions: ["bore", "top", "jammed", "fallen", "onacorn", "aim", "roll"],
    input: (enemy) => ({ rollX: enemy.rolled / ACORN_WEEVIL.acorn.radius }),
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "spinning" }),
    carrier: null,
    lantern: null,
    size: (enemy) => 1.2 + (isOnAcorn(enemy) ? 0.06 : 0.22 * heightOfWeevil(enemy)),
    depth: (enemy) => (isOnAcorn(enemy) ? 30 : 60 * heightOfWeevil(enemy)),
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [
        new Color(ACORN_WEEVIL_COLORS.cover),
        new Color(ACORN_WEEVIL_COLORS.mottle),
        new Color(ACORN_WEEVIL_COLORS.snout),
      ],
    },
  },
  wintermoth: {
    figure: wintermoth,
    motion: byState({ waiting: "fly", fluttering: "fly", courting: "court", pairing: "carry" }),
    attackMotions: ["court", "carry"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    size: () => 1.02,
    depth: () => 50,
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 13,
      colors: [
        new Color(WINTER_MOTH_COLORS.wing),
        new Color(WINTER_MOTH_COLORS.wingDark),
        new Color(WINTER_MOTH_COLORS.frost),
      ],
    },
  },
  wintermothfemale: {
    figure: wintermothfemale,
    motion: (enemy) => {
      if (enemy.state === "carried") return "hang";
      if (enemy.state === "falling") return "fall";
      return enemy.callTicks > 0 ? "call" : "walk";
    },
    attackMotions: ["call", "hang", "fall"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    size: (enemy) => 1.08 + 0.1 * heightOfFemale(enemy),
    // She hangs under her male.
    depth: (enemy) => 20 * heightOfFemale(enemy),
    deathSeconds: 0.8,
    splinters: {
      ...SPLINTERS,
      count: 11,
      colors: [
        new Color(WINTER_MOTH_COLORS.fur),
        new Color(WINTER_MOTH_COLORS.speck),
        new Color(WINTER_MOTH_COLORS.stub),
      ],
    },
  },
  spitter: {
    figure: spitter,
    motion: byState({
      waiting: "walk",
      walking: "walk",
      swelling: "swell",
      spitting: "spit",
      resting: "rest",
    }),
    attackMotions: ["swell", "spit", "rest"],
    input: null,
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: false }),
    carrier: null,
    lantern: null,
    size: () => 1.22,
    deathSeconds: 0.85,
    splinters: {
      ...SPLINTERS,
      count: 14,
      colors: [new Color(SPITTER_COLORS.light), new Color(SPITTER_COLORS.spot)],
    },
  },
  // The second mini boss of chapter 9. High in the fog, only her shade shows (`fogcrow-marks-view.ts`).
  fogcrow: {
    figure: fogCrow,
    motion: byState({
      waiting: "crowfly",
      entering: "crowfall",
      noticing: "crowwatch",
      roaring: "roar",
      raging: "rage",
      watching: "crowwatch",
      hopping: "crowhop",
      leaving: "crowfall",
      gliding: "crowfly",
      falling: "crowfall",
      landed: "crowaim",
      aiming: "crowaim",
      pecking: "crowpeck",
      lifting: "crowaim",
      picking: "crowwatch",
      tossing: "crowtoss",
      spreading: "crowspread",
      beating: "crowbeat",
      folding: "crowhop",
      calling: "crowcall",
      craving: "crowcrave",
    }),
    attackMotions: fogCrow.motions.map((motion) => motion.name),
    input: (boss) => ({
      angry: boss.phase > 1,
      tilt: crowFaceSide(boss),
      arm: boss.neck,
      earth: crowHolds(boss),
      ...bossInput(boss),
    }),
    size: fogCrowHeight,
    opacity: fogCrowOpacity,
    seenFromAbove: (boss) => ({
      front: { x: boss.x, y: boss.y, aimX: -boss.aimX, aimY: -boss.aimY },
      atOnce: true,
    }),
    carrier: null,
    lantern: null,
    // Her feathers: black, violet gray and gray.
    splinters: {
      ...SPLINTERS,
      count: 60,
      size: 15,
      fastest: 700,
      seconds: 1.5,
      fall: 90,
      colors: [
        new Color("#17141d"),
        new Color("#2b2633"),
        new Color("#4c4654"),
        new Color("#77706c"),
        new Color("#918a85"),
      ],
    },
  },
  // A shiny thing of the Fog Crow.
  crowthing: {
    figure: crowThing,
    motion: () => "lie",
    attackMotions: ["lie"],
    input: (thing) => ({ earth: CROW_TREASURE.indexOf(thing.thing), turn: thing.angle }),
    opacity: (thing) =>
      thing.state === "fading"
        ? clamp(1 - thing.stateTicks / ticksOf(CROW_THING.fadeSeconds), 0, 1)
        : 1,
    seenFromAbove: null,
    carrier: null,
    lantern: null,
    splinters: {
      ...SPLINTERS,
      count: 8,
      size: 6,
      fastest: 300,
      colors: [new Color("#8a8f8a"), new Color("#7a3a30"), new Color("#c4c2ba")],
    },
  },
  // Two guests of the autumn garden (chapter 9).
  ivybee: {
    figure: ivybee,
    motion: byState({
      waiting: "fly",
      rolling: "cling",
      clinging: "cling",
      thrown: "thrown",
      turning: "aim",
      hovering: "fly",
      returning: "fly",
      loose: "fly",
    }),
    attackMotions: ["thrown", "aim"],
    input: null,
    // On the ball, its direction turns with the ball.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: enemy.state === "clinging" }),
    carrier: null,
    lantern: null,
    size: (enemy) => {
      if (enemy.core) return 1.5;
      return enemy.state === "clinging" ? 0.94 + 0.2 * enemy.spotZ : 1.16;
    },
    // The female is in the middle of her ball: a full coat hides her. The bees on the far side are behind her.
    depth: (enemy) => (enemy.state === "clinging" ? 34 * enemy.spotZ : 0),
    opacity: (enemy) => (enemy.state === "clinging" ? clamp((enemy.spotZ + 0.5) / 0.35, 0, 1) : 1),
    deathSeconds: 0.5,
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [
        new Color(IVY_BEE_COLORS.fur),
        new Color(IVY_BEE_COLORS.tuft),
        new Color(IVY_BEE_COLORS.tail),
      ],
      size: 5,
    },
  },
  cranefly: {
    figure: cranefly,
    motion: byState({
      waiting: "dance",
      entering: "dance",
      dancing: "dance",
      spreading: "spread",
      darting: "dart",
    }),
    attackMotions: ["spread", "dart"],
    input: ({ legs }) => ({ legs }),
    // At once: a stone finds the leg that the player sees.
    seenFromAbove: (enemy) => ({ front: enemy, atOnce: true }),
    carrier: null,
    lantern: null,
    deathSeconds: 0.6,
    splinters: {
      ...SPLINTERS,
      count: 8,
      colors: [
        new Color(CRANE_FLY_COLORS.body),
        new Color(CRANE_FLY_COLORS.leg),
        new Color(CRANE_FLY_COLORS.wing),
      ],
      size: 5,
    },
  },
};

/** The colors of the springtails. */
const SPRINGTAIL_TINTS = [
  new Color(SPRINGTAIL_DYES[0]),
  new Color(SPRINGTAIL_DYES[1]),
  new Color(SPRINGTAIL_DYES[2]),
  new Color(SPRINGTAIL_DYES[3]),
] as const;

/** The look of a kind of enemy. */
export function lookOf<K extends EnemyKindName>(kind: K): EnemyLook<K> {
  return ENEMY_LOOKS[kind];
}
