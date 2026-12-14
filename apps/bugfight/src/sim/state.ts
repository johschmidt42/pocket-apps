import type { LessonStep, ShopStand, Stunt } from "../content/campaign.ts";
import { PLAYER } from "../content/tuning.ts";
import {
  DANDELION,
  DEFAULT_PRIMARY,
  DEFAULT_SPECIAL,
  type GAUGE_KINDS,
  SEED_SHOOTER,
  SPECIAL,
  type MagazineSpec,
  type PrimaryWeapon,
  type SeedBarrel,
  type SeedCoat,
  type SeedCore,
  type SeedDrum,
  type SeedTop,
  type SpecialWeapon,
  type WeaponName,
} from "../content/weapons.ts";
import type { BossHeart, DropKind } from "../content/drops.ts";
import type { ArmyPath, FlightPath } from "../content/enemies.ts";
import type { EnemyKindName, MiniBossPhase, PhaseNumber } from "../content/enemies.ts";
import type { Talisman } from "../content/talismans.ts";
import { NO_UPGRADES, type Powers, type Upgrades } from "../content/upgrades.ts";
import type { PuffSize } from "../content/puffballs.ts";
import type { CellPattern } from "../content/waspqueen.ts";
import type { Pitch } from "../content/giantmosquito.ts";
import type { CaddisAttack, CaddisLook } from "../content/caddis.ts";
import type { ClockMove, DeathwatchAttack } from "../content/deathwatch.ts";
import type { IronAttack } from "../content/ironwoodlouse.ts";
import type { RollSize } from "../content/rollers.ts";
import type { SwarmAttack, SwarmShape } from "../content/flies.ts";
import type { BottleThing } from "../content/bottles.ts";
import type { Course } from "./bottle-course.ts";
import type { Swat } from "../content/swatter.ts";
import type { KernelSize } from "../content/popcorn.ts";
import type { CoalStuff, FossilName, LumpSize } from "../content/coal.ts";
import type { PearlGiftName, Plant } from "../content/pearl.ts";
import type { FrogVisit } from "../content/frog.ts";
import type { StormStrike } from "../content/storm.ts";
import type { Chandelier, TrapFloor } from "./cellar-hazards-state.ts";
import { FIRST_WAVE, type Wave } from "../content/waves.ts";
import { createEnemies } from "./enemies.ts";
import type { Circle, Countdown, Point, RowAttack } from "./enemy-helpers.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import type { Turn } from "./roll-turn.ts";
import { FIELD } from "./field.ts";

/** The gas tank. Spraying uses its pressure. Without spraying, the pressure comes back. See `spray()` in `gas.ts`. */
export type Tank = {
  kind: "tank";
  /** The pressure, from 0 (empty) to 1 (full). */
  pressure: number;
  /** True after the tank was empty, until the pressure is back. A locked weapon does not spray. */
  locked: boolean;
  /** True in a tick in which the weapon sprays. */
  active: boolean;
};

/**
 * A magazine: the drum of the "Kernspucker" or the clock of the "Pusteblume". Each use takes rounds. Without uses, it
 * fills again. See `cycleMagazine()` in `magazine.ts`.
 */
export type Magazine = {
  kind: "magazine";
  /** The rounds that are left: the stones in the drum, or the seeds on the clock. */
  rounds: number;
  /** True after the magazine was empty, until it is full again. An empty magazine does not fire. */
  locked: boolean;
  /** The next use is possible after this number of ticks. */
  waitTicks: number;
  /** The ticks since the last use. */
  idleTicks: number;
};

/** The heat of the lens. Burning heats it. Without burning, it cools. See `heatLens()` in `lens.ts`. */
export type Heat = {
  kind: "heat";
  /** The heat, from 0 (cool) to 1 (full). */
  heat: number;
  /** True after the lens was full of heat, until it is cool again. A locked lens does not burn. */
  locked: boolean;
  /** True in a tick in which the lens burns. */
  active: boolean;
};

/** The state of a gauge of each kind. */
type GaugeOfKind = { tank: Tank; magazine: Magazine; heat: Heat };

/** The gauges of all weapons, with the kind from `GAUGE_KINDS` in `content/weapons.ts`. */
export type Gauges = { [W in WeaponName]: GaugeOfKind[(typeof GAUGE_KINDS)[W]] };

/** A full magazine. */
export function fullMagazine(spec: MagazineSpec): Magazine {
  return { kind: "magazine", rounds: spec.rounds, locked: false, waitTicks: 0, idleTicks: 0 };
}

/** Seven, the ladybug of the player. */
export type Player = {
  x: number;
  y: number;
  /** The spots that Seven has left. They are his lives. */
  spots: number;
  /** After a hit, nothing can hurt Seven for this number of ticks. */
  safeTicks: number;
  /** Debug: nothing can hurt Seven. */
  immortal: boolean;
  /** True after Seven landed at the mechanic in the scene of a workshop: he sits there. */
  perched: boolean;
  /** The direction of Seven in radians: 0 is up, as always in a fight; more turns him to the left. Only a scene turns him. */
  heading: number;
  /** The upgrades of the workshop that the player bought (`content/upgrades.ts`). None in the free play. */
  upgrades: Upgrades;
  /** The steps of the power of each special weapon. */
  powers: Powers;
  /** The level of the fire power, from 1 to `MAX_LEVEL`. */
  level: number;
  /** The weapon that Seven carries: his primary weapon or the gas. */
  weapon: WeaponName;
  /** The primary weapon that the player chose on the setup screen. */
  primary: PrimaryWeapon;
  /**
   * The gauge of each weapon: the tank of the gas, the drum of the "Kernspucker", the clock of the "Pusteblume" and
   * the heat of the "Brennglas". The weapon that Seven does not carry fills again (or cools) in the background.
   */
  gauges: Gauges;
  /** The seconds that Seven was in the stink clouds, from 0 to `STINK.hurtSeconds`. At the end, he loses a spot. */
  stink: number;
  /** The special weapon that the player chose on the setup screen. The right mouse button fires it. */
  special: SpecialWeapon;
  /** The kind of the stones of the "Kernspucker" (`SEED_CORES`): plain, piercing or splitting. */
  core: SeedCore;
  /** The coating of the stones (`SEED_COATS`), on top of their kind: none, chili or resin, and the step of its way. */
  coat: SeedCoat;
  coatStep: number;
  /** The barrel of the "Kernspucker" (`SEED_BARRELS`): single, double or long. */
  barrel: SeedBarrel;
  /** The step of the way of the stones and of the barrel, from 1 (`WAY_STEPS` in `content/forks.ts`). */
  coreStep: number;
  barrelStep: number;
  /** The drum of the "Kernspucker" (`SEED_DRUMS`) and the step of its way. Its magazine: `magazineOfPlayer()`. */
  drum: SeedDrum;
  drumStep: number;
  /**
   * The attachment on the barrel (`SEED_TOPS`) and the step of its way: none, a fan or a crank (`sim/attachment.ts`). `crank`
   * is the speed of the crank, from 0 to 1. `crankRest`: the part of a tick that the next shot waits longer.
   */
  top: SeedTop;
  topStep: number;
  crank: number;
  crankRest: number;
  /** The stones in the refill drum that came back and are fresh: they hit harder, and fly out first. */
  freshStones: number;
  /**
   * True if Seven has only his primary weapon: no gas and no special weapon. The first lesson of the tutorial teaches
   * the primary weapon alone.
   */
  onlyPrimary: boolean;
  /**
   * True if Seven has the gas: he can change to it (the key 2 or the mouse wheel). False in each game of the campaign
   * (the user's choice of 2026-12-10, for now) and with only the primary weapon.
   */
  hasGas: boolean;
  /** The charges of the special weapon that are left. `refillCharges()` fills them again. */
  charges: number;
  /** The other special weapons that he carries, each with its own charges. `switchSpecial()` takes the first one. */
  spareSpecials: SpareSpecial[];
  /** The next special shot is possible after this number of ticks. */
  specialTicks: number;
  /** The shield of dew (a drop, `content/drops.ts`): nothing hurts Seven for this number of ticks. */
  shieldTicks: number;
  /** The rush of sugar (a drop): the primary weapon fires faster and does not empty for this number of ticks. */
  rushTicks: number;
  /** The talismans that he wears (`content/talismans.ts`). None in the free play. */
  talismans: readonly Talisman[];
  /** True while he wears the acorn cap (the talisman): it takes the next hit. */
  acorn: boolean;
  /** The winged seed that flies around Seven (the talisman "maple", `sim/maple.ts`), or null without it. */
  maple: Maple | null;
  /** True after a hit on Seven with the leaf of the nettle (a talisman): it bursts in the next tick (`sim/nettle.ts`). */
  nettleStings: boolean;
  /** The shots since the last pearl (the talisman "pearl"). */
  pearlShots: number;
  /** True while the bubble of the diving bell (a talisman) is around him after a hit (`sim/airbell.ts`). */
  inAirbell: boolean;
};

/**
 * The maple seed that flies around Seven: its angle on the circle in radians, and the ticks until it comes back after it
 * caught a shot or hit an enemy (0: it is there).
 */
export type Maple = { angle: number; restTicks: number };

/** A special weapon that Seven carries and does not use now, with its charges. */
export type SpareSpecial = { kind: SpecialWeapon; charges: number };

/**
 * A chestnut rocket, a silk bomb, a snowberry, a pod of the touch-me-not or a champagne cork in its flight. The rocket flies straight up and
 * gets faster. The silk bomb and the pod fly forward in an arc, in a fixed time. The snowberries of one handful fly out in a fan.
 */
export type SpecialShot = {
  kind: SpecialWeapon;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The place where Seven fired it. */
  startY: number;
  /** The speed up, in field units per second. */
  speedY: number;
  /** The ticks since Seven fired it. */
  age: number;
  /** Only for a berry of a handful of snowberries. */
  handful?: Handful;
  /** Only for a champagne cork. */
  cork?: Cork;
};

/**
 * A champagne cork that bounces (`sim/cork.ts`): its speed to the side, the hits that are `left`, and the id of the enemy that it
 * hit at last (null after a bounce off an edge): it does not hit this one two times in a row.
 */
export type Cork = { speedX: number; left: number; last: number | null };

/**
 * A berry of a handful: its speed to the side, the age at which it pops by itself, and the ids of the enemies that the
 * handful hurt already. All berries of one handful share this list: together, they hurt each enemy only one time.
 */
export type Handful = { speedX: number; life: number; hurt: number[] };

/** The burst of a special shot in this tick: the burst of a rocket, the net of a silk bomb, or the pop of a snowberry. */
export type SpecialBurst = {
  kind: SpecialWeapon;
  x: number;
  y: number;
  /** The size of its circle and the strength of its effect: 1 without a step of its power. */
  size: number;
  power: number;
  /** The enemies that the handful of this snowberry hurt already (`Handful`). */
  hurt?: number[];
};

/** A ripe pod of the touch-me-not that hangs in the field (`sim/pods.ts`). */
export type Pod = {
  x: number;
  y: number;
  /** The place where the big pod opened, and the place where this pod hangs. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The ticks since the big pod opened. */
  age: number;
  /** The ticks until the seeds of another pod set it off, or null. */
  fuseTicks: number | null;
  /** Its number in the chain, from 1. */
  chain: number;
  /** The size of its circle and the strength of its seeds: 1 without a step of its power. */
  size: number;
  power: number;
};

/**
 * The silk around a wrapped enemy. While `wrapTicks` is over 0, the enemy does not move and does not attack. Then the
 * silk tears, and the enemy glides back into its path for `settleTicks`.
 */
export type Cocoon = {
  /** The id of the enemy. */
  id: number;
  wrapTicks: number;
  settleTicks: number;
};

/** The fire of a chili stone on an enemy (`sim/core-effects.ts`). */
export type Burn = {
  /** The id of the enemy. */
  id: number;
  /** The damage that the fire still does. */
  damage: number;
  /** The damage of its strongest stone: a fire that jumps to another enemy starts with it. */
  stone: number;
  /** The ticks until the fire is out: it burns all of its damage in this time. */
  ticks: number;
  /** The ticks until its next pulse. */
  pulseTicks: number;
};

/** The stones that hit an enemy: the refill drum gets them back at its death (`SeedDrum` "refill"). */
export type StoneHits = {
  /** The id of the enemy. */
  id: number;
  hits: number;
};

/** The resin of a resin stone on an enemy (`sim/core-effects.ts`). */
export type Sticky = {
  /** The id of the enemy. */
  id: number;
  /** The ticks until the resin is gone. */
  ticks: number;
  /** The part of a move that the enemy saved: at 1 or more, it moves in this tick. */
  carry: number;
};

/**
 * The beam of the "Brennglas" in this tick: from the lens of Seven straight up, to the enemy that it burns or to the
 * top of the field.
 */
export type Beam = {
  x: number;
  /** The start (the lens) and the end of the beam. */
  fromY: number;
  toY: number;
  halfWidth: number;
  /** The id of the enemy that the beam burns. `null` if the beam hits no enemy. */
  target: number | null;
  /** The cell of a web that the beam burns: the id of the web and the number of the cell. `null` if it burns no web. */
  webCell: { web: number; cell: number } | null;
  /** The heat of the spot, from 0 to 1. It grows while the beam stays on one enemy. */
  focus: number;
  /** True if the beam glances off a mirror shell (a rose chafer): it does no harm there. */
  mirror: boolean;
  /** The ticks until the next burn. */
  burnTicks: number;
};

/** One seed of the "Pusteblume": a small seed under a parachute of hairs. It drifts and seeks a target. */
export type Fluff = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. Its direction is the direction of the flight. */
  speedX: number;
  speedY: number;
  /** The age and the length of the life, in ticks. */
  age: number;
  life: number;
  damage: number;
  /** The largest turn to the target, in radians per second. */
  turnRate: number;
  /** The id of the enemy that the seed seeks. `null` while it has no target. */
  target: number | null;
  /** A number from 0 to 1 that is different for each seed. It gives the rhythm of the flutter and the picture. */
  look: number;
};

/** One small cloud of gas. */
export type Puff = {
  x: number;
  y: number;
  /** The position one tick before. The picture shows a point between the two positions. */
  prevX: number;
  prevY: number;
  /** The speed in field units per second. */
  speedX: number;
  speedY: number;
  /** The age and the length of the life, in ticks. */
  age: number;
  life: number;
  radius: number;
  startRadius: number;
  endRadius: number;
  damage: number;
  /** A number from 0 to 1 that is different for each puff. The picture uses it for the shape of the cloud. */
  look: number;
};

/** One cherry stone of the "Kernspucker". It flies straight up. */
export type Seed = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. A stone flies straight up: `speedX` is 0. A splinter flies to the side too. */
  speedX: number;
  speedY: number;
  radius: number;
  damage: number;
  /**
   * - "stone": a plain stone. It is gone at its first hit.
   * - "piercer": it flies on through `pierce` more enemies.
   * - "splitter": it bursts at its first hit into splinters.
   * - "splinter": a piece of a splitter. It is gone at its first hit.
   */
  kind: "stone" | "piercer" | "splitter" | "splinter";
  /** Optional. The coating of the stone: chili sets an enemy on fire, resin sticks it (`SeedCoat`). A splinter keeps it. */
  coat?: Exclude<SeedCoat, "none">;
  /** The enemies that it can still fly through (a piercer). */
  pierce: number;
  /** The ids of the enemies that it hit already: it flies through them and does not hit them again. */
  hit: number[];
  /** True for a blast stone of the finale drum: it bursts at its hit (`SeedDrum` "finale"). */
  finale: boolean;
  /**
   * Optional. A glow that tells what the drum does: "ember" for the last stones of the finale drum before its blast
   * stones (`heat` from 0 to 1), "fresh" for a stone that came back to the refill drum and hits harder.
   */
  glow?: { kind: "ember"; heat: number } | { kind: "fresh" };
  /** Optional. True for a river pearl (a talisman): it is larger, it shines, and it hits harder. */
  pearl?: true;
  /**
   * Optional. True for a small stone of the fan, and for its splinters: it cost no round, thus the refill drum gets none back,
   * and its kind works as at the first step.
   */
  side?: boolean;
  /** Optional. True after the rubber ring (a talisman) sent it back from the edge of the field. */
  back?: boolean;
  /** Optional. True for a stone that flew through the flame of a candle: it lights a wick (`candles.ts`). */
  burning?: true;
};

/** What all enemies have. */
type EnemyBase = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hitPoints: number;
  /** The ticks since the state began. */
  stateTicks: number;
  /** It starts after this number of ticks. */
  delayTicks: number;
  /** The gas can hurt it again after this number of ticks. */
  gasTicks: number;
  /**
   * How deep it is in the water, from 0 (over it) to 1, while it comes up there in the way in "surface". Without it: 0. A
   * kind that dives by itself says its depth in its `under` (`enemy-kinds.ts`).
   */
  sunk?: number;
};

/** A point of the way of the head of a chain: its place and its way from the start of the chain. */
export type TrailPoint = { x: number; y: number; at: number };

/**
 * A chain of processionary caterpillars. The head crawls on its way and spins the thread (`trail`). Each caterpillar
 * sits on the thread, its way `behind` the head.
 */
export type Chain = {
  /** The number of the chain in its group, from 0. Its caterpillars have the same number. */
  id: number;
  /** The way of the head, from its oldest point to its newest. The points that no caterpillar needs are gone. */
  trail: TrailPoint[];
  /** The way that the head crawled. The newest point of the trail is at this way. */
  crawled: number;
  /** The direction of the head, in radians: 0 is to the right, a quarter turn is up. */
  heading: number;
  /**
   * The part of its way:
   * - "entering": in from its side edge, along the first row.
   * - "snaking": in zigzags from side to side, one row lower each time.
   * - "milling": in a circle around Seven that gets smaller.
   */
  path: "entering" | "snaking" | "milling";
  /** The row of the zigzag, and the side to which the head crawls now. */
  row: number;
  side: Side;
  /** The ticks since the part of the way began. */
  pathTicks: number;
  /** The ticks to the next wave of its stinging hairs. Below 0, the wave runs: -1 is its first tick. */
  hairTicks: number;
};

/** A side of the field: -1 is the left side, 1 is the right side. */
export type Side = -1 | 1;

/** A flying ant of the block. */
export type Ant = EnemyBase & {
  kind: "ant";
  /**
   * - "waiting": out of the field, before its start.
   * - "entering": on the way from its corner to its place.
   * - "formation": at its place in the block.
   * - "spitting": at its place, while it spits one drop.
   */
  state: "waiting" | "entering" | "formation" | "spitting";
  /** The place in the block. */
  column: number;
  row: number;
  /** The top corner from which it comes. */
  side: Side;
};

/**
 * A caterpillar of the peacock butterfly: a variant of the caterpillar. It drifts and swells as the caterpillar does,
 * but its burst is a ring of spines. See `peacocks.ts`.
 */
export type Peacock = Omit<Caterpillar, "kind"> & { kind: "peacock" };

/** An oak processionary caterpillar in its chain. */
export type Processionary = EnemyBase & {
  kind: "processionary";
  /**
   * - "waiting": out of the field at the side edge, on the thread, before it comes into the field.
   * - "crawling": in the field, on the thread of its chain.
   * - "bristling": it crawls on, bristles up and blinks. Then it can shoot two stinging hairs.
   */
  state: "waiting" | "crawling" | "bristling";
  /** The number of its chain. */
  chain: number;
  /** Its way behind the head of its chain, along the thread. The head has 0. */
  behind: number;
  /** True for the head of the chain: it picks the way. */
  head: boolean;
  /** The direction in which it crawls, as a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A carpenter ant of its block. */
export type Carpenter = EnemyBase & {
  kind: "carpenter";
  /**
   * - "waiting": out of the field, before its start.
   * - "entering": on the way from its corner to its place.
   * - "formation": at its place in the block.
   * - "spitting": at its place, while it spits one drop, as a flying ant.
   * - "rage": at its place, with open jaws. It turns to Seven.
   * - "diving": in its dive at Seven, in a straight line. Its direction is fixed.
   * - "returning": on the way from the top edge back to its place.
   */
  state: "waiting" | "entering" | "formation" | "spitting" | "rage" | "diving" | "returning";
  /** The place in the block. */
  column: number;
  row: number;
  /** The top corner from which it comes. */
  side: Side;
  /** The direction of its dive, as a vector of length 1. */
  aimX: number;
  aimY: number;
};

/** A mosquito of a squad. */
export type Mosquito = EnemyBase & {
  kind: "mosquito";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place.
   * - "hovering": at its place.
   * - "aiming": at its place, it turns its sting to Seven.
   * - "warning": it blinks. Its direction is fixed now.
   * - "diving": it flies straight in its direction, until it is out of the field.
   * - "returning": on the way from the top edge back to its place.
   */
  state: "waiting" | "entering" | "hovering" | "aiming" | "warning" | "diving" | "returning";
  /** The number of its squad, from 0. */
  squad: number;
  /** Its place in the squad: an index into `MOSQUITO.slots`. */
  slot: number;
  /**
   * The direction of its sting: a vector of length 1. It points down while the mosquito floats,
   * follows Seven while the mosquito aims, and is fixed from the blink on.
   */
  aimX: number;
  aimY: number;
};

/**
 * A fire ant: a variant of the flying ant, in a block as the flying ants. It gets angry when a fire ant near it dies.
 * See `fireants.ts`.
 */
export type FireAnt = Omit<Ant, "kind"> & {
  kind: "fireant";
  /** It is angry for this number of ticks: it spits much more often. 0: calm. */
  alarmTicks: number;
};

/**
 * A wood ant of a block. It does not spit: in turns, it aims at Seven and sprays a fan of drops. See `woodants.ts`.
 */
export type WoodAnt = Omit<Ant, "kind" | "state"> & {
  kind: "woodant";
  /**
   * - "waiting", "entering", "formation": as the flying ant.
   * - "aiming": at its place, it rears up and follows Seven with its aim (`aimX`, `aimY`).
   * - "spraying": it sprays the fan at its aim.
   */
  state: "waiting" | "entering" | "formation" | "aiming" | "spraying";
  aimX: number;
  aimY: number;
};

/**
 * An army ant in its column. It waits over the top edge for its turn, then follows the way of its column (`travel`
 * field units so far), lap by lap, each lap in a lane. See `armyants.ts`.
 */
export type ArmyAnt = EnemyBase & {
  kind: "armyant";
  state: "waiting" | "marching";
  column: number;
  delayTicks: number;
  travel: number;
  /** The number of the lap that it flies now (-1 before its start), and its travel at the start of the lap. */
  lap: number;
  lapStart: number;
  /** The lap: its path, the middle of its lane, and its side. See `Lap` in `armyants.ts`. */
  path: ArmyPath;
  lane: number;
  side: 1 | -1;
};

/**
 * A kamikaze ant of a block. In turns, it swells and dives at Seven; near him, it bursts in a ring of drops. Each death
 * is a burst. See `kamikazes.ts`.
 */
export type Kamikaze = Omit<Ant, "kind" | "state"> & {
  kind: "kamikaze";
  /**
   * - "waiting", "entering", "formation": as the flying ant.
   * - "swelling": at its place, it swells and blinks: the warning.
   * - "diving": it flies at Seven (`speedX`, `speedY`), and its way bends after him.
   */
  state: "waiting" | "entering" | "formation" | "swelling" | "diving";
  speedX: number;
  speedY: number;
  /** True when it bursts in this tick without a weapon: near Seven, or at the end of its dive. */
  burst: boolean;
};

/**
 * A hover fly of a block. In turns, it darts over Seven, copies his moves, blinks and shoots a string of drops down.
 * See `hoverflies.ts`.
 */
export type Hoverfly = Omit<Ant, "kind" | "state"> & {
  kind: "hoverfly";
  /**
   * - "waiting", "entering", "formation": as the flying ant.
   * - "darting": in its dart from its place (`fromX`, `fromY`) over Seven.
   * - "shadowing": over Seven. It copies his moves to the sides.
   * - "warning": it blinks and flies to the place where Seven will be if he flies on.
   * - "shooting": it stands still and shoots its string.
   * - "returning": in its dart back to its place.
   */
  state:
    | "waiting"
    | "entering"
    | "formation"
    | "darting"
    | "shadowing"
    | "warning"
    | "shooting"
    | "returning";
  /** The direction of its head, as a vector of length 1. */
  aimX: number;
  aimY: number;
  /** The start of its dart. */
  fromX: number;
  fromY: number;
  /** It stands this far at the side of Seven while it shadows him: a second one is not on top of the first one. */
  aside: number;
  /** The place of Seven from left to right in the last tick. */
  seenX: number;
  /** The speed of Seven to the side, as it sees it, in field units per second. */
  paceX: number;
};

/**
 * A trap-jaw ant in its row. In turns, it jumps to a place near Seven and snaps there. See `trapjaws.ts`.
 * - "waiting", "entering", "floating": out of the field, on its way in, at its place in the row.
 * - "cocking": at its place, it opens its jaws wide: the warning.
 * - "jumping": a jump in a flash from (`fromX`, `fromY`) to (`toX`, `toY`), near Seven.
 * - "bracing": it braces itself there: a second warning.
 * - "snapping": its jaws snap, and a ring of shock grows around it.
 * - "resting": it rests a moment, open to the shots.
 * - "returning": a jump back to its place in the row.
 */
export type Trapjaw = EnemyBase & {
  kind: "trapjaw";
  state:
    | "waiting"
    | "entering"
    | "floating"
    | "cocking"
    | "jumping"
    | "bracing"
    | "snapping"
    | "resting"
    | "returning";
  slot: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
};

/** A leafcutter ant: a variant of the flying ant. It cuts leaves that fall. See `leafcutters.ts`. */
export type Leafcutter = Omit<Ant, "kind"> & { kind: "leafcutter" };

/** A falling leaf that a leafcutter ant cut. It catches the stones of Seven. It does him no harm. */
export type FallingLeaf = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The middle of its zigzag. */
  startX: number;
  /** The ticks since it was cut. */
  age: number;
  /** The damage that it still takes before it tears. */
  hitPoints: number;
  /** A number from 0 to 1 that differs for each leaf: the phase of its zigzag and its turn in the picture. */
  look: number;
};

/**
 * A malaria mosquito: a variant of the mosquito, in squads as the mosquitoes. Its sting has a kink. See `anopheles.ts`.
 * - "diving": the first dive, for a short time.
 * - "kinking": it holds still, turns to Seven and blinks. Its new direction is fixed.
 * - "plunging": the second dive, until it is out of the field.
 */
export type Anopheles = Omit<Mosquito, "kind" | "state"> & {
  kind: "anopheles";
  state: Mosquito["state"] | "kinking" | "plunging";
};

/** A firefly in its swarm. It blinks in its own rhythm, and the rhythms of the swarm drift together. */
export type Firefly = EnemyBase & {
  kind: "firefly";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the swarm.
   * - "flying": in soft waves around its place.
   */
  state: "waiting" | "entering" | "flying";
  /** Its place in the swarm, from 0. */
  slot: number;
  /** The difference of its rhythm to the rhythm of the swarm, as a part of a cycle, from -0.5 to 0.5. */
  offset: number;
  /** Its rhythm now: it grows by 1 in each cycle of a flash and the dark after it. See `fireflies.ts`. */
  rhythm: number;
  /** It can spit again after this number of ticks. */
  reloadTicks: number;
  /** After a volley, its light stays full for this number of ticks. */
  flareTicks: number;
  /** The id of the female that lured it, or `null`. It circles the female for `lureTicks`. */
  lure: number | null;
  lureTicks: number;
  /** The middle of its circle: the place of the female that lured it last. */
  lureX: number;
  lureY: number;
  /** From 0 (in the swarm) to 1 (on its circle around the female): it changes smoothly. */
  pull: number;
  /** True if a female called it into the field: it drops no loot. */
  called: boolean;
  /** The direction of its flight: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A female of the firefly on its blade of grass. It glows and lures the males. See `glowworms.ts`. */
export type Glowworm = EnemyBase & {
  kind: "glowworm";
  /**
   * - "waiting": under the bottom edge, before its start.
   * - "climbing": it climbs up its blade to the tip.
   * - "glowing": at the tip, its tail glows.
   * - "opening": its leaves open, and its light grows.
   * - "calling": it flashes and lures the nearest males. Only now (and while it opens) a weapon hurts it.
   */
  state: "waiting" | "climbing" | "glowing" | "opening" | "calling";
  /** Its place in the row, from 0 at the left. */
  slot: number;
};

/** A caterpillar on a silk thread. */
export type Caterpillar = EnemyBase & {
  kind: "caterpillar";
  /**
   * - "waiting": over the field, before its start.
   * - "falling": it drifts down and swings on its thread.
   * - "fusing": it holds still, swells and blinks. After `fuseTicks`, it bursts.
   */
  state: "waiting" | "falling" | "fusing";
  /** The middle of its swing, to the side. */
  startX: number;
  /** The length of its fuse in ticks: long when it starts by itself, short in a chain. */
  fuseTicks: number;
};

/** An earwig on a stem at a side edge. */
export type Earwig = EnemyBase & {
  kind: "earwig";
  /**
   * Its wing covers are closed in all states but "snapping" and "sweeping". Then they take most of the force of a stone.
   * - "waiting": beside the field, before its start.
   * - "entering": it crawls in from beside the field to its place.
   * - "clinging": at its place on the stem.
   * - "crawling": it crawls along its edge to the height of Seven.
   * - "snapping": it holds still, opens its wings, curls its pincers over its back and blinks. Its height is fixed.
   * - "sweeping": it flies straight across the field, until it is out of the field at the other side.
   * - "returning": it crawls in again from beside the field, at its own edge.
   */
  state: "waiting" | "entering" | "clinging" | "crawling" | "snapping" | "sweeping" | "returning";
  /** The edge of its place. */
  side: Side;
  /** The row of its place at its edge, from 0 at the top. */
  row: number;
  /** The direction of its head: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A rhinoceros beetle with its armor. */
export type Beetle = EnemyBase & {
  kind: "beetle";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "hovering": at its place.
   * - "warning": at its place, it lowers its horn to Seven and blinks. Its target is fixed now.
   * - "ramming": it flies straight to its target.
   * - "stuck": at its target, it is dizzy for a moment.
   * - "climbing": on the way back to its place.
   */
  state: "waiting" | "entering" | "hovering" | "warning" | "ramming" | "stuck" | "climbing";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** The damage that its armor can still take. At 0, all plates are gone. `hitPoints` is the soft body. */
  armor: number;
  /** The thrusts left in this attack: 1 for a heavy ram, more for a burst in rage. */
  thrusts: number;
  /** The place that it rams to. */
  targetX: number;
  targetY: number;
  /** The direction of its horn: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A rose chafer: a variant of the rhinoceros beetle whose shell is a mirror for the beam. */
export type Chafer = EnemyBase & {
  kind: "chafer";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "floating": at its place.
   * - "warning": at its place, it folds its wings and blinks. Then it drops.
   * - "dropping": it falls straight down, faster and faster.
   * - "returning": on the way from the top edge back to its place.
   */
  state: "waiting" | "entering" | "floating" | "warning" | "dropping" | "returning";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** The speed of its fall, down. */
  fallSpeed: number;
  /** Its direction: down. The bot reads it as the line of the attack. */
  aimX: number;
  aimY: number;
};

/** A guard ant. See `GUARD` in `content/enemies.ts` and `sim/guards.ts`. */
export type Guard = EnemyBase & {
  kind: "guard";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "floating": at its place.
   * - "curling": at its place, it curls up into a ball and glints. Nothing hurts it.
   * - "rolling": as a ball, it bounces through the field. Nothing hurts it.
   * - "dazed": it uncurls where its roll ended. Its armor is open, and its body does not hurt Seven.
   * - "returning": on the way back to its place. Its body does not hurt Seven yet.
   */
  state: "waiting" | "entering" | "floating" | "curling" | "rolling" | "dazed" | "returning";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** Its speed as a ball, in field units per second. */
  speedX: number;
  speedY: number;
  /** On its way back, it flies from here to its place. */
  fromX: number;
  fromY: number;
};

/** A bombardier beetle. It shoots a fan of hot drops from the tip of its back part. */
export type Bombardier = EnemyBase & {
  kind: "bombardier";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "hovering": at its place.
   * - "aiming": at its place, it turns its back to Seven and follows him. The tip of its back part glows.
   * - "recoiling": after the shot, it shakes from the bang.
   */
  state: "waiting" | "entering" | "hovering" | "aiming" | "recoiling";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** The number of its shots. The fan turns a little from one shot to the next. */
  volleys: number;
  /** The direction of the tip of its back part: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A mortar beetle: a variant of the bombardier beetle. It lobs a hot bubble. See `mortars.ts`. */
export type Mortar = Omit<Bombardier, "kind"> & { kind: "mortar" };

/** The hot bubble of a mortar beetle in its high flight. It flies straight from its start to its target. */
export type Shell = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  startX: number;
  startY: number;
  /** The place where it bursts: the place of Seven when the beetle shot. */
  targetX: number;
  targetY: number;
  /** The ticks since the shot. It bursts after `MORTAR.shellSeconds`. */
  age: number;
};

/** A stink bug. It cruises over the field and lobs stink bombs at Seven. */
export type Stinkbug = EnemyBase & {
  kind: "stinkbug";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place.
   * - "cruising": it flies slowly after its place, which moves.
   * - "charging": it holds still, turns its head to Seven and pumps itself up.
   * - "releasing": it lobbed its bomb and shakes.
   */
  state: "waiting" | "entering" | "cruising" | "charging" | "releasing";
  /** Its place among the stink bugs, from 0 at the left. */
  slot: number;
  /** The direction of its head: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
  /** It can drop its next bomb after this number of ticks. */
  restTicks: number;
};

/** A stink bomb in its flight. It does not hurt. It bursts into a stink cloud at its target. */
export type StinkBomb = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. The bomb falls: `speedY` gets smaller. */
  speedX: number;
  speedY: number;
  /** The place where it bursts, and the ticks until then. */
  targetX: number;
  targetY: number;
  ticks: number;
};

/** A stink cloud. It sinks slowly, swells and fades. It hurts Seven when he stays in it. */
export type Cloud = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The push of the gas of Seven, in field units per second. It gets slower. */
  pushX: number;
  pushY: number;
  /** The radius now, and the full radius of its kind. */
  radius: number;
  size: number;
  /** The age and the length of the life, in ticks. */
  age: number;
  life: number;
  /** A number from 0 to 1 that is different for each cloud. It gives the wander and the shape of the cloud. */
  look: number;
};

/** A wasp nest. It hangs from a twig at the top of the field and lets a wasp out of its hole from time to time. */
export type Nest = EnemyBase & {
  kind: "nest";
  /**
   * - "waiting": over the field, before its start.
   * - "lowering": it comes down from the top edge on its twig.
   * - "hanging": at its place.
   * - "hatching": it swells, and two eyes glow in its hole. At the end, a wasp crawls out.
   */
  state: "waiting" | "lowering" | "hanging" | "hatching";
  /** Its place in the row of the nests, from 0 at the left. */
  slot: number;
  /** The number of wasps that came out of it. */
  hatched: number;
};

/** A wasp. It swarms around its nest and hunts Seven on a curve. */
export type Wasp = EnemyBase & {
  kind: "wasp";
  /**
   * - "waiting": over the field, before its start.
   * - "emerging": it crawls out of the hole of its nest.
   * - "hovering": it flies to its place in the swarm and darts around it.
   * - "buzzing": it holds still, buzzes and blinks, and turns to Seven. Then it hunts.
   * - "hunting": it flies at Seven on a curve: it turns to him, but only slowly.
   * - "looping": after the pass, it flies a loop back to the swarm.
   */
  state: "waiting" | "emerging" | "hovering" | "buzzing" | "hunting" | "looping";
  /** The id of its nest, or 0 for a wasp with no nest. The wasp gets angry when its nest breaks. */
  nestId: number;
  /** The middle of its swarm: the place of its nest. */
  homeX: number;
  homeY: number;
  /** Its place on the ring of the swarm. */
  slot: number;
  /** True after its nest broke: it is faster and attacks more often. */
  angry: boolean;
  /** The direction of its flight and of its head: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** A hornet: a variant of the wasp that hunts alone. */
export type Hornet = EnemyBase & {
  kind: "hornet";
  /**
   * - "waiting": over the field, before its start.
   * - "patrolling": it flies to its station and patrols around it.
   * - "buzzing": it holds still, buzzes and blinks, and turns to Seven. Then it hunts.
   * - "hunting": one pass: it flies at Seven on a curve, and turns to him, but only slowly.
   * - "turning": between two passes: it brakes and turns back to Seven, fast.
   * - "returning": after its last pass, it flies back to its station.
   */
  state: "waiting" | "patrolling" | "buzzing" | "hunting" | "turning" | "returning";
  /** Its station, in the row of the stations. */
  slot: number;
  /** The passes that are left in this attack. */
  passes: number;
  /** The direction of its flight and of its head: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** What the leader and the others of a squad of harlequin ladybugs share (see `sim/harlequins.ts`). */
type SquadMember = EnemyBase & {
  /** The number of its squad in the wave, from 0, and its place in it: 0 is the leader, 1 and 2 are the first pair. */
  squad: number;
  member: number;
  /** The place from which it fires in this attack. */
  spotX: number;
  spotY: number;
  /** The shots that are left in this burst. */
  shots: number;
  /** True after its wing mate died, until the end of the attack that it starts then. */
  furious: boolean;
  /** The direction of its flight and of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
};

/**
 * The states of a harlequin ladybug:
 * - "waiting": out of the field, before its start.
 * - "showing": the air show: the V, the row and the loop.
 * - "joining": it flies from the end of the show to its place.
 * - "holding": it holds its place in the formation and looks at Seven.
 * - "signaling": the warning: it opens its wing covers, shakes and blinks.
 * - "diving": on a curve to its place beside and over Seven.
 * - "aiming": it brakes and turns to Seven, and its gun glows.
 * - "firing": its burst.
 * - "looping": the loop back to its place.
 * - "confused": its leader died: it staggers in small circles.
 */
export type SquadState =
  | "waiting"
  | "showing"
  | "joining"
  | "holding"
  | "signaling"
  | "diving"
  | "aiming"
  | "firing"
  | "looping"
  | "confused";

/** A harlequin ladybug: the rival of Seven. */
export type Harlequin = SquadMember & { kind: "harlequin"; state: SquadState };

/** The leader of a squad. "commanding": he sends a pair. */
export type HarlequinLead = SquadMember & {
  kind: "harlequinlead";
  state: SquadState | "commanding";
};

/** A cuckoo wasp: a hit rolls it up into a ball of armor. */
export type CuckooWasp = EnemyBase & {
  kind: "cuckoowasp";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": it comes down in a spiral.
   * - "gliding": it flies its long curves.
   * - "aiming": it brakes, turns to Seven and shines. Then it shoots a fan of splinters.
   * - "balled": a ball of armor that bounces.
   * - "dizzy": it floats on its back and shows its soft belly.
   * - "recovering": it flies up to its curve again.
   */
  state: "waiting" | "entering" | "gliding" | "aiming" | "balled" | "dizzy" | "recovering";
  slot: number;
  /** The speed of the ball, and then of the dizzy wasp. */
  speedX: number;
  speedY: number;
  /** The ticks until the ball opens. */
  ballTicks: number;
  /** The turn of the rolling ball. */
  turn: Turn;
  /** The enemies that this ball hit, with the ticks until it can hit them again. */
  struck: { id: number; ticks: number }[];
  /** The ticks since a weapon or an edge hit the ball: the view flashes it, and two hits at once make one sound. */
  clinkTicks: number;
  aimX: number;
  aimY: number;
};

/** An orb weaver: a garden spider. It spins a web that is cover, sits in it, bites and mends. */
export type Weaver = EnemyBase & {
  kind: "weaver";
  /**
   * - "waiting": over the field, before its start.
   * - "lowering": it lowers itself on a thread from the top edge to the first anchor of its web.
   * - "spinning": it spins its web: the bridge, the radial threads, then the spiral.
   * - "sitting": in the hub, the middle of its web. Its web protects it from below.
   * - "threatening": in the hub, it raises its front legs and blinks. Its target is fixed now.
   * - "dropping": it drops on its thread straight to its target.
   * - "biting": at its target, it bites. Then it climbs back.
   * - "climbing": it climbs back on its thread to the hub.
   * - "running": it runs on its web to a hole (`cell`), or back to the hub (`cell` is -1).
   * - "mending": at a hole, it spins new threads until the cell is whole again.
   */
  state:
    | "waiting"
    | "lowering"
    | "spinning"
    | "sitting"
    | "threatening"
    | "dropping"
    | "biting"
    | "climbing"
    | "running"
    | "mending";
  /** Its place in the row of the webs, from 0 at the left. */
  slot: number;
  /** The direction of its head: a vector of length 1. The view turns the figure to it. */
  aimX: number;
  aimY: number;
  /** The place that it drops to for a bite. */
  targetX: number;
  targetY: number;
  /** The cell of its web that it runs to or mends. -1 for the hub. */
  cell: number;
  /** It can bite again after this number of ticks. */
  restTicks: number;
};

/** One cell of a web: a strip from the bottom to the top of the web. */
export type WebCell = {
  /** From 0 (no threads) to 1 (whole). Each stone or burn takes a part. */
  strength: number;
  /** True after the strength reached 0, until the weaver mended the cell fully. Stones fly through an open cell. */
  open: boolean;
  /** True for a cell of the band of a wasp spider: a stone bounces off it and does not tear it. */
  band: boolean;
};

/**
 * A wasp spider: a variant of the orb weaver. Its web has a band through the hub that stones bounce off. See
 * `weavers.ts` and `webs.ts`.
 */
export type Argiope = Omit<Weaver, "kind"> & { kind: "argiope" };

/** A spider mother on her thread. She carries her egg sac. See `mothers.ts`. */
export type Mother = EnemyBase & {
  kind: "mother";
  /**
   * - "waiting": over the field, before her start.
   * - "lowering": she lowers herself on her thread from over the top edge.
   * - "swinging": she swings on her thread as a pendulum.
   */
  state: "waiting" | "lowering" | "swinging";
  /** Her place in the row, from 0 at the left. */
  slot: number;
  /** The x of the point of her thread, over the top edge. */
  anchorX: number;
  /** She spins a new egg sac after this number of ticks, if she has none. */
  sacTicks: number;
  /** Her head points down, to the field. The view turns the figure to it. */
  aimX: number;
  aimY: number;
};

/** The egg sac of a spider mother. */
export type Eggsac = EnemyBase & {
  kind: "eggsac";
  /**
   * - "ripening": it ripens under its mother, or falls after her death. After `EGGSAC.ripeSeconds`, it bursts.
   */
  state: "ripening";
  /** The id of its mother, or `null` after her death. */
  mother: number | null;
};

/** A small spiderling out of an egg sac. */
export type Spiderling = EnemyBase & {
  kind: "spiderling";
  /**
   * - "spreading": it flies out of the egg sac.
   * - "crawling": it crawls at Seven.
   */
  state: "spreading" | "crawling";
  /** Its speed, in field units per second. */
  speedX: number;
  speedY: number;
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
};

/**
 * The parts of the state that all bosses share (`sim/boss.ts`). Each boss also has the states "waiting", "entering",
 * "roaring" (its entrance) and "raging" (its cry at a new phase): the shared parts read them.
 */
export type BossParts<Phase extends PhaseNumber = MiniBossPhase> = {
  /**
   * Its phase: each phase after the first starts at a part of its hit points (`phases` in `BossInfo`). A mini boss
   * has 3 phases, the boss of a chapter 5.
   */
  phase: Phase;
  /** The ticks of its flinch after a hit, and true if the hit was on its weak spot (a stronger flinch). */
  hitTicks: number;
  hitWeak: boolean;
  /** The ticks of the shine after a hit that did not hurt it (in its entrance and its cries): the shot bounced off. */
  blockTicks: number;
  /**
   * The hit points that the bar of its life still shows as lost a moment ago: after a hit, they wait for
   * `trailTicks`, then they follow its hit points down.
   */
  trail: number;
  trailTicks: number;
  /** The ticks that its name card still shows: from its roar on, for the roar and a moment more. */
  cardTicks: number;
};

/**
 * The seed cracker: the mini boss of chapter 1. See `SEED_CRACKER` in `content/enemies.ts` and `sim/seedcracker.ts`.
 */
export type SeedCracker = EnemyBase &
  BossParts & {
    kind: "seedcracker";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": it sits on its pile of grains, which comes with the ground, and cracks grains: it has not seen
     *   Seven. Nothing hurts it.
     * - "noticing": it sees Seven: it stares, drops its grain and gets furious. Nothing hurts it.
     * - "rising": it lifts off its pile and flies up to its line. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "hovering": on its line, it follows Seven and waits for its next attack.
     * - "squeezing": it squeezes the seed in its jaws: a crack comes. Its head is down: the weak spot.
     * - "cracked": the seed cracked: its shards fly (a second fan in phase 3).
     * - "winding": it swings its head back: a toss comes.
     * - "tossed": its big seeds fly.
     * - "slamming": it rears up and slams its head against the roof: grains come.
     * - "shaking": the grains fall (a second row in phase 3).
     * - "crouching": it crouches and aims its leap: the mark shows where it lands.
     * - "leaping": it jumps to the mark. Its body does not hurt Seven in the air.
     * - "dazed": it landed with a ring of shards and is dazed: the weak spot.
     * - "returning": it flies back up to its line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "squeezing"
      | "cracked"
      | "winding"
      | "tossed"
      | "slamming"
      | "shaking"
      | "crouching"
      | "leaping"
      | "dazed"
      | "returning";
    /** The ticks to its next attack, and the number of its attacks in this phase: its next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The fans or the rows of this attack that came so far. */
    fired: number;
    /** Its leap: where it started, and where it lands (the mark). Its way back goes from the mark to its line. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** How high it is in its leap: 0 on its line and on the floor, 1 at the top of its leap. */
    lift: number;
    /** How far it flew up from its pile in its entrance: 0 on the pile (it looks smaller), 1 on its line. */
    up: number;
  };

/** A big seed that the seed cracker tossed. See `BIG_SEED` in `content/enemies.ts` and `sim/bigseeds.ts`. */
export type BigSeed = EnemyBase & {
  kind: "bigseed";
  /** It flies from its toss until it leaves the field at the bottom. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians: it spins. */
  spin: number;
};

/**
 * The way and the entrance of a mini boss that sits on the floor in its entrance (`sim/floor-entrance.ts`): the start
 * (`fromX`, `fromY`) and the end (`toX`, `toY`) of its way now, and how far it flew up from the floor.
 */
export type FloorWay = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** How far it flew up from the floor in its entrance: 0 on the floor (it looks smaller), 1 on its line. */
  up: number;
};

/**
 * The giant leafcutter: a prototype of a mini boss. See `GIANT_CUTTER` in `content/minibosses.ts` and
 * `sim/giantcutter.ts`.
 */
export type GiantCutter = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "giantcutter";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she sits on her pile of leaves, which comes with the ground, and cuts a leaf. Nothing hurts her.
     * - "noticing": she sees Seven. Nothing hurts her.
     * - "rising": she lifts off the floor and flies to her line. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of phase 2 and 3. Nothing hurts her.
     * - "gliding": she glides to a new place on her line: an attack comes.
     * - "winding": she fans out her leaf blades: the mark of her throw shows at the place of Seven.
     * - "throwing": her blades fly (a second volley in phase 3).
     * - "whetting": she whets her blunt jaws after her throw: her weak spot.
     * - "spinning": she spins on her line: the ring of pieces of leaf grows around her.
     * - "whirling": she sweeps down and across the field in her ring (`leg` 0: down to her side, 1: across).
     * - "dizzy": the pieces flew off, she is dizzy: her weak spot.
     * - "returning": she flies back up to her line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "gliding"
      | "winding"
      | "throwing"
      | "whetting"
      | "spinning"
      | "whirling"
      | "dizzy"
      | "returning";
    /** The number of her attacks in this phase: her next attack follows it. */
    attacks: number;
    /** The volleys of this throw that flew so far. */
    fired: number;
    /** The mark of her throw: the place of Seven at the start of the volley, where her blades meet. */
    markX: number;
    markY: number;
    /** The turn of her ring of leaf pieces in radians, and its size now (0 to 1 of its reach). */
    spin: number;
    ring: number;
    /** The part of her sweep in her whirl: 0 down to her side, 1 across the field to the end (`endX`, `endY`). */
    leg: number;
    endX: number;
    endY: number;
  };

/** A leaf blade that the giant leafcutter threw. See `LEAF_BLADE` in `content/minibosses.ts`. */
export type LeafBlade = EnemyBase & {
  kind: "leafblade";
  /** It flies from its throw until it leaves the field. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians per second, and the turn that is still to come: then it flies straight. */
  turn: number;
  turnLeft: number;
  /** Its spin in radians: the view turns it. */
  spin: number;
};

/** The bullet ant: a prototype of a mini boss. See `BULLET_ANT` in `content/minibosses.ts` and `sim/bulletant.ts`. */
export type BulletAnt = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "bulletant";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she lurks in her burrow, which comes with the ground: only her feelers and her eyes show. Nothing
     *   hurts her.
     * - "noticing": she sees Seven. Nothing hurts her.
     * - "rising": she bursts out of her burrow and flies to her place. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of phase 2 and 3. Nothing hurts her.
     * - "stalking": she flies to a place over Seven and waits for her next attack.
     * - "aiming": she crouches and aims her sprint: its line shows.
     * - "sprinting": she shoots along the lane, her sting first, out of the field.
     * - "turning": out of sight, she turns and comes back in at the same edge for her next sprint.
     * - "returning": after her last sprint, she comes in over the top edge to her place to pant.
     * - "panting": she pants after her run of sprints and its salvo, near the top: her weak spot.
     * - "rearing": she turns her back on Seven and aims her sting: a salvo comes.
     * - "spraying": her shots of venom fly.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "stalking"
      | "aiming"
      | "sprinting"
      | "turning"
      | "returning"
      | "panting"
      | "rearing"
      | "spraying";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The sprints or the shots of this attack that came so far. */
    fired: number;
    /** The direction of her head (a unit vector): to Seven, or along her sprint. */
    aimX: number;
    aimY: number;
    /** True while her salvo ends a run of sprints: after it, she pants. */
    ending: boolean;
  };

/**
 * A wave in the year rings of the stump (`sim/year-rings.ts`): the stag beetle stamps, and it runs outwards from its
 * middle (`x`, `y`).
 */
export type YearRing = {
  x: number;
  y: number;
  /** The radius of the wave now, and in the tick before (the view draws between them). */
  radius: number;
  prevRadius: number;
  /** The angle (radians) of the middle of its first gap. The other gaps follow at the same distance all around. */
  gap: number;
};

/**
 * A cell of the board of the wasp queen that bulges or burst (`sim/comb-cells.ts`): its place on the board, the ticks
 * since its warning began, and the tick of its burst.
 */
export type BurstingCell = {
  q: number;
  r: number;
  /** The ticks since its warning began. Negative: the warning begins later (a pattern that runs over the board). */
  ticks: number;
  /** It bursts at this tick. */
  burstAt: number;
  /** It never gets a new cap: in the last phase of the queen, and the cells from which her guard came for a while. */
  broken: boolean;
};

/** A pattern of cells that runs now: its beats follow one after the other. */
export type CellDance = {
  pattern: CellPattern;
  /** The beats that came so far, and all beats. */
  beat: number;
  beats: number;
  /** The ticks to the next beat. */
  ticks: number;
  /** Where the pattern starts: the free color, the axis of the stripes or the side of the wave, from 0 to 2. */
  start: number;
};

/** The formation of the guard of the wasp queen. See `WASP_GUARD` in `content/waspqueen.ts`. */
export type GuardFormation = "ring" | "fan" | "phalanx" | "parade";

/**
 * The wasp queen: the boss of chapter 3. See `WASP_QUEEN` in `content/waspqueen.ts` and `sim/waspqueen.ts`.
 */
export type WaspQueen = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "waspqueen";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she is under the cap of her big cell, which comes with the ground. It bulges. Nothing hurts her.
     * - "noticing": she cuts the cap open in a circle. Nothing hurts her.
     * - "rising": she climbs out and flies to her line. Nothing hurts her.
     * - "saluting": she salutes with her sting, as a fencer. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "hovering": she floats over Seven and waits for her next attack.
     * - "aiming": en garde: the lane of her next lunge shows.
     * - "lunging": she shoots along the lane.
     * - "feinting": she only twitches forward.
     * - "recovering": a short stop after a lunge, before the next step of her combo.
     * - "returning": she flies back to her line after the last lunge.
     * - "panting": she is out of breath: her weak moment.
     * - "curling": she curls her back part under her: a fan of stings comes.
     * - "stinging": she shot a fan.
     * - "raising": she raises her sting: her parry comes.
     * - "parrying": she holds the cross: each hit comes back as a sting.
     * - "conducting": she raises her sting as a baton: the cells will bulge.
     * - "building": she flies along the top of the field and lays a wall of paper.
     * - "commanding": she points with her sting: her guard comes, opens as a fan or thrusts.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "saluting"
      | "roaring"
      | "raging"
      | "hovering"
      | "aiming"
      | "lunging"
      | "feinting"
      | "recovering"
      | "returning"
      | "panting"
      | "curling"
      | "stinging"
      | "raising"
      | "parrying"
      | "conducting"
      | "building"
      | "commanding";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The steps of the combo, the fans or the hexagons of the wall of this attack that came so far. */
    fired: number;
    /** The direction of her head and of her sting (a unit vector): to Seven, or along her lane. */
    aimX: number;
    aimY: number;
    /** She is out of breath for this number of ticks. */
    breathTicks: number;
    /** The hits of her parry that came back, and the ticks until the next one can come back. */
    ripostes: number;
    riposteTicks: number;
    /** The time of her sway: it runs only while she hovers. */
    swayTicks: number;
    /** The board: the cells that bulge or burst, the pattern that runs now, and the number of patterns so far. */
    cells: BurstingCell[];
    dance: CellDance | null;
    patterns: number;
    /** The rows of paper of this attack that she built, and the side from which she builds the next one. */
    rows: number;
    buildSide: 1 | -1;
    /** The formation of her guard, the ticks since it began, and the turn of the ring. */
    formation: GuardFormation;
    formationTicks: number;
    ringTurn: number;
  };

/** One hexagon of a wall of paper of the wasp queen. See `PAPER_WALL` and `sim/paper-walls.ts`. */
export type PaperWall = EnemyBase & {
  kind: "paperwall";
  /** - "building": it unfolds and waits for the others. - "sinking": it sinks through the field. */
  state: "waiting" | "building" | "sinking";
  /** It waits for this number of ticks before it sinks: all hexagons of a wall sink together. */
  holdTicks: number;
};

/** One wasp of the guard of the wasp queen. See `WASP_GUARD` and `sim/wasp-guard.ts`. */
export type WaspGuard = EnemyBase & {
  kind: "waspguard";
  /** Its place in the formation, from 0. */
  slot: number;
  /**
   * - "waiting": under the cap of its cell.
   * - "hatching": it climbs out of the cell.
   * - "flying": it glides to its place in the formation and keeps it.
   * - "aiming": the phalanx: its lane shows.
   * - "thrusting": it thrusts down along its lane.
   */
  state: "waiting" | "hatching" | "flying" | "aiming" | "thrusting";
  /** The direction of its head (a unit vector). */
  aimX: number;
  aimY: number;
};

/**
 * One mark of the needle of the giant mosquito on the water (`sim/mosquito-stabs.ts`). It strikes `at` ticks after it came,
 * and hurts for a moment. `kind`: a "stab" of her alone can stick in a leaf. A "stitch" of her seams and the stabs of the
 * "dance" in the mist tear the leaf. `slot`: the place of the dancer that strikes here (0 for the others).
 */
export type NeedleMark = {
  x: number;
  y: number;
  ticks: number;
  at: number;
  kind: "stab" | "stitch" | "dance";
  slot: number;
};

/** A ring of her whine (`sim/mosquito-song.ts`). `gap`: the angle of the middle of its gap. */
export type SongRing = {
  x: number;
  y: number;
  radius: number;
  pitch: Pitch;
  gap: number;
  /** The point at the height `gapY` to which its gap looks. */
  gapX: number;
  /** True if her mirror image sang it. */
  echo: boolean;
};

/**
 * A leaf of a water lily that drifts through her arena. `sinkTicks`: 0, or the ticks since it began to sink. `hole`: the
 * place of the hole of her needle, from its middle, or null.
 */
export type LilyPad = {
  id: number;
  x: number;
  y: number;
  speedX: number;
  ticks: number;
  sinkTicks: number;
  hole: { x: number; y: number } | null;
};

/** The place of a dancer in the mirror: one of four in a row. It flies from `from` to `slot` in an arc to `bow`. */
export type MirrorPlace = { slot: number; from: number; bow: 1 | -1 };

/**
 * The giant mosquito: the boss of chapter 4. See `GIANT_MOSQUITO` in `content/giantmosquito.ts` and `sim/giantmosquito.ts`.
 */
export type GiantMosquito = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "giantmosquito";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she is not there. Only her mirror image glides through the moon and waits in it. Nothing hurts her.
     * - "descending": she comes down out of the dark and unfolds her legs. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "hovering": she floats over Seven and waits for her next attack.
     * - "aiming": the mark of her next stab shows. She hovers over it.
     * - "striking": she plunges, and her needle is in the water.
     * - "stuck": her needle sticks in a leaf of a water lily: a weak moment.
     * - "returning": she flies back to her line.
     * - "opening": her sheath bends back, and her six needles open.
     * - "shooting": her needles flew.
     * - "gathering": she flies to the side from which she glides over the water.
     * - "gliding": she glides over the water and lays her rafts.
     * - "raising": her legs open as a fan.
     * - "slapping": her legs slap on the water, one after the other.
     * - "breathing": she breathes in (and flies to her side, in a duet).
     * - "singing": a tone after the other comes out of her wings.
     * - "misting": the mist rises. Nothing hurts her while she becomes four.
     * - "dancing": she and her doubles change places.
     * - "posing": the marks of all four show.
     * - "thrusting": all four stab at the same time.
     * - "dizzy": Seven found the real one: a weak moment.
     * - "sinking": she flies to the moon in the water.
     * - "drinking": she drinks its light. Her belly fills.
     * - "spilling": she lost all that she drank: a weak moment.
     * - "threading": the rows of her seams show, and she flies to their start.
     * - "sewing": she sews one row after the other.
     * - "panting": she is out of breath after her seams: a weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "descending"
      | "roaring"
      | "raging"
      | "hovering"
      | "aiming"
      | "striking"
      | "stuck"
      | "returning"
      | "opening"
      | "shooting"
      | "gathering"
      | "gliding"
      | "raising"
      | "slapping"
      | "breathing"
      | "singing"
      | "misting"
      | "dancing"
      | "posing"
      | "thrusting"
      | "dizzy"
      | "sinking"
      | "drinking"
      | "spilling"
      | "threading"
      | "sewing"
      | "panting";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The stabs, the volleys, the rafts, the fans, the tones or the patterns of this attack that came so far. */
    fired: number;
    /** The direction of her head and of her needle (a unit vector). */
    aimX: number;
    aimY: number;
    /** The time of her sway: it runs only while she hovers. */
    swayTicks: number;
    /** The marks of her needle on the water. */
    marks: NeedleMark[];
    /** The leaves of the water lilies, the ticks until the next one comes, and the number of leaves so far. */
    pads: LilyPad[];
    padTicks: number;
    padCount: number;
    /** The point to which her needles fly, or the side from which she glides or sings (its sign). */
    markX: number;
    markY: number;
    /** The rings of her whine, the ticks to the next tone, and the point to which the last gap looks. */
    rings: SongRing[];
    toneTicks: number;
    gapX: number;
    /** The height of her line. */
    homeY: number;
    /** Her place in the row of the mirror, and the damage that she took since the dance began. */
    place: MirrorPlace;
    found: number;
    /** The light of the moon in her belly, from 0 to 1. */
    belly: number;
    /** The hit points that she got back in this drink. */
    healed: number;
    /** The hits on her full belly: at a limit, she spills all. */
    spill: number;
    /** The spots that her needle stole from Seven. */
    stolen: number;
  };

/** One of her doubles. See `MOSQUITO_DOUBLE` and `sim/mosquito-brood.ts`. */
export type MosquitoDouble = EnemyBase & {
  kind: "mosquitodouble";
  /** - "fading": the mist takes it away: it is gone in a moment, and it hurts nobody. The others are as for her. */
  state: "waiting" | "dancing" | "posing" | "thrusting" | "fading";
  place: MirrorPlace;
  aimX: number;
  aimY: number;
};

/** A raft of eggs. See `EGG_RAFT`. */
export type EggRaft = EnemyBase & {
  kind: "eggraft";
  /** - "falling": it drops out of her onto the water. - "swimming": it swims and trembles more and more. */
  state: "waiting" | "falling" | "swimming";
  /** The speed of its drift, and how far it turned. */
  speedX: number;
  turn: number;
};

/** A larva of a mosquito. See `WRIGGLER`. */
export type Wriggler = EnemyBase & {
  kind: "wriggler";
  /** - "swimming": it jerks through the water, deep down. - "hanging": it hangs under the surface and breathes. */
  state: "waiting" | "swimming" | "hanging";
  /** Its way through the water. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  aimX: number;
  aimY: number;
};

/** A young mosquito. See `HATCHLING`. */
export type Hatchling = EnemyBase & {
  kind: "hatchling";
  /**
   * - "drying": it stands on its old skin on the water and dries its wings. - "rising": it flies up. - "aiming": it turns
   * to Seven. - "warning": it holds still and blinks. - "stinging": it flies along its line.
   */
  state: "waiting" | "drying" | "rising" | "aiming" | "warning" | "stinging";
  fromY: number;
  aimX: number;
  aimY: number;
};

/**
 * The stag beetle: the boss of chapter 2. See `STAG_BEETLE` in `content/stagbeetle.ts` and `sim/stagbeetle.ts`.
 */
export type StagBeetle = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "stagbeetle";
    /** The time to the next rose chafers at his sap. It runs only while none of them lives. */
    chaferTicks: number;
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he stands at the flow of sap, which comes with the ground, his back to Seven, and licks. Nothing
     *   hurts him.
     * - "noticing": he sees Seven and turns round. Nothing hurts him.
     * - "rising": he walks to his line. Nothing hurts him.
     * - "roaring": he rears up and cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of each next phase. Nothing hurts him.
     * - "walking": he walks over Seven, his antlers to him, and waits for his next attack.
     * - "opening": he opens his antlers: the mark of their reach shows.
     * - "lunging": he shoots down to the mark.
     * - "biting": the antlers snapped shut: they hurt for a moment.
     * - "stuck": the antlers stick in the wood: his weak moment.
     * - "returning": he walks back up to his line.
     * - "hooking": he bends down and hooks a piece of bark.
     * - "tossing": he threw it.
     * - "centering": he walks to the middle of his line: he will stamp.
     * - "rearing": he rears up: a stamp comes.
     * - "stamping": he stamped: a wave runs along the year rings.
     * - "dipping": he swings his antlers back to the sap.
     * - "flinging": he flings the sap up.
     * - "unfolding": he opens his wing covers: his back is bare, his weak moment until he closes them.
     * - "leaving": he flies up out of the field.
     * - "aiming": he is out of the field: the lane of his next charge shows.
     * - "charging": he flies along the lane.
     * - "arriving": he comes back over the top edge to his line.
     * - "folding": he folds his thin wings under the covers.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "walking"
      | "opening"
      | "lunging"
      | "biting"
      | "stuck"
      | "returning"
      | "hooking"
      | "tossing"
      | "centering"
      | "rearing"
      | "stamping"
      | "dipping"
      | "flinging"
      | "unfolding"
      | "leaving"
      | "aiming"
      | "charging"
      | "arriving"
      | "folding";
    /** The ticks to his next attack, and the number of his attacks in this phase: his next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The lunges, pieces of bark, stamps or lanes of this attack that came so far. */
    fired: number;
    /** The direction of his head (a unit vector): to Seven, or along his charge. */
    aimX: number;
    aimY: number;
    /** The mark of his snap: the place where his antlers close. */
    markX: number;
    markY: number;
    /** True if his last snap caught Seven: then his antlers do not stick. */
    caught: boolean;
    /** The plates of his armor that are left (only in phase 2), and the damage on the next one. */
    plates: number;
    plateDamage: number;
    /** The ticks until the next plate can break off. */
    plateTicks: number;
    /** The waves in the year rings now. They run on while he does other things. */
    rings: YearRing[];
    /** The side of the gap of the next wave: 1 or -1. */
    gapSide: number;
    /** The drops of sap that still fall, and the ticks to the next one. */
    sapLeft: number;
    sapTicks: number;
  };

/** A piece of bark that the stag beetle threw. See `STAG_BRANCH` in `content/stagbeetle.ts`. */
export type StagBranch = EnemyBase & {
  kind: "stagbranch";
  /** It flies from its throw until it leaves the field. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians, and the side to which it turns (1 or -1). */
  spin: number;
  turnSide: number;
};

/** One of the seven plates of the Iron Woodlouse. */
export type IronPlate = {
  /** The damage on it so far. At `IRON_WOODLOUSE.plates.hitPoints` it breaks off. */
  wear: number;
  /** It broke off: the place stays bare for the rest of the fight. */
  broken: boolean;
  /** It flies as a disc now: the place is bare until it comes back. */
  away: boolean;
};

/** A flame on the track of the wheel of the Iron Woodlouse, and the ticks that it still burns. */
export type IronFlame = { x: number; y: number; ticks: number };

/**
 * The Iron Woodlouse: the boss of chapter 5. See `IRON_WOODLOUSE` in `content/ironwoodlouse.ts` and `sim/ironwoodlouse.ts`.
 */
export type IronWoodlouse = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "ironwoodlouse";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": a heap of crates comes with the ground and rattles. Then the iron ball breaks through it, rolls down and
     *   stands. Nothing hurts it.
     * - "noticing": it unrolls and sees Seven. Nothing hurts it.
     * - "rising": it walks up to its line. Nothing hurts it.
     * - "roaring": its first cry. Nothing hurts it.
     * - "raging": its cry of rage at the start of each next phase. Nothing hurts it.
     * - "walking": it walks over Seven, broadside, and waits for its next attack.
     * - "turning": it turns round. Its body bends: the gaps between its plates are open.
     * - "curling": it rolls up.
     * - "winding": the ball spins on the spot, aims and draws back.
     * - "rolling": the ball rolls and bounces off the walls.
     * - "homing": after its last bounce, it rolls home in a curve: its gaps are open.
     * - "dizzy": it lies there, half open: its weak moment.
     * - "unrolling": it stands up on its legs again.
     * - "rearing": it lifts its front up: its belly is bare. A slam comes.
     * - "slamming": its front falls. Then it stands for a moment, with open gaps.
     * - "shaking": its plates lift: the rust comes.
     * - "spiking": rings of needles of rust fly from under its plates. Its gaps are open.
     * - "bracing": it braces: some of its plates will fly.
     * - "throwing": its plates fly as discs. It waits until the last one is back or lost.
     * - "spreading": its plates stand up side by side: the wall.
     * - "pushing": the wall pushes down.
     * - "retreating": the wall goes back and closes.
     * - "straining": one half of its shell splits: it moults. Its gaps are open.
     * - "leaping": the ball is in the air: to the cover of the well, or from its wheel to its line.
     * - "knocking": it knocks on the water: its young come out of the well.
     * - "bending": it bends down to the water.
     * - "drinking": it drinks. Nothing but its face is open.
     * - "choking": something disturbed its drink: it coughs, with open gaps.
     * - "heating": the ball spins on the spot and starts to glow.
     * - "wheeling": the glowing wheel runs around the arena.
     * - "cooling": it lies at its line and cools down, with open gaps.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "walking"
      | "turning"
      | "curling"
      | "winding"
      | "rolling"
      | "homing"
      | "dizzy"
      | "unrolling"
      | "rearing"
      | "slamming"
      | "shaking"
      | "spiking"
      | "bracing"
      | "throwing"
      | "spreading"
      | "pushing"
      | "retreating"
      | "straining"
      | "leaping"
      | "knocking"
      | "bending"
      | "drinking"
      | "choking"
      | "heating"
      | "wheeling"
      | "cooling";
    /** The ticks to its next attack, the number of its attacks in this phase, and the attack that comes now. */
    attackTicks: number;
    attacks: number;
    next: IronAttack | null;
    /** The rings, the discs, the rows of needles, the young or the bounces of this attack that came so far. */
    fired: number;
    /** The direction of its head (a unit vector). It walks broadside: to the left or to the right. */
    aimX: number;
    aimY: number;
    /** The angles of a turn: from where, and how far (radians). */
    turnFrom: number;
    turnBy: number;
    /** The shape of its body now: see `IronShape`. */
    curl: number;
    bend: number;
    spread: number;
    /** How high it is over the ground in a leap (0 to 1). In the air it hurts nobody. */
    air: number;
    /** The speed of its ball, and how the ball is turned now. */
    speedX: number;
    speedY: number;
    roll: Turn;
    /** Its seven plates, from the head to the tail. */
    plates: IronPlate[];
    /** The plate that the last hit found, true if it found a joint of its wall, and its force that still wears the plate. */
    hitPlate: number;
    hitJoint: boolean;
    hitForce: number;
    /** The ticks that its gaps stay open after a bounce, a ball of its young or a flare of a lamp. */
    openTicks: number;
    /** The ticks until a lamp can dazzle it again. */
    dazzleTicks: number;
    /** The half that is soft after its moult, and the ticks until it is hard again. */
    soft: "none" | "front" | "back";
    softTicks: number;
    /** The moults in this phase: the back half comes first. */
    moults: number;
    /** The bricks that fall from the vault, and their rubble. */
    bricks: Fall[];
    /** True from phase 4 on: the cover of the well is broken. */
    well: boolean;
    /** The damage since it started to drink. */
    disturbed: number;
    /** How much it glows, from 0 to 1. */
    heat: number;
    /** The way of its wheel so far, in laps, and the side to which it runs (1 or -1). */
    lap: number;
    lapSide: number;
    /** The flames on the track of its wheel. */
    flames: IronFlame[];
    /** The side of the gap of the next ring of rust: 1 or -1. */
    gapSide: number;
  };

/** A plate of the Iron Woodlouse that flies as a disc, or an old shell that lies in the arena. See `sim/iron-parts.ts`. */
export type IronPart = EnemyBase & {
  kind: "ironpart";
  /**
   * - "flying": a disc on its loop: to the place of Seven, and back.
   * - "lying": an old shell on the floor.
   */
  state: "flying" | "lying";
  /** The number of its plate (0 to 6). An old shell has the number of its half: 0 the front, 1 the back. */
  plate: number;
  /** The start of its loop, its far end, and the side to which it is wide (1 or -1). */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  side: number;
  /** Its turn in radians. */
  spin: number;
};

/** A point of a way of the giant centipede: `up` is the height there, 1 on the floor and 0 under the leaves. */
export type WayPoint = { x: number; y: number; up: number };

/**
 * The way of the head of the giant centipede (`sim/centipede-ways.ts`), from its oldest point to its newest. `at` is the
 * way from the start. Its body lies on the part behind its head, its next way is in front of it.
 */
export type Track = (WayPoint & { at: number })[];

/** A hole in the leaves where the giant centipede dug in or burst out, and the ticks since then. */
export type LeafHole = { x: number; y: number; ticks: number };

/**
 * The giant centipede: the second mini boss of chapter 2. This is its head. Its segments are enemies of their own
 * (`CentipedeSegment`). See `CENTIPEDE` in `content/centipede.ts` and `sim/centipede.ts`.
 */
export type Centipede = EnemyBase &
  BossParts & {
    kind: "centipede";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": it lies curled up in a heap of dead leaves, which comes with the ground, and gnaws at a leaf. Nothing
     *   hurts it.
     * - "noticing": it sees Seven. Nothing hurts it.
     * - "rising": it uncurls and runs out of the heap to its place. Nothing hurts it.
     * - "roaring": it rises and cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "returning": after a cry of rage, it crawls back to its place. Its body does not hurt Seven.
     * - "crawling": it crawls to its place over Seven: an attack comes.
     * - "tensing": it trembles before its run: the mark shows its way.
     * - "running": it winds across the field.
     * - "rearing": its front part rises, its claws open: its weak moment until the end of the venom.
     * - "spitting": it spits its fans and its whip of venom.
     * - "gaping": it is out of breath after the venom.
     * - "eyeing": the mark of its ring follows Seven.
     * - "circling": it runs the ring.
     * - "closing": the ring gets tight.
     * - "biting": its claws clash in the middle of the ring.
     * - "reeling": it missed: it crawls up to its place, dizzy from its circles. Its body does not hurt Seven.
     * - "dizzy": it sways at its place: its weak moment.
     * - "digging": its head goes down into the leaves.
     * - "hunting": under the leaves, it follows Seven.
     * - "lurking": it is under the mark.
     * - "bursting": it bursts out of the leaves.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "returning"
      | "crawling"
      | "tensing"
      | "running"
      | "rearing"
      | "spitting"
      | "gaping"
      | "eyeing"
      | "circling"
      | "closing"
      | "biting"
      | "reeling"
      | "dizzy"
      | "digging"
      | "hunting"
      | "lurking"
      | "bursting";
    /** The number of its attacks in this phase: its next attack follows it. */
    attacks: number;
    /** The fans, the drops of its whip or the bursts of this attack that came so far. */
    fired: number;
    /** Its way, and the place of its head on it. */
    track: Track;
    crawled: number;
    /** Its speed now, in field units per second. */
    speed: number;
    /** The way of the ground that still comes in its entrance: its whole body is this much higher. */
    lift: number;
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The height of its head: 1 on the floor, 0 under the leaves. */
    up: number;
    /** How far its front part is raised to the camera, from 0 to 1. */
    raised: number;
    /** The segments of its body that it has now. */
    segments: number;
    /** The mark of its burst, or the middle of its ring. */
    markX: number;
    markY: number;
    /** The ring of its coil: its radius, the side to which it runs, the angle of its head, and of its gap. */
    ring: { radius: number; turn: number; angle: number; gap: number } | null;
    /** True if its coil hurt Seven: then it is not dizzy. */
    caught: boolean;
    /** The wave of its spines in its run: the ticks since its start, or -1. */
    spineTicks: number;
    /** The holes in the leaves. */
    holes: LeafHole[];
  };

/** A blob of cream in its arc: from its start to the place where it bursts, and its ticks since the start. */
export type CreamGlob = { fromX: number; fromY: number; toX: number; toY: number; ticks: number };

/**
 * The Lord of the Flies: the first mini boss of chapter 3. See `FLYLORD` in `content/flylord.ts` and `sim/flylord.ts`.
 */
export type Flylord = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "flylord";
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he sits on his cake, which comes with the ground, his back to Seven, and eats. Nothing hurts him.
     * - "noticing": he sees Seven and turns round. Nothing hurts him.
     * - "rising": he flies up to his line. Nothing hurts him.
     * - "roaring": he cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of phase 2 and 3: he sucks in a piece of the cake and is fat again.
     *   Nothing hurts him.
     * - "hovering": he flies over Seven and waits for his next attack.
     * - "returning": he flies back to his line.
     * - "landing": he turns over in the flight and lands on his cake.
     * - "eating": he sucks up cream and gets fatter. Fire spoils his meal.
     * - "burping": nobody spoiled it: he burps.
     * - "choking": the fire spoiled it: the cream sticks in his throat.
     * - "sick": he throws up all the cream: his weak moment.
     * - "squatting": he crouches for his belly flop: the mark shows.
     * - "leaping": he is high in the air. His body hurts nobody.
     * - "flat": he lies on his belly: his weak moment.
     * - "tucking": he tucks in his legs: his whole way shows.
     * - "rolling": he rolls along his way.
     * - "dizzy": he rolled enough: his weak moment.
     * - "gulping": he pumps himself up.
     * - "lobbing": he spits his blobs of cream, one after the other.
     * - "twitching": he trembles: the zigzag of his dash shows.
     * - "dashing": he darts along it.
     * - "aiming": he jerks to a new place and blinks: an aimed drop comes.
     * - "spitting": he spat the last one.
     * - "knocking": he knocks on the cake: his pupae come.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "returning"
      | "landing"
      | "eating"
      | "burping"
      | "choking"
      | "sick"
      | "squatting"
      | "leaping"
      | "flat"
      | "tucking"
      | "rolling"
      | "dizzy"
      | "gulping"
      | "lobbing"
      | "twitching"
      | "dashing"
      | "aiming"
      | "spitting"
      | "knocking";
    /** His fat: 0 is thin, 1 is fat. Fire takes it off him, a meal puts it on. */
    fat: number;
    /** The direction of his head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, and the number of his attacks since his last meal. */
    attackTicks: number;
    courses: number;
    /** The number of his heavy and of his fast attacks in this phase: the next one of each kind follows it. */
    heavy: number;
    fast: number;
    /** The jumps, the blobs or the spits of this attack that came so far. */
    fired: number;
    /** The place where his belly flop lands. */
    markX: number;
    markY: number;
    /** The corners of his roll or his dash, and the next one of them. The last one is the end of the way. */
    path: Point[];
    leg: number;
    /** The ticks that he still stops at a corner of his dash. */
    stopTicks: number;
    /** The turn of his roll in radians. */
    spin: number;
    /** The place over Seven to which he jerks while he is thin (beside Seven), and the ticks to the next one. */
    jerkX: number;
    jerkTicks: number;
    /** The ticks that the last hit still counts as fire on his meal, and the ticks of fire in this meal. */
    fireTicks: number;
    choke: number;
    /** The ticks to the next drop of cream that falls off his mouth. */
    crumbTicks: number;
    /** His meals so far: the cake has so many bites. */
    meals: number;
    /** His blobs of cream in the air. They fly on while he does other things. */
    globs: CreamGlob[];
  };

/** A fish bone of the Cockroach King in its loop (`roachking-things.ts`): its start, the place that it flies through, and its side. */
export type RoachBone = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** 1 or -1: the side to which its loop goes. */
  side: number;
  ticks: number;
};

/** A moldy potato of the Cockroach King: one hop after the other. */
export type RoachPotato = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The hops that it made, and the ticks of the hop now. */
  hops: number;
  ticks: number;
};

/** A valve of the pipes of the boiler room that hisses or blows: its number in `ROACH_STEAM.valves`. */
export type SteamJet = { valve: number; ticks: number };

/**
 * The Cockroach King: the second mini boss of chapter 5. See `ROACH_KING` in `content/roachking.ts` and `sim/roachking.ts`. In
 * phase 2 this is his body: his head is an enemy of its own (`RoachKingHead`).
 */
export type RoachKing = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "roachking";
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he sleeps on the warm floor under his cloak. A servant switches the light off. Nothing hurts him.
     * - "noticing": he wakes up and sees Seven. Nothing hurts him.
     * - "rising": he gets up to his line. Nothing hurts him.
     * - "roaring": he cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of phase 2 (his head comes off) and of phase 3 (it comes back, the wrong way
     *   round). Nothing hurts him.
     * - "strutting": he walks up and down. The body without a head stands.
     * - "winding": he lifts an antenna.
     * - "whipping": it sweeps over the field.
     * - "tangled": his antennas are in a knot: his weak moment.
     * - "rummaging": he looks for something under his cloak.
     * - "throwing": he throws bones or potatoes.
     * - "commanding": he points: his court comes.
     * - "stamping": he stamps on the pipes: the valves hiss.
     * - "cowering": the light is on: he covers his eyes. He does nothing.
     * - "pawing": the body waits for the order of the head, and turns to its way.
     * - "charging": it runs, and bounces off the edges.
     * - "dizzy": it ran against the boiler: its weak moment.
     * - "idling": the head curses: the body scratches itself.
     * - "spreading": he spreads his wings.
     * - "fluttering": he flies in staggering curves.
     * - "upended": he crashed and lies on his back: his weak moment.
     * - "returning": he walks back to his line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "strutting"
      | "winding"
      | "whipping"
      | "tangled"
      | "rummaging"
      | "throwing"
      | "commanding"
      | "stamping"
      | "cowering"
      | "pawing"
      | "charging"
      | "dizzy"
      | "idling"
      | "spreading"
      | "fluttering"
      | "upended"
      | "returning";
    /** The direction of the front of his body (a unit vector). In phase 3 he walks backwards: his back part is at Seven. */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, and the attacks of this phase so far. */
    attackTicks: number;
    count: number;
    /** The sweeps, bones, potatoes or calls of this attack so far. */
    fired: number;
    /** What he throws now. */
    gift: "bone" | "potato";
    /** The side of the antenna that sweeps: 1 is the right half of the field, -1 the left one. */
    side: 1 | -1;
    /** The corners of the run of the body or of his flight, and the next one of them. */
    path: Point[];
    leg: number;
    /** True when the order of the head is wrong: the body runs against the boiler. */
    wrong: boolean;
    /** True when his head is off his body. */
    beheaded: boolean;
    /** True after a wrong order: the next one is right in any case. */
    wary: boolean;
    /** The ticks to the next valve that blows by itself (phase 3). */
    hotTicks: number;
    /** The ticks until the next servant comes to the cord, while the light is on. */
    servantTicks: number;
    /** The dents that he made in his boiler. */
    dents: number;
    bones: RoachBone[];
    potatoes: RoachPotato[];
    jets: SteamJet[];
  };

/** The head of the Cockroach King. See `ROACH_KING_HEAD` and `sim/roachkinghead.ts`. */
export type RoachKingHead = EnemyBase & {
  kind: "roachkinghead";
  /**
   * - "waiting": it sits on his body: it is no target of its own. - "popping": it flies off his neck. - "standing": on its
   *   antennas, as on stilts. - "hopping": to a new place. - "pointing": it shows the body where to run. - "confused": too much
   *   fire: it points at the boiler. - "blinded": the light is on: it covers its eyes. - "cursing": it curses at Seven.
   * - "returning": it flies back to his neck.
   */
  state:
    | "waiting"
    | "popping"
    | "standing"
    | "hopping"
    | "pointing"
    | "confused"
    | "blinded"
    | "cursing"
    | "returning";
  /** Where it looks (a unit vector). */
  aimX: number;
  aimY: number;
  /** Its hop now: from a place to the next one. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The place that it shows to the body. */
  markX: number;
  markY: number;
  /** The ticks that the last hit still counts as fire, and its confusion so far, in ticks of fire. */
  fireTicks: number;
  confusion: number;
  /** The volleys of its curses so far. */
  fired: number;
};

/**
 * The empty skin of the larva of the Emperor Dragonfly: it drifts over the field and catches the drops of the dragonfly.
 * See `DRAGONFLY.skin`.
 */
export type DragonflySkin = {
  x: number;
  y: number;
  /** The place where it lay on the lily pad, and its turn in radians: 0 as the larva lay there. */
  homeX: number;
  turn: number;
  /** The ticks since it slipped off the lily pad: 0 before that. */
  ticks: number;
  /** The drops that it caught. */
  caught: number;
};

/**
 * The Emperor Dragonfly: the first mini boss of chapter 4. First it is a larva in the water, then a dragonfly. See
 * `DRAGONFLY` in `content/dragonfly.ts` and `sim/dragonfly.ts`.
 */
export type Dragonfly = EnemyBase &
  BossParts & {
    kind: "dragonfly";
    /**
     * - "waiting": before its start.
     * - "entering": a shade that swims in under the water. Nothing hurts it.
     * - "noticing": the water boils over it, and it comes up. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 (the larva) and 3 (the dragonfly). Nothing hurts it.
     *
     * The larva:
     * - "floating": it swims on its line and waits for its next attack.
     * - "masking": it aims its mask: the line shows.
     * - "shooting": the arm shoots out.
     * - "snapping": the hooks clap. The arm folds back soon.
     * - "stuck": the last shot missed: the arm lies on the water. Its weak moment.
     * - "reeling": the arm folds back.
     * - "sucking": it turns its tail to Seven and sucks in water: the fan shows.
     * - "jetting": the jet shoots out of the tail and pushes the larva.
     * - "diving": it goes down.
     * - "stalking": it follows Seven, deep in the water.
     * - "boiling": the water boils over it: here it comes up.
     * - "surging": it burst out of the water.
     * - "swimming": it swims back to its line.
     *
     * The hatching, a reward for fire:
     * - "climbing": it climbs on the lily pad in the middle.
     * - "cracking": its skin cracks.
     * - "hatching": the dragonfly comes out.
     * - "unfolding": its wings unfold and shine.
     *
     * The dragonfly:
     * - "starting": it flies up to its line.
     * - "hovering": it flies on its line and waits for its next attack.
     * - "tracking": the mark runs ahead of Seven.
     * - "locked": the mark is closed and fixed: it pulls back.
     * - "striking": it shoots through the mark.
     * - "stopping": it stops dead in the air: the next mark comes.
     * - "settling": it flies to a lily pad. It hurts nobody.
     * - "basking": it cools down on the lily pad. Its weak moment.
     * - "darting": it darts to a place in front of Seven.
     * - "glaring": it glares at him.
     * - "backing": it flies backwards and throws fans of drops.
     * - "going": it flies to the middle of its line.
     * - "beating": it stands in the air and beats its wings: the wind blows.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "floating"
      | "masking"
      | "shooting"
      | "snapping"
      | "stuck"
      | "reeling"
      | "sucking"
      | "jetting"
      | "diving"
      | "stalking"
      | "boiling"
      | "surging"
      | "swimming"
      | "climbing"
      | "cracking"
      | "hatching"
      | "unfolding"
      | "starting"
      | "hovering"
      | "tracking"
      | "locked"
      | "striking"
      | "stopping"
      | "settling"
      | "basking"
      | "darting"
      | "glaring"
      | "backing"
      | "going"
      | "beating";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The start and the end of its way now. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The ticks to its next attack, and the number of its attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The number of its hunts and of its shots of the mask so far: the next ones are longer. */
    hunts: number;
    masks: number;
    /** The surges so far. */
    surges: number;
    /** The shots, the jets, the flights or the fans of this attack that came so far. */
    fired: number;
    /** How deep the larva is in the water: 0 on it, 1 deep. */
    deep: number;
    /** The length of its arm now, and its full length in this shot. */
    arm: number;
    armReach: number;
    /** The speed of the larva after a jet, in field units per second. */
    speedX: number;
    speedY: number;
    /** The mark of the hunt, or the place of the surge. */
    markX: number;
    markY: number;
    /** The place of Seven in the last tick, and his mean speed: the mark runs ahead of him with it. */
    sevenX: number;
    sevenY: number;
    leadX: number;
    leadY: number;
    /** The jerk of its hover to the side, and the ticks to the next one. */
    jerkX: number;
    jerkTicks: number;
    /** The strength of its wind now, from 0 to 1. */
    wind: number;
    skin: DragonflySkin | null;
  };

/** A small fly at the court of the Lord of the Flies. See `COURTIER` and `sim/courtiers.ts`. */
export type Courtier = EnemyBase & {
  kind: "courtier";
  /**
   * - "circling": it comes out of the cake and flies around its king. It catches shots.
   * - "hatching": it came out of a pupa and stretches its wings.
   * - "blinking": it blinks: its dart comes.
   * - "darting": it darts in a straight line, out of the field.
   */
  state: "circling" | "hatching" | "blinking" | "darting";
  /** The direction of its head (a unit vector). */
  aimX: number;
  aimY: number;
  /** The middle of its circle, and its angle on it at its start (radians). */
  homeX: number;
  homeY: number;
  angle: number;
  /** Its dart comes after this many ticks of its circle. */
  dartTicks: number;
};

/** A pupa of the Lord of the Flies: a brown barrel with a fly in it. See `PUPA` and `sim/pupae.ts`. */
export type Pupa = EnemyBase & {
  kind: "pupa";
  /**
   * - "rolling": it rolls down over the field.
   * - "trembling": the fly in it moves: it hatches soon.
   */
  state: "rolling" | "trembling";
  /** The column of its way: first its place at the cake, then its own one. The side of its first swing (1 or -1), and its age in ticks. */
  fromX: number;
  homeX: number;
  side: number;
  age: number;
  /** Its turn in radians. */
  spin: number;
};

/** A place in the house of the Master Builder: the look of its piece (null: a hole), its life, and the ticks since it sits there. */
export type CaddisPiece = { look: CaddisLook | null; hitPoints: number; fitTicks: number };

/**
 * The Master Builder: the second mini boss of chapter 4, a giant caddisfly larva. This is its head. The columns of its
 * house are enemies of their own (`CaddisPart`). See `CADDIS` in `content/caddis.ts` and `sim/caddis.ts`.
 */
export type Caddis = EnemyBase &
  BossParts & {
    kind: "caddis";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": its house lies on the gravel. Its head comes out, and it fits one more piece. Nothing hurts it.
     * - "noticing": it sees Seven. Nothing hurts it.
     * - "rising": it pulls its head in and crawls to its line. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 (it builds its house again) and 3 (its house bursts).
     * - "crawling": it crawls along its line with its house.
     * - "turning": it turns round with its house.
     * - "mending": it pulls pieces out of the water and puts them on its house.
     * - "winding": it lifts a thing over its head: a throw comes.
     * - "throwing": it throws.
     * - "tucking": it pulled its head in: the lane of its roll shows.
     * - "rolling": it rolls as a log.
     * - "knocking": it knocked against the edge of the field and swings round into its next way.
     * - "dizzy": its weak moment after its roll, and after its whirl.
     * - "spinning": it spins its net.
     * - "building": it builds behind its net.
     * - "wrecking": it swings the lead on its thread through the field.
     * - "swimming": without a house: it swims and waits for its next attack.
     * - "coiling": the wave of its next dart shows.
     * - "darting": it darts along the wave.
     * - "panting": its weak moment after its darts.
     * - "backing": it turns its back to Seven.
     * - "kicking": it kicks up gravel.
     * - "capping": it crawls under a bottle cap.
     * - "hiding": it sits in the cap and throws pebbles.
     * - "dazed": the fire knocked the cap off: its weak moment.
     * - "shelling": it puts a snail shell on.
     * - "whirling": it spins across the field as a top.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "crawling"
      | "turning"
      | "mending"
      | "winding"
      | "throwing"
      | "tucking"
      | "rolling"
      | "knocking"
      | "dizzy"
      | "spinning"
      | "building"
      | "wrecking"
      | "swimming"
      | "coiling"
      | "darting"
      | "panting"
      | "backing"
      | "kicking"
      | "capping"
      | "hiding"
      | "dazed"
      | "shelling"
      | "whirling";
    /** The direction from the end of its house to its head (a unit vector). `x` and `y` are the place of its head. */
    aimX: number;
    aimY: number;
    /** How far its head is out of its house, from 0 to 1. */
    out: number;
    /** The turn of its house around its length, and the turn that it goes to (radians). */
    roll: number;
    rollTo: number;
    /** The places of its house: row after row, each one from its head to its end. */
    pieces: CaddisPiece[];
    /** The pieces that a shot broke off in this tick: they fall into the water in the next one. */
    fallen: { look: CaddisLook; x: number; y: number }[];
    /** The damage through the holes of the row in front, and the ticks since the first one. */
    openDamage: number;
    openTicks: number;
    /** The ticks to its next attack, the number of its attacks in this phase, and its attack now. */
    attackTicks: number;
    attacks: number;
    attack: CaddisAttack | null;
    /** True if it mended its house since its last attack. */
    mended: boolean;
    /** The stones, darts or fans of this attack that came so far. */
    fired: number;
    /** The thing that it holds over its head, or null. */
    holds: CaddisLook | null;
    /** The place of Seven that its throw aims at. It is fixed at the end of the warning. */
    markX: number;
    markY: number;
    /** Its way: of its roll (the middle of its house), of its marble, or of its dart. And the next point of it. */
    path: Point[];
    leg: number;
    /** The direction of its head at the start of a turn, in radians. */
    turnFrom: number;
    /** Without its house: what it wears, and the hit points of it. */
    hat: "cap" | "shell" | null;
    hatLife: number;
    /** Its speed while it whirls, and its turn as a top (radians). */
    speedX: number;
    speedY: number;
    spin: number;
  };

/** The barrel of the Deathwatch. See `sim/deathwatch-barrel.ts`. */
export type DeathwatchBarrel = {
  x: number;
  y: number;
  /** Its turn on the floor, in radians: 0 is along x. */
  turn: number;
  /** The time of its slow turns, in ticks. */
  swayTicks: number;
  /** The hit points of its staves, piece by piece. A piece with 0 is gone: there is a hole. */
  staves: number[];
  /** How hard it jolts now, from 1 (a knock) to 0. */
  jolt: number;
  /** False after the cork flew out. */
  bung: boolean;
};

/** The clock of the Deathwatch: its two hands, in hours (0 is up, 3 is to the right). See `sim/deathwatch-clock.ts`. */
export type DeathwatchClock = {
  long: number;
  short: number;
  /** The hours of the hands, and of the front of the beetle, at the start of the move now. */
  longFrom: number;
  shortFrom: number;
  bodyFrom: number;
  /** The move now, and the ticks since its start. */
  move: ClockMove;
  ticks: number;
  /** The moves that come after it. */
  next: ClockMove[];
  /** The rounds so far, and the beats in this round. */
  round: number;
  beats: number;
  /** The strikes of this round that are still to come, and the direction in which the gaps move on. */
  strikes: number;
  gap: number;
  shift: number;
};

/** A ring of shock of a strike of the clock. Its gaps are at the hour `gap`, and `DEATHWATCH.clock.ring.gaps` in all. */
export type StrikeRing = { radius: number; prevRadius: number; gap: number };

/**
 * The Deathwatch: the first mini boss of chapter 5, a giant deathwatch beetle. See `DEATHWATCH` in `content/deathwatch.ts` and
 * `sim/deathwatch.ts`. Its barrel, the hands of its clock, its cork and its pendulum are enemies of their own
 * (`DeathwatchPart`).
 */
export type Deathwatch = EnemyBase &
  BossParts & {
    kind: "deathwatch";
    /**
     * - "waiting": before its start.
     * - "entering": its barrel comes with the ground and lies still. Nothing hurts it.
     * - "noticing": it knocks from the inside. Nothing hurts it.
     * - "roaring": its head broke through the staves, and it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     *
     * In the barrel:
     * - "inside": it waits for its next attack.
     * - "knocking": it knocks at the place where it comes out.
     * - "peeking": its head is out. It spits splinters, then it stays: its weak moment.
     * - "lovesick": Seven called it. It is in love: its long weak moment.
     * - "ducking": it goes back into the barrel.
     * - "listening": its feelers listen at the bung.
     * - "corking": the barrel turns its bung to Seven.
     * - "spouting": the wine spouts out, and the barrel turns.
     *
     * On the clock:
     * - "bursting": the barrel bursts, and the clock falls together. Nothing hurts it.
     * - "ticking": the hands go.
     * - "striking": the hands stand at the hour, and it strikes.
     *
     * In its flight:
     * - "tearing": it pulls itself off the clock. Nothing hurts it.
     * - "rising": it flies up to its line.
     * - "hovering": it waits for its next attack.
     * - "humming": it aims its ram.
     * - "ramming": it flies at Seven.
     * - "stuck": it is stuck in the floor. Its weak moment.
     * - "centering": it flies to the middle for its chime.
     * - "chiming": it throws its splinters as a clock.
     * - "boarding": it flies to the pendulum.
     * - "riding": it sits on the pendulum.
     * - "dizzy": its weak moment after the ride.
     * - "falling": it plays dead: it falls on its back. Nothing hurts it.
     * - "feigning": it lies still. A shot wakes it.
     * - "exposed": its leg twitched. Its longest weak moment.
     * - "waking": it jumps up and throws its rings.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "inside"
      | "knocking"
      | "peeking"
      | "lovesick"
      | "ducking"
      | "listening"
      | "corking"
      | "spouting"
      | "bursting"
      | "ticking"
      | "striking"
      | "tearing"
      | "rising"
      | "hovering"
      | "humming"
      | "ramming"
      | "stuck"
      | "centering"
      | "chiming"
      | "boarding"
      | "riding"
      | "dizzy"
      | "falling"
      | "feigning"
      | "exposed"
      | "waking";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The start and the end of its way now. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The ticks to its next attack, the number of its attacks in this phase, and its attack now. */
    attackTicks: number;
    attacks: number;
    attack: DeathwatchAttack | null;
    /** The shots or the looks of its attack now so far. */
    fired: number;
    /** The place of the barrel where it knocks and comes out (`PLACES`), and how far its head is out (0 to 1). */
    place: number;
    out: number;
    /** True while it answers to Seven. */
    called: boolean;
    /** The hits of Seven at each place of the barrel while it listens. */
    knocks: number[];
    /** The turn of the barrel at the start of its attack, and the way of its turn. */
    turnFrom: number;
    turnBy: number;
    barrel: DeathwatchBarrel | null;
    clock: DeathwatchClock | null;
    rings: StrikeRing[];
    /** True after it played dead. */
    feigned: boolean;
  };

/** A thing in the fight with the Deathwatch that a stone can hit. See `sim/deathwatch-parts.ts`. */
export type DeathwatchPart = EnemyBase & {
  kind: "deathwatchpart";
  /** "waiting" before the start of the fight, "ready" while it does not hurt, "there" while it does. */
  state: "waiting" | "ready" | "there";
  /** The barrel, the long hand and the short hand of the clock, the cork, or the disc of the pendulum. */
  role: "barrel" | "long" | "short" | "cork" | "disc";
  /** The place of the last hit on it. */
  struck: Point | null;
  /** Its turn: the angle of a hand or of the chain, or the spin of the cork. */
  turn: number;
  /** Only the cork: its speed, and the edges that it hit. */
  speedX: number;
  speedY: number;
  bounces: number;
  /**
   * Only the disc: the side from which it swings now, the length of its chain, the number of the next length, and how wide
   * it swings (0 to 1).
   */
  side: number;
  length: number;
  swings: number;
  wide: number;
};

/** A column of the house of the Master Builder, or a part of its soft body: a target. See `sim/caddis-parts.ts`. */
export type CaddisPart = EnemyBase & {
  kind: "caddispart";
  /**
   * - "waiting": before the start.
   * - "calm": it hurts nobody, and nothing hurts it: in the entrance and the cries.
   * - "piece": the piece in front catches the shots.
   * - "hole": the piece in front is gone: the soft body shows.
   * - "body": it has no house.
   * - "hidden": it sits in its snail shell.
   */
  state: "waiting" | "calm" | "piece" | "hole" | "body" | "hidden";
  /** Its column: 0 is at the head. */
  column: number;
  /** True in the weak moments of its boss. */
  open: boolean;
  /** True while a touch of it does not hurt Seven. */
  harmless: boolean;
  /** The middle of the tube in its column: a circle that hurts Seven too. Null without a house. */
  tube: Circle | null;
  /** Without a house: the direction from the part before it (the head first) to it, in radians. The body follows as a chain. */
  angle: number;
};

/** A thing in the water, or in the air, in the fight with the Master Builder. See `sim/caddis-things.ts`. */
export type CaddisThing = EnemyBase & {
  kind: "caddisthing";
  look: CaddisLook;
  /**
   * - "flying": a shot broke it off the house: it flies in an arc into the water. It hurts nobody.
   * - "drifting": it lies in the water, and the brook takes it along. It hurts nobody.
   * - "reeling": a thread of silk pulls it to the house. It hurts nobody.
   * - "hopping": a skipping stone. It hurts where it lands.
   * - "looping": a button flies its loop and comes back.
   * - "bouncing": the marble.
   * - "hanging": the lead hangs at the end of its swing, on its thread. The thread gets longer or shorter.
   * - "sweeping": the lead sweeps through its arc.
   * - "flung": the lead flies off its thread at Seven.
   */
  state:
    | "flying"
    | "drifting"
    | "reeling"
    | "hopping"
    | "looping"
    | "bouncing"
    | "hanging"
    | "sweeping"
    | "flung";
  /** Its start and the end of its way. For a loop, the end is its farthest point. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The points of its way (a stone: its landings; the marble: its bounces), and the next one of them. */
  path: Point[];
  leg: number;
  /** How high it is: 0 in the water, 1 high in the air. */
  high: number;
  /** Its turn, and its turn in a second (radians). */
  spin: number;
  turning: number;
  /** The side of its loop: 1 or -1. */
  side: number;
  /** The place in the house that it is for (`Caddis.pieces`). */
  slot: number;
  /** The speed of the brook for it, in units per second. */
  drift: number;
  /** The swing of the lead on its thread, or null. */
  swing: LeadSwing | null;
};

/**
 * A swing of the lead of the Master Builder (`sim/caddis-wreck.ts`): the length of its thread now and in the sweep, and the
 * angles of its arc in radians, from straight down to the right.
 */
export type LeadSwing = { long: number; goal: number; from: number; to: number };

/** A piece of a net of the Master Builder. See `CADDIS_NET` and `sim/caddis-nets.ts`. */
export type CaddisNet = EnemyBase & {
  kind: "caddisnet";
  /**
   * - "spinning": the threads run across: it stops nothing.
   * - "hanging": it stops shots and Seven. It hurts nobody.
   */
  state: "spinning" | "hanging";
  /** Its place in the net, from the left. */
  place: number;
};

/**
 * A segment of the body of the giant centipede. Its back is armor. See `CENTIPEDE_SEGMENT` and `sim/centipede-body.ts`.
 */
export type CentipedeSegment = EnemyBase & {
  kind: "centipedesegment";
  /**
   * - "waiting": out of sight: before the start, or under the leaves. Nothing touches it.
   * - "calm": it does not hurt Seven: in the entrance, in a cry, and on the way back up.
   * - "crawling": it hurts Seven.
   */
  state: "waiting" | "calm" | "crawling";
  /** Its place in the body: 0 is the first one behind the head. */
  place: number;
  /** True for the last segment: it has the two long tail legs. They grow when it becomes the last one. */
  tail: boolean;
  aimX: number;
  aimY: number;
  /** Its height: 1 on the floor, 0 under the leaves. And how far it is raised with the front part. */
  up: number;
  raised: number;
  /** The glow of its legs before they shed their spines, from 0 to 1. */
  glow: number;
  /** The steps of its legs so far, in turns. They come from the way that it went: its feet do not slide. */
  gait: number;
};

/** A step of a leg of the harvestman: its foot lifts, hangs over its next place, and drops there. */
export type HarvestmanStep = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ticks: number;
  /** The foot drops after this number of ticks: until then, the mark shows its place. */
  warnTicks: number;
  /** The mark follows Seven until this tick. 0: its place is fixed from the start. */
  followTicks: number;
  /** A following mark stays this far to the side of Seven. */
  aside: number;
  /** The foot hurts in this radius when it comes down. */
  reach: number;
};

/** A leg that broke off: it lies on the ground, twitches, and then lies still. `x`, `y` are its middle. */
export type HarvestmanLostLeg = {
  x: number;
  y: number;
  /** The direction of the leg on the ground, from its broken end to its foot. */
  angle: number;
  /** Its next place: it trembles, then it jerks there from its place before. */
  fromX: number;
  fromY: number;
  fromAngle: number;
  toX: number;
  toY: number;
  toAngle: number;
  ticks: number;
};

/** One of the eight legs of the harvestman (`sim/harvestman-legs.ts`). */
export type HarvestmanLeg = {
  /** Its pair, from the front (0) to the back (3), and its side: 1 is the right one in the picture. */
  row: number;
  side: 1 | -1;
  /** The place of its foot on the ground, or the place under its foot in the air. */
  x: number;
  y: number;
  /** The height of its foot: 0 on the ground, 1 high in the air. */
  lift: number;
  step: HarvestmanStep | null;
  /** The ticks since its foot came down, and the radius in which it hurt then. */
  landedTicks: number;
  reach: number;
  /** The damage that its foot took: the leg that took the most breaks off first. */
  hurt: number;
  lost: HarvestmanLostLeg | null;
};

/** A sweep of the harvestman: a leg swings low around its body, from one angle to another one. */
export type HarvestmanSweep = {
  /** The number of its leg. */
  leg: number;
  /** The middle of the circle: the place of its body at the start. */
  x: number;
  y: number;
  fromAngle: number;
  toAngle: number;
  /** The low end of the leg covers the band between these two distances from the middle. */
  inner: number;
  outer: number;
  ticks: number;
};

/**
 * The harvestman: the second mini boss of chapter 3. This is its body: it hangs high over the field. Its feet are enemies
 * of their own (`HarvestmanFoot`). See `HARVESTMAN` in `content/harvestman.ts` and `sim/harvestman.ts`.
 */
export type Harvestman = EnemyBase &
  BossParts & {
    kind: "harvestman";
    /**
     * - "waiting": before its start.
     * - "entering": its legs stand at the sides as grass stems. They come with the ground. Nothing hurts it.
     * - "noticing": the stems tremble and get brown. Nothing hurts it.
     * - "descending": its body sinks down from over the camera, its feet step to their places. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "strolling": it walks to its place over Seven: an attack comes.
     * - "stamping": one foot after the other stamps at the place of Seven.
     * - "sweeping": a long leg swings low across the field, after its mark.
     * - "walking": it walks over the field, its feet come down in a rhythm.
     * - "hunting": its body follows Seven, high over him.
     * - "plunging": its body drops.
     * - "springing": it jumps up again after its first drop.
     * - "sitting": its body sits low: its weak moment.
     * - "rising": its body gets up.
     * - "swelling": its stink glands swell.
     * - "squirting": drops of stink fly from its glands.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "descending"
      | "roaring"
      | "raging"
      | "strolling"
      | "stamping"
      | "sweeping"
      | "walking"
      | "hunting"
      | "plunging"
      | "springing"
      | "sitting"
      | "rising"
      | "swelling"
      | "squirting";
    /** The number of its attacks in this phase: its next attack follows it. */
    attacks: number;
    /** The stamps, sweeps, beats, drops or plunges of this attack that came so far. */
    fired: number;
    /** The height of its body over the ground. */
    height: number;
    /** Its next place. */
    targetX: number;
    targetY: number;
    legs: HarvestmanLeg[];
    sweeps: HarvestmanSweep[];
    /** The side from which its next sweep comes: 1 is the right one. */
    side: 1 | -1;
    /** Its walk: the way that it goes, point by point, and the ticks to its next beat. */
    way: { x: number; y: number }[];
    beatTicks: number;
    /** The way of the ground that still comes in its entrance: its feet are this much higher. */
    arrival: number;
    /** How much its body covers Seven, from 0 to 1: then the player sees through it. */
    over: number;
    /** The swelling of its stink glands, from 0 to 1. */
    glands: number;
  };

/**
 * A foot of the harvestman: a target in the field. It follows its leg (`Harvestman.legs`). See `HARVESTMAN_FOOT` and
 * `sim/harvestman-feet.ts`.
 */
export type HarvestmanFoot = EnemyBase & {
  kind: "harvestmanfoot";
  /** The number of its leg. */
  leg: number;
  /**
   * - "waiting": before the start.
   * - "calm": it hurts nobody, and no shot hurts it: in the entrance and in a cry.
   * - "air": high in the air: nothing touches it.
   * - "standing": it stands in the field. It hurts Seven, and shots at it count.
   * - "landing": it came down just now: it hurts in a wider circle.
   * - "sweeping": the low end of its leg runs across the field. It hurts Seven, and shots at it count.
   * - "falling": the leg broke off and falls.
   * - "twitching": the lost leg jerks on the ground. It hurts Seven. Shots fly over it.
   * - "still": the lost leg lies still and fades.
   */
  state:
    | "waiting"
    | "calm"
    | "air"
    | "standing"
    | "landing"
    | "sweeping"
    | "falling"
    | "twitching"
    | "still";
  /** The radius in which it hurts when it comes down. */
  reach: number;
  /** The direction of the low part of its leg, and the circles on it that hurt Seven. */
  aimX: number;
  aimY: number;
  line: { x: number; y: number; radius: number }[];
};

/**
 * The queen of the ants: a boss. See `ANT_QUEEN` in `content/enemies.ts` and `sim/antqueen.ts`.
 */
export type AntQueen = EnemyBase &
  BossParts<PhaseNumber> & {
    kind: "antqueen";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": her carriers bring her in from the top edge. Nothing hurts her.
     * - "roaring": she rears up and cries out. Nothing hurts her.
     * - "flying": her carriers fly her to her next place. Her armor takes most of the damage.
     * - "idle": at her place, she waits for her next attack.
     * - "bending": she bends her back part forward: acid comes. Its skin is open: the weak spot.
     * - "spraying": she sprays a sweep of acid drops. Its skin is still open.
     * - "swelling": her back part swells: a ring of acid comes. Its skin is open.
     * - "bursting": her back part bursts out one or two rings of acid drops.
     * - "aiming": she shakes and aims at Seven: a ram comes. Before a smash (`smashLeft`), a mark on the floor shows
     *   where she stops.
     * - "ramming": her carriers ram her through the field in a straight line.
     * - "halting": in her smash, she stopped at the mark: her back part swells. Its skin is open.
     * - "blasting": in her smash, her back part bursts out a ring of acid. Then she rams on.
     * - "winding": her back part swells for her whirl: three faint lines show where her jets start. Its skin is open.
     * - "whirling": she sprays three jets of acid that turn around her. Its skin is open.
     * - "returning": after her ram, her carriers bring her back from the bottom to her next place. First she peeks
     *   in at the bottom edge: then her body does not hurt Seven. In her flight up, it hurts him.
     * - "commanding": she cries out and commands her soldiers. Nothing hurts her.
     * - "raging": her cry of rage at the start of each new phase. Nothing hurts her.
     * - "falling": all her carriers are dead: she falls out of the field at the bottom. Her body does not hurt Seven.
     * - "away": she is out of the field for a moment. Nothing hurts her.
     * - "rising": four new carriers bring her back from the bottom to her next place, as in "returning": first she
     *   peeks in, then her body hurts Seven in her flight up.
     */
    state:
      | "waiting"
      | "entering"
      | "roaring"
      | "flying"
      | "idle"
      | "bending"
      | "spraying"
      | "swelling"
      | "bursting"
      | "aiming"
      | "ramming"
      | "halting"
      | "blasting"
      | "winding"
      | "whirling"
      | "returning"
      | "commanding"
      | "raging"
      | "falling"
      | "away"
      | "rising";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The direction of the middle of her sweep of acid (radians), and the drops of the sweep or the rings so far. */
    sprayAngle: number;
    sprayed: number;
    /** The number of soldiers that she sent: the places of her next soldiers follow it. */
    sent: number;
    /** The number of times that she called ants in this phase: the kind of her next ants follows it. */
    squads: number;
    /** The ticks until she calls her next ants. They run only while none of her ants lives. */
    squadTicks: number;
    /** The ticks since she called her last ants: after some time, she calls more, also while some of them live. */
    squadAge: number;
    /** The ticks that she still waits over the field for her court before her entrance (only in her hall). */
    gatherTicks: number;
    /** True in her hall: she comes out of the tunnel of the hill, not in from the top edge. */
    fromHill: boolean;
    /**
     * Her height over the floor, as a part of the height of her flight: 1, less while she comes up out of the tunnel,
     * 0 while she is in it. The picture draws her and her carriers smaller, and her carriers nearer to her.
     */
    rise: number;
    /**
     * Her tilt with her cap, in radians around the axis to the camera: more than 0 is to the left (counterclockwise).
     * Her carriers keep to the rim of the tilted cap.
     */
    tilt: number;
    /** The number of her places so far: her next place follows it. */
    places: number;
    /** Her flight: from this point to her place, in `flightTicks`. Her sway comes on top. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    flightTicks: number;
    /** The direction of her ram (a unit vector). */
    aimX: number;
    aimY: number;
    /** In the aim and the ram of her smash: the field units of her ram until she stops at the mark. Else null. */
    smashLeft: number | null;
    /** The number of her whirls so far: her jets turn to the left and to the right by turns. */
    whirls: number;
    /**
     * What she did when her cry of rage came: after the cry, she goes on with it. `null`: she flies on to her next
     * place.
     */
    rageFrom: "ramming" | "falling" | null;
    /** The ticks to the next drop of acid that falls from her in a flight. */
    dripTicks: number;
    /** For each place at the rim of her cap: the ticks until a new carrier comes, while the place is empty. */
    replaceTicks: number[];
  };

/** A carrier of the queen of the ants. See `BEARER` in `content/enemies.ts` and `sim/bearers.ts`. */
export type Bearer = EnemyBase & {
  kind: "bearer";
  /**
   * - "arriving": it comes for a dead carrier: it flies in from the top to its place at the rim of her cap.
   * - "carrying": it carries her at its place.
   * - "rushing": it carries her while she aims and rams: its wings beat faster.
   * - "fleeing": she is dead: it flies up and away.
   */
  state: "arriving" | "carrying" | "rushing" | "fleeing";
  /** Its place at the rim of her cap: the index in `BEARER.slots`. */
  slot: number;
  /** True while nothing hurts her (her entrance and her cries): then nothing hurts her carriers either. */
  shielded: boolean;
  /** True while her body does not hurt Seven: then the bodies of her carriers do not hurt him either. */
  harmless: boolean;
  /** A carrier that arrives flies from here to its place in `arriveTicks`. */
  fromX: number;
  fromY: number;
  arriveTicks: number;
  /** Her height (`AntQueen.rise`): the carrier lifts her, at the same height. */
  rise: number;
};

/** A soldier of the queen of the ants. See `SOLDIER` in `content/enemies.ts` and `sim/soldiers.ts`. */
export type Soldier = EnemyBase & {
  kind: "soldier";
  /**
   * - "waiting": it waits in the queen for its turn to fly out.
   * - "out": it flies out of the queen to its place over the field.
   * - "aiming": it waits at its place and aims at Seven.
   * - "diving": it dives in a straight line.
   * - "returning": out of the field at the bottom, it comes back from the top to a new place.
   */
  state: "waiting" | "out" | "aiming" | "diving" | "returning";
  /** Where it flies from, and to its place. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The direction of its dive, as a vector of length 1. */
  aimX: number;
  aimY: number;
  /** The number of its dives: its next place follows it. */
  dives: number;
};

/**
 * The big caterpillar: a boss. See `BIG_CATERPILLAR` in `content/enemies.ts` and `sim/bigcaterpillar.ts`.
 */
export type BigCaterpillar = EnemyBase &
  BossParts & {
    kind: "bigcaterpillar";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": the tree comes, then its leaf comes down to its place, and it eats on. Nothing hurts it.
     * - "noticing": it sees Seven: it stops, stares, and gets furious. Nothing hurts it.
     * - "roaring": it rears up and cries out. Nothing hurts it.
     * - "eating": it eats its leaf: its head is down, and its skin takes little damage.
     * - "rearing": it lifts its head: a spit comes. Its head is up: the weak spot.
     * - "spitting": it spat a fan of drops, and its head is still up.
     * - "raging": its short cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "calling": it calls small caterpillars (from phase 2 on). Its head is up: the weak spot.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "eating"
      | "rearing"
      | "spitting"
      | "raging"
      | "calling";
    /** The ticks to its next spit, and to its next ball of frass (only in phase 3). */
    spitTicks: number;
    frassTicks: number;
    /** The phase of its rocking to and fro, in radians: it starts at its place, at 0. */
    rock: number;
    /** The angle of its twig now, in radians: 0 hangs straight down, more than 0 swings to the right. */
    swing: number;
    /** The ticks to its next call, and the number of its calls (the places of the small caterpillars follow it). */
    callTicks: number;
    calls: number;
    /** The ticks to the next lightning of the storm of its fight (`storm` in `BIG_CATERPILLAR`). */
    lightningTicks: number;
  };

/**
 * The web of an orb weaver: an orb, slanted, across a part of the field. A finished web catches all stones from below,
 * and the beam stops at it. Holes in it let the stones through. The web goes when its weaver dies.
 */
export type Web = {
  /** The id of its weaver. */
  id: number;
  /** The middle of the web: the hub. */
  x: number;
  y: number;
  /** The slant of its long side, in radians. */
  tilt: number;
  /** From 0 (nothing) to 1 (finished). Only a finished web catches the stones. */
  built: number;
  /** The cells from left to right. */
  cells: WebCell[];
};

/** An aphid: the target of the first lesson of the tutorial. See `APHID` in `content/enemies.ts` and `sim/aphids.ts`. */
export type Aphid = EnemyBase & {
  kind: "aphid";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "floating": at its place.
   */
  state: "waiting" | "entering" | "floating";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** True if only the gas hurts it (see `AphidGroup`). */
  gasOnly: boolean;
};

/** A big raindrop of a shower of rain: it falls from the top. See `RAINDROP` in `content/enemies.ts` and `sim/rain.ts`. */
export type Raindrop = EnemyBase & {
  kind: "raindrop";
  /** It falls from its start until it bursts or leaves the field at the bottom. */
  state: "falling";
  /** The middle of its sway. */
  startX: number;
  /** A number from 0 to 1 that differs for each drop: the phase of its sway. */
  look: number;
};

/**
 * A big clod of the roof. It falls from the roof to its place on the floor (`x`, `y`: the middle of its shadow) for
 * `fallTicks`. Then it lands. See `cavein.ts`.
 */
export type Clod = EnemyBase & {
  kind: "clod";
  /**
   * "falling": Seven can shoot it, its body does not hurt (it is over him). "landed": it hurts in its shadow, for one
   * tick. "lying": a big one lies on the floor as a boulder; its body hurts, and Seven can shoot it.
   */
  state: "falling" | "landed" | "lying";
  fallTicks: number;
  /** The ticks that it lies on the floor after it landed. 0: it bursts when it lands. */
  lieTicks: number;
  /** True if it has veins of pollen: it always lies on the floor, and it drops more pollen (`CLOD.richPollen`). */
  rich: boolean;
  /** A number from 0 to 1 that differs for each clod: its shape and its turn. */
  look: number;
  /** Its size: a factor for its radius, its hit points, its picture and the place where it hurts (`CLOD.size`). */
  size: number;
};

/**
 * A crumb of the roof: no enemy. It falls from the roof to its place on the floor for `fallTicks`, and its shadow
 * grows there. When it lands (`ticks` reaches `fallTicks`), it hurts Seven in its shadow, a circle of `radius`. Then it
 * lies as rubble for a time. See `cavein.ts`.
 */
export type Fall = {
  x: number;
  y: number;
  radius: number;
  /** The ticks since its fall started. */
  ticks: number;
  fallTicks: number;
  /** A number from 0 to 1 that differs for each fall: its shape. */
  look: number;
};

/** A flower of a lesson: Seven flies to it. */
export type LessonFlower = { id: number; x: number; y: number };

/**
 * A lesson of the tutorial (see `sim/lesson.ts`).
 * - `steps`: its steps, and `step`: the number of the step now, from 0. After the last step, its waves come.
 * - `stepTicks`: the ticks since the step began. A step lasts at least a moment, so that the player sees its hint.
 * - `flowers`: the flowers of the step "fly" that Seven has not reached yet.
 * - `drum`: in the step "empty", the magazine of the primary weapon: "filling" (it was empty at the start of the step:
 *   the step waits until it is full), "full" (Seven must empty it now), "emptied" (it fills again: the end is near).
 * - `shop`: the shop of the mechanic of the step "visit", or its mark.
 */
export type LessonState = {
  steps: LessonStep[];
  step: number;
  stepTicks: number;
  flowers: LessonFlower[];
  drum: "filling" | "full" | "emptied";
  /**
   * The shop of the mechanic, from the first step "visit" on: she stays at her shop. Null before. Its `stand` (the tree,
   * or only a mark) and the `trick` of Seven on his flight (null: none).
   */
  shop: { x: number; y: number; stand: ShopStand; trick: Stunt | null } | null;
  /** The tick at which Seven left the shop in the journey (`leaveShop()`), or null. */
  leftAt: number | null;
  /** True after Seven caught the drop of the step "catch". */
  caught: boolean;
  /** The rocket kills of the game at the start of the step "rocket": a rocket that kills more is a hit. */
  rocketKillsBefore: number;
  /** True after a silk bomb wrapped an enemy in the step "silk". */
  wrapped: boolean;
};

/** One enemy of the wave. */
/**
 * An enemy that flies a path through the field (`flight-paths.ts`): it waits out of the field until its start
 * (`delayTicks`), then it flies the path at its speed, and at the end of the path it is gone.
 */
export type PathFlier = EnemyBase & {
  /** "waiting": before its start, with no picture. "flying": on the path. */
  state: "waiting" | "flying";
  path: FlightPath;
  /** 1: it flies the path from the left. -1: the mirror picture, from the right. */
  side: Side;
  /** Its speed on the path, in field units per second. */
  speed: number;
  /** Its path is this far to the right: a column that falls by Seven (`aim` of its swarm). Else 0. */
  shift: number;
  /** The way that it flew on the path. */
  flown: number;
};

/** A member of a swarm of the nuptial flight: a winged male or a young queen. See `NUPTIAL` and `nuptial.ts`. */
type SwarmMember = PathFlier & {
  /** The number of its swarm in the list of the swarms. The members of a swarm have the same number. */
  swarm: number;
  /** True when a member of its swarm got away: the swarm can no longer be perfect. */
  spoiled: boolean;
  /** The grains of pollen that it drops when it dies. */
  pollen: number;
};

/** A winged male of the nuptial flight. */
export type Drone = SwarmMember & { kind: "drone" };

/** A young queen of the nuptial flight: at the end of a chain. */
export type Princess = SwarmMember & { kind: "princess" };

/** A member of a swarm of the nuptial flight: a winged male or a young queen. */
export type Swarmer = Drone | Princess;

/**
 * A honeypot ant of the honey chamber. See `HONEY` in `content/enemies.ts` and `honey.ts`. It flies the path of its
 * pass, and in the field it lays clutches of honey.
 */
export type Honeypot = PathFlier & {
  kind: "honeypot";
  /** The ticks until it starts its next clutch. They count down only while it is in the field. */
  layTicks: number;
  /** The drops of its clutch that are still to come, and the ticks until the next one. */
  laying: number;
  dropTicks: number;
};

/**
 * A living raft of fire ants in the flood. See `FLOOD` in `content/flood.ts` and `flood.ts`. It drifts down and sways
 * around `homeX`.
 */
export type Raft = EnemyBase & {
  kind: "raft";
  state: "drifting";
  homeX: number;
  /** The ticks until its ants spit. */
  spitTicks: number;
};

/**
 * A puffball that the wind blows through the field. See `PUFFBALLS` in `content/puffballs.ts` and `puffballs.ts`. A shot
 * one bursts into two of the next smaller size.
 */
export type Puffball = EnemyBase & {
  kind: "puffball";
  state: "flying";
  size: PuffSize;
  speedX: number;
  speedY: number;
  /** How far it rolled, in radians, around the axis to the side and around the axis up. Only the picture uses them. */
  rollX: number;
  rollY: number;
};

/**
 * A golden ground beetle that steals the eggs of the ladybugs. See `EGG_THIEVES` in `content/egg-thieves.ts` and
 * `egg-thieves.ts`. `aimX` and `aimY` are the direction of its head.
 */
export type Thief = EnemyBase & {
  kind: "thief";
  /**
   * - "running": it runs to its egg. - "grabbing": it stands at the egg and takes it. - "carrying": it carries the egg
   * up and out of the field. - "hunting": there is no egg to take, it runs after Seven. - "leaving": it runs away.
   */
  state: "running" | "grabbing" | "carrying" | "hunting" | "leaving";
  aimX: number;
  aimY: number;
  /** The id of the egg that it wants or carries. */
  egg: number | null;
  /** The ticks until it can squirt its acid. */
  spitTicks: number;
};

/** A ladybug egg in the level of the egg thieves: it is no enemy. */
export type Egg = {
  id: number;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "home": on its leaf. - "stolen": in the jaws of a thief. - "lying": on the ground, where a thief lost it.
   * - "carried": Seven has it. - "returning": it flies to its place on the leaf. - "lost": a thief took it out of the
   * field. - "open": at the end, it opened and gave its pollen.
   */
  state: "home" | "stolen" | "lying" | "carried" | "returning" | "lost" | "open";
};

/**
 * A ball of earth and leaves that beetles roll to Seven. No weapon breaks it: each hit pushes it. See `ROLLERS` in
 * `content/rollers.ts` and `rollers.ts`. `aimX` and `aimY` are the direction in which its beetles push it.
 */
export type RollBall = EnemyBase & {
  kind: "rollball";
  state: "rolling";
  size: RollSize;
  speedX: number;
  speedY: number;
  aimX: number;
  aimY: number;
  /** The place at the bottom to which it rolls, or null: to Seven. */
  to: number | null;
  /** Its beetles roll it with this speed. */
  cruise: number;
  /** True after Seven pushed it, or a ball that he pushed knocked into it: it runs over beetles. */
  struck: boolean;
  /** In its run from the top edge, it is hard to push until it is under this height. Then null. */
  rushTo: number | null;
  /** The ticks in which its beetles still have a weak grip, after a hit. */
  shakenTicks: number;
  /** The ticks in which it does Seven no harm, after it touched him. */
  touchTicks: number;
  /** How far it rolled, as a turn in space: the picture shows it. */
  turn: Turn;
};

/** A beetle that rolls a ball backwards with its long hind legs. `aimX` and `aimY` are the direction of its head. */
export type Roller = EnemyBase & {
  kind: "roller";
  /**
   * - "pushing": it stands behind its ball and pushes it, or it runs to it. - "startled": it lost its ball. - "running":
   * it runs down to Seven without a ball.
   */
  state: "pushing" | "startled" | "running";
  /** The id of its ball. */
  ball: number | null;
  /** Its place behind the ball: alone in the middle (0), or with another beetle at the left or the right. */
  seat: -1 | 0 | 1;
  aimX: number;
  aimY: number;
  /** True after it took another ball: it does this only one time. */
  fetched: boolean;
};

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

/** A house fly: it dashes, lands, rubs its front legs and jumps aside from a stone. */
export type Housefly = EnemyBase & {
  kind: "housefly";
  /**
   * - "waiting": out of the field, before its start.
   * - "flying": it dashes to its next place. - "hanging": it hangs in the air between two dashes.
   * - "landing": it comes down on the ground. - "rubbing": it sits and rubs its front legs.
   * - "jumping": it jumps aside from a stone. - "winded": it hangs without breath and cannot jump.
   * - "warning": it turns to Seven and buzzes. - "charging": it dashes through the place of Seven.
   * - "leaving": after its dash, it flies low to the side, away from Seven. Then it flies up and lands.
   */
  state:
    | "waiting"
    | "flying"
    | "hanging"
    | "landing"
    | "rubbing"
    | "jumping"
    | "winded"
    | "warning"
    | "charging"
    | "leaving";
  /** The place to which it dashes, jumps or charges. */
  goalX: number;
  goalY: number;
  /** The dashes until it lands. */
  dashes: number;
  /** The ticks that this state lasts (hanging, rubbing). */
  lastTicks: number;
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
};

/** A fruit fly: one of the many flies of a cloud (`FlySwarm`). */
export type Fruitfly = EnemyBase & {
  kind: "fruitfly";
  /** "waiting": out of the field. "swarming": in the cloud. */
  state: "waiting" | "swarming";
  /** The number of its cloud. */
  swarm: number;
  /** Its place in the order of the cloud, from 0 (first) to 1 (last). It glides when a fly dies: the shape closes. */
  part: number;
  /** Two numbers from 0 to 1 that never change: its place in the whirl, and its own trembling. */
  phase: number;
  depth: number;
  speedX: number;
  speedY: number;
  /** Its place in the shape in the last tick: the fly follows the motion of the shape. */
  goalX: number;
  goalY: number;
  /** True if it carries pollen. */
  loaded: boolean;
  aimX: number;
  aimY: number;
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

/** A meal moth: one of the moths of a flock (`MothFlock`). See `MEAL_MOTH` in `content/lightfolk.ts`. */
export type Mealmoth = EnemyBase & {
  kind: "mealmoth";
  /**
   * - "waiting": out of the field, before its start. - "circling": around the light of its flock, or on its way to it.
   * - "lured": a flare draws it into its light; dazzled, it does not hurt. - "lining": its flock winds up tight (the
   *   warning). - "diving": on the winding line through the place of Seven.
   */
  state: "waiting" | "circling" | "lured" | "lining" | "diving";
  /** The number of its flock, and its place in the order of the flock: the first one leads the line. */
  flock: number;
  place: number;
  /** Two numbers from 0 to 1 that never change: its own flutter, and its own ring around the light. */
  phase: number;
  depth: number;
  /** Its place without its flutter, its speed there, and the size of its flutter now. */
  baseX: number;
  baseY: number;
  speedX: number;
  speedY: number;
  flit: number;
  /** The light that draws it: the id of a lamp, or -1 and less for the leader of a flock (`lightOf()`). Null: none. */
  lure: number | null;
  /** The ticks in which it is dizzy after a flare, and in which no flare draws it. */
  dizzyTicks: number;
  fullTicks: number;
  /** True for the leader in a place without lamps: it has the moon in its eyes. */
  moon: boolean;
  /** The start and the direction of its line. */
  lineX: number;
  lineY: number;
  wayX: number;
  wayY: number;
  aimX: number;
  aimY: number;
};

/** A flock of meal moths: the light that it circles now, and its attack. */
export type MothFlock = {
  number: number;
  /** The id of its lamp. Null in a place without lamps: there, its leader is the light. */
  lamp: number | null;
  /** The place of its light. */
  x: number;
  y: number;
  /** The moths circle to the left (1) or to the right (-1). */
  spin: Side;
  phase: "roaming" | "gathering" | "diving";
  ticks: number;
  /** The moon in the eyes of its leader: the ticks of its flare and of its rest. */
  flareTicks: number;
  restTicks: number;
};

/** A puff of dust of the meal moths. `age` in ticks. */
export type MothDust = { id: number; x: number; y: number; age: number };

/** A silverfish: one of the fish of a shoal (`Shoal`). See `SILVERFISH` in `content/lightfolk.ts`. */
export type Silverfish = EnemyBase & {
  kind: "silverfish";
  /** "waiting": out of the field, before its start. "swimming": on the way of its shoal. */
  state: "waiting" | "swimming";
  shoal: number;
  /** Its way behind the head of its shoal, and its place on the way of the shoal (as `crawled`). */
  behind: number;
  at: number;
  /** A number from 0 to 1 that never changes: its own wriggle. */
  phase: number;
  /** True after it lost its silver scales: it is dull, and its shoal is slower. */
  dull: boolean;
  aimX: number;
  aimY: number;
};

/** A column (x) or a row (y, on the ground) of the net of joints, with the direction of a rush on it. */
export type JointLane = { axis: "x" | "y"; at: number; sign: Side };

/**
 * A shoal of silverfish. Its head runs on the net of joints and draws its way (`trail`); each fish is on this way, `behind`
 * the head. All places of a shoal are on the ground: the net goes down with it (`attacks.silverfish.drift`).
 */
export type Shoal = {
  number: number;
  /**
   * - "hidden": out of the field. - "roaming": through the upper rows. - "warning": it stops, and its lane glitters.
   * - "rushing": straight on its lane. - "fleeing": away from a light.
   */
  state: "hidden" | "roaming" | "warning" | "rushing" | "fleeing";
  ticks: number;
  /** The length of this state in ticks: out of the field, the warning, and the least time of its roaming. */
  lastTicks: number;
  /** The way of the head, from its oldest point to its newest, and the points that are next. */
  trail: TrailPoint[];
  ahead: Point[];
  crawled: number;
  /** The next crossing in front of its head (column, row), and the direction of the head. */
  column: number;
  row: number;
  dirX: number;
  dirY: number;
  /** The lane of its rush. */
  lane: JointLane | null;
  /** The number of its rushes so far. */
  rushes: number;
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

/**
 * A woodlouse: it marches in a line, and a hit rolls it up into a ball of billiards. See `WOODLOUSE` in
 * `content/crawlers.ts`.
 */
export type Woodlouse = EnemyBase & {
  kind: "woodlouse";
  /**
   * - "waiting": out of the field, before its start, or after it rolled out at the bottom. - "walking": it marches in its
   *   line. - "winding": it is a ball that shakes and winds up (the warning). - "rolling": a ball that rolls.
   * - "resting": a ball that stands still. - "opening": it unrolls.
   */
  state: "waiting" | "walking" | "winding" | "rolling" | "resting" | "opening";
  /** Its line, and its place in the line: lower numbers walk before it. */
  line: number;
  place: number;
  /** The next point of the march of its line (`laneOf()`). Only the first one of a line looks at it. */
  leg: number;
  /** The speed of the ball. */
  speedX: number;
  speedY: number;
  /** The turn of the ball in space. */
  turn: Turn;
  /** A ball at rest unrolls after this number of ticks. */
  restTicks: number;
  /** It rolls because of Seven: only then a clash hurts, and counts in the chain. */
  struck: boolean;
  /** It rolls at Seven in its attack: nothing slows it down. */
  bowling: boolean;
  /** The other enemies that this ball hit, with the ticks until it can hit them again. */
  hitList: { id: number; ticks: number }[];
  /** The ticks since a weapon or a clash hit it: the view flashes it, and two hits at once make one sound. */
  clinkTicks: number;
  /** A pale one, the cue ball of the way in "break". */
  pale: boolean;
  aimX: number;
  aimY: number;
};

/** A cockroach: it flees the light, and its body runs on without its head. See `COCKROACH` in `content/crawlers.ts`. */
export type Cockroach = EnemyBase & {
  kind: "cockroach";
  /**
   * - "waiting": under the floor, before its start, or after it ran out of the field. - "squeezing": it comes out of its
   *   joint. - "stopping": it stands, and its antennas feel around. - "dashing": a short run. - "panicking": it runs out of
   *   the light. - "shivering": the warning. - "rushing": it runs over the place of Seven. - "headless": the body runs on.
   *
   * Only with a `duty`: - "peeking": its antennas feel out of the pipe or around the corner (the warning). - "marching": it
   *   runs straight on in its file. - "fetching": the servant runs to the ball. - "pulling": he pulls it. - "leaving": it runs
   *   out of the field.
   */
  state:
    | "waiting"
    | "squeezing"
    | "stopping"
    | "dashing"
    | "panicking"
    | "shivering"
    | "rushing"
    | "headless"
    | "peeking"
    | "marching"
    | "fetching"
    | "pulling"
    | "leaving";
  /**
   * Its duty at the court of the Cockroach King (`roachking-court.ts`), or null for a free one: "file" marches in a file through
   * the field, "servant" switches the light off. It drops nothing.
   */
  duty: "file" | "servant" | null;
  /** The end of its run. */
  goalX: number;
  goalY: number;
  /** The ticks that this state lasts (a stop, the run without the head). */
  lastTicks: number;
  /** It comes in out of a side, not through a joint of the floor. */
  fromSide: boolean;
  /** A number from 0 to 1 that never changes: its own curves and its own trembling. */
  phase: number;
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

/** A cellar spider: it hangs in its loose web and whirls when a stone hits it. See `CELLAR_SPIDER` in `content/longlegs.ts`. */
export type CellarSpider = EnemyBase & {
  kind: "cellarspider";
  /**
   * - "waiting": over the vault, before its start. - "lowering": it comes down on its thread. - "hanging": in its web.
   * - "striding": on its long legs to its next place, or to its post for the rope. - "whirling": its body whirls: stones fly
   * off. - "dizzy": it hangs still, and a hit counts more. - "winding": it whirls a loop of silk over its head (the warning).
   * - "roping": it holds one end of the rope.
   */
  state:
    "waiting" | "lowering" | "hanging" | "striding" | "whirling" | "dizzy" | "winding" | "roping";
  fromX: number;
  fromY: number;
  goalX: number;
  goalY: number;
  /** The middle of its web. */
  webX: number;
  webY: number;
  /** The ticks that this state lasts (hanging). */
  lastTicks: number;
  /** A weapon touched it in this tick: its next hit makes it whirl. A burst or a fire does not. */
  touched: boolean;
  /** It whirls to the left (1) or to the right (-1). */
  spin: Side;
  aimX: number;
  aimY: number;
};

/** A loop of silk of a cellar spider: it flies to its place, lies there open, and closes. */
export type SilkLoop = {
  /** The spider that holds its thread. */
  owner: number;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  /** How far its flight bends to the side. */
  bend: number;
  /** The ticks since it left the spider. */
  ticks: number;
  /** Its spider lost the thread: the loop falls apart since this number of ticks. Null: it holds. */
  slackTicks: number | null;
};

/** The skipping rope of two cellar spiders. */
export type SilkRope = {
  left: number;
  right: number;
  /** "walking": both go to their posts. "stretching": the thread flies over and trembles. "swinging". "falling": it tore. */
  phase: "walking" | "stretching" | "swinging" | "falling";
  ticks: number;
  /** The turn of the rope in radians: 0 is on the floor, half a turn is high over Seven. */
  turn: number;
  /** The height of both ends in the field. */
  y: number;
};

/** A segment of a millipede, or its head. See `MILLIPEDE` in `content/longlegs.ts`. */
export type Millipede = EnemyBase & {
  kind: "millipede";
  /**
   * - "waiting": out of the field. - "crawling". - "curled": in the spiral. - "bursting": its head is dead, and it breaks
   * after `lastTicks`.
   */
  state: "waiting" | "crawling" | "curled" | "bursting";
  /** The number of its animal, from 0. */
  body: number;
  head: boolean;
  /** Its way behind the head. */
  behind: number;
  lastTicks: number;
  /** Only while it is curled: the middle of its spiral. The stones that fly at it pass over the outer turns. */
  middleX: number;
  aimX: number;
  aimY: number;
};

/** A whole millipede: the way of its head, and its spiral. The segments read their places from it. */
export type MillipedeBody = {
  id: number;
  /** The way of the head, as the trail of a chain (`Chain`). */
  trail: TrailPoint[];
  crawled: number;
  heading: number;
  /** The row of its way, the direction to the next row, and the side to which it crawls. */
  row: number;
  down: Side;
  side: Side;
  /** "crawling", or a step of the spiral: it rolls up, it swells and sprays, and it unrolls. */
  mode: "crawling" | "rolling" | "spraying" | "unrolling";
  modeTicks: number;
  /** The ticks since its last spiral. */
  calmTicks: number;
  /** The segments and the part of the life of its head that it lost since then. */
  lostSegments: number;
  lostHead: number;
  /** The length of its body that is in the spiral, from the head on. */
  wound: number;
  /** The middle of the spiral lies on this side of its way: to the left (1) or to the right (-1). */
  curl: Side;
  /** The turn of the spiral while it sprays, in radians. */
  turn: number;
};

/** A cloud of fruit flies: it moves as one living thing. Its shape tells its attack. */
export type FlySwarm = {
  number: number;
  shape: SwarmShape;
  /** "resting": no attack. "gathering": the flies make the shape. "warning": it blinks. "striking": the attack. */
  phase: "resting" | "gathering" | "warning" | "striking";
  ticks: number;
  /** The ticks of this rest. */
  restTicks: number;
  /** The middle of the shape: the cloud, the tip of the arrow, the middle of the ring, the middle of the wall. */
  x: number;
  y: number;
  /** The side of the attack: the arrow flies to this side, the gap of the ring and the open end of the wave are there. */
  side: Side;
  /** The way of the cloud while it rests, in seconds. */
  clock: number;
  /** The last attack: the next one is another one. */
  last: SwarmAttack | null;
  /** The flies of the cloud now, and at its start. */
  flies: number;
  startCount: number;
  frightened: boolean;
};

/** A greenbottle: a bomber in a line of bombers. */
export type Greenbottle = EnemyBase & {
  kind: "greenbottle";
  /**
   * - "waiting": out of the field, before its start. - "entering": it dives in from the top and turns to the side.
   * - "turning": a short time over the edge, before its next run. - "running": it crosses the field.
   * - "opening": it crosses the field with an open bomb bay: the next cluster falls soon.
   */
  state: "waiting" | "entering" | "turning" | "running" | "opening";
  /** Its place in the line, from 0. */
  slot: number;
  /** The side to which it flies: to the right (1) or to the left (-1). */
  side: Side;
  /** The number of its run, from 0. */
  run: number;
  /** The height of its run. */
  height: number;
  /** The ticks that it waits longer before its first run: the flies of a line start one after the other. */
  lineTicks: number;
  /** The places of its next clusters in this run, the next one first. */
  targets: number[];
  aimX: number;
  aimY: number;
};
/**
 * A thing on the table in the bottle run: a bottle, a jar, a glass or a wind light. See `BOTTLES` in `content/bottles.ts`
 * and `bottles.ts`.
 */
export type Bottle = EnemyBase & {
  kind: "bottle";
  /**
   * - "standing": it stands on the table. - "rolling": it lies on its side and rolls across. - "knocked": Seven flew into
   * it, it falls over and does no harm. - "flying": its cork popped, it flies up the field and breaks all in its lane.
   */
  state: "standing" | "rolling" | "knocked" | "flying";
  thing: BottleThing;
  /** It goes this far to the side on each unit of the way. */
  slant: number;
  /** The direction of its neck when it lies, falls or flies. */
  aimX: number;
  aimY: number;
  /** The damage that shook a bottle of sparkling wine. At `BOTTLES.fizz`, its cork pops. */
  fizz: number;
  /** True for the bottles at the finish: their corks pop by themselves. */
  party: boolean;
  /** True after its cork popped. */
  popped: boolean;
  /** Its own speed while it slides ("knocked") or flies. */
  speedX: number;
  speedY: number;
};

/** A wasp that chases Seven in the bottle run. `aimX` and `aimY` are the direction of its head. */
export type Chaser = EnemyBase & {
  kind: "chaser";
  /**
   * - "coming": under the bottom edge, only its mark shows. - "hunting": it follows Seven. - "buzzing": it holds its line
   * (the warning). - "dashing": it shoots up the field. - "leaving": the run ends, it turns back.
   */
  state: "coming" | "hunting" | "buzzing" | "dashing" | "leaving";
  /** Its place in the troop. */
  seat: number;
  aimX: number;
  aimY: number;
};

/** An egg cluster of a greenbottle: it falls. */
export type Eggcluster = EnemyBase & {
  kind: "eggcluster";
  state: "falling";
  fallSpeed: number;
};

/** The burst of an egg cluster that Seven shot: it hurts the enemies near it, after `ticks`. */
export type EggBurst = { x: number; y: number; ticks: number };
/**
 * A lazy fly of the picnic: it sits on the food, and the fly swatter hits it. See `SWATTER` in `content/swatter.ts` and
 * `swatter.ts`. `aimX` and `aimY` are the direction of its head.
 */
export type LazyFly = EnemyBase & {
  kind: "lazyfly";
  /** - "flying": to its place on a food. - "sitting": it sits there. - "leaving": it flies away at the end. */
  state: "flying" | "sitting" | "leaving";
  aimX: number;
  aimY: number;
  /** The number of its food, and its place there. */
  food: number;
  seatX: number;
  seatY: number;
  /** It sits for this number of ticks. */
  sitTicks: number;
};

/** A stroke of the fly swatter or the newspaper over the field. It is no enemy. */
export type SwatNow = {
  /** Its number in the list of the level. */
  index: number;
  swat: Swat;
  /** The place of the flies that it wants, if it does not want Seven. */
  aim: Point;
  /** The middle of the head. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "follow": only its shadow moves over the cloth. - "lock": the shadow stands still and gets dark: the mark.
   * - "down": it hit, and it lies on the cloth. - "lift": it goes up again. - "sweep": it goes through the field.
   */
  phase: "follow" | "lock" | "down" | "lift" | "sweep";
  /** The ticks since the phase began. */
  ticks: number;
  /** The flies that it squashed. */
  hits: number;
};

/**
 * A hot kernel of corn that flies out of the pan to a muffin. See `POPCORN` in `content/popcorn.ts` and `popcorn.ts`. Its
 * way is a curve with one bend.
 */
export type Kernel = EnemyBase & {
  kind: "kernel";
  state: "flying";
  size: KernelSize;
  from: Point;
  bend: Point;
  goal: Point;
  /** The number of the muffin to which it falls. Null: to Seven, or to the cloth. */
  muffin: number | null;
  /** The part of its flight that is over, from 0 to 1, and the length of the flight. */
  way: number;
  flyTicks: number;
  /** The chain of the burst that popped it. Null: a weapon popped it, and it starts a new chain. */
  chain: PopChain | null;
};

/** A chain of kernels that pop each other: the number of its kernels so far. */
export type PopChain = { id: number; length: number };

/** The burst of a popped kernel: it grows and pops the kernels in its reach. */
export type PopBurst = {
  x: number;
  y: number;
  size: KernelSize;
  chain: PopChain;
  /** The number of its kernel in the chain, from 1. */
  number: number;
  ticks: number;
  /** The ids of the kernels that it reached already. */
  hit: number[];
};

/** A muffin: fresh, burnt by a kernel, or saved: at the end, it gave its pollen. */
export type Muffin = "fresh" | "burnt" | "saved";

/** A lump out of the coal chute. It rolls over the floor and breaks. See `COAL` in `content/coal.ts` and `coal.ts`. */
export type Lump = EnemyBase & {
  kind: "lump";
  state: "rolling";
  stuff: CoalStuff;
  size: LumpSize;
  speedX: number;
  speedY: number;
  /** The print of a creature in it, or null. */
  fossil: FossilName | null;
  /** A new piece, or a lump in its chute: no stone reaches it, and it does not hurt, until these ticks are over. */
  freshTicks: number;
  /** Only a briquette: the ticks until it bursts by itself. */
  fuseTicks: number;
  /** The way of the last stone that hit it (a unit vector), and how far beside its middle, from -1 to 1 (1: at its left). */
  struck: { x: number; y: number; side: number } | null;
  /** Only the block: how many times it lost lumps at its sides. */
  shed: number;
  /** True for the last lump of its load: it glows and pays. */
  last: boolean;
  /** It breaks to dust: something stronger than a stone hit it. */
  crushed: boolean;
};

/** The burst of a briquette. `wild`: it burst by itself. */
export type CoalBurst = Point & { ticks: number; wild: boolean };

/** The slab of a fossil that is free. It sinks in a bubble until Seven catches it. */
export type FossilSlab = Point & {
  id: number;
  fossil: FossilName;
  prevX: number;
  prevY: number;
  ticks: number;
};

/** A creature of the coal that Seven woke at this place. `side`: the side from which it comes. */
export type FossilWake = Point & { id: number; fossil: FossilName; ticks: number; side: 1 | -1 };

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

/** A house cricket in the level of the mousetraps: it steals the cheese. See `crickets.ts`. */
export type Cricket = EnemyBase & {
  kind: "cricket";
  /** - "hopping" and "resting": in turns. - "nibbling": it eats the cheese of a trap, which snaps soon. */
  state: "hopping" | "resting" | "nibbling";
  /** It marches straight on for these ticks. */
  march: number;
  /** Its hop, and the direction of its way (in radians). */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  aim: number;
  /** A hungry one wants a trap. It has the id of this trap, or null: then it hops at Seven. */
  hungry: boolean;
  trap: number | null;
};

/** A death's-head hawkmoth in the level of the candles: it fans the flames out. See `candles.ts`. */
export type Hawkmoth = EnemyBase & {
  kind: "hawkmoth";
  state: "flying" | "fanning";
  /** The number of the candle that it wants, or null. */
  candle: number | null;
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

export type Enemy =
  | Ant
  | Carpenter
  | FireAnt
  | Leafcutter
  | WoodAnt
  | ArmyAnt
  | Kamikaze
  | Hoverfly
  | Trapjaw
  | Mosquito
  | Anopheles
  | Firefly
  | Glowworm
  | Caterpillar
  | Peacock
  | Processionary
  | Earwig
  | Beetle
  | Chafer
  | Guard
  | Bombardier
  | Mortar
  | Stinkbug
  | Nest
  | Wasp
  | Hornet
  | HarlequinLead
  | Harlequin
  | CuckooWasp
  | Housefly
  | Fruitfly
  | Greenbottle
  | Eggcluster
  | Divingbeetle
  | Waterscorpion
  | Whirligig
  | Strider
  | Damselfly
  | Mayfly
  | Woodlouse
  | Cockroach
  | CellarSpider
  | Millipede
  | Mealmoth
  | Silverfish
  | Weaver
  | Argiope
  | Mother
  | Eggsac
  | Spiderling
  | BigCaterpillar
  | AntQueen
  | Soldier
  | Bearer
  | Aphid
  | Raindrop
  | Clod
  | Drone
  | Princess
  | Honeypot
  | Raft
  | Puffball
  | Thief
  | Roller
  | RollBall
  | Bottle
  | Chaser
  | LazyFly
  | Kernel
  | Lump
  | Pearl
  | PondTile
  | DanceMidge
  | Midge
  | WaterNut
  | Cattail
  | Cleg
  | Cricket
  | Hawkmoth
  | SeedCracker
  | BigSeed
  | GiantCutter
  | LeafBlade
  | BulletAnt
  | StagBeetle
  | StagBranch
  | IronWoodlouse
  | IronPart
  | Centipede
  | CentipedeSegment
  | Harvestman
  | HarvestmanFoot
  | Flylord
  | RoachKing
  | RoachKingHead
  | Dragonfly
  | Courtier
  | Pupa
  | Caddis
  | CaddisPart
  | CaddisThing
  | CaddisNet
  | Deathwatch
  | DeathwatchPart
  | WaspQueen
  | PaperWall
  | WaspGuard
  | GiantMosquito
  | MosquitoDouble
  | EggRaft
  | Wriggler
  | Hatchling;

/**
 * The next attack of each kind of enemy that attacks in turns. Each one counts down `ticks` to the next attack. The file
 * of the kind makes the first value (see `firstAttacks()` in `enemy-kinds.ts`) and starts the attacks.
 */
export type Attacks = {
  /** After `ticks`, the squad `squad` attacks (or the next squad that can). */
  mosquito: { ticks: number; squad: number };
  /** The same for the squads of malaria mosquitoes. */
  anopheles: { ticks: number; squad: number };
  /** After `ticks`, an earwig at the edge `side` attacks (or one at the other edge). */
  earwig: { ticks: number; side: Side };
  /** After `ticks`, the beetle at `slot` attacks (or the next one that can). */
  beetle: RowAttack;
  /** After `ticks`, the bombardier at `slot` shoots (or the next one that can). */
  bombardier: RowAttack;
  /** The same for the mortar beetles. */
  mortar: RowAttack;
  /** After `ticks`, the next female of the fireflies calls (the one at `slot`, or the next one that can). */
  glowworm: RowAttack;
  /** After `ticks`, the next rose chafer over Seven drops. */
  chafer: Countdown;
  /** After `ticks`, the next guard ant curls up into a ball. */
  guard: Countdown;
  /** After `ticks`, the next wood ant aims and sprays its fan. */
  woodant: Countdown;
  /** After `ticks`, the next kamikaze ant swells and dives. */
  kamikaze: Countdown;
  /** After `ticks`, the next hover fly darts over Seven. */
  hoverfly: Countdown;
  /** After `ticks`, the next trap-jaw ant opens its jaws and jumps. */
  trapjaw: Countdown;
  /** After `ticks`, a stink bug lobs the next stink bomb. */
  stinkbug: Countdown;
  /** After `ticks`, the wasp that rested longest in the swarm buzzes. */
  wasp: Countdown;
  /** After `ticks`, the hornet that patrolled longest buzzes. */
  hornet: Countdown;
  /** After `ticks`, the leader of a squad sends the next pair, or the next one of a squad without a leader attacks. */
  harlequin: Countdown;
  /** After `ticks`, the next cuckoo wasp aims and shoots its fan. */
  cuckoowasp: Countdown;
  /** After `ticks`, the next house fly dashes at Seven. */
  housefly: Countdown;
  /** The clouds of fruit flies. */
  fruitfly: { swarms: FlySwarm[] };
  /** The carpet of the line of greenbottles: the columns of the run `run` start from this x. */
  greenbottle: { run: number; anchorX: number };
  /** After `ticks`, the next diving beetle comes up under Seven. `hiddenTicks`: since the last one was in reach. */
  divingbeetle: { ticks: number; hiddenTicks: number };
  /**
   * The water scorpions: no one strikes for `ticks`, the next dead leaf drifts in after `leafTicks`, the leaves on the
   * water, and the number of the leaves so far.
   */
  waterscorpion: { ticks: number; leafTicks: number; leaves: DriftLeaf[]; count: number };
  /** The whirls, the ticks until the next one throws, and the number of the throws so far. */
  whirligig: { ticks: number; throws: number; whirls: Whirl[] };
  /** The ticks until the next concert of the water striders, the number of the concerts, the rings and the spouts now. */
  strider: {
    ticks: number;
    concerts: number;
    rings: StriderRing[];
    spouts: Spout[];
    /** The place of Seven in the last tick, and his way in a tick. */
    seven: { x: number; y: number; paceX: number; paceY: number };
  };
  /** After `ticks`, the next two damselflies fly into a wheel. */
  damselfly: Countdown;
  /**
   * The mayflies: after `ticks`, the next ones fall, or the ball of light sends its next ring. The skins that sink. `ball`: the
   * middle of the ball of light, once the last ones gather.
   */
  mayfly: { ticks: number; skins: MayflySkin[]; ball: Point | null; turned: number };
  /**
   * The woodlice: after `ticks`, the next ones roll at Seven. The clashes of the chain that runs now, the ticks until it
   * ends, and the number of the chains so far.
   */
  woodlouse: { ticks: number; chain: number; chainTicks: number; chains: number };
  /** After `ticks`, the next cockroaches rush at Seven. */
  cockroach: Countdown;
  /**
   * The cellar spiders: the ticks until the next lasso and until the next rope, the number of the throws, the loops of silk
   * and the rope now, and the place of Seven in the last tick with his way in a tick.
   */
  cellarspider: {
    ticks: number;
    ropeTicks: number;
    throws: number;
    loops: SilkLoop[];
    rope: SilkRope | null;
    seven: { x: number; y: number; paceX: number; paceY: number };
  };
  /** The whole millipedes: each one moves its segments. */
  millipede: { bodies: MillipedeBody[] };
  /** After `ticks`, the next flock of meal moths attacks. The flocks, the dust behind their lines, and its next id. */
  mealmoth: { ticks: number; flocks: MothFlock[]; dust: MothDust[]; nextDust: number };
  /** After `ticks`, the next shoal of silverfish rushes. `drift`: how far the ground went down. */
  silverfish: { ticks: number; drift: number; shoals: Shoal[] };
  /** After `ticks`, the next weaver can bite. */
  weaver: Countdown;
  /** After `ticks`, the next wasp spider can bite. */
  argiope: Countdown;
  /** After `ticks`, the next lightning of a shower of rain flashes. */
  raindrop: Countdown;
  /**
   * The nuptial flight: the number of the next swarm in its list, the ticks that the hint of a perfect swarm still
   * shows, and the place of a perfect swarm whose bonus comes in the next tick (or `null`).
   */
  drone: { next: number; perfectTicks: number; perfect: Point | null };
  /** The honey chamber: the number of the next pass of honeypot ants in its list. */
  honeypot: { next: number };
  /** The flood: the number of the next raft in its list. */
  raft: { next: number };
  /** The puffballs: the number of the next big one in its list, and those that burst: their pieces fly out next. */
  puffball: { next: number; bursts: Puffball[] };
  /** The egg thieves: the number of the next thief in its list, the eggs, and the ticks until the next saved egg opens. */
  thief: { next: number; openTicks: number; eggs: Egg[] };
  /**
   * The ball rollers: the number of the next ball in its list, whether the finale came, the number of the beetles that
   * still come, the beetles that balls ran over one after the other and the ticks until this chain ends, and the ticks in
   * which the words of a strike still show.
   */
  roller: {
    next: number;
    pinsCame: boolean;
    toCome: number;
    chain: number;
    chainTicks: number;
    strikeTicks: number;
  };
  /**
   * The bottle run: its course (null until its first tick), the numbers of the next thing, the next grains and the next
   * troop in it, the way that the run went and its speed now, the ticks since it stands at the finish, and the ticks until
   * the next wasp buzzes.
   */
  bottle: {
    course: Course | null;
    nextThing: number;
    nextGrain: number;
    nextTroop: number;
    travelled: number;
    speed: number;
    /** True after the one sure drop on the way came. */
    helped: boolean;
    stoodTicks: number;
    dashTicks: number;
  };
  /**
   * The fly swatter: the numbers of the next group of flies and of the next stroke in their lists, the strokes over the
   * field, the flies that still come, and the ticks since the last stroke broke the swatter (null before).
   */
  lazyfly: {
    nextFlies: number;
    nextSwat: number;
    swats: SwatNow[];
    /** A stroke hit Seven: the next one leaves him alone and goes to the flies. */
    spare: boolean;
    toCome: number;
    brokenTicks: number | null;
  };
  /**
   * The popcorn: the number of the next kernel in its list, the bursts now, the number of the chains so far, the ticks in
   * which the words of a big chain still show, the ticks since the last kernel is gone, and the muffins from the left.
   */
  kernel: {
    next: number;
    bursts: PopBurst[];
    chains: number;
    wordTicks: number;
    endTicks: number;
    muffins: Muffin[];
  };
  /**
   * The coal chute: the number of the load now and its ticks, the number of its next lump, the ticks of the rest after it
   * (null while it runs), the lumps that rolled past Seven, the lumps that broke in the last tick, the bursts, the free
   * slabs, the creatures that are awake, the pollen of the bursts so far, the ticks in which the words "clean floor" show,
   * and the ticks since the last lump is gone.
   */
  lump: {
    load: number;
    loadTicks: number;
    next: number;
    restTicks: number | null;
    escaped: number;
    broken: Lump[];
    bursts: CoalBurst[];
    slabs: FossilSlab[];
    wakes: FossilWake[];
    bombed: number;
    cleanTicks: number;
    endTicks: number;
  };
  /** The water pearl: the picture now, and what the gifts do. */
  pearl: {
    /** The number of the picture in the list of the group. -1 before the first tick. */
    picture: number;
    /**
     * - "coming": the current brings the plants. - "playing". - "cleared": no plant is left. - "leaving": the time is over,
     * the current takes the rest away. - "ending": after the last picture.
     */
    phase: "coming" | "playing" | "cleared" | "leaving" | "ending";
    phaseTicks: number;
    /** The number of the next group of midges of this picture. */
    nextMidges: number;
    /** The plants that the pearls broke since the last touch of Seven. */
    row: number;
    gifts: PearlGift[];
    trayTicks: number;
    steelTicks: number;
    net: boolean;
    /** True in the tick in which the last pearl burst: it costs Seven a spot. */
    burst: boolean;
    /** The pictures in which no plant was left. */
    cleared: number;
    /** The place of Seven one tick before: the pearl also bounces off him when he moves far in one tick. */
    sevenX: number;
    sevenY: number;
  };
  /**
   * The frog: the numbers of the next visit, swarm, caltrop and bait in their lists, the frogs, the swarms, the place of
   * Seven in the last tick with the length of his last move, and his softened speed.
   */
  midge: {
    nextVisit: number;
    nextSwarm: number;
    nextNut: number;
    nextBait: number;
    frogs: Frog[];
    swarms: MidgeCloud[];
    seven: { x: number; y: number; way: number } | null;
    speedX: number;
    speedY: number;
  };
  /**
   * The thunderstorm: the numbers of the next things in their lists, the lightnings now, and the ticks since the last one
   * of the finale hit (null before).
   */
  cattail: {
    nextPlants: number;
    nextStrike: number;
    nextClegs: number;
    nextGust: number;
    bolts: StormBolt[];
    finaleTicks: number | null;
  };
  /** The mousetraps on the floor, and the candles on their wheel. */
  cricket: TrapFloor;
  hawkmoth: Chandelier;
};

/** A burst of a caterpillar in this tick. */
export type Blast = { x: number; y: number };

/** The looks of a drop that is not a shot of an enemy. */
export type DropLook =
  | "water"
  | "honey"
  | "grain"
  | "leaf"
  | "sap"
  | "spine"
  | "shard"
  | "cream"
  | "jet"
  | "petal"
  | "needle"
  | "midge"
  | "gravel"
  | "splinter"
  | "wine"
  | "rust"
  | "cheese"
  | "nut";

/**
 * One drop that an enemy spat. It flies in a straight line: a drop of an ant falls straight down, a drop of a
 * bombardier beetle flies at Seven.
 */
export type Drop = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. A negative `speedY` falls. */
  speedX: number;
  speedY: number;
  radius: number;
  /**
   * Optional. The look of a drop that is not a shot: "water" for a small raindrop of a shower (`sim/rain.ts`), "honey"
   * for a drop of honey of a honeypot ant (`sim/honey.ts`), "grain" for a grain of the rain of the seed cracker
   * (`sim/seedcracker.ts`), "leaf" for a piece of leaf of the giant leafcutter (`sim/giantcutter.ts`), "sap"
   * for a drop of sap of the stag beetle (`sim/stagbeetle.ts`), "spine" for a spine of the legs of the giant centipede
   * (`sim/centipede.ts`), "shard" for a shining splinter of a cuckoo wasp (`sim/cuckoowasps.ts`). Without it, the view draws the pink shot of an enemy.
   * (`sim/centipede.ts`), "cream" for a drop of cream of the Lord of the Flies (`sim/flylord.ts`), "jet" for a drop of
   * pond water of the Emperor Dragonfly, "petal" for a petal of a water lily in its wind (`sim/dragonfly-hunt.ts`), and
   * "gravel" for a grain of gravel of the Master Builder (`sim/caddis.ts`), "rust" for a needle of rust of the Iron
   * Woodlouse (`sim/ironwoodlouse.ts`), "splinter" for a splinter of oak and "wine" for a drop of wine of the Deathwatch
   * (`sim/deathwatch.ts`). Without it, the view draws the pink shot of an enemy.
   */
  look?: DropLook;
  /** Optional. A bait that a mousetrap threw ("cheese" or "nut"; `mousetraps-view.ts` draws it). So often a jar throws it back. */
  bounces?: number;
};

/** The place and the motion of a piece of loot. */
type LootMotion = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. */
  speedX: number;
  speedY: number;
  radius: number;
};

/** A grain of pollen or a clump of grains. It falls, hops at the bottom edge, lies still and goes away. */
export type Pollen = LootMotion & {
  kind: "pollen";
  /** The number of grains, from 1 to 4. Each grain is one point of the score. */
  grains: number;
  /** The number of contacts with the bottom edge. */
  bounces: number;
  /** 0 while the clump moves. Then the ticks since it lies still. */
  restTicks: number;
  /** True for pollen that Seven earned already: it flies to him from any distance (`sendPollen()`). */
  homing?: boolean;
  /** True for pollen that lies on the ground and moves with it at `speedY` (the bottle run): it does not fall. */
  lies?: boolean;
};

/** A drop in its bubble (`content/drops.ts`). It sinks and sways around `homeX`. */
export type DropLoot = LootMotion & {
  kind: "drop";
  drop: DropKind;
  homeX: number;
  /** The ticks since the drop came. */
  age: number;
};

/** Something that a dead enemy dropped and that Seven collects: pollen or a drop. */
export type Loot = Pollen | DropLoot;

/**
 * What a dead boss still drops at this place, in `ticks` (`dropShower()`): its clumps of pollen when it bursts, and a
 * moment later its heart (`BOSS_HEARTS`).
 */
export type Shower = { x: number; y: number; clumps: number | BossHeart; ticks: number };

/** The full state of the game. `step()` changes it in place. */
/** A lamp of the cellar (`lamps.ts`). */
export type Lamp = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** Its height in the arena of a boss. */
  homeY: number;
  /** The ticks that are left of its flare, and of its rest after it. */
  flareTicks: number;
  restTicks: number;
  /**
   * The ball at the cord of a lamp with a switch (`SWITCHED`), or null. Only for such a lamp: how bright it is now, from 0 to
   * 1. The ball swings for `swingTicks` more.
   */
  ball: Point | null;
  shine: number;
  swingTicks: number;
  /** Optional. The light of a candle on the wheel (`candles.ts`): a part of the usual radius. No stone makes it flare. */
  glow?: number;
};

export type GameState = {
  /** The number of ticks since the start of the game. */
  tick: number;
  /** The place of the generator of random numbers. See `random.ts`. */
  seed: number;
  /**
   * A second generator of random numbers, only for the loot: what a dead enemy drops and how its pollen jumps. Thus a
   * change of the loot does not change the fights (the enemies and the bot use `seed`).
   */
  lootDice: { seed: number };
  wave: Wave;
  /** The lamps of the cellar, from the lowest to the highest one. Empty in all other places (`lamps.ts`). */
  lamps: Lamp[];
  player: Player;
  puffs: Puff[];
  seeds: Seed[];
  /** The seeds of the "Pusteblume" in the air. */
  fluffs: Fluff[];
  /** The beam of the "Brennglas". `null` while it does not burn. */
  beam: Beam | null;
  enemies: Enemy[];
  drops: Drop[];
  /** The crumbs of the crumbling roof that fall now, and the rubble on the floor. */
  falls: Fall[];
  loot: Loot[];
  /** The pollen of the dead bosses that did not burst yet. */
  showers: Shower[];
  /** The grains of pollen that Seven collected. */
  score: number;
  /**
   * The grains of pollen that the enemies dropped in this game. The end of a level of the campaign shows the part
   * that Seven collected.
   */
  dropped: number;
  /** The lesson of a level of the tutorial (`sim/lesson.ts`): its steps, before its waves. Null without a lesson. */
  lesson: LessonState | null;
  /** The number of dead enemies since the last drop, without the charges. */
  sinceDrop: number;
  /** The number of dead enemies since the last charge, while Seven lacked one. */
  sinceCharge: number;
  /** The enemies that the bursts of chestnut rockets killed in this game. The lesson asks for a hit. */
  rocketKills: number;
  /** The next attack of each kind of enemy that attacks in turns. */
  attacks: Attacks;
  stinkBombs: StinkBomb[];
  clouds: Cloud[];
  /** The webs of the orb weavers. */
  webs: Web[];
  /** The chains of processionary caterpillars. A chain comes when its head starts. */
  chains: Chain[];
  /** The falling leaves of the leafcutter ants. */
  leaves: FallingLeaf[];
  /** The hot bubbles of the mortar beetles in their flight. */
  shells: Shell[];
  /** The id of the next enemy that comes during the game: a wasp out of its nest. */
  nextId: number;
  /** The bursts of caterpillars in this tick. `step()` empties the list at the start of each tick. */
  blasts: Blast[];
  /** The bursts of the egg clusters that Seven shot in the air. */
  eggBursts: EggBurst[];
  /** The chestnut rockets, the silk bombs, the snowberries and the big pods in their flight. */
  specials: SpecialShot[];
  /** The ripe pods of the touch-me-not that hang in the field. */
  pods: Pod[];
  /** The bursts of the special shots in this tick. `step()` empties the list at the start of each tick. */
  specialBursts: SpecialBurst[];
  /** The wrapped enemies. */
  cocoons: Cocoon[];
  /** The burning enemies (chili stones). */
  burns: Burn[];
  /** The sticky enemies (resin stones). */
  sticky: Sticky[];
  /** The stones in each enemy, only with the refill drum. */
  stoneHits: StoneHits[];
  /** `null` while the game runs. */
  /** The round: the waves after this one, and the settings. */
  round: RoundState;
  over: "won" | "lost" | null;
};

/** A round of waves, one after the other. */
export type RoundState = {
  /** The waves that come after this one, in their order. */
  next: Wave[];
  /** The number of this wave from 1, and the number of all waves of the round. */
  number: number;
  count: number;
  /** The number of the enemies of this wave at its start. */
  startCount: number;
  /** A hit takes `1 / toughness` of its damage from an enemy: the enemies have `toughness` times their hit points. */
  toughness: number;
  /**
   * The same factor for some kinds of enemies, on top: the kinds that the player knows are tougher in a later chapter of
   * the campaign (`tougher` in `content/campaign.ts`). Empty in the free play.
   */
  tougher: Partial<Record<EnemyKindName, number>>;
  /** The chance of pollen is `pollen` times as high. */
  pollen: number;
  /**
   * The grains of pollen that a level of the campaign has in all: its enemies share them (`pollen-budget.ts`). Null in the
   * free play: pollen falls by chance.
   */
  budget: number | null;
  /** The chance of a drop is `drops` times as high. 0: no drops. */
  drops: number;
  /**
   * Enemies of these kinds do not hold the next wave: it comes when only they are left, and they stay in the field
   * (the user's wish for the caterpillars in the Toolbox). The last wave waits for all enemies.
   */
  staying: EnemyKindName[];
  /** The ticks of the pause before the next wave. 0 while a wave runs. */
  breakTicks: number;
  /** True in a new try of the same game after a death ("Play again"): a boss enters fast. */
  again: boolean;
  /** True in the campaign: the workshop sells spots, so a spot drop is very rare, but not with few spots (`DROPS.rareSpot`, `DROPS.fewSpots`). */
  rareSpots: boolean;
  /** The heart that the boss of a level of the campaign drops when it bursts (`BOSS_HEARTS`). Null without one. */
  heart: BossHeart | null;
  /** The tick at which this wave started. */
  startTick: number;
  /** The clock of the blocks that march, in ticks: it runs faster with fewer members (`tickMarch()`). */
  marchTicks: number;
};

/** The radius of the hit area of Seven. It is much smaller than his picture, as usual in the genre. */
export const PLAYER_HIT_RADIUS = 15;

/** Seven keeps this distance from the edges, so that most of him stays in the picture. */
export const PLAYER_MARGIN = 28;

/** The rules of a round for `createState()`: the waves after the first one, and the factors of the settings. */
export type RoundRules = {
  next?: Wave[];
  toughness?: number;
  tougher?: Partial<Record<EnemyKindName, number>>;
  pollen?: number;
  budget?: number | null;
  drops?: number;
  staying?: EnemyKindName[];
  again?: boolean;
  rareSpots?: boolean;
  heart?: BossHeart | null;
};

/**
 * The state at the start of a game: Seven is at the bottom center, and the enemies of the first wave wait out of the
 * field.
 */
export function createState(seed = 1, wave: Wave = FIRST_WAVE, rules: RoundRules = {}): GameState {
  const enemies = createEnemies(wave);
  const next = rules.next ?? [];
  return {
    tick: 0,
    seed,
    lootDice: { seed: (seed ^ 0x9e3779b9) >>> 0 },
    wave,
    lamps: [],
    player: {
      x: 0,
      y: -FIELD.height / 2 + 150,
      spots: PLAYER.spots,
      safeTicks: 0,
      immortal: false,
      level: 1,
      weapon: DEFAULT_PRIMARY,
      primary: DEFAULT_PRIMARY,
      gauges: {
        lens: { kind: "heat", heat: 0, locked: false, active: false },
        seeds: fullMagazine(SEED_SHOOTER.magazine),
        dandelion: fullMagazine(DANDELION.magazine),
        spray: { kind: "tank", pressure: 1, locked: false, active: false },
      },
      stink: 0,
      special: DEFAULT_SPECIAL,
      core: "plain",
      barrel: "single",
      coat: "none",
      coatStep: 1,
      coreStep: 1,
      barrelStep: 1,
      drum: "plain",
      drumStep: 1,
      top: "none",
      topStep: 1,
      crank: 0,
      crankRest: 0,
      freshStones: 0,
      onlyPrimary: false,
      hasGas: true,
      upgrades: { ...NO_UPGRADES },
      powers: {},
      perched: false,
      heading: 0,
      charges: SPECIAL.charges,
      spareSpecials: [],
      specialTicks: 0,
      shieldTicks: 0,
      rushTicks: 0,
      talismans: [],
      acorn: false,
      maple: null,
      nettleStings: false,
      pearlShots: 0,
      inAirbell: false,
    },
    puffs: [],
    seeds: [],
    fluffs: [],
    beam: null,
    enemies,
    drops: [],
    falls: [],
    loot: [],
    showers: [],
    score: 0,
    dropped: 0,
    lesson: null,
    sinceDrop: 0,
    sinceCharge: 0,
    rocketKills: 0,
    attacks: firstAttacks(),
    stinkBombs: [],
    clouds: [],
    webs: [],
    chains: [],
    leaves: [],
    shells: [],
    nextId: enemies.length + 1,
    blasts: [],
    eggBursts: [],
    specials: [],
    pods: [],
    specialBursts: [],
    cocoons: [],
    burns: [],
    sticky: [],
    stoneHits: [],
    round: {
      next,
      number: 1,
      count: 1 + next.length,
      startCount: enemies.length,
      toughness: rules.toughness ?? 1,
      tougher: rules.tougher ?? {},
      pollen: rules.pollen ?? 1,
      budget: rules.budget ?? null,
      drops: rules.drops ?? 1,
      staying: rules.staying ?? [],
      again: rules.again ?? false,
      rareSpots: rules.rareSpots ?? false,
      heart: rules.heart ?? null,
      breakTicks: 0,
      startTick: 0,
      marchTicks: 0,
    },
    over: null,
  };
}
