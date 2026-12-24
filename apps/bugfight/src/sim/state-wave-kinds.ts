import type { ArmyPath } from "../content/enemies.ts";
import type { Turn } from "./roll-turn.ts";
import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies of the waves of the free play: ants, mosquitoes, caterpillars, beetles, wasps, spiders and more.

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
export type SquadMember = EnemyBase & {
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
  /** Optional. It came out of a cocoon of the cave: it hunts Seven for some seconds, then it flees (`hanging-cocoons.ts`). */
  loose?: true;
  /** Its speed, in field units per second. */
  speedX: number;
  speedY: number;
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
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
