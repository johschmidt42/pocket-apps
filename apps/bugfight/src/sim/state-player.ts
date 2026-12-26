import type { CompanionKind } from "../content/gifts.ts";
import type { Talisman } from "../content/talismans.ts";
import type { Powers, Upgrades } from "../content/upgrades.ts";
import type {
  GAUGE_KINDS,
  PrimaryWeapon,
  SeedBarrel,
  SeedCoat,
  SeedCore,
  SeedDrum,
  SeedTop,
  SeedTrigger,
  SpecialWeapon,
  WeaponName,
} from "../content/weapons.ts";

// The state of the game (`sim/state.ts`): Seven, his weapons and his shots.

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
export type GaugeOfKind = { tank: Tank; magazine: Magazine; heat: Heat };

/** The gauges of all weapons, with the kind from `GAUGE_KINDS` in `content/weapons.ts`. */
export type Gauges = { [W in WeaponName]: GaugeOfKind[(typeof GAUGE_KINDS)[W]] };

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
   * The attachment on the barrel (`SEED_TOPS`) and the step of its way: none, a fan (`sim/attachment.ts`)
   * or a sight (`sim/sight.ts`).
   */
  top: SeedTop;
  topStep: number;
  /**
   * The trigger (`SEED_TRIGGERS`) and the step of its way (`sim/trigger.ts`). `triggerPull` goes from 0 to 1: with the rapid
   * fire, it is how warm the gun is; with the drawn shot, how far the trigger is drawn (1: the next stone is a big one).
   */
  trigger: SeedTrigger;
  triggerStep: number;
  triggerPull: number;
  /**
   * The swivel barrels of the "Kernspucker" (a setting, `content/barrel-aims.ts`). `swivelLimit` is their largest angle
   * in radians (0: straight barrels), `swivel` their angle now (more: to the right). They turn with the flight of Seven
   * to the side (`sim/swivel.ts`).
   */
  swivelLimit: number;
  swivel: number;
  /** The shots since the last power shot of the long barrel (`SEED_SHOOTER.barrels.long.power`). */
  powerCount: number;
  /** The stones in the refill drum that came back and are fresh: they hit harder, and fly out first. */
  freshStones: number;
  /**
   * True if Seven has only his primary weapon: no gas and no special weapon. The first lesson of the tutorial teaches
   * the primary weapon alone, and the player can take off all special weapons in the gear.
   */
  onlyPrimary: boolean;
  /**
   * True if Seven has the gas: he can change to it (the key 2 or the mouse wheel). False in each game of the campaign
   * (the user's choice of 2026-12-10, for now) and with only the primary weapon.
   */
  hasGas: boolean;
  /**
   * The special shots that are left, for all special weapons together (the user, 2026-12-23: own charges for each of two
   * weapons are "deutlich zu stark"). `refillCharges()` fills them again.
   */
  charges: number;
  /** The other special weapons that he carries. `switchSpecial()` takes the first one. */
  spareSpecials: SpecialWeapon[];
  /** The next special shot is possible after this number of ticks. */
  specialTicks: number;
  /** The shield of dew (a drop, `content/drops.ts`): nothing hurts Seven for this number of ticks. */
  shieldTicks: number;
  /** The rush of sugar (a drop): the primary weapon fires faster and does not empty for this number of ticks. */
  rushTicks: number;
  /** The talismans that he wears (`content/talismans.ts`). None in the free play. */
  talismans: readonly Talisman[];
  /** How many stones missed all enemies while he wears the rubber ring: every third one comes back (`rubber.ts`). */
  ringMisses: number;
  /** True while he wears the acorn cap (the talisman): it takes the next hit. */
  acorn: boolean;
  /** True while the scarab amulet (a talisman) can still save him in this level (`sim/scarab.ts`). */
  scarab: boolean;
  /** The winged seed that flies around Seven (the talisman "maple", `sim/maple.ts`), or null without it. */
  maple: Maple | null;
  /** The companion that flies with him (a gift, `sim/companion.ts`), or null without it. */
  companion: Companion | null;
  /** True after a hit on Seven with the leaf of the nettle (a talisman): it bursts in the next tick (`sim/nettle.ts`). */
  nettleStings: boolean;
  /** True while the bubble of the diving bell (a talisman) is around him after a hit (`sim/airbell.ts`). */
  inAirbell: boolean;
};

/**
 * The maple seed that flies around Seven: its angle on the circle in radians, and the ticks until it comes back after it
 * caught a shot or hit an enemy (0: it is there).
 */
export type Maple = { angle: number; restTicks: number };

/** The companion beside Seven (`content/gifts.ts`): which one it is, its place now and one tick before, and the ticks until its next shot. */
export type Companion = {
  kind: CompanionKind;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  waitTicks: number;
};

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
  /** Only for a small chestnut of the last step of the rocket: its speed to the side. */
  small?: { speedX: number };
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
  /** True for the burst of a small chestnut. */
  small?: true;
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
  /** The size of its circle and the strength of its seeds: 1 without a step of its power. */
  size: number;
  power: number;
  /** True for a pod that grew again (the last step of the touch-me-not): it does not grow one more time. */
  regrown?: true;
};

/** A cloud of foam that a bounce of the champagne cork left (`sim/cork-foam.ts`). */
export type CorkFoam = {
  x: number;
  y: number;
  /** The ticks since the bounce. */
  age: number;
  size: number;
  power: number;
};

/** The damage that the weapons did in this tick to an enemy in a linked cocoon of this net (`sim/silk-links.ts`). */
export type LinkedHit = { net: number; id: number; damage: number };

/** The bark doll in the field (`sim/bark-doll.ts`): a decoy. The enemies aim at it while it stands. */
export type Doll = {
  x: number;
  y: number;
  /** The ticks since it landed, and the ticks that it stands. */
  age: number;
  standTicks: number;
  /** The size of the doll: 1 without a step of its power. */
  size: number;
};

/** PROTOTYPE: the spin of the whirl spring (`sim/spring-spin.ts`): Seven fires a full drum all around him. */
export type SpringSpin = {
  /** The ticks since the spin started. */
  age: number;
  /** The stones of the spin, and the stones that are out. */
  stones: number;
  fired: number;
  /** The size of the stones and their strength: 1 without a step of its power. */
  size: number;
  power: number;
};

/** PROTOTYPE: an air vortex in the field (`sim/air-vortex.ts`). */
export type Vortex = {
  x: number;
  y: number;
  /** The ticks since it opened. */
  age: number;
  /** The size of its circle and the strength of its damage: 1 without a step of its power. */
  size: number;
  power: number;
};

/**
 * The silk around a wrapped enemy. While `wrapTicks` is over 0, the enemy does not move and does not attack. Then the
 * silk tears, and the enemy glides back into its path for `settleTicks`. PROTOTYPE: `held` is true for an enemy in an
 * air vortex: it is held as in silk and circles there, but the picture shows no silk.
 */
export type Cocoon = {
  /** The id of the enemy. */
  id: number;
  wrapTicks: number;
  settleTicks: number;
  held?: boolean;
  /** Optional. True: the cocoon is ice (the level "The First Frost"). `frost.ts` ends it. */
  ice?: true;
  /** Only with the last step of the silk bomb: the number of the net. It links all its cocoons (`sim/silk-links.ts`). */
  net?: number;
};

/** The fire of a chili stone on an enemy (`sim/core-effects.ts`). */
export type Burn = {
  /** The id of the enemy. */
  id: number;
  /** The damage of each pulse. */
  damage: number;
  /** The damage of its last pulse: the same, or more with a flare (the last step of the chili). */
  last: number;
  /** The pulses until the fire is out. */
  left: number;
  /** The ticks until its next pulse. */
  pulseTicks: number;
};

/** The stones that hit an enemy: the refill drum gets them back at its death (`SeedDrum` "refill"). */
export type StoneHits = {
  /** The id of the enemy. */
  id: number;
  hits: number;
};

/**
 * The marks of the sight on an enemy (`sim/sight.ts`). `hits`: the stones that hit it, up to the most. A
 * kind that slips out of the sight has an entry with `slips` (0 hits): it shows the slip only once in a while.
 */
export type Sighted = {
  id: number;
  hits: number;
  /** The ticks until the marks are gone. */
  ticks: number;
  slips: boolean;
};

/** The resin of a resin stone on an enemy (`sim/core-effects.ts`). */
export type Sticky = {
  /** The id of the enemy. */
  id: number;
  /** The ticks until the resin is gone. */
  ticks: number;
  /** The part of a move that the enemy saved: at 1 or more, it moves in this tick. */
  carry: number;
  /** The stones that hit it while it sticks: the last step of the resin counts them. */
  hits: number;
};

/** The hard resin on an enemy (the last step of the resin): it stands still. */
export type Stiff = {
  /** The id of the enemy. */
  id: number;
  /** The ticks until it moves again. 0: it was stiff once, and never is again. */
  ticks: number;
  /** After that, the ticks of its glide back into its path. */
  settleTicks: number;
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
  /** Optional. The coating of the stone: chili sets an enemy on fire, resin sticks it (`SeedCoat`). A splinter has none. */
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
   * "friend" for a shot of the little firefly. "power" for a power shot of the long barrel. "warm" for a stone of the rapid
   * fire (`heat` from 0 to 1).
   */
  glow?:
    | { kind: "ember"; heat: number }
    | { kind: "fresh" }
    | { kind: "friend" }
    | { kind: "power" }
    | { kind: "warm"; heat: number };
  /**
   * Optional. True for a small stone of the fan, for its splinters, and for a shot of the little firefly: it cost no round, thus the refill drum gets none back,
   * and its kind works as at the first step.
   */
  side?: boolean;
  /**
   * Optional. True for the big stone of the drawn shot (`SeedTrigger` "drawn"): it flies on through each enemy that it kills.
   */
  drawn?: true;
  /** Optional. After it missed, at the edge of the field: true if the rubber ring (a talisman) sent it back, false if not. */
  back?: boolean;
  /** Optional. True for a small stone of the fan at its last step: it can still bounce off the edge (`attachment.ts`). */
  bank?: true;
  /** Optional. True for a stone of the whirl spring: the picture shows it larger. It hits as a plain stone. */
  spun?: true;
  /** Optional. True for a stone that flew through the flame of a candle: it lights a wick (`candles.ts`). */
  burning?: true;
};
