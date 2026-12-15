import type { FrogVisit } from "../content/frog.ts";
import type { PearlGiftName, Plant } from "../content/pearl.ts";
import type { StormStrike } from "../content/storm.ts";
import type { Point } from "./enemy-helpers.ts";
import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies and things of chapter 4 (the pond) that the free play does not have.

/** A diving beetle: a shade under the water, a leap out of it, and a weak moment when it breathes. */
export type Divingbeetle = EnemyBase & {
  kind: "divingbeetle";
  /**
   * - "waiting": out of the field, before its start.
   * - "plunging": its way in: it drops out of the air into the water.
   * - "hunting": a shade that swims around the place of Seven.
   * - "bubbling": under Seven: its bubbles rise (the warning). At the end, its place stays.
   * - "leaping": it shoots up out of the water, over the field, and falls back.
   * - "swimming": on the surface, with its hard back up.
   * - "sinking": it has no air left: it goes down and swims to its place to breathe.
   * - "rising": it comes up, tail first. - "breathing": it hangs at the surface with its silver bubble.
   */
  state:
    | "waiting"
    | "plunging"
    | "hunting"
    | "bubbling"
    | "leaping"
    | "swimming"
    | "sinking"
    | "rising"
    | "breathing";
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
  /** How deep it is, from 0 (on the surface or over it) to 1. */
  depth: number;
  /** The start and the end of its way in and of its leap, and the place where it breathes. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The leaps until its air is used up. */
  air: number;
  /** Its number in its group, from 0: each one swims at another place around Seven. */
  slot: number;
  /** The ticks in which it still shows the last hit. While it breathes, its figure flashes and keeps its pose. */
  hurtTicks: number;
};

/** A water scorpion: it drifts as a dead leaf, strikes with its front legs, and swims in jerks when it is awake. */
export type Waterscorpion = EnemyBase & {
  kind: "waterscorpion";
  /**
   * - "waiting": out of the field, before its start. - "drifting": it sleeps as a leaf on the water.
   * - "raising": it lifts its front legs, and its eyes light up (the warning). - "striking": its legs shoot out.
   * - "folding": it folds its legs. - "swimming": awake, it swims in jerks.
   */
  state: "waiting" | "drifting" | "raising" | "striking" | "folding" | "swimming";
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
  /** Its drift as a leaf: its lane, the phase of its sway, and its turn in a second (radians). */
  lane: number;
  phase: number;
  spin: number;
  /** The speed of its jerks. */
  speedX: number;
  speedY: number;
  /** The ticks in which it twitches, because a stone passed near. */
  twitchTicks: number;
  /** The ticks until it can strike again. */
  restTicks: number;
  /** The side of Seven to which it swims. */
  side: 1 | -1;
};

/** A dead leaf on the water. It looks as a water scorpion, but it is only a leaf (`sim/drift-leaves.ts`). */
export type DriftLeaf = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The number of its picture in `DRIFT_LEAVES`. */
  look: number;
  lane: number;
  phase: number;
  /** Its turn now, and its turn in a second (radians). */
  turn: number;
  spin: number;
  /** Its own part of the speed of the water. */
  pace: number;
  /** The ticks since a shot hit it: it turns and goes down. Null before. */
  sunkTicks: number | null;
  /** True if it hides a grain of pollen. */
  loaded: boolean;
};

/** A whirligig beetle: one of the beetles of a whirl (`Whirl`). See `WHIRLIGIG` in `content/swimmers.ts`. */
export type Whirligig = EnemyBase & {
  kind: "whirligig";
  /**
   * - "waiting": out of the field, before its start. - "entering": in the curling line, on its way in.
   * - "whirling": on the water, at its place in its whirl. - "diving": under the water, after a fright or a skip.
   * - "loosing": its whirl throws it next: the line is fixed. - "skipping": it skips over the water at Seven.
   */
  state: "waiting" | "entering" | "whirling" | "diving" | "loosing" | "skipping";
  /** The number of its whirl. */
  whirl: number;
  /** Its place in the whirl: its angle (in turns) and how far out it is (1: the outer ring). Both glide. */
  part: number;
  far: number;
  /** A number from 0 to 1 that never changes: its own wobble. */
  phase: number;
  speedX: number;
  speedY: number;
  /** Its place in the whirl in the last tick: it follows the motion of the whirl. */
  goalX: number;
  goalY: number;
  /** The ticks until it can dive again. */
  breathTicks: number;
  /** The length of its dive in ticks. */
  diveTicks: number;
  /** The start, the direction and the length of its skip over the water. */
  fromX: number;
  fromY: number;
  lineX: number;
  lineY: number;
  lineLength: number;
  aimX: number;
  aimY: number;
};

/** A whirl of whirligig beetles: it turns around its middle and wanders over the water. */
export type Whirl = {
  number: number;
  /** Its place on the way of the whirls, in radians. */
  way: number;
  /** It turns to the left (1) or to the right (-1). */
  spin: Side;
  x: number;
  y: number;
  /** Its turn now, in turns, and its turns in a second. */
  turn: number;
  pace: number;
  /** Its radius now: it glides. */
  radius: number;
  /**
   * "roaming": it wanders. "spinning": faster and faster (the warning). "locking": the line of the skip is fixed.
   * "spraying": its drops fly off.
   */
  phase: "roaming" | "spinning" | "locking" | "spraying";
  ticks: number;
  /** It flees from a hit for this number of ticks. */
  fleeTicks: number;
  /** It exchanges no members for this number of ticks. */
  meetTicks: number;
  /** The direction of its drops (radians). */
  aim: number;
};

/** A damselfly: it steps aside from two stones, then it is out of breath. See `DAMSELFLY` in `content/dancers.ts`. */
export type Damselfly = EnemyBase & {
  kind: "damselfly";
  /**
   * - "waiting": out of the field, before its start. - "entering": it comes in, in jerks. - "hanging": it stands in the air.
   * - "jerking": on its way to its next place. - "dodging": its step aside from a stone. - "winded": without breath.
   * - "joining": on its way to the wheel. - "circling": in the wheel (the warning). - "darting": on its line through the
   *   field. - "returning": back to its place.
   */
  state:
    | "waiting"
    | "entering"
    | "hanging"
    | "jerking"
    | "dodging"
    | "winded"
    | "joining"
    | "circling"
    | "darting"
    | "returning";
  /** The start and the end of its way now. */
  fromX: number;
  fromY: number;
  goalX: number;
  goalY: number;
  /** The ticks for which it hangs. */
  lastTicks: number;
  /** The breaths that it has left: the shines on its body. */
  breath: number;
  /** After a step aside, it sees no stone for this number of ticks. */
  restTicks: number;
  /** In the wheel: its side (the line of its dart), and the middle of the wheel. */
  side: Side;
  wheelX: number;
  wheelY: number;
  /** The wheel goes this far beside Seven: thus one of the two lines goes through his place. */
  aside: number;
  aimX: number;
  aimY: number;
};

/** A mayfly: the first hit takes only its skin. See `MAYFLY` in `content/dancers.ts`. */
export type Mayfly = EnemyBase & {
  kind: "mayfly";
  /**
   * - "waiting": under the water, before its start. - "rising": its rings show, then it comes up. - "dancing": in its
   *   column. - "moulting": it leaps out of its skin. - "hanging": at the top with raised wings (the warning).
   * - "falling": straight down at the mark. - "resting": on the water with open wings.
   * - "climbing": back up to its column. - "gathering": in the ball of light.
   */
  state:
    | "waiting"
    | "rising"
    | "dancing"
    | "moulting"
    | "hanging"
    | "falling"
    | "resting"
    | "climbing"
    | "gathering";
  /** Its column, and its place in the column from 0. */
  column: number;
  place: number;
  /** Its time in the dance, in dances. After the moult, it runs faster. */
  phase: number;
  /** True after the moult. */
  bright: boolean;
  /** The middle of its column without the sway, and the place of its fall. */
  columnX: number;
  markX: number;
  markY: number;
  aimX: number;
  aimY: number;
};

/** The empty skin of a mayfly: it sinks and swings, and catches stones. */
export type MayflySkin = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  startX: number;
  /** The ticks since the moult. */
  age: number;
  /** A number from 0 to 1: its own swing. */
  look: number;
};

/** A water strider: it stands on the water and knocks. See `STRIDER` in `content/swimmers.ts`. */
export type Strider = EnemyBase & {
  kind: "strider";
  /**
   * - "waiting": out of the field, before its start. - "entering": it comes in, in jerks. - "standing": it stands still.
   * - "jerking": it glides to its next place. - "raising": its front legs are up, then it knocks (the warning).
   * - "crouching": the last one, before its leap. - "leaping": in the air. - "landed": near Seven, it gets its breath.
   */
  state:
    | "waiting"
    | "entering"
    | "standing"
    | "jerking"
    | "raising"
    | "crouching"
    | "leaping"
    | "landed";
  fromX: number;
  fromY: number;
  goalX: number;
  goalY: number;
  /** The ticks that this state lasts (standing, raising). */
  lastTicks: number;
  /** The ticks that Seven is under it, and the ticks until it can jerk aside again. */
  watchedTicks: number;
  shyTicks: number;
  aimX: number;
  aimY: number;
};

/** A ring on the water from the knock of a strider. `gap`: the ring of the last strider hurts, but not in its gap. */
export type StriderRing = {
  owner: number;
  x: number;
  y: number;
  /** The ticks since the knock. Under 0, it comes later. */
  ticks: number;
  gap: number | null;
  /** Its strider is dead: the ring fades for this number of ticks. Null: it lives. */
  fadeTicks: number | null;
};

/** A spout of water where two rings cross. */
export type Spout = {
  /** The striders whose rings make it. */
  owners: number[];
  x: number;
  y: number;
  /** The ticks since the water shot up. Under 0, its foam grows. */
  ticks: number;
  /** 1, or larger at the place where all rings of a concert meet: that one throws drops. */
  size: number;
};

/** The water pearl: a fat drop of water that bounces through the field. See `PEARL` in `content/pearl.ts` and `pearl.ts`. */
export type Pearl = EnemyBase & {
  kind: "pearl";
  /** - "rolling": it still lies on the lotus leaf that brings it. - "bouncing": it is in the game. */
  state: "rolling" | "bouncing";
  speedX: number;
  speedY: number;
  /** Its own speed: it gets higher and higher. After a push, the pearl goes back to it. */
  cruise: number;
  /** The side of the field from which its leaf comes. */
  side: 1 | -1;
  /** The bounces since the last plant or the last touch of Seven. */
  idle: number;
  /** A stone pushed it: in these ticks, it does not go back to its own speed. */
  pushTicks: number;
  /** The last bounce: the direction away from the thing that it hit, and the ticks since then. The picture squeezes it. */
  dent: { x: number; y: number; ticks: number };
};

/** A thing in the water that the pearl hits (`PLANTS` in `content/pearl.ts`). See `pearl-plants.ts`. */
export type PondTile = EnemyBase & {
  kind: "pondtile";
  /** - "coming": the current brings it. - "resting": at its place. - "leaving": the current takes it away. */
  state: "coming" | "resting" | "leaving";
  plant: Plant;
  /** The hits of the pearl that it takes in all. */
  layers: number;
  /** Its place without the current. A petal has its turn around the heart too. */
  homeX: number;
  homeY: number;
  ring: { angle: number; radius: number; turn: number } | null;
  pad: { middle: number; reach: number; seconds: number; phase: number } | null;
  /** The side to which a snail crawls, the plants that it ate, and the ticks in which it chews or hides. */
  side: 1 | -1;
  eaten: number;
  chewTicks: number;
  hideTicks: number;
  /** The grains of pollen and the gifts in it. A snail takes those of the plants that it eats. */
  grains: number;
  gifts: PearlGiftName[];
  /** The ticks since its last hit. The picture shakes it. */
  hitTicks: number;
};

/** A dancing midge (a non-biting one: "Zuckmücke"). See `dance-midges.ts`. */
export type DanceMidge = EnemyBase & {
  kind: "dancemidge";
  /** - "coming": to its swarm. - "dancing": up and down in it. - "sinking": down through the field, to Seven. */
  state: "coming" | "dancing" | "sinking";
  homeX: number;
  homeY: number;
  side: 1 | -1;
  seat: number;
};

/** A gift out of a plant: it sinks in its bubble. */
export type PearlGift = {
  gift: PearlGiftName;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  homeX: number;
  ticks: number;
};

/** A midge of the pond: one of a swarm. See `FROG` in `content/frog.ts` and `frog.ts`. */
export type Midge = EnemyBase & {
  kind: "midge";
  state: "flying";
  /** The number of its swarm. */
  swarm: number;
  /** Two numbers from 0 to 1 that never change: its own way in the dance. */
  seatA: number;
  seatB: number;
  aimX: number;
  aimY: number;
};

/** A water caltrop: a hard fruit with horns that drifts down the pond. */
export type WaterNut = EnemyBase & {
  kind: "waternut";
  state: "drifting";
  homeX: number;
  speedY: number;
  /** 1 at the hit of a stone, then it goes to 0. */
  bump: number;
};

/** A swarm of midges: its middle. Its midges dance around it. */
export type MidgeCloud = {
  number: number;
  x: number;
  y: number;
  /**
   * - "coming": to the place of its dance. - "dancing": it dances there. - "gathering": it draws together, the warning.
   * - "flying": through the place where Seven was, and out of the field.
   */
  phase: "coming" | "dancing" | "gathering" | "flying";
  ticks: number;
  dance: { x: number; y: number; stay: number } | null;
  wayX: number;
  wayY: number;
};

/** The tongue of a frog. */
export type FrogTongue = {
  /** - "aim": the mark shows its line. - "out": it shoots out, it hits. - "back": it goes back into the mouth. */
  phase: "aim" | "out" | "back";
  ticks: number;
  aimTicks: number;
  /** The place where the frog saw a motion. */
  to: Point;
  /** True if the motion was Seven, false if it was a midge. */
  lured: boolean;
  /** The last moves of the midges on the tongue. Their number is the length of the chain. */
  caught: Point[];
  /** True if a water caltrop is on the tongue. */
  nut: boolean;
};

/** A giant frog between the water lilies. It is no enemy: no weapon hurts it. */
export type Frog = {
  id: number;
  visit: FrogVisit;
  /** How much it noticed Seven, from 0 to 1: at 1, its tongue aims. */
  alarm: number;
  /** The number of the look now, and how often its tongue aimed at Seven in it. */
  look: number | null;
  strikes: number;
  /** A look that the frog ended early: its number and the time of the end. */
  shut: { look: number; at: number } | null;
  tongue: FrogTongue | null;
  dazedTicks: number;
  /** The ticks since the last bite while it looks. */
  hungryTicks: number;
  /** All midges that it ate, and the ticks in which its throat still swallows. */
  eaten: number;
  gulpTicks: number;
};

/** A cattail in the thunderstorm: a lightning rod. See `STORM` in `content/storm.ts` and `storm.ts`. */
export type Cattail = EnemyBase & {
  kind: "cattail";
  /** - "rising": it comes up out of the water. - "standing": it stands there. - "sinking": the water takes it. */
  state: "rising" | "standing" | "sinking";
  /** The number of its group in `STORM.plants`, and its place in the group. */
  group: number;
  seat: number;
  /** Its place without the drift, and how far it leans from a hit (1 at the hit, then it goes to 0). */
  homeX: number;
  homeY: number;
  lean: number;
};

/** A cleg: a horsefly that hunts Seven before and in a thunderstorm. */
export type Cleg = EnemyBase & {
  kind: "cleg";
  /** - "hunting": it follows Seven. - "crossing": straight across the field. - "fleeing": after the finale. */
  state: "hunting" | "crossing" | "fleeing";
  /** The direction of its flight. */
  aimX: number;
  aimY: number;
  phase: number;
};

/** A lightning over the cattails: its way and its time. It is no enemy. */
export type StormBolt = {
  id: number;
  strike: StormStrike;
  /** The ids of the cattails in the order of the way. A link goes from `from` to `to`, both numbers in this list. */
  path: number[];
  links: { from: number; to: number }[];
  /** The places of the cattails of the way: also of one that a weapon broke after the strike. */
  places: Point[];
  /** - "glow": the cattails hum one after the other. - "bolt": the lightning hits. - "fade": only its light is left. */
  phase: "glow" | "bolt" | "fade";
  ticks: number;
  /** In "glow": the ticks until the lightning comes. */
  left: number;
  /** The enemies that it hit: the length of its chain. */
  hits: number;
};
