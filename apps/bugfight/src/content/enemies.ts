import { ARRIVAL } from "./tuning.ts";
import type { FieldView } from "./field-view.ts";
import { DIVING_BEETLE, WATER_SCORPION } from "./ambush.ts";
import { CUCKOO_WASP } from "./cuckoowasps.ts";
import { COCKROACH, WOODLOUSE } from "./crawlers.ts";
import { THIEF } from "./egg-thieves.ts";
import { HARLEQUIN, HARLEQUIN_LEAD } from "./harlequins.ts";
import { RAFT } from "./flood.ts";
import { PUFFBALL } from "./puffballs.ts";
import { ROLL_BALL, ROLLER } from "./rollers.ts";
import { BOTTLE, CHASER } from "./bottles.ts";
import { KERNEL } from "./popcorn.ts";
import { LUMP } from "./coal.ts";
import { MIDGE, WATER_NUT } from "./frog.ts";
import { CATTAIL, CLEG } from "./storm.ts";
import { HAWKMOTH } from "./candles.ts";
import { CRICKET } from "./mousetraps.ts";
import { LAZY_FLY } from "./swatter.ts";
import { DANCE_MIDGE, PEARL_BODY, POND_TILE } from "./pearl.ts";
import { BULLET_ANT, GIANT_CUTTER, LEAF_BLADE } from "./minibosses.ts";
import { IRON_PART, IRON_WOODLOUSE } from "./ironwoodlouse.ts";
import { GREEN_KNIGHT, KNIGHT_SHIELD, KNIGHT_SQUIRE } from "./greenknight.ts";
import { GREAT_WEAVER, WEAVER_COCOON, WEAVER_NET, WEAVERLING } from "./greatweaver.ts";
import { THORN_KING } from "./thornking.ts";
import { MANTIS, MANTIS_NYMPH, OOTHECA } from "./mantis.ts";
import { STAG_BEETLE, STAG_BRANCH } from "./stagbeetle.ts";
import { PAPER_WALL, WASP_GUARD, WASP_QUEEN } from "./waspqueen.ts";
import { EGG_RAFT, GIANT_MOSQUITO, HATCHLING, MOSQUITO_DOUBLE, WRIGGLER } from "./giantmosquito.ts";
import { FALLEN_LEAF, LEAF_NYMPH, WALKING_LEAF } from "./walkingleaf.ts";
import { CENTIPEDE, CENTIPEDE_SEGMENT } from "./centipede.ts";
import { EGG_CLUSTER, FRUIT_FLY, GREENBOTTLE, HOUSEFLY } from "./flies.ts";
import { HARVESTMAN, HARVESTMAN_FOOT } from "./harvestman.ts";
import { DAMSELFLY, MAYFLY } from "./dancers.ts";
import { STRIDER, WHIRLIGIG } from "./swimmers.ts";
import { CELLAR_SPIDER, MILLIPEDE } from "./longlegs.ts";
import { MEAL_MOTH, SILVERFISH } from "./lightfolk.ts";
import { FROGHOPPER, FUNGUS_GNAT, POTATO_BEETLE } from "./pests.ts";
import { CICADA, CRAB_SPIDER, ROBBER_FLY } from "./hunters.ts";
import { SPITTER, WHIP_SPIDER } from "./spinners.ts";
import { DRAGONFLY } from "./dragonfly.ts";
import { ATLAS_MOTH } from "./atlasmoth.ts";
import { BIKER_BEE, BIKER_POST, BLACK_BIKER } from "./blackbiker.ts";
import { CROW_THING, FOG_CROW } from "./fogcrow.ts";
import { DRILL_GRUB, DRILL_LOG, DRILLMASTER } from "./drillmaster.ts";
import { DIVA, DIVA_CHOIR } from "./diva.ts";
import { COUNT_BAT, COUNT_MOTH, THE_COUNT } from "./count.ts";
import { COURTIER, FLYLORD, PUPA } from "./flylord.ts";
import { ROACH_KING, ROACH_KING_HEAD } from "./roachking.ts";
import { CADDIS, CADDIS_NET, CADDIS_PART, CADDIS_THING } from "./caddis.ts";
import { DEATHWATCH, DEATHWATCH_PART } from "./deathwatch.ts";
import { HERDER, MEALYBUG } from "./mealybugs.ts";
import { OWL_BUTTERFLY } from "./owlbutterflies.ts";
import { CLICK_BEETLE, LOCUST } from "./hoppers.ts";
import { CAVE_CRICKET, SPRINGTAIL, TRAPDOOR } from "./cave-jumpers.ts";
import { WATCH_CRYSTAL, WATCHMAN } from "./watchman.ts";
import { CRANE_FLY, IVY_BEE } from "./ivy-guests.ts";
import { ACORN_WEEVIL, ADMIRAL, WINTER_MOTH } from "./autumn-fliers.ts";

/**
 * The kinds of enemies, in the order in which a wave creates them. The ids of the enemies follow this order: the nests
 * come before the wasps, because a wasp needs the id of its nest. In each tick, the kinds also start their attacks in
 * this order.
 */
export const ENEMY_KINDS = [
  "ant",
  "carpenter",
  "fireant",
  "leafcutter",
  "woodant",
  "armyant",
  "kamikaze",
  "hoverfly",
  "trapjaw",
  "mosquito",
  "anopheles",
  "firefly",
  "glowworm",
  "caterpillar",
  "peacock",
  "processionary",
  "earwig",
  "beetle",
  "chafer",
  "guard",
  "bombardier",
  "mortar",
  "stinkbug",
  "nest",
  "wasp",
  "hornet",
  "harlequinlead",
  "harlequin",
  "cuckoowasp",
  "housefly",
  "fruitfly",
  "greenbottle",
  "eggcluster",
  "divingbeetle",
  "waterscorpion",
  "whirligig",
  "strider",
  "damselfly",
  "mayfly",
  "woodlouse",
  "cockroach",
  "cellarspider",
  "millipede",
  "mealmoth",
  "silverfish",
  "fungusgnat",
  "potatobeetle",
  "froghopper",
  "weaver",
  "argiope",
  "mother",
  "eggsac",
  "spiderling",
  "bigcaterpillar",
  "antqueen",
  "soldier",
  "bearer",
  "aphid",
  "raindrop",
  "clod",
  "drone",
  "princess",
  "honeypot",
  "raft",
  "puffball",
  "thief",
  "roller",
  "rollball",
  "bottle",
  "chaser",
  "lazyfly",
  "kernel",
  "lump",
  "pearl",
  "pondtile",
  "dancemidge",
  "midge",
  "waternut",
  "cattail",
  "cleg",
  "cricket",
  "hawkmoth",
  "seedcracker",
  "bigseed",
  "giantcutter",
  "leafblade",
  "bulletant",
  "stagbeetle",
  "ironwoodlouse",
  "ironpart",
  "stagbranch",
  "centipede",
  "centipedesegment",
  "harvestman",
  "harvestmanfoot",
  "flylord",
  "courtier",
  "pupa",
  "roachking",
  "roachkinghead",
  "caddis",
  "caddispart",
  "caddisthing",
  "caddisnet",
  "deathwatch",
  "deathwatchpart",
  "waspqueen",
  "paperwall",
  "waspguard",
  "dragonfly",
  "giantmosquito",
  "mosquitodouble",
  "eggraft",
  "wriggler",
  "hatchling",
  "walkingleaf",
  "fallenleaf",
  "leafnymph",
  // Chapter 6: the mealybug and its ant (the ant after its bug: its add is in the one of the bug), the owl butterfly.
  "mealybug",
  "herder",
  "owlbutterfly",
  "crabspider",
  "robberfly",
  "cicada",
  "mantis",
  "ootheca",
  "mantisnymph",
  "atlasmoth",
  // Chapter 7: the locust and the click beetle.
  "locust",
  "clickbeetle",
  // Chapter 8: the springtail, the cave cricket and the trapdoor spider.
  "springtail",
  "cavecricket",
  "trapdoor",
  // Chapter 9: the ivy bee and the crane fly.
  "ivybee",
  "cranefly",
  // Chapter 9: the red admiral, the acorn weevil and the winter moth.
  "admiral",
  "acornweevil",
  "wintermoth",
  "wintermothfemale",
  // The Black Biker comes before its post and its gang: its post knows its state of the same tick.
  "blackbiker",
  "bikerpost",
  "bikerbee",
  // Chapter 7: the Diva and the old shells of her chorus.
  "diva",
  "divachoir",
  // The end boss of chapter 7, his squires and his shield.
  "greenknight",
  "knightsquire",
  "knightshield",
  // Chapter 8: the Blind Watchman before the crystals of his hall.
  "watchman",
  "watchcrystal",
  // Chapter 8: the whip spider and the spitting spider.
  "whipspider",
  "spitter",
  // The second mini boss of chapter 8, the herald moths and the small bats of his fight.
  "count",
  "countmoth",
  "countbat",
  // The end boss of chapter 8, her nets, her cocoons and her young.
  "greatweaver",
  "weavernet",
  "weavercocoon",
  "weaverling",
  // The end boss of chapter 9.
  "thornking",
  // Chapter 9: the Fog Crow comes before her shiny things: she throws them.
  "fogcrow",
  "crowthing",
  // Chapter 9: the Drillmaster, the grubs in his holes and the logs that roll.
  "drillmaster",
  "drillgrub",
  "drilllog",
] as const;

/** The name of a kind of enemy. */
export type EnemyKindName = (typeof ENEMY_KINDS)[number];

/** What all kinds of enemies have. All lengths are in field units. */
export type EnemyBody = {
  /** The radius of its hit area. */
  radius: number;
  hitPoints: number;
};

/** The kinds of enemies that fly in a block (`AntGroup`). */
export const BLOCK_KINDS = [
  "ant",
  "carpenter",
  "fireant",
  "leafcutter",
  "woodant",
  "kamikaze",
  "hoverfly",
  "mealybug",
] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

/**
 * The least free room between the bodies of two members of a formation (the user, 2026-12-10: the ants were
 * sometimes much too close). Each formation keeps it at each time, for each kind: the shapes grow with the bodies
 * (`roomOf()`). The bands of a mixed wave keep it too (`content/rounds.ts`).
 */
export const BODY_GAP = 40;

/** The least distance between the middles of two members of a kind in a formation: their bodies and the gap. */
export function roomOf(kind: BlockKind): number {
  return 2 * bodyOf(kind).radius + BODY_GAP;
}

/** The shapes of a block: see `sim/formations.ts`. */
export const BLOCK_FORMATIONS = [
  "block",
  "wedge",
  "ring",
  "wings",
  "wheels",
  "squads",
  "checker",
  "pillars",
  "coil",
  "windmill",
  "daisy",
  "chevrons",
  "hourglass",
  "lily",
  "fish",
  "paperboat",
] as const;
export type BlockFormation = (typeof BLOCK_FORMATIONS)[number];

/** The formations that turn: the places of their members go round, or they rock and swing on the water. */
export const TURNING_FORMATIONS = [
  "ring",
  "wheels",
  "squads",
  "coil",
  "windmill",
  "daisy",
  "lily",
  "fish",
  "paperboat",
] as const satisfies BlockFormation[];

/**
 * The formations in straight rows: each row of the block is one line from left to right, and two rows are a full room
 * apart. Only in these, the rows of the motion "lanes" go in turns to the left and to the right.
 */
export const ROW_FORMATIONS = ["block", "checker", "pillars"] as const satisfies BlockFormation[];

/** The ways in of a block: see `sim/formations.ts`. */
export const BLOCK_ENTRIES = [
  "corners",
  "snake",
  "rain",
  "loop",
  "swoop",
  "spiral",
  "zigzag",
  "rise",
  "sides",
  "fountain",
  "helix",
  "heart",
  "eight",
  "pincer",
  "burst",
  "cascade",
  "carousel",
  "braid",
  "curls",
  "surface",
  "whirlpool",
  "skipping",
] as const;
export type BlockEntry = (typeof BLOCK_ENTRIES)[number];

/**
 * The ways in for one block of a wave at most: in "burst", the block comes as one ball in the middle of the field, in
 * "carousel" as one large ring around it, in "whirlpool" as one funnel. Two of them would fly in each other.
 */
export const LONE_ENTRIES = ["burst", "carousel", "whirlpool"] as const satisfies BlockEntry[];

/**
 * The ways in that need water: the members come up out of it, or they skip over it as a flat stone. The free play takes
 * them only on the pond.
 */
export const WATER_ENTRIES = ["surface", "skipping"] as const satisfies BlockEntry[];

/** The formations for a block in its band of a mixed wave: straight rows, as high as the plain block. */
export const BAND_FORMATIONS = ["block", "checker", "pillars"] as const satisfies BlockFormation[];
export type BandFormation = (typeof BAND_FORMATIONS)[number];

/** The motions of a block at its places: see `sim/motions.ts`. */
export const BLOCK_MOTIONS = [
  "sway",
  "orbit",
  "figure8",
  "pendulum",
  "dive",
  "split",
  "flyby",
  "ripple",
  "lanes",
  "bounce",
  "sweep",
  "breathe",
  "dart",
  "swap",
  "march",
  "scatter",
  "ringwave",
  "tide",
  "current",
] as const;
export type BlockMotion = (typeof BLOCK_MOTIONS)[number];

/**
 * The motions that bring the block into the field themselves: a block with one of them has no way in (`entry`). "flyby"
 * flies in from a side edge; in "lanes", the rows slide in from the side edges.
 */
export const ENTERING_MOTIONS = ["flyby", "lanes"] as const satisfies BlockMotion[];
export type EnteringMotion = (typeof ENTERING_MOTIONS)[number];

/**
 * The motions that move all blocks of a mixed wave in step: each block has its own band (`content/rounds.ts`), and
 * these motions move the bands up and down by the same distance at the same time. Thus the bands do not meet. The
 * pendulum tilts each block around its own middle, "ripple" lifts each column on its own, "breathe" makes the block
 * larger, "swap" opens its rows, "scatter" uses the whole field, and "ringwave", "tide" and "current" stretch the block:
 * these are only for a block alone.
 */
export const BAND_MOTIONS = [
  "sway",
  "orbit",
  "figure8",
  "dive",
  "split",
  "flyby",
  "lanes",
  "bounce",
  "sweep",
  "dart",
  "march",
] as const satisfies BlockMotion[];

/**
 * A block in a wave: one of the kinds of `BLOCK_KINDS`. The members fly in on their way in (`entry`) and take their
 * places in the formation (`formation`). At their places, the block moves (`motion`): to the left and to the right, in
 * circles, and so on. All lengths are in field units, all times in seconds.
 */
export type AntGroup = {
  columns: number;
  rows: number;
  /** The distance between two places of the block. */
  spacingX: number;
  spacingY: number;
  /** The height of the top row. */
  top: number;
  /** The block moves this far to each side, and needs this time for one full move to both sides. */
  swayDistance: number;
  swaySeconds: number;
  /** One ant needs this time from the corner to its place. */
  entrySeconds: number;
  /** The ants of one corner start one after the other, with this time between two of them. */
  entryGapSeconds: number;
  /** The shape of the places of the block. */
  formation: BlockFormation;
  /** The way of each enemy from out of the field to its place. */
  entry: BlockEntry;
  /** The block comes in this many flights, one after the other: each flight is some rows. */
  flights: number;
  /** How the block moves at its places, for example to the sides or in circles. */
  motion: BlockMotion;
  /** True if the ants do not spit: the first lesson of the tutorial. Only the flying ant uses it. */
  calm?: boolean;
  /** "side": the block comes in a level from the side (`sim/side-view.ts` sets it). Its field is narrow and deep. */
  view?: FieldView;
};

/** The flying ant. It spits drops of formic acid. All times are in seconds. */
export const ANT = {
  radius: 20,
  hitPoints: 8,
  spit: {
    /**
     * One enemy in the formation spits one time in this time, on average. (30 seconds were too few spits for the user,
     * 2026-12-08.)
     */
    everySeconds: 20,
    /** The length of the spit, and the moment in it at which the drop leaves. They must fit the motion "spit" of the figure. */
    seconds: 0.6,
    leaveSeconds: 0.4,
    /** The speed and the radius of the drop. The drop falls straight down. */
    speed: 300,
    radius: 8,
  },
};

/**
 * The carpenter ant ("Rossameise"): a black ant, larger and much tougher than the flying ant. It flies in its own
 * block, as the flying ants do, and spits as they do. A hit wakes it: it opens its jaws, aims at Seven and dives at
 * him in a straight line. It also dives now and then on its own. After the dive, it comes back from the top edge to
 * its place. All times are in seconds.
 */
export const CARPENTER = {
  radius: 25,
  /** 16 in the first build: the user found it too weak. With 28, the bot needed up to 108 seconds with the lens. */
  hitPoints: 24,
  /**
   * One carpenter ant in the block spits one time in this time, on average: more often than a flying ant. The block of
   * 16 still spits fewer drops than the block of 40 flying ants.
   */
  spitEverySeconds: 20,
  /** It opens its jaws and turns to Seven for this time. Then its direction is fixed, and it dives. */
  rageSeconds: 0.45,
  /** The speed of the dive. Slower than a mosquito: the player sees it come and has time to move. */
  diveSpeed: 620,
  /** The way from the top edge back to its place. */
  returnSeconds: 1.4,
  /** One carpenter ant in the block dives on its own one time in this time, on average. */
  diveEverySeconds: 24,
  /** At most this many carpenter ants rage or dive at the same time. A hit on another one only hurts it. */
  mostDiving: 3,
};

/**
 * The fire ant ("Feuerameise"), a variant of the flying ant: small, bright red, with a dark back part and a stinger. It
 * flies in a block and spits as the flying ants do, a little more often. Its venom is an alarm: when a fire ant dies,
 * the fire ants near it get angry for a time and spit much more often. A shot into the middle of the block makes a wave
 * of anger. All lengths are in field units, all times in seconds.
 */
export const FIREANT = {
  radius: 18,
  /** Two cherry stones at level 1: tougher than the flying ant (one stone). */
  hitPoints: 12,
  /** One calm fire ant in the block spits one time in this time, on average. */
  spitEverySeconds: 24,
  /** An angry one spits one time in this time, on average. */
  angrySpitEverySeconds: 2.5,
  /** The death of a fire ant makes the fire ants angry that are this near to it: its neighbors in the block. */
  alarmRadius: 150,
  /** The anger lasts this long. */
  alarmSeconds: 4,
};

/**
 * The leafcutter ant ("Blattschneiderameise"), a variant of the flying ant: rust brown and spiny. It flies in a block
 * and spits as the flying ants do. From time to time, it cuts a piece of a leaf and lets it fall. The leaves sail down
 * in a zigzag: a curtain between Seven and the block that catches his stones. The leaves do no harm. All lengths are in
 * field units, all times in seconds.
 */
/**
 * The wood ant ("Rote Waldameise"): a big ant of a block, red with a black head and a black back part. It does not spit
 * straight down. In turns, the wood ant nearest over Seven rears up, bends its back part forward and aims at him
 * (`aimSeconds`, a warning), then sprays a fan of drops at the place where he was. All lengths are in field units, all
 * times in seconds.
 */
export const WOODANT = {
  radius: 23,
  /** Two cherry stones at level 1. */
  hitPoints: 16,
  /** The first fan comes after this time, then one each `attackEverySeconds`. */
  firstAttackSeconds: 2.4,
  attackEverySeconds: 1.8,
  /** At most this many wood ants aim or spray at the same time. */
  mostSpraying: 2,
  /** It aims for this time: it follows Seven. Then it sprays. */
  aimSeconds: 0.8,
  /** The spray: the fan leaves at this moment of it. */
  spraySeconds: 0.45,
  sprayLeaveSeconds: 0.12,
  /** The fan: this many drops, spread evenly over this angle (in radians), at this speed. */
  fan: { drops: 5, spread: 0.95, speed: 330, radius: 8 },
};

/**
 * The shapes of the laps of a column (the user's wish, 2026-12-07: more than one kind of path). The head of a column
 * chooses one for each lap; the ants behind it follow it.
 * - "wave": a wave line down through the field.
 * - "slant": from one top corner across the field to the other bottom corner.
 * - "loop": straight down, a full loop in the middle of the field, and on down.
 * - "uturn": down to the height over Seven, and back up: a U.
 */
export const ARMY_PATHS = ["wave", "slant", "loop", "uturn"] as const;
export type ArmyPath = (typeof ARMY_PATHS)[number];

/** The columns of army ants of a wave: `columns` columns of `length` ants. */
export type ArmyGroup = { columns: number; length: number };

/**
 * The army ant ("Wanderameise"): no formation. Each column is a long chain of small ants that flies down through the
 * field on a wave line, leaves it at the bottom and comes back from the top in another lane. Its body hurts Seven.
 * All lengths are in field units, all times in seconds.
 */
export const ARMYANT = {
  radius: 17,
  /** Two cherry stones at level 1: with one, a column that flies into the shots of Seven was gone in a moment. */
  hitPoints: 12,
  /** The speed of a column on its way down. */
  speed: 230,
  /** The distance from one ant to the next in a column. */
  spacing: 38,
  /** After its way down, a column waits this far (as a way) over the top edge before its next lap. */
  pause: 260,
  /** The second column starts this much later than the first, and so on. */
  columnGapSeconds: 2.5,
  /** The wave line of a column: this far to each side, and this long for one full wave. */
  sway: { width: 150, length: 600 },
  /**
   * The head of a column chooses its next lane near Seven with this chance (at most `aimSpread` from him, to each
   * side), else anywhere. Always near him was too hard.
   */
  aimChance: 0.5,
  aimSpread: 220,
};

/**
 * The kamikaze ant ("Kamikaze-Ameise"; the real animal is an exploding ant of the genus Colobopsis): a small block. In
 * turns, the one nearest over Seven swells and blinks (`swellSeconds`, the warning), then dives at him, and its way
 * bends a little after him. Near him, it bursts in a ring of sticky drops. Each death is a burst: a shot one bursts
 * too. All lengths are in field units, all times in seconds.
 */
export const KAMIKAZE = {
  radius: 19,
  /** Two cherry stones at level 1. (With one, the bot shot the block in 10 seconds, before most of them dived.) */
  hitPoints: 16,
  /** The first dive comes after this time, then one each `attackEverySeconds`. */
  firstAttackSeconds: 1.5,
  /** The user found the dives one after the other too fast at 1.5 seconds. */
  attackEverySeconds: 2.2,
  /** At most this many swell or dive at the same time. */
  mostAttacking: 2,
  /** It swells and blinks for this time, then it dives. */
  swellSeconds: 0.9,
  /** Its dive: this fast, its way bends after Seven at most this much per second (radians), and it lasts at most this long. */
  diveSpeed: 340,
  turnPerSecond: 1.4,
  diveSeconds: 4,
  /** It bursts when it is this near to Seven. */
  burstDistance: 95,
  /** Its ring: this many drops, at this speed. (The user found 10 drops too many.) */
  ring: { drops: 7, speed: 230, radius: 8 },
};

/**
 * The hover fly ("Schwebfliege"): the base enemy of chapter 3. It is harmless, but dressed as a wasp, and the best
 * hoverer of all insects. In turns, the one nearest over Seven darts to a place beside his line of fire and copies his
 * moves: the shadow. It blinks, darts over the place where he will be if he flies on, stands still and shoots a string
 * of drops straight down. See `sim/hoverflies.ts`. All lengths are in field units, all times in seconds.
 */
export const HOVERFLY = {
  radius: 19,
  /** Two cherry stones at level 1, as a fire ant. */
  hitPoints: 12,
  /** The first shadow comes after this time, then one each `attackEverySeconds`. */
  firstAttackSeconds: 1.6,
  attackEverySeconds: 1.6,
  /** At most this many are away from their places at the same time. */
  mostShadows: 2,
  /**
   * With at most `flies` left, only one is away at a time, and it waits at its place for `restSeconds` after it. Else the
   * last two copied the moves of Seven without an end, beside his line of fire: the wave never ended (the bot, 2026-12-14).
   */
  last: { flies: 5, restSeconds: 2.2 },
  /**
   * It stands this far over Seven, but not higher than `highest`: under most blocks, where the player sees it alone.
   * With less room than `leastOver`, none comes.
   */
  over: 205,
  highest: 330,
  leastOver: 150,
  /**
   * It stands this far at the side of Seven until it strikes. Right over him, it flew into the stones of a player who
   * always fires: it was never a danger (measured 2026-12-14).
   */
  asideDistance: 130,
  /** The dart to Seven, and the dart back: so fast that the eye loses it. */
  dartSeconds: 0.24,
  returnSeconds: 0.3,
  /** It copies his moves for this time, and it is this far behind. */
  shadowSeconds: 1.1,
  lagSeconds: 0.13,
  /**
   * It blinks for this time. In the last `strikeSeconds` of it, it darts (`strikeLagSeconds` behind) to the place where
   * Seven will be after `leadSeconds` (at most `mostLead` to the side) if he flies on. It knows his speed from the last
   * `watchSeconds`.
   */
  warnSeconds: 0.6,
  strikeSeconds: 0.2,
  strikeLagSeconds: 0.045,
  leadSeconds: 0.5,
  mostLead: 190,
  watchSeconds: 0.15,
  /** The string: this many drops, one behind the other. After the last one, it rests for a moment, still. */
  string: {
    drops: 4,
    firstSeconds: 0.06,
    everySeconds: 0.1,
    restSeconds: 0.3,
    speed: 460,
    radius: 8,
  },
};

/** The trap-jaw ants of a wave: `count` in a loose row at the height `top`. */
export type TrapjawGroup = { count: number; top: number };

/**
 * The trap-jaw ant ("Schnappkieferameise"): a loose row at the top. In turns, one opens its jaws wide (`cockSeconds`,
 * the warning), jumps in a flash to a place near Seven, braces itself (`braceSeconds`, a second warning) and snaps: a
 * ring of shock grows around it to `shockRadius` and hurts Seven in it. Then it rests and jumps back to its place. All
 * lengths are in field units, all times in seconds.
 */
export const TRAPJAW = {
  radius: 21,
  /** Four cherry stones at level 1. (With three, the bot shot the row in 8 seconds.) */
  hitPoints: 28,
  /** The part of the width of the field that the row uses. */
  rowWidth: 0.8,
  /** It flies in from the top edge in this time. The ants start one after the other. */
  entrySeconds: 1.3,
  entryGapSeconds: 0.25,
  /** The first snap comes after this time, then one each `attackEverySeconds`. */
  firstAttackSeconds: 2,
  attackEverySeconds: 1.2,
  /** At most this many attack at the same time. */
  mostAttacking: 3,
  /** It opens its jaws for this time, then it jumps, for this time. */
  cockSeconds: 0.6,
  jumpSeconds: 0.18,
  /**
   * It lands this far from Seven, at an angle over him: at most this far (radians) to each side of straight over him.
   * In the ring of its shock: Seven must get out of it. (At 190, farther than the ring, a still Seven was safe.)
   */
  landDistance: 110,
  landSpread: 1.1,
  /** It braces itself for this time at its landing place, then it snaps. */
  braceSeconds: 0.45,
  /** The ring of shock grows to this radius in this time. */
  shockRadius: 150,
  shockSeconds: 0.25,
  /** After its snap, it rests for this time (open to the shots), then it jumps back. */
  restSeconds: 0.7,
};

export const LEAFCUTTER = {
  radius: 20,
  /** One stone kills it, as the flying ant: its strength is the curtain of leaves, not its body. */
  hitPoints: 8,
  /** One leafcutter ant in the block cuts a leaf one time in this time, on average. */
  cutEverySeconds: 6,
};

/** A falling leaf of a leafcutter ant. */
export const LEAF = {
  radius: 22,
  /** Three stones at level 1 tear it. */
  hitPoints: 24,
  /** It falls at this speed, and it sails this far to each side, one full zigzag in `swaySeconds`. */
  fallSpeed: 75,
  swayDistance: 55,
  swaySeconds: 2.6,
  /** Leaves burn well: the beam of the burning glass does this many times its damage to a leaf. */
  beamBurn: 2,
};

/** The rose chafers of a wave. They float in a loose row near the top of the field. */
export type ChaferGroup = {
  count: number;
  /** The height of the row. */
  top: number;
  /** The part of the width of the field that the row uses. Without it, `CHAFER.rowWidth`. */
  width?: number;
};

/**
 * The rose chafer ("Rosenkäfer"), a variant of the rhinoceros beetle: smaller, metallic green, with no horn. Its
 * shining shell is a mirror: the beam of the burning glass glances off it and does no harm. Stones, the seeds of the
 * dandelion and the gas hurt it. Real rose chafers let themselves fall when something disturbs them: when Seven is
 * under it, or when a hit disturbs it, it folds its wings and drops on him like a stone. Then it comes back from the
 * top edge. All times are in seconds.
 */
export const CHAFER = {
  radius: 24,
  hitPoints: 34,
  /** The part of the width of the field that the row uses. */
  rowWidth: 0.85,
  /** It floats in its place: this far up and down, and to the sides, each one in its own rhythm. */
  floatX: 30,
  floatY: 18,
  /** It flies in from the top edge to its place in this time. The chafers start one after the other. */
  entrySeconds: 1.4,
  entryGapSeconds: 0.35,
  /** The first drop comes after this time. Then a chafer over Seven drops each `attackEverySeconds`. */
  firstAttackSeconds: 2,
  attackEverySeconds: 1.5,
  /** Only a chafer whose place is at most this far to the side of Seven drops on him. */
  reachX: 160,
  /** At most this many chafers warn or drop at the same time. */
  mostDropping: 2,
  /** It folds its wings and blinks for this time. Then it drops. */
  warnSeconds: 0.5,
  /** Its fall: the speed at the start, and the gain of speed per second. */
  dropSpeed: 120,
  gravity: 1500,
  /** The way from the top edge back to its place. */
  returnSeconds: 1.3,
};

/** The aphids of a lesson of the tutorial. They float in a loose row, as the guard ants do. */
export type AphidGroup = {
  count: number;
  /** The height of the row. */
  top: number;
  /** The part of the width of the field that the row uses. Without it, `APHID.rowWidth`: a swarm is narrow. */
  width?: number;
  /** True if only the gas hurts them: the step "spray" of a lesson. A stone glances off, with sparks. */
  gasOnly?: boolean;
};

/**
 * The aphid ("Blattlaus"): the target of the first lesson of the tutorial (ladybugs eat aphids). It does not attack,
 * and its body does not hurt Seven. One cherry stone kills it, and it always drops a grain of pollen. All lengths are
 * in field units, all times in seconds.
 */
export const APHID = {
  radius: 16,
  hitPoints: 6,
  /** The part of the width of the field that the row uses. */
  rowWidth: 0.7,
  /** It floats in its place: this far to the sides and up and down, each one in its own rhythm. */
  floatX: 18,
  floatY: 10,
  /** It flies in from the top edge to its place in this time. The aphids start one after the other. */
  entrySeconds: 1.2,
  entryGapSeconds: 0.15,
};

/**
 * A shower of rain: the hazard level of the tutorial (see `content/campaign.ts`). No enemy comes: raindrops fall from
 * the top for `seconds`, more and more. See `RAIN` and `sim/rain.ts`.
 */
export type RainGroup = { seconds: number };

/**
 * The crumbling roof of the ant nest (`ROOF`): while Seven fights other enemies, rocks fall through the field, one each
 * `every` seconds on average, as long as other enemies live.
 */
export type CaveinGroup = { every: number };

/** A range: each fall gets its own number in it, so that no two are the same. */
export type Range = { min: number; max: number };

/**
 * The roof crumbles while Seven fights (the user's wish, 2026-12-08): a level that mixes waves and falls. Rocks (`CLOD`)
 * fall through the field while other enemies live. All times are in seconds.
 */
export const ROOF = {
  /** In a level with waves (`roof` in `content/campaign.ts`). */
  waves: { every: 1.9 } satisfies CaveinGroup,
  /** At the start of a wave, nothing falls for this time: the enemies fly in first. */
  calmSeconds: 4,
  /** In the first wave of a level, the hint shows for this time when the first rocks fall. */
  hintSeconds: 5,
  /** The roof rumbles this loud (0 to 1) while it crumbles. */
  rumble: 0.35,
  /** This part of the rocks falls near Seven: at most `aimSpread` to his side. */
  aimedPart: 0.4,
  aimSpread: 220,
  /** The rocks stay this far from the side edges. */
  edge: 40,
};

/**
 * A rock of the crumbling roof: an enemy kind. It comes in at the top edge and falls straight
 * down through the field. It hurts Seven and the other enemies in its way, and Seven can shoot it (the user's idea,
 * 2026-12-23). Before, clods fell from the camera down to the floor, with a shadow as the warning: they hurt only
 * Seven, and they were hard to read. All lengths are in field units, all times in seconds.
 */
export const CLOD = {
  /** The hit area, for a rock of the size 1. */
  radius: 46,
  /** Four stones of the "Kernspucker", for a rock of the size 1. */
  hitPoints: 28,
  /** The size of each rock, a factor for its radius, its hit points, its picture and its damage: many small ones, some big ones. */
  small: { min: 0.5, max: 0.75 } satisfies Range,
  big: { min: 0.95, max: 1.4 } satisfies Range,
  bigPart: 0.35,
  /** Its speed: each rock gets its own one. */
  speed: { min: 230, max: 340 } satisfies Range,
  /** The damage to an enemy in its way, for a rock of the size 1: a big one kills a flying ant, a small one hurts it. */
  damage: 9,
  /** A rock hurts at most this many enemies: else the rocks alone cleared a whole wave. */
  mostHits: { small: 1, big: 2 },
  /** The pollen of a rock that Seven shoots: a small one, and a big one. */
  pollen: { small: 1, big: 2 },
  /** This part of the big rocks has veins of pollen, which shine golden: they drop `richPollen`. */
  richPart: 0.5,
  richPollen: 4,
};

/**
 * The shower of rain. Small drops fall fast: Seven cannot shoot them, he can only dodge them (they are drops as the
 * shots of the enemies). Big drops ("raindrop", an enemy kind) fall slowly: a few stones burst them, and each one
 * drops pollen. A drop costs Seven a spot. All lengths are in field units, all times in seconds.
 */
export const RAIN = {
  /**
   * The weather of the level (the user's idea): the clouds come, and the garden gets darker in `darkSeconds`. The sound
   * of the rain comes from `soundFrom`, and it is full when the first drops fall, at `calmSeconds`. While it rains, a
   * lightning flashes from time to time, and the thunder follows. After the rain, the sun comes out in `clearSeconds`;
   * then the level is won.
   */
  darkSeconds: 4.5,
  soundFrom: 2,
  calmSeconds: 5,
  clearSeconds: 4,
  /** The first lightning after this time, then one each `min` to `max` seconds, but not in the last 2 s of the rain. */
  lightning: { firstSeconds: 8, min: 5, max: 10, lastSeconds: 2 },
  /** The time between two small drops: at the start of the rain, and at its end. The rain gets denser. */
  smallEverySeconds: { start: 0.3, end: 0.12 },
  /** In the second half of the rain, this many more small drops fall (the user's wish: 15 % more). */
  secondHalf: 1.15,
  /**
   * So many big drops fall in each shower, at fixed times (`bigDropSeconds()` in `sim/rain.ts`): about each 3.3 seconds
   * at the start and each 1.9 seconds at the end. Their number was chance first, and so was the pollen of the level.
   */
  bigDrops: 10,
  smallRadius: 9,
  /** A small drop falls with a speed between these two. */
  smallSpeed: { min: 430, max: 600 },
  /** This part of the small drops falls over Seven: he must move. The others fall anywhere. */
  aimedPart: 0.2,
  /** A drop over Seven falls this far from him at most, to each side. */
  aimSpread: 90,
  /** No drop falls nearer than this to the left or right edge of the field. */
  edge: 40,
  /** The hint shows for this time at the start of the level: while the clouds come and the first drops fall. */
  hintSeconds: 6,
};

/** A big raindrop of a shower of rain (see `RAIN`): it falls slowly and sways a little. */
export const RAINDROP = {
  radius: 40,
  /** Three stones of the "Kernspucker". */
  hitPoints: 20,
  fallSpeed: 170,
  /** It sways this far to each side, in this time. */
  swayDistance: 18,
  swaySeconds: 1.6,
  /** The grains of pollen that a burst drop drops: all big drops (`RAIN.bigDrops`) hold the sum of the level. */
  pollen: 2,
  /**
   * The pollen jumps only so far as this part of the jump of other pollen: it comes down near Seven, who shot the drop
   * from below. (With the full jump, the user got 12 and 14 of the 20 grains though he burst all drops: he must dodge
   * the rain, and the pollen goes away soon. The bot gets 44 % with the full jump and 71 % with this one.)
   */
  pollenJump: 0.25,
};

/**
 * The paths of the flights through the field: the swarms of the nuptial flight (`NUPTIAL`) and the honeypot ants
 * (`HONEY`). Each path goes from outside the field through it and out again. A flight from the right flies the mirror
 * picture. See `sim/flight-paths.ts`.
 */
export const FLIGHT_PATHS = [
  "arc",
  "wave",
  "drop",
  "loop",
  "dive",
  "eight",
  "zigzag",
  "spiral",
  "snake",
] as const;
export type FlightPath = (typeof FLIGHT_PATHS)[number];

/**
 * One swarm of the nuptial flight: at `at` seconds, `count` winged males fly the path one after the other, from the
 * left (`side` 1) or from the right (-1). With `princess`, a young queen flies at the end of the chain. `speed` is in
 * field units per second. With `aim` (only for the path "drop"), the column falls this far to the right of Seven (a
 * negative number: to the left): the path takes his place at the start of the swarm.
 */
export type NuptialSwarm = {
  at: number;
  path: FlightPath;
  side: 1 | -1;
  count: number;
  princess: boolean;
  speed: number;
  aim: number | null;
};

/** The nuptial flight in a wave: its swarms, in the order of their times. See `NUPTIAL` and `sim/nuptial.ts`. */
export type NuptialGroup = { swarms: readonly NuptialSwarm[] };

/** A swarm of the nuptial flight with the usual numbers: from the left, no princess, the usual speed, not aimed. */
function swarm(
  at: number,
  path: FlightPath,
  count: number,
  more: Partial<NuptialSwarm> = {},
): NuptialSwarm {
  return { at, path, side: 1, count, princess: false, speed: 430, aim: null, ...more };
}

/**
 * The nuptial flight ("Hochzeitsflug"): the hazard level of the ant nest (the user, 2026-12-09: the cave-in was no fun,
 * and the second hazard level must be something else; it took the place of the cave-in, 2026-12-10). On a warm summer day, the winged males and the young queens
 * leave the nest. They fly in swarms, in long chains on wide paths through the field, and out again. They do not
 * attack, but a touch of their bodies costs Seven a spot. Seven shoots as many as he can: a male falls to one stone,
 * a young queen to three. A swarm in which Seven hits each member is "perfect": a bonus of pollen. The level is won
 * when the last swarm is gone. The challenge stages of the classic shooters are the model. All lengths are in field units, all
 * times in seconds.
 */
export const NUPTIAL = {
  /**
   * The swarms of the level, one each 3 to 4 seconds, and slowly harder: more members, faster, and columns that fall
   * at Seven or at his sides. The level is the third of the chapter: the player has no upgrade yet. (At the place 8,
   * it had 23 denser swarms at up to 560 units per second: the bot lost 5 of 7 spots, 2026-12-10.)
   */
  swarms: [
    swarm(2.5, "arc", 8),
    swarm(5.5, "arc", 8, { side: -1 }),
    swarm(9, "wave", 10),
    swarm(12.5, "drop", 6, { aim: -160 }),
    swarm(13.3, "drop", 6, { side: -1, aim: 160 }),
    swarm(16.5, "loop", 10, { princess: true }),
    swarm(20.5, "dive", 8),
    swarm(23, "wave", 10, { side: -1 }),
    swarm(27, "eight", 12, { side: -1, princess: true }),
    swarm(31, "zigzag", 10, { speed: 460 }),
    swarm(34, "drop", 7, { speed: 460, aim: 0 }),
    swarm(37.5, "arc", 10, { speed: 460 }),
    swarm(39.5, "arc", 10, { side: -1, speed: 460 }),
    swarm(43, "spiral", 12, { princess: true }),
    swarm(47, "drop", 7, { speed: 480, aim: -150 }),
    swarm(47.8, "drop", 7, { side: -1, speed: 480, aim: 150 }),
    swarm(50.5, "dive", 10, { speed: 460 }),
    swarm(53.5, "zigzag", 10, { side: -1, speed: 480 }),
    swarm(57, "loop", 12, { princess: true, speed: 480 }),
  ],
  /**
   * The time between the starts of two members of a swarm: they fly in a chain. (0.17 first: the members of a slow
   * swarm touched each other, the user, 2026-12-12.)
   */
  gapSeconds: 0.22,
  /**
   * The pollen of the level is fixed (60 grains, `content/campaign.ts`): the males of all swarms hold `dronePollen`
   * grains together, spread evenly over them, and each young queen holds `princessPollen`. A perfect swarm drops
   * `perfectPollen` more, at the place of its last member. A test checks the sum.
   */
  dronePollen: 14,
  princessPollen: 2,
  perfectPollen: 2,
  /** The hint at the start shows for this time, the hint of a perfect swarm for `perfectSeconds`. */
  hintSeconds: 5,
  perfectSeconds: 1.6,
};

/** A winged male of the nuptial flight: small and dark. One cherry stone at level 1. */
export const DRONE = { radius: 16, hitPoints: 8 };

/** A young queen of the nuptial flight: large and golden, with long wings. Three cherry stones at level 1. */
export const PRINCESS = { radius: 26, hitPoints: 24 };

/**
 * One pass of the honeypot ants: at `at` seconds, `count` honeypot ants fly the path one after the other, from the left
 * (`side` 1) or from the right (-1), at `speed` field units per second.
 */
export type HoneyPass = {
  at: number;
  path: FlightPath;
  side: 1 | -1;
  count: number;
  speed: number;
};

/** The honeypot ants in a wave: their passes, in the order of their times. See `HONEY` and `sim/honey.ts`. */
export type HoneyGroup = { passes: readonly HoneyPass[] };

/** A pass of honeypot ants with the usual numbers: from the left, at the usual speed. */
function pass(
  at: number,
  path: FlightPath,
  count: number,
  more: Partial<HoneyPass> = {},
): HoneyPass {
  return { at, path, side: 1, count, speed: 190, ...more };
}

/**
 * The honey chamber ("Honigkammer"): a hazard level of the ant nest (the user's wish, 2026-12-10, after the big ships
 * of Chicken Invaders 3 that fly an S through the field and drop slow eggs). In the storerooms of the nest, honeypot
 * ants fly slowly through the field on long paths, one after the other. Their back body is a ball full of honey. From
 * time to time each one lays a clutch of slow drops of honey that fall straight down. A drop and the body of a
 * honeypot ant cost Seven a spot. Seven cannot shoot the drops. A honeypot ant takes many stones: then it bursts, and
 * pollen falls. One that flies out of the field takes its pollen with it. The level is won when the last pass is gone.
 * All lengths are in field units, all times in seconds.
 */
export const HONEY = {
  /**
   * The passes of the level: first one ant alone, soon chains of two and three, and often two passes at once, some on
   * mirrored paths that cross. (The first list, 11 passes of 23 ants, was much too easy for the user, 2026-12-10.
   * The next one, 18 passes of 35 ants in 75 seconds, was 20 % too long for the user, 2026-12-26: some passes in the
   * middle and the second pair of crossing snakes are gone. The time between the passes is the same.)
   */
  passes: [
    pass(2, "snake", 1),
    pass(6, "snake", 1, { side: -1 }),
    pass(11, "wave", 2),
    pass(16, "snake", 2, { side: -1 }),
    pass(16, "arc", 2),
    pass(22, "loop", 2),
    pass(26, "snake", 3, { side: -1 }),
    pass(30, "wave", 2, { speed: 200 }),
    pass(35, "snake", 2, { speed: 200 }),
    pass(35, "snake", 2, { side: -1, speed: 200 }),
    pass(41, "snake", 3, { speed: 210 }),
    pass(44, "wave", 2, { side: -1, speed: 210 }),
    pass(49, "arc", 2, { speed: 220 }),
    pass(49, "arc", 2, { side: -1, speed: 220 }),
  ],
  /** The time between the starts of two ants of a pass: they fly in a chain. */
  gapSeconds: 1.4,
  /** An ant lays its first clutch this long after it came into the field, and then one each `laySeconds`. */
  firstLaySeconds: 1,
  laySeconds: 3,
  /**
   * A clutch is this many drops, one each `dropSeconds`: a line of drops along the path, with room between them.
   * (0.22 seconds put them close together: the user wanted them farther apart.)
   */
  clutch: 3,
  dropSeconds: 0.45,
  /**
   * Before each clutch, the ant warns for this time: its ball of honey swells, trembles and blinks, and a drop grows
   * under it (the user's wish, 2026-12-12: the player must see when the drops come).
   */
  warnSeconds: 0.8,
  /** A drop falls straight down at this speed. Its radius is its hit area (12 was too small for the user). */
  dropSpeed: 170,
  dropRadius: 16,
  /** An ant lays no drops this near to the bottom edge: there the drops are at once on Seven. */
  noLayBottom: 220,
  /** A dead honeypot ant drops this many grains of pollen: 28 ants, 56 grains (3 each before 66.0). */
  pollen: 2,
  /** The hint at the start shows for this time. */
  hintSeconds: 5,
};

/**
 * A honeypot ant: large and slow, with a back body full of honey. About twelve cherry stones at level 1. (80 hit
 * points were too few for the user, 2026-12-10. With 120 and more, the bot lost: it killed too few, and their drops
 * filled the field.)
 */
export const HONEYPOT = { radius: 34, hitPoints: 100 };

/** The guard ants of a wave. They float in a loose row near the top of the field, as the rose chafers do. */
export type GuardGroup = {
  count: number;
  /** The height of the row. */
  top: number;
};

/**
 * The guard ant ("Wächterameise"): a flying ant in armor, as the carriers of the queen of the ants (`BEARER`). The user
 * wanted it as a kind of enemy of its own, with an attack that no other ant has. Its armor takes most of the force of
 * a hit, with sparks. Its attack is the armored ball (the user chose it of four ideas): it curls up into a ball and
 * glints (a warning), then it bounces through the field as a pinball, off the edges. As a ball, nothing hurts it. Then
 * it uncurls, dazed: for a moment its armor is open, and a hit does its full damage. Then it flies back to its place.
 * All lengths are in field units, all times in seconds.
 */
export const GUARD = {
  radius: 24,
  /** With its armor, about 15 cherry stones at level 1. Open, 5. */
  hitPoints: 40,
  /** The part of the damage of a hit that its armor lets through. */
  armor: 0.35,
  /** The part of the width of the field that the row uses. */
  rowWidth: 0.8,
  /** It floats in its place: this far up and down, and to the sides, each one in its own rhythm. */
  floatX: 25,
  floatY: 14,
  /** It flies in from the top edge to its place in this time. The guards start one after the other. */
  entrySeconds: 1.4,
  entryGapSeconds: 0.3,
  /** The first ball comes after this time. Then the guard nearest over Seven curls up each `attackEverySeconds`. */
  firstAttackSeconds: 2.5,
  attackEverySeconds: 2.6,
  /** At most this many guards curl up or roll at the same time. */
  mostRolling: 2,
  /** It curls up and glints for this time (a warning). Then it rolls at Seven. */
  curlSeconds: 0.8,
  /** It rolls for this time, at this speed, and bounces off the edges of the field. */
  rollSeconds: 3,
  rollSpeed: 520,
  /** As a ball, its body is a circle of this radius: it bounces off the edges with it. */
  ballRadius: 24,
  /** After its roll, it is dazed for this time: its armor is open. */
  dazedSeconds: 1.3,
  /**
   * Then it flies back to its place in this time: slow at first, faster in the middle, slow at the end. On its way back
   * its body hurts Seven again, after a short time (`returnHarmlessSeconds`): a guard that was dazed on Seven does not
   * hurt him at once. (The user found the first way back, 1.2 seconds and harmless, too fast and with no danger.)
   */
  returnSeconds: 2.4,
  returnHarmlessSeconds: 0.4,
};

/** The squads of mosquitoes in a wave. They come in from the top edge and float in their squads. */
export type MosquitoGroup = {
  /** The number of squads. The squads share the width of the field. */
  squads: number;
  /** The height of the top row of each squad. */
  top: number;
};

/**
 * The mosquito. It attacks with its sting: a squad of mosquitoes aims at Seven, blinks, and then
 * flies straight at the place where Seven was. All lengths are in field units, all times in seconds.
 */
export const MOSQUITO = {
  radius: 16,
  /** Two cherry stones kill it (one from level 3). In the gas, it lives about 1.8 seconds. */
  hitPoints: 12,
  /**
   * The places of the mosquitoes in a squad, relative to the top center of the squad, in units of
   * `spacingX` and `spacingY`: two rows of two. A squad has one mosquito for each place. They attack together.
   */
  slots: [
    { x: -0.5, y: 0 },
    { x: 0.5, y: 0 },
    { x: -0.5, y: -1 },
    { x: 0.5, y: -1 },
  ],
  /** The distance between two mosquitoes of a squad, to the side and up. */
  spacingX: 80,
  spacingY: 55,
  /** The first attack comes after this time. Then one squad attacks in each `attackEverySeconds`. */
  firstAttackSeconds: 2.5,
  attackEverySeconds: 2.5,
  /** The mosquito turns to Seven and follows him with its sting. */
  aimSeconds: 0.9,
  /** The mosquito blinks. Its direction does not change any more: the player can get out of the way. */
  warnSeconds: 0.5,
  /** The speed of the attack. */
  diveSpeed: 1150,
  /** The way from the top edge to its place, at the start and after an attack. */
  entrySeconds: 1.4,
  /** The squads come in one after the other, with this time between two squads. */
  entryGapSeconds: 0.5,
  /** Each mosquito floats a little around its place. */
  floatX: 40,
  floatY: 12,
  /** While it floats, its sting points down and swings this far to each side (radians). */
  swayAngle: 0.3,
};

/**
 * The malaria mosquito ("Anopheles"), a variant of the mosquito: brown, with dark spots on its wings and two long feelers
 * beside its sting. Its squads fly, float, aim and blink as the mosquitoes do (the same numbers). Its sting has a kink:
 * after a short dive, it stops, turns to Seven again and blinks, then it dives on. A player who gets out of the first
 * line must get out of the second one too. All times are in seconds.
 */
export const ANOPHELES = {
  radius: 16,
  /** Three cherry stones. With 12 (two stones, as the mosquito) and 3 squads, the bot won in 10 seconds. */
  hitPoints: 20,
  /** The first dive takes this time: about 230 units at the speed of the mosquito. */
  firstDiveSeconds: 0.2,
  /** At the kink, it turns to Seven and blinks for this time. Then the second dive comes. */
  kinkSeconds: 0.3,
  /** The first attack comes after this time. Then one squad attacks in each `attackEverySeconds`. */
  firstAttackSeconds: 2.5,
  attackEverySeconds: 2.5,
};

/** The swarm of fireflies in a wave. */
export type FireflyGroup = {
  count: number;
  /** The height of the top row of the swarm. */
  top: number;
};

/**
 * The firefly. Each one flies around its own place in the swarm and blinks in its own rhythm. At the peak of a flash,
 * it can spit a slow drop at Seven. The rhythms drift together: after about 14 seconds, most flash at the same time
 * and spit a volley. A hit throws a firefly out of the rhythm: a player who shoots fast stops the volley. The flash never
 * blinds the player (the user's rule). All lengths are in field units, all times in seconds.
 */
export const FIREFLY = {
  radius: 16,
  /** Four cherry stones at level 1. Fewer were too weak: see "The fireflies" in DESIGN.md. */
  hitPoints: 32,
  /** The places of the swarm: two rows with this distance, in this part of the width of the field. */
  rowGap: 120,
  swarmWidth: 0.8,
  /** It flies in from the top edge to its place in this time. The fireflies come one after the other. */
  entrySeconds: 1.6,
  entryGapSeconds: 0.12,
  /** It flies in soft waves around its place: this far to the sides, and this far up and down. */
  wanderX: 110,
  wanderY: 60,
  /** One flash and the dark after it take this time. The flash is this part of it. */
  cycleSeconds: 3.6,
  lightShare: 1 / 3,
  /** A firefly spits at the peak of each second flash: the fireflies spit at different flashes. */
  spitEvery: 2,
  /** The drops are slow: the player sees them come. */
  dropSpeed: 250,
  dropRadius: 9,
  /**
   * The rhythm of each firefly differs from the rhythm of the swarm by a part of a cycle, from -0.5 to 0.5. The
   * difference gets smaller: in this time, it falls to 37 %. From the largest difference to `syncedBy`, this takes
   * about 11 seconds.
   */
  syncSeconds: 4,
  /** A firefly this close to the rhythm of the swarm is in the rhythm. */
  syncedBy: 0.03,
  /**
   * When this part of the fireflies is in the rhythm, these spit a volley together at the next flash. Not all: else a
   * player could stop the volley with hits on one firefly.
   */
  volleyShare: 2 / 3,
  /** A hit throws a firefly at least this far out of the rhythm of the swarm (a part of a cycle). */
  stumble: 0.35,
};

/** The females of the fireflies in a wave: each one on a tall blade of grass, in a row. */
export type GlowwormGroup = {
  count: number;
  /** The height of the females: the tips of their blades of grass. */
  top: number;
};

/**
 * The female of the firefly ("Glühwürmchen-Weibchen"). It cannot fly: it sits on a tall blade of grass that grows up
 * from the bottom edge (the carrier of the rule for enemies that do not fly), and its tail glows all the time. From
 * time to time, it flashes and lures the nearest males of the swarm: they leave the swarm and circle around it, low in
 * the field, near Seven, and spit at him together. Each call also brings new males to the swarm, as long as a female
 * lives. Two leaves of grass close around it as a bud: no weapon hurts it there. It opens them only for its call. Thus the
 * player must hit it while it shines (since 2026-12-13: the user found the glowworms no threat). All lengths are in field
 * units, all times in seconds.
 */
export const GLOWWORM = {
  radius: 18,
  /** Seven cherry stones at level 1: less than one call takes. */
  hitPoints: 56,
  /** The row of the females uses this part of the width of the field. */
  rowWidth: 0.7,
  /** It climbs up its blade from below the bottom edge in this time. The females come one after the other. */
  climbSeconds: 1.8,
  climbGapSeconds: 0.5,
  /** The first call comes after this time. Then one female calls in each `callEverySeconds`, in turn. */
  firstCallSeconds: 6,
  callEverySeconds: 4,
  /** A call lures this many males: the nearest ones that circle no female yet. Its flash takes this time. */
  callCount: 3,
  /** The leaves open in this time before the call, with a light that grows. The call then takes `flashSeconds`. */
  openSeconds: 0.6,
  flashSeconds: 2.8,
  /** A call brings this many new males, up to the size of the swarm at the start. */
  callBrings: 2,
  /**
   * A male circles the female for this time, one turn in `orbitSeconds`: on an oval of this radius to the sides, and
   * 0.7 of it up and down.
   */
  lureSeconds: 7,
  orbitRadius: 120,
  orbitSeconds: 2.6,
  /** The males around her flash and spit at Seven together, this long after her call. */
  spitAfterSeconds: [2.4, 5.2],
  /** A male needs this time to leave the swarm for the female, and to come back. */
  pullSeconds: 1,
};

/** The caterpillars in a wave. They drift down from the top edge, one after the other. */
export type CaterpillarGroup = {
  count: number;
};

/**
 * The caterpillar on a silk thread: a young caterpillar that the wind carries ("ballooning", as the young
 * caterpillars of the gypsy moth do). It is a living bomb. It drifts down, and near Seven or low in the field
 * it swells, blinks and bursts. A hit makes it burst at once. Its burst hurts Seven and the other enemies
 * near it. All lengths are in field units, all times in seconds.
 */
export const CATERPILLAR = {
  radius: 18,
  /** Each hit makes it burst. */
  hitPoints: 1,
  /** The first caterpillar comes after this time, then one in each `everySeconds`. */
  firstSeconds: 2,
  everySeconds: 1.6,
  /** It drifts down at this speed and swings on its thread to the sides. */
  fallSpeed: 75,
  swayDistance: 70,
  swaySeconds: 3.2,
  /** It starts to swell when Seven is this near, or when it is this far over the bottom edge. */
  triggerDistance: 230,
  triggerHeight: 260,
  /** It swells and blinks for this time, then it bursts. */
  fuseSeconds: 1,
  /** A caterpillar in a burst bursts too, after this short time: a chain. */
  chainSeconds: 0.15,
  /** The burst hurts all in this radius. Each enemy in it takes this damage: enough for an ant and a mosquito. */
  blastRadius: 130,
  blastDamage: 12,
  /** The burst costs Seven this number of spots: twice a normal hit. */
  blastSpots: 2,
};

/**
 * The caterpillar of the peacock butterfly ("Tagpfauenauge"), a variant of the caterpillar: black, with white dots and
 * black spines. It drifts down on its thread and lights its fuse as the caterpillar does (the same numbers). Its burst
 * is no cloud: it shoots its spines in two rings, and one spine flies at Seven. Thus the player chooses where it bursts:
 * it bursts also when a weapon kills it. A burst of a caterpillar lights its fuse too. All lengths are in field units,
 * all times in seconds.
 */
export const PEACOCK = {
  radius: 18,
  /** Two cherry stones: it does not burst at the first hit, as the caterpillar does. */
  hitPoints: 16,
  /** The first one comes after this time, then one in each `everySeconds`. */
  firstSeconds: 2,
  everySeconds: 1.6,
  /**
   * Two rings of spines: this many in each ring. The fast ring has one spine that flies at Seven. The slow ring flies
   * between the spines of the fast ring: it closes its gaps. The first build had one ring of 10, and a player who stood
   * still won.
   */
  spines: 10,
  fastSpeed: 300,
  slowSpeed: 190,
  /** Each spine is a drop of this radius. */
  spineRadius: 8,
};

/** The earwigs in a wave. They sit on stems at the left and the right edge, and take turns at the two edges. */
export type EarwigGroup = {
  count: number;
  /** The height of the top place. */
  top: number;
};

/**
 * The earwig with its armor. It sits on a stem at the left or the right edge of the field, with its hard wing
 * covers closed: they take most of the force of a cherry stone. The gas hurts it fully. To attack, it crawls along the edge
 * to the height of Seven, opens its fan wings, curls its pincers over its back, blinks, and sweeps across the
 * field at that height. While its wings are open, one cherry stone kills it. All lengths are in field units,
 * all times in seconds.
 */
export const EARWIG = {
  radius: 18,
  /** With its fans open, it is a larger target: a stone hits it in this radius. Its touch hurts Seven only in `radius`. */
  openRadius: 34,
  /** In the gas, it lives about 2.8 seconds. One stone kills it while its wings are open. */
  hitPoints: 18,
  /**
   * While its wing covers are closed, a stone does only this part of its damage: about 7 stones at level 1,
   * 4 at level 4. In version 8.0, the stones bounced off and did no damage. The user wanted stones to hurt it.
   */
  armorFactor: 1 / 3,
  /** Its place on the stem: this far from the side edge. The rows of places are this far apart. */
  edgeDistance: 70,
  rowSpacing: 130,
  /** It crawls in from beside the field to its place in this time. The earwigs come one after the other. */
  entrySeconds: 0.6,
  entryGapSeconds: 0.4,
  /** The first attack comes after this time. Then one earwig attacks in each `attackEverySeconds`. */
  firstAttackSeconds: 3,
  attackEverySeconds: 2.2,
  /** It crawls along the edge to the height of Seven at this speed, for this time at most. */
  crawlSpeed: 450,
  crawlSeconds: 1.8,
  /**
   * It opens its wings, curls its pincers and blinks. Its height does not change any more: the player can get
   * out of the way.
   */
  snapSeconds: 0.55,
  /** The speed of the sweep across the field. */
  sweepSpeed: 850,
};

/** The rhinoceros beetles in a wave. They fly in from the top edge and float in a row. */
export type BeetleGroup = {
  count: number;
  /** The height of the row. */
  top: number;
};

/**
 * The rhinoceros beetle: big, heavy and covered by an armor of three plates (two wing covers and the neck
 * shield). Stones and bursts break the plates one after the other. The gas cannot crack a shell: it hurts the
 * beetle only when all plates are gone. The beetles float in a row at the top. In turn, one lowers its horn,
 * blinks, and rams to the place where Seven was. It is stuck there for a moment, then it climbs back. Without
 * its armor, it is angry and faster. All lengths are in field units, all times in seconds.
 */
export const BEETLE = {
  radius: 30,
  /**
   * The soft body under the armor: 5 stones at level 1, or about 6 seconds in the gas. With 24, the beetle died
   * half a second after its last plate: the player did not see it angry.
   */
  hitPoints: 40,
  /**
   * The armor has this many plates, and each plate takes this damage before it breaks off: 4 stones at level 1.
   * The first try with 12 was much too weak: the bot shot all 3 beetles in 5 seconds, while they flew in.
   */
  plates: 3,
  plateArmor: 30,
  /** The row of the beetles uses this part of the width of the field. */
  rowWidth: 0.6,
  /** It flies in from the top edge to its place in this time. The beetles come one after the other. */
  entrySeconds: 1.6,
  entryGapSeconds: 0.6,
  /** It floats this far to the sides of its place. */
  floatX: 60,
  /** The first attack comes after this time. Then one beetle attacks in each `attackEverySeconds`. */
  firstAttackSeconds: 3,
  attackEverySeconds: 3.2,
  /** It lowers its horn and blinks. Its target is fixed now: the player can get out of the way. */
  warnSeconds: 0.7,
  /** The speed of the ram. It is heavy: slower than the sting of a mosquito. */
  ramSpeed: 650,
  /** After the ram, it is stuck for this time. */
  stuckSeconds: 0.9,
  /** It climbs back to its place at this speed. */
  climbSpeed: 260,
  /** Without its armor, it rams and climbs this much faster. */
  angrySpeedUp: 1.4,
  /**
   * Without its armor, it attacks in rage (the user's wish): a burst of this many short thrusts, each at most
   * `thrustReach` far and aimed at Seven again, with a short blink before each one. After the burst, it is dizzy
   * for a shorter time.
   */
  angryThrusts: 3,
  thrustReach: 220,
  /**
   * The blink before a thrust, and the speed of a thrust. With a blink of 0.22 second and the speed of a ram, the
   * burst was too slow for the user: now each thrust takes about 0.23 second in place of 0.46.
   */
  thrustWarnSeconds: 0.11,
  thrustSpeed: 1800,
  angryStuckSeconds: 0.45,
};

/** The bombardier beetles in a wave. They fly in from the top edge and float in a row. */
export type BombardierGroup = {
  count: number;
  /** The height of the row. */
  top: number;
};

/**
 * The bombardier beetle. A real one shoots a boiling spray from the tip of its back part, with a bang, and it can
 * aim the tip. In the game, the bombardiers float in a row. One after the other turns its back to Seven, the tip
 * swells and glows, and then it shoots a fan of hot drops at him. The fan turns a little from shot to shot of the
 * same beetle: the gaps move. All lengths are in field units, all times in seconds.
 */
export const BOMBARDIER = {
  radius: 20,
  /**
   * 6 stones at level 1, or about 8 seconds in the gas. The first tries with 14 and 32 were too weak: the bot shot
   * all 4 bombardiers in 4 and 5 seconds, after one shot at most.
   */
  hitPoints: 50,
  /** The row of the bombardiers uses this part of the width of the field. */
  rowWidth: 0.7,
  /** It flies in from the top edge to its place in this time. The bombardiers come one after the other. */
  entrySeconds: 1.4,
  entryGapSeconds: 0.4,
  /** It floats this far to the sides of its place, and this far up and down. */
  floatX: 70,
  floatY: 10,
  /** The tip of its back part is this far from its middle. The drops start there. */
  tipDistance: 25,
  /**
   * The first attack comes after this time. Then they shoot in turn, so that each bombardier shoots about once
   * in `shotEverySeconds`: with 4 bombardiers, one shot each 0.9 second.
   */
  firstAttackSeconds: 1.6,
  shotEverySeconds: 3.6,
  /** It turns its back to Seven and follows him, while the tip of its back part swells and glows. */
  aimSeconds: 0.65,
  /** After the shot, it shakes from the bang for this time. */
  recoilSeconds: 0.4,
  /** The fan: this many drops, with this angle between two of them (radians). */
  shots: 3,
  spread: 0.32,
  /** From one shot to the next of the same beetle, the fan turns by this angle (radians): left, middle, right. */
  fanShift: 0.12,
  /** The hot drops are bigger and faster than the drops of the ants. */
  dropSpeed: 380,
  dropRadius: 11,
};

/**
 * The mortar beetle ("Mörserkäfer"), a variant of the bombardier beetle: it floats in a row, turns its back to Seven
 * and aims as the bombardier does (the same numbers). Its shot is a big hot bubble that flies high, in an arc, to the
 * place where Seven was. A ring on the ground marks that place. There, the bubble bursts into a ring of drops that fly
 * out to all sides. All lengths are in field units, all times in seconds.
 */
export const MORTAR = {
  radius: 22,
  /** 7 stones at level 1: a little tougher than the bombardier (48). */
  hitPoints: 56,
  /** Each mortar beetle shoots about once in this time: the beetles of the row shoot in turn. */
  shotEverySeconds: 4.4,
  /** The bubble flies this long. In this time, the player gets out of the ring. */
  shellSeconds: 1.4,
  /** The radius of the bubble in its flight. It flies high: it hurts nobody before its burst. */
  shellRadius: 13,
  /** The burst: this many drops, at this speed, with this radius. */
  burstDrops: 8,
  dropSpeed: 250,
  dropRadius: 10,
  /** The ring on the ground shows this radius: the bot keeps out of it too. */
  markRadius: 70,
};

/** The stink bugs in a wave. They fly in from the top edge and cruise over the field. */
export type StinkbugGroup = {
  count: number;
  /** The height of the highest places. */
  top: number;
};

/**
 * The stink bug: a broad bug with a shield on its back, slow and tough. The stink bugs cruise over the field. In
 * turn, the stink bug nearest to Seven holds still, pumps itself up, and lobs a stink bomb at the place of Seven.
 * The bomb bursts there into a stink cloud that stays for some seconds. A hit lets it puff a small cloud, and a
 * dead stink bug leaves a big cloud. All lengths are in field units, all times in seconds.
 */
export const STINKBUG = {
  /** 25 % more than the first 32, as the figure (the user's wish). */
  radius: 40,
  /**
   * 12 stones at level 1, or about 15 seconds in the gas. With 64 (8 stones), the bot shot all 4 stink bugs in
   * 9 to 27 seconds: they were not tough.
   */
  hitPoints: 100,
  /** The places of the stink bugs use this part of the width of the field. */
  rowWidth: 0.75,
  /** It flies in from the top edge to its place in this time. The stink bugs come one after the other. */
  entrySeconds: 1.8,
  entryGapSeconds: 0.5,
  /**
   * Its place moves slowly to the sides and up and down, each stink bug in its own rhythm. Every second stink bug
   * has its place `rowGap` lower than the top.
   */
  cruiseX: 170,
  cruiseY: 45,
  rowGap: 110,
  /** It flies to its place at this speed at most: it is heavy and slow. */
  cruiseSpeed: 140,
  /**
   * The first bomb comes after this time. Then they drop in turn, so that each stink bug drops about one bomb in
   * `bombEverySeconds`: with 4 stink bugs, one bomb each 1.5 seconds.
   */
  firstAttackSeconds: 2.5,
  bombEverySeconds: 6,
  /** After a bomb, a stink bug waits at least this time for its next bomb. */
  restSeconds: 3.5,
  /** It holds still, turns its head to Seven and pumps itself up. Its scent glands glow. */
  chargeSeconds: 0.75,
  /** After the bomb, it shakes for this time. */
  releaseSeconds: 0.45,
  /** The stink bomb flies in an arc and bursts at the place of Seven after this time. */
  bombSeconds: 1,
  /** The fall of the bomb in field units per second, per second. It gives the arc. */
  bombGravity: 600,
  bombRadius: 13,
  /** The bomb bursts at least this far under the stink bug. */
  lowestDrop: 120,
  /** At each third of its hit points that it loses, it puffs a small cloud. */
  puffs: 3,
};

/** One kind of stink cloud: its full radius and the length of its life. */
export type CloudKind = { radius: number; seconds: number };

/**
 * The stink clouds. They hurt only Seven. All lengths are in field units, all times in seconds.
 */
export const STINK = {
  /** The cloud of a stink bomb. */
  bomb: { radius: 95, seconds: 7 } satisfies CloudKind,
  /** The small cloud that a stink bug puffs when a hit takes a third of its hit points. */
  puff: { radius: 60, seconds: 3.5 } satisfies CloudKind,
  /** The big cloud that a dead stink bug leaves. */
  death: { radius: 125, seconds: 6.5 } satisfies CloudKind,
  /** A new cloud grows from a third of its radius to its full radius in this time. */
  growSeconds: 0.4,
  /** Over its life, it swells by this part of its radius. In the last `fadeSeconds`, it shrinks to nothing. */
  swell: 0.15,
  fadeSeconds: 1.2,
  /** Stink is heavier than air: a cloud sinks at this speed and wanders this fast to the sides. */
  sinkSpeed: 14,
  wanderSpeed: 12,
  /** Seven is in a cloud when his middle is nearer than this part of its radius plus his hit radius. */
  harmPart: 0.8,
  /** After this time in the clouds, Seven loses a spot. Out of the clouds, the time goes back at half the speed. */
  hurtSeconds: 0.45,
  recoverPart: 0.5,
  /**
   * The gas of Seven blows a cloud away: each puff in it pushes the cloud in its own direction with this
   * acceleration, up to `pushMost`. The push gets slower by `pushDrag` per second. The citronella also breaks the
   * stink: a cloud in the gas ages `gasAging` times as fast.
   */
  pushAccel: 900,
  pushMost: 300,
  pushDrag: 1.5,
  gasAging: 3,
};

/** The chains of processionary caterpillars of a wave. They come one after the other, from the left and the right edge. */
export type ProcessionaryGroup = {
  chains: number;
  /** The caterpillars in one chain, with its head. */
  length: number;
};

/**
 * The oak processionary caterpillar ("Eichenprozessionsspinner"). The caterpillars crawl in a chain, nose to tail, as
 * the real ones do. The head of the chain spins a thread of silk, and the others follow it on the thread: they do not
 * fly, the thread carries them. Only the head picks the way: in zigzags across the field, row by row lower, then in a
 * circle around Seven that gets smaller. When a caterpillar dies, the ones behind it hurry and close the gap: the chain
 * stays together. When the head dies, the next caterpillar is the new head, and the chain stops for a moment. A touch
 * costs Seven a spot. All lengths are in field units, all times in seconds.
 *
 * The first build came in from the top edge, straight down, at 115 units per second, with 8 hit points (one stone):
 * all caterpillars came through the same column, and the bot shot both chains in 14 seconds, with no lost spot.
 */
export const PROCESSIONARY = {
  /** 15 in the first build: in the game, a caterpillar was only 22 pixels long, and the chain looked like a zip. */
  radius: 20,
  /** 16 before the play-test of 2026-12-13. */
  hitPoints: 20,
  /** The head of the chain at the start is tougher. A new head keeps its own hit points. */
  headHitPoints: 40,
  /** The way between two caterpillars of the chain, along the thread. */
  spacing: 40,
  /** The head crawls at this speed and turns at most this fast (radians per second). */
  speed: 175,
  turnSpeed: 3.4,
  /** A caterpillar behind a gap crawls this much faster, until the gap is closed. */
  catchUp: 160,
  /**
   * The heights of the zigzag. The head crawls from one side to the other and one row lower each time. The first chain
   * comes in at its side edge in the top row, the second one in the next row: two chains in one row crossed each other.
   */
  rows: [330, 150],
  /** The zigzag turns this far from the side edge. A point of the way counts as reached this near. */
  edge: 150,
  reach: 45,
  /** The circle around Seven: from this radius to this one, in this time. The head aims this far ahead (radians). */
  millFrom: 300,
  millTo: 90,
  millSeconds: 5,
  millAhead: 0.5,
  /** The next chain starts this much later. */
  chainGapSeconds: 5,
  /**
   * The stinging hairs (the user, 2026-12-13: "the chain is no danger at all"): a wave runs through the chain from the
   * head to the end, as the real caterpillars jerk all together against an enemy. Each caterpillar bristles up and
   * blinks for `bristleSeconds`, the next one starts `rippleSeconds` later. Then each `every`th one shoots two hairs:
   * one to each side of the chain. The first wave comes after `firstSeconds`, the next ones after `againSeconds`.
   */
  hairs: {
    firstSeconds: 2.2,
    againSeconds: 3.6,
    bristleSeconds: 0.55,
    rippleSeconds: 0.07,
    every: 2,
    /** The hair on the side of Seven turns to him, at most by this angle (radians). */
    aim: 0.9,
    speed: 270,
    radius: 8,
  },
};

/**
 * The wasp nests and the wasps in a wave. The nests hang in a row from twigs at the top. Their wasps swarm around them.
 * The nests and the wasps share one group, because a wasp needs its nest.
 */
export type WaspGroup = {
  nests: number;
  /** The height of the middle of the nests. */
  top: number;
  /** The number of wasps at the start. They fly in from the top edge to the swarm around their nest. */
  wasps: number;
};

/** The hornets of a wave. Each one patrols its own station near the top of the field. */
export type HornetGroup = {
  count: number;
  /** The height of the stations. */
  top: number;
};

/**
 * The hornet ("Hornisse"), a variant of the wasp: larger, brown and golden, and much tougher. It has no nest and no
 * swarm: each hornet patrols its own station and hunts Seven alone. It does not give up after one pass: it brakes,
 * turns and comes back for a second pass. Its sting costs Seven two spots. Real hornets fly at night too: it
 * fits the garden at night. All times are in seconds.
 */
export const HORNET = {
  radius: 26,
  /** 120 in the first build: the user found that it took too long to kill. */
  hitPoints: 80,
  /** Its sting costs Seven this many spots. */
  stingSpots: 2,
  /** The part of the width of the field that the stations share. The hornets fly in with this time between two. */
  stationWidth: 0.8,
  entryGapSeconds: 0.7,
  /** It patrols around its station on a figure of eight: this far to the sides and up and down, in this time. */
  patrolX: 200,
  patrolY: 50,
  patrolSeconds: 4.5,
  /** It flies to its station or back to it with this speed at most. */
  hoverSpeed: 320,
  /** The first attack comes after this time. Then a hornet starts to buzz in each `attackEverySeconds`. */
  firstAttackSeconds: 1.2,
  attackEverySeconds: 1.6,
  /** A hornet patrols at least this long before its next attack. */
  restSeconds: 1.5,
  /** At most this many hornets buzz or hunt at the same time. */
  mostHunters: 2,
  /** It buzzes, curls its back part and blinks: the warning. It turns to Seven but does not move. */
  buzzSeconds: 0.6,
  /** The hunt: slower than a wasp (it is heavier), and it turns slower. A hook to the side makes it fly past. */
  huntSpeed: 470,
  turnSpeed: 2.2,
  /**
   * A pass ends when Seven is this far behind it (radians), or after this time, or over the edge of the field, but the
   * edge only after `outAfterSeconds`: after its turn, it can start a pass a little out of the field.
   */
  passAngle: 1.75,
  passSeconds: 1.8,
  outAfterSeconds: 0.3,
  /**
   * The passes of one attack. Between two passes, it brakes and turns back to Seven. With 3, one attack took 4 seconds
   * on average, and the user found that it hunted too long.
   */
  passes: 2,
  /** The turn between two passes: this time, at this speed, with this many times its turn speed. */
  turnSeconds: 0.5,
  turnFlySpeed: 140,
  turnSpeedUp: 3,
  /** After its last pass, it flies back to its station with this speed, at most this time. */
  returnSpeed: 380,
  returnSeconds: 3,
  /** Its way back ends this near to its station. */
  returnEnd: 70,
};

/**
 * The wasp nest: a grey ball of paper that hangs from a twig at the top of the field. It has many hit points. About
 * each 3 seconds, a wasp crawls out of the hole at its bottom, until the nest breaks. When it breaks, its wasps get
 * angry. All lengths are in field units, all times in seconds.
 */
export const NEST = {
  /** The figure is 1.3 times the size of its parts: the nest is a big target. */
  radius: 58,
  /**
   * 50 stones at level 1 (about 10 seconds of fire), or about 60 seconds in the gas. The gas is weak against one
   * hard enemy: the stones are the weapon for the nest. With 200 and 320, the bot broke the nest after 9 seconds,
   * when only 2 wasps had come out.
   */
  hitPoints: 800,
  /** The nests of a wave hang in a row that uses this part of the width of the field. */
  rowWidth: 0.5,
  /** It comes down from the top edge on its twig in this time. */
  entrySeconds: 1.2,
  /** A wasp crawls out of the hole this often. */
  hatchEverySeconds: 3,
  /** Before a wasp comes out, the nest swells and two eyes glow in its hole for this time: a warning. */
  hatchSeconds: 0.6,
  /** The nest waits while this many of its wasps live. Thus the swarm does not grow without end. */
  mostWasps: 6,
  /** The hole is this far under the middle of the nest. A new wasp starts there. */
  holeDepth: 56,
};

/**
 * The wasp: fast, yellow and black, with a thin waist and a sting. It swarms around its nest. In turn, one wasp buzzes
 * (the warning) and then hunts Seven on a curve: it can only turn slowly, so a hook to the side makes it fly past.
 * After the pass, it flies a loop back to the swarm. When its nest breaks, it gets angry: faster, and it attacks more
 * often. All lengths are in field units, all times in seconds.
 */
export const WASP = {
  radius: 19,
  /** Two stones at level 1 (one from level 3), or about 1.8 seconds in the gas. */
  hitPoints: 12,
  /** It crawls out of the hole of its nest and drops this far in this time. */
  emergeSeconds: 0.5,
  emergeDrop: 34,
  /** The swarm flies around the nest: on a ring of this radius, flat, a little under the nest. */
  swarmRadius: 190,
  swarmFlat: 0.45,
  swarmDrop: 40,
  /** The swarm turns slowly around the nest (radians per second), and each wasp darts this far around its place. */
  swarmTurn: 0.35,
  jitter: 14,
  /** It flies to its place in the swarm with this speed at most. */
  hoverSpeed: 380,
  /**
   * The first attack comes after this time. Then a wasp starts to buzz in each `attackEverySeconds`. With 1.3, a
   * wasp hunted nearly all the time: the bot only dodged and broke no nest in 150 seconds.
   */
  firstAttackSeconds: 2.5,
  attackEverySeconds: 2,
  /** A wasp rests at least this long in the swarm before its next attack. */
  restSeconds: 1,
  /** At most this many wasps buzz or hunt at the same time. */
  mostHunters: 2,
  /** It buzzes, curls its back part and blinks: the warning. It turns to Seven but does not move. */
  buzzSeconds: 0.5,
  /**
   * The hunt: it flies at this speed and turns to Seven by at most this angle per second. Its curve has a radius of
   * about 210 units: a hook to the side makes it fly past.
   */
  huntSpeed: 540,
  turnSpeed: 2.6,
  /** The hunt ends when Seven is this far behind it (radians), or after this time. */
  passAngle: 1.75,
  huntSeconds: 1.8,
  /**
   * The loop back to the swarm: this speed, at most this time. While its flight points down (its direction up is
   * less than `loopUp`), it turns away from Seven. Then it flies to its place.
   */
  loopSpeed: 460,
  loopUp: 0.3,
  loopSeconds: 3,
  /** Its loop ends this near to its place in the swarm. Then it slows down. */
  loopEnd: 70,
  /**
   * The edge of the field is a wall for a wasp: this near to an edge, on its way out, it turns back this many times
   * as fast. It never flies more than `edgeOut` out of the field. Without the wall, its slow loop took it far out of
   * the picture for a long time (the user's remark).
   */
  edgeTurn: 120,
  edgeTurnSpeedUp: 3.5,
  edgeOut: 30,
  /** An angry wasp (its nest is gone) flies and turns this much faster, buzzes shorter and attacks more often. */
  angrySpeedUp: 1.25,
  angryBuzzSeconds: 0.32,
  angryAttackEverySeconds: 1.1,
  angryMostHunters: 3,
};

/** The orb weavers in a wave. They lower themselves from the top edge. Each one spins one web. The webs hang in a row. */
export type WeaverGroup = {
  count: number;
  /** The height of the middle of the webs. */
  top: number;
};

/**
 * The orb weaver: a garden spider (cross spider) that spins a web as cover. It lowers itself from the top on a thread
 * and spins a web across a part of the field. A finished web catches the stones of Seven, and the beam of the burning
 * glass burns the threads. The gas goes through the mesh. The weaver sits in the middle of its web and does not shoot.
 * When Seven is under it, it raises its front legs, drops on its thread and bites. When its web has holes, it runs to
 * them and mends them, one after the other. All lengths are in field units, all times in seconds.
 */
export const WEAVER = {
  radius: 26,
  /**
   * 7 stones at level 1, or about 9 seconds in the gas. Its web protects it most of the time: the player hits it while
   * it spins, after a bite and while it mends a hole. With 40, the bot shot both weavers while they came down, before
   * the first web.
   */
  hitPoints: 56,
  /** The webs of a wave hang in a row that uses this part of the width of the field. */
  rowWidth: 0.46,
  /**
   * The web: an orb of this half width (about a fifth of the field width) and half height, slanted by this angle
   * (radians). The outer end of each web is higher.
   */
  webHalfWidth: 160,
  webHalfHeight: 92,
  webTilt: 0.22,
  /** The web has this many cells across its width. Each cell is a strip from the bottom to the top of the web. */
  cells: 8,
  /** A cell takes this damage before it tears open: 4 stones at level 1. */
  cellStrength: 32,
  /** Silk burns well: the beam of the burning glass does this many times its damage to a cell. */
  beamBurn: 1.5,
  /**
   * The first weaver comes after this time, when the ants are on their way in. Then the others come, with this time
   * between two of them.
   */
  firstSeconds: 1.6,
  entryGapSeconds: 0.8,
  /** It lowers itself from the top edge to the first anchor of its web in this time. */
  lowerSeconds: 0.7,
  /** It spins its web in this time: first the bridge and the radial threads, then the spiral. */
  spinSeconds: 2.4,
  /**
   * The first bite can come after this time. Then a weaver can bite each `biteEverySeconds`, if Seven is under one.
   * After a bite, a weaver rests at least `restSeconds`.
   */
  firstAttackSeconds: 5,
  biteEverySeconds: 1.6,
  restSeconds: 3,
  /** It bites only when Seven is under it: lower than its hub by this much, and at most this far to the side. */
  biteBelow: 80,
  biteSide: 200,
  /** The warning: it raises its front legs and blinks. Its target is fixed now: the player can get out of the way. */
  threatSeconds: 0.55,
  /** It drops on its thread to its target at this speed, bites there for this time, and climbs back at this speed. */
  dropSpeed: 1250,
  biteSeconds: 0.5,
  climbSpeed: 420,
  /** It runs on its web at this speed. It mends one cell in this time. */
  runSpeed: 300,
  mendSeconds: 1.4,
};

/**
 * The wasp spider ("Wespenspinne", Argiope), a variant of the orb weaver: yellow, black and white stripes. It lowers
 * itself, spins, sits, bites and mends as the orb weaver does (the same numbers). Its web has a white zigzag band
 * through the hub, from the top to the bottom, as a real wasp spider spins it. A stone that hits the band bounces back
 * down as a drop, and stones do not tear the band. Thus the spider in its hub is safe from the stones: the player
 * burns the band with the beam, uses the seeds of the dandelion, or tears a hole beside it to lure the spider out. All
 * lengths are in field units, all times in seconds.
 */
export const ARGIOPE = {
  radius: 26,
  /**
   * 12 stones at level 1. The orb weaver has 56. With 72, the bot shot it while it spun its web, before the band was
   * there. The player hits it best when it mends a hole beside the band.
   */
  hitPoints: 96,
  /** The band covers the cells whose middle is nearer to the hub than this: the two middle cells. */
  bandHalfWidth: 45,
  /** A stone bounces back down from the band as a drop at this speed, with this radius. */
  bounceSpeed: 420,
  bounceRadius: 8,
};

/** The spider mothers in a wave. Each one hangs on her thread from a point over the top edge, in a row. */
export type MotherGroup = {
  count: number;
};

/**
 * The spider mother: a nursery web spider that carries her egg sac under her. She hangs on a long thread from over the
 * top edge (her carrier) and swings over the field as a pendulum. Her egg sac ripens. When it is ripe, it bursts, and
 * a brood of small spiderlings swarms out and crawls at Seven. A player who shoots the egg sac before it is ripe
 * stops the brood. As long as she lives, she spins a new egg sac after a time. She does not hold Seven (the user did
 * not want a loss of control). All lengths are in field units, all times in seconds.
 */
export const MOTHER = {
  radius: 26,
  /**
   * 20 stones at level 1. With 90, the bot shot both mothers in 8 to 10 seconds, before the first egg sac was ripe.
   */
  hitPoints: 160,
  /** The points of the threads use this part of the width of the field. */
  rowWidth: 0.7,
  /** The thread is this long when she is down. She lowers herself on it in `lowerSeconds`. */
  threadLength: 380,
  lowerSeconds: 1.6,
  /** She swings to each side by this angle (radians), one full swing in this time. */
  swingAngle: 0.55,
  swingSeconds: 7,
  /** She spins her first egg sac this long after she is down, and a new one this long after the old one is gone. */
  firstSacSeconds: 0.5,
  sacGapSeconds: 4,
};

/** The egg sac of a spider mother. It hangs under her, and falls when she dies. */
export const EGGSAC = {
  radius: 16,
  /** Three stones: a shot egg sac lets no spiderling out. */
  hitPoints: 24,
  /** It ripens in this time. Then it bursts. */
  ripeSeconds: 6,
  /** It hangs this far under the middle of the mother. Without her, it falls at this speed. */
  below: 34,
  fallSpeed: 60,
};

/** The small spiderlings out of a ripe egg sac. Each hit kills one, and the gas kills the swarm. */
export const SPIDERLING = {
  radius: 10,
  hitPoints: 6,
  /** This many come out of one egg sac. */
  brood: 10,
  /** They spread out at this speed, then they crawl at Seven at `chaseSpeed`. `steer` is how fast they turn (1/s). */
  spreadSpeed: 280,
  chaseSpeed: 105,
  steer: 1.6,
  /** Each one wobbles to the side at this speed: the swarm does not crawl in one line. */
  wobble: 45,
};

/** The boss fight with the big caterpillar: its height in the field. */
export type BigCaterpillarGroup = {
  /** The height of its place, in field units from the middle of the field (y up). */
  top: number;
};

/**
 * The rules that all bosses share (`sim/boss.ts`): a hit makes a boss flinch for `flinchSeconds`. The bar of its life
 * shows the lost part for `trailSeconds`, then the lost part shrinks at `trailSpeed` of the full hit points per second.
 * The name card shows from its roar until `cardSeconds` after it.
 */
export const BOSS_RULES = {
  flinchSeconds: 0.16,
  trailSeconds: 0.5,
  trailSpeed: 0.45,
  cardSeconds: 1.2,
};

/**
 * The number of a phase of a boss. A mini boss has 3 phases, the boss of a chapter has 5 (the user, 2026-12-10: "Ant
 * Queen bzw. Kapitel-Bosse brauchen 5 Phasen, Mini-Bosse nur 3").
 */
export type PhaseNumber = 1 | 2 | 3 | 4 | 5;

/** The phases of a mini boss. */
export type MiniBossPhase = 1 | 2 | 3;

/**
 * What the shared parts of a boss (`sim/boss.ts`, the displays and the effects) know of each boss: its hit points, the
 * times of its entrance and its cries, the height of its mouth over its middle, and where each of its phases starts (a
 * part of its full hit points): phases 1 to 3 for a mini boss, 1 to 5 for the boss of a chapter.
 */
export type BossInfo = {
  radius: number;
  hitPoints: number;
  /**
   * Its figure reaches this far under its middle (its leaf, for example). It starts its entrance this far over the top
   * edge: nothing of it shows before its entrance. Its `radius` when it is missing.
   */
  entryReach?: number;
  entrySeconds: number;
  roarSeconds: number;
  rageSeconds: number;
  mouthY: number;
  phases: Record<MiniBossPhase, { from: number }> & Partial<Record<4 | 5, { from: number }>>;
};

/** What the shared parts know of the boss of a chapter: it has all 5 phases. */
export type ChapterBossInfo = BossInfo & { phases: Record<PhaseNumber, { from: number }> };

/** One phase of the big caterpillar. */
export type BossPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its fan of drops: this many drops, one fan in each `spitEverySeconds`. */
  shots: number;
  spitEverySeconds: number;
  /** It rocks its twig to and fro in this time. `null`: only the wind sways it. */
  rockSeconds: number | null;
  /** It drops a ball of frass in each `frassEverySeconds`. `null`: no frass. */
  frassEverySeconds: number | null;
  /**
   * It calls `count` small caterpillars of a kind in each `everySeconds`: the green caterpillars, or the black
   * caterpillars of the peacock butterfly. They come down on their silk threads. `null`: none.
   */
  summon: { kind: "caterpillar" | "peacock"; count: number; everySeconds: number } | null;
};

/**
 * The big caterpillar: the mini boss of the tutorial (CAMPAIGN.md). It sits on a large leaf at the end of a twig that
 * comes down into the field from the top (who does not fly needs a carrier), and eats the leaf. It teaches what a
 * boss is: its entrance, the bar of its life, a weak spot and three phases.
 * - Its entrance: the twig bends down into the field, then the caterpillar rears up and cries out. Meanwhile, nothing
 *   can hurt it, and it does not attack.
 * - Its weak spot: it lifts its head to spit or to call. While its head is up, it takes much more damage. Else its
 *   thick skin takes little.
 * - Phase 1: the wind sways its twig a little. It spits a fan of 3 slow drops at Seven from time to time.
 * - Phase 2 (at 2/3 of its life): a short cry of rage. It rocks its twig to and fro, spits a fan of 5 drops, and calls
 *   small caterpillars: they come down on their silk threads and burst near Seven.
 * - Phase 3 (at 1/3 of its life): a cry of rage again. It rocks faster, spits more often, calls the black
 *   caterpillars of the peacock butterfly, and drops balls of frass that fall slowly.
 * During a cry of rage, nothing hurts it: one strong hit cannot jump over a phase.
 * All lengths are in field units, all times in seconds.
 */
export const BIG_CATERPILLAR = {
  /** Its body is a column, about 120 units wide and 240 high: the circle covers its middle. */
  radius: 80,
  /** The bot needs about 45 seconds with the "Kernspucker" at level 1, and about 70 seconds with the "Brennglas". */
  hitPoints: 850,
  /**
   * Its entrance (the user's wishes, 2026-12-04): first Seven flies to the tree over its arena, and the clouds come,
   * for `approachSeconds`: the arrival (`ARRIVAL`, the user's wish of 2026-12-09: the tree comes with the ground, it
   * does not fade in). Then its weight bends the twig down: the leaf comes in from the top in `entrySeconds`, goes `bounce.depth`
   * under its place and springs back. It eats on for `unawareSeconds`: it has not seen Seven. Then it sees him
   * (`noticeSeconds`): it stops, lifts its head, stares with wide eyes, and its face turns furious. Then it cries out
   * for `roarSeconds`. In a new try after a death, the entrance is short (`again`): no notice. (It munched over the
   * field first, with bits of its leaf that fell: the user found that strange, as nothing of it showed yet.)
   */
  approachSeconds: ARRIVAL.seconds,
  entrySeconds: 1.4,
  unawareSeconds: 1,
  noticeSeconds: 0.9,
  bounce: { depth: 40, seconds: 0.5, swing: 0.06 },
  again: { approachSeconds: 0.6, entrySeconds: 0.9 },
  /** Its leaf hangs far under its middle. */
  entryReach: 420,
  roarSeconds: 1.8,
  /**
   * Its twig is a pendulum: it hangs from a point this far over its place. The wind sways it by `swayAngle` (radians)
   * in `swaySeconds`. In its anger it rocks the twig by `rockAngle`.
   */
  twig: 520,
  swayAngle: 0.08,
  swaySeconds: 5,
  rockAngle: 0.5,
  /** The first spit comes this long after a cry. Then one spit in each `spitEverySeconds` of the phase. */
  firstSpitSeconds: 1.2,
  /** Its cry of rage at the start of phase 2 and 3: as long as its first cry, and with the same look. */
  rageSeconds: 1.8,
  /** It calls the small caterpillars for this time, its head up. Its first call in a phase comes after `firstCall`. */
  callSeconds: 1.4,
  firstCallSeconds: 2.5,
  /** It lifts its head for this time before it spits (a warning), and keeps it up for this time after the spit. */
  rearSeconds: 0.8,
  spitSeconds: 0.5,
  /** The angle between two drops of a fan (radians). They start at its mouth. */
  spread: 0.26,
  dropSpeed: 260,
  dropRadius: 10,
  /** Its mouth over its middle, and its back end under it. */
  mouthY: 70,
  backY: -100,
  /** The three phases (see `BossPhase`). */
  phases: {
    1: {
      from: 1,
      shots: 3,
      spitEverySeconds: 2.6,
      rockSeconds: null,
      frassEverySeconds: null,
      summon: null,
    },
    2: {
      from: 2 / 3,
      shots: 5,
      spitEverySeconds: 2.1,
      rockSeconds: 6,
      frassEverySeconds: null,
      summon: { kind: "caterpillar", count: 2, everySeconds: 9 },
    },
    3: {
      from: 1 / 3,
      shots: 5,
      spitEverySeconds: 1.5,
      rockSeconds: 3.8,
      frassEverySeconds: 1.2,
      // The black caterpillars of the peacock butterfly (the user's wish): their burst shoots rings of spines.
      summon: { kind: "peacock", count: 2, everySeconds: 8 },
    },
  } satisfies Record<1 | 2 | 3, BossPhase>,
  /** The balls of frass fall slowly. */
  frassSpeed: 140,
  frassRadius: 13,
  /** The part of the damage that it takes with its head down, and with its head up (the weak spot). */
  closedDamage: 0.4,
  openDamage: 1.5,
  /** When it dies, this many clumps of pollen fall. */
  lootClumps: 12,
  /**
   * The storm of its fight (the user's choice, 2026-12-04): after the shower of rain the sun is out, but in its
   * entrance the clouds come back, darker than in the rain (1 is the dark of the shower). Its first cry and each cry
   * of rage come with a lightning. In each phase the clouds get darker and the lightning comes more often. A fine
   * drizzle falls in the background: it is only a picture, it does not hurt.
   */
  storm: {
    clouds: { 1: 1.3, 2: 1.45, 3: 1.6 },
    lightning: {
      1: { min: 7, max: 11 },
      2: { min: 5, max: 8 },
      3: { min: 2.5, max: 5 },
    },
    /** The drizzle in each phase, from 0 to 1. The sound of the rain follows it. */
    drizzle: { 1: 0.6, 2: 0.8, 3: 1 },
  } satisfies Record<"clouds" | "drizzle", Record<1 | 2 | 3, number>> & {
    lightning: Record<1 | 2 | 3, { min: number; max: number }>;
  },
};

/**
 * The group of the queen: `top` is the height of her first place. `gatherSeconds`: in her hall, she waits over the
 * field this long before her entrance, while her court comes (`render/court.ts`). Not in the free play.
 */
export type AntQueenGroup = {
  top: number;
  gatherSeconds?: number;
};

/**
 * An attack of the queen of the ants:
 * - "fan": she bends her back part forward and sprays a sweep of acid drops at Seven.
 * - "ring": her back part swells, then it bursts out a ring of acid drops in all directions.
 * - "ram": she aims at Seven, and her carriers ram her through the field in a straight line.
 * - "command": she cries out: a block of ants comes (`squads`), and her soldiers.
 * - "smash" (from phase 4): her ram and her ring in one. She aims as for a ram, and a mark on the floor shows where she
 *   stops. She rams to the mark, stops, swells and bursts out a ring of acid there, and then she rams on.
 * - "whirl" (phase 5): her back part swells, and three faint lines show where her jets start. Then she sprays three
 *   jets of acid that turn around her, as the arms of a whirl.
 */
export type QueenAttack = "fan" | "ring" | "ram" | "command" | "smash" | "whirl";

/**
 * The kinds of ants that the queen calls: the plain ants of the waves. The guard ant, the trap-jaw ant and the kamikaze
 * ant do not come (the user's wish, 2026-12-26).
 */
export const SQUAD_KINDS = [
  "ant",
  "fireant",
  "leafcutter",
  "carpenter",
  "woodant",
  "armyant",
] as const;
export type SquadKind = (typeof SQUAD_KINDS)[number];

/** One phase of the queen of the ants. */
export type QueenPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /**
   * Her attacks in this order, again and again. The phase starts with the first. She skips "command" while a block of
   * ants and enough soldiers live.
   */
  attacks: readonly QueenAttack[];
  /** At a new place, she waits this long before her attack. */
  waitSeconds: number;
  /** Her fan: one sweep of `shots` drops, or two sweeps that cross. */
  sweeps: 1 | 2;
  shots: number;
  /** Her ring: `ringShots` drops, once or twice. The second ring fills the gaps of the first. */
  rings: 1 | 2;
  ringShots: number;
  /** With all four carriers, they fly her from place to place at this speed. */
  flySpeed: number;
  /** She rams at this speed. */
  ramSpeed: number;
  /** In her flights, she lets fall a drop of acid each `dripEverySeconds`, straight down. */
  dripEverySeconds: number;
  /** She commands this many soldiers at a time, and only while fewer of them live. */
  soldiers: number;
  /**
   * The kinds of ants that she calls in this phase, by turns: the easy ones first, the hardest ones last (the user's
   * wish, 2026-12-08).
   */
  squadKinds: readonly SquadKind[];
  /**
   * A block of ants that she calls has this many ants, in one row. A column of army ants has 1 more
   * (`squads.ts`).
   */
  squadColumns: number;
};

/**
 * The queen of the ants: the boss of chapter 1, the ant nest (CAMPAIGN.md). She cannot fly: four flying ants carry her
 * in the cap of an acorn (who does not fly needs a carrier). She is big and armored, and she lays the eggs of the whole
 * nest.
 * - Her entrance: her carriers bring her in from the top, then she rears up and cries out. Meanwhile, nothing can hurt
 *   her, and she does not attack.
 * - She does not stay at one place: after each attack, her carriers fly her to a new place in the upper part of the
 *   field. There she waits a moment, then she attacks. In her flights, drops of acid fall from her.
 * - Her attacks are different: a fan of acid at Seven, a ring of acid in all directions, a ram through the field, and
 *   her soldiers. Each phase has its own order of attacks (`attacks`): the player can learn it.
 * - Her weak spot: for the fan and the ring, she bends or swells her huge back part. Then its pale stretched skin is
 *   open: it takes much more damage. Else her armor takes little.
 * - Her carriers (`BEARER`) are armored enemies, hard to kill. With fewer carriers, she flies slower. Without
 *   carriers, she falls out of the field at the bottom. After a moment, she flies up from the bottom with four new
 *   carriers (the user's idea).
 * - She is the boss of a chapter: she has 5 phases (a mini boss has 3). Each new phase starts with a cry of rage.
 * - Phase 2 (at 4/5 of her life): she rams more, she flies faster, and she waits less.
 * - Phase 3 (at 3/5): her fans cross, and two rings come one after the other.
 * - Phase 4 (at 2/5): her smash, her ram and her ring in one.
 * - Phase 5 (at 1/5): her last, desperate phase. Her whirl of acid, the fastest flights and rams, and her hall trembles
 *   with the drums of her court.
 * All lengths are in field units, all times in seconds.
 */
export const ANT_QUEEN = {
  /** Her body is about 170 units wide and 280 high: the circle covers its middle. */
  radius: 95,
  /** 5/3 of her 1600 hit points with 3 phases: her phases 1 to 3 are as long as before, phases 4 and 5 come on top. */
  hitPoints: 2650,
  /** Her carriers bring her in from the top in this time. Then she rears up and cries out for `roarSeconds`. */
  entrySeconds: 2.6,
  roarSeconds: 1.8,
  /** Her cry of rage at a new phase, and her cry that commands her soldiers. All her cries look the same. */
  rageSeconds: 1.8,
  commandSeconds: 1.2,
  /** Her mouth over her middle, and the tip of her back part, bent forward to spray, under it. */
  mouthY: 80,
  sprayY: -60,
  /** Her carriers sway her this far to the sides, in this time. */
  swayX: 20,
  swaySeconds: 6,
  /**
   * Her places: in the upper part of the field, `placeWidth` wide, from `placeLow` to `placeHigh` over the middle. Two
   * places one after the other are far apart. A flight takes at least `shortestFlight`.
   */
  placeWidth: 1000,
  placeLow: 110,
  placeHigh: 260,
  shortestFlight: 0.6,
  /** With one carrier, she flies at this part of her speed. Each more carrier adds a part, up to all of it with four. */
  oneCarrierSpeed: 0.45,
  /** She bends her back part for this time before she sprays (a warning, its skin open), then sprays for this time. */
  bendSeconds: 0.8,
  spraySeconds: 1,
  /** A sweep goes over this angle (radians) around the direction to Seven. */
  sprayArc: 1.8,
  dropSpeed: 290,
  dropRadius: 9,
  /** The drops that fall from her in her flights. */
  dripSpeed: 260,
  /** Her back part swells for this time (a warning, its skin open), then it bursts. A second ring comes this later. */
  swellSeconds: 0.9,
  ringDelaySeconds: 0.45,
  ringSpeed: 230,
  /** After her last ring, she stays at her place for this time. */
  burstEndSeconds: 0.3,
  /**
   * She shakes and aims at Seven for this time before she rams. Her aim is fixed for the last `lockSeconds`. After the
   * ram, she comes back from the bottom (the user's wish) to her next place: first she peeks in at the bottom edge
   * under it for `peekSeconds` (her head and her crown show, `peekShows` field units of her body circle), then she
   * flies up in `returnSeconds`. In her flight up, her body hurts Seven (the user's wish).
   */
  aimSeconds: 0.8,
  lockSeconds: 0.35,
  peekSeconds: 0.8,
  peekShows: 170,
  returnSeconds: 1.1,
  /** She rams always down: at least this angle (radians) under the line across the field. */
  ramDown: 0.6,
  /**
   * Her smash: she aims for `smashAimSeconds` (a little longer than for a ram), and a mark on the floor shows where she
   * stops: `smashReach` field units along her line. At the mark, she swells for `haltSeconds` (her skin open), bursts
   * out one ring of `smashShots` drops at `smashSpeed`, stays for `burstEndSeconds`, and rams on.
   */
  smashAimSeconds: 1,
  smashReach: 300,
  haltSeconds: 0.6,
  smashShots: 12,
  smashSpeed: 210,
  /**
   * Her whirl: her back part swells for `windSeconds`, and three faint lines show where her jets start: the middle of
   * the gap between two jets points at Seven. Then `whirlJets` jets of acid turn around her for `whirlSeconds`. They
   * turn at `whirlTurn` radians per second, to the left or the right by turns. Each jet sends one drop in each
   * `whirlEverySeconds`, at `whirlSpeed`. Her skin is open. Only phase 5 has the whirl.
   */
  windSeconds: 1.1,
  whirlSeconds: 2.6,
  whirlJets: 3,
  whirlTurn: 0.8,
  whirlEverySeconds: 0.13,
  whirlSpeed: 200,
  /**
   * She tilts with her cap into her flight: `tiltPerSpeed` radians per field unit per second of her speed across, at
   * most `tiltMost`. When she aims and rams, she tilts to the side of her ram: `ramTilt` radians at most. Her tilt
   * follows in about `tiltSeconds`.
   */
  tiltPerSpeed: 0.0006,
  /**
   * Her seat, the cap of an acorn under her, hurts Seven too: two circles from her middle, turned with her tilt.
   */
  seat: [
    { x: -58, y: -108, radius: 62 },
    { x: 58, y: -108, radius: 62 },
  ],
  tiltMost: 0.3,
  ramTilt: 0.4,
  tiltSeconds: 0.15,
  /**
   * Without carriers, she falls faster and faster (`fallAcceleration`, in field units per second per second), out of
   * the field at the bottom. She is away for `awaySeconds`. Then four new carriers bring her back from the bottom to
   * her next place: she peeks in, as after a ram, and they fly her up in `riseSeconds`.
   */
  fallAcceleration: 1400,
  /** Each fall takes this part of the hit points of her phase: a reward for the player (the user's wish). */
  fallLoss: 0.1,
  /**
   * When a carrier dies, a new one comes for it after `replaceSeconds` (the user's wish): it flies in from the top to
   * its place in `arriveSeconds`. Thus the player must kill all four fast to make her fall.
   */
  replaceSeconds: 4,
  arriveSeconds: 1.2,
  awaySeconds: 2,
  riseSeconds: 1.4,
  /**
   * Her 5 phases. Phases 1 to 3 are her 3 phases from before (2026-12-08), each on a fifth of her life now. Each phase
   * calls its own kinds of ants: the easy kinds first, the hardest kinds in phase 4 and 5.
   */
  phases: {
    1: {
      from: 1,
      attacks: ["ram", "fan", "command", "ring", "ram", "fan"],
      waitSeconds: 1,
      sweeps: 1,
      shots: 7,
      rings: 1,
      ringShots: 14,
      flySpeed: 340,
      ramSpeed: 760,
      dripEverySeconds: 0.7,
      soldiers: 1,
      squadKinds: ["ant", "leafcutter"],
      squadColumns: 4,
    },
    2: {
      from: 4 / 5,
      attacks: ["ram", "ram", "fan", "command", "ring", "ram", "fan"],
      waitSeconds: 0.7,
      sweeps: 1,
      shots: 9,
      rings: 1,
      ringShots: 16,
      flySpeed: 420,
      ramSpeed: 900,
      dripEverySeconds: 0.4,
      soldiers: 1,
      squadKinds: ["fireant", "carpenter"],
      squadColumns: 4,
    },
    3: {
      from: 3 / 5,
      attacks: ["ram", "ram", "ring", "ram", "fan", "command", "ram", "ram", "ring", "fan"],
      waitSeconds: 0.6,
      sweeps: 1,
      shots: 9,
      rings: 2,
      ringShots: 14,
      flySpeed: 460,
      ramSpeed: 960,
      dripEverySeconds: 0.38,
      soldiers: 1,
      squadKinds: ["woodant", "armyant"],
      squadColumns: 4,
    },
    4: {
      from: 2 / 5,
      attacks: ["smash", "fan", "ram", "command", "smash", "ring", "ram", "smash", "fan"],
      waitSeconds: 0.6,
      sweeps: 2,
      shots: 7,
      rings: 2,
      ringShots: 16,
      flySpeed: 500,
      ramSpeed: 1050,
      dripEverySeconds: 0.36,
      soldiers: 1,
      squadKinds: ["armyant", "carpenter"],
      squadColumns: 4,
    },
    5: {
      from: 1 / 5,
      attacks: ["whirl", "ram", "smash", "fan", "command", "whirl", "ram", "ring", "smash"],
      waitSeconds: 0.55,
      sweeps: 2,
      shots: 8,
      rings: 2,
      ringShots: 16,
      flySpeed: 540,
      ramSpeed: 1100,
      dripEverySeconds: 0.34,
      soldiers: 2,
      squadKinds: ["woodant", "fireant"],
      squadColumns: 4,
    },
  } satisfies Record<PhaseNumber, QueenPhase>,
  /**
   * The ants that she calls (`squadKinds` of her phase). A block is one row over her places, with `squadColumns` of her
   * phase. She calls new ants when the last ones are dead (`squadPauseSeconds`), or else after `squadLatestSeconds`. (First, she called only the flying ants, the fire ants,
   * the leafcutter ants and the carpenter ants, 5 to 7 in a row, and some big clods fell in her last phase. The user
   * wanted all kinds of ants and more of them, and no clods, 2026-12-08. Then 8 or 9 in a row were too many for the
   * user: half of them come, and no trap-jaw and kamikaze ants, 2026-12-26.)
   */
  /** When none of her ants lives, she calls the next ones after this time. */
  squadPauseSeconds: 2.5,
  /**
   * This long after her last call, she calls the next ants also while some of the last ones live, and in a new phase
   * already after `squadPhaseSeconds`: a player who lets one ant live does not hold up the rest (the user's question,
   * 2026-12-12). But while more than `squadLeftMost` of them live, she waits. (With the ants of a new phase at once, the
   * bot won 4 of 24 fights in place of 18.)
   */
  squadLatestSeconds: 20,
  squadPhaseSeconds: 10,
  squadLeftMost: 4,
  /** Her ants stand in at most this many rows, one under the other. While no row is free, she calls no new row. */
  squadRows: 3,
  /**
   * In her hall, she comes after her court: all of her workers stand at their places first (the user's wish,
   * 2026-12-08). The court needs this time (`render/court.ts`).
   */
  gatherSeconds: 6.5,
  /**
   * Her hall (`render/court.ts`, `render/hall-painter.ts`): the hill at the top (its middle and its radius), the deep
   * end of the tunnel in its slope at the bottom right, and the foot of the hill below the tunnel, where the trails of
   * the picture go out. The hill is a little to the left: thus the tunnel is in the middle. In her hall, she comes out of
   * the tunnel (the user's wish, 2026-12-08), in `riseSeconds`. Her size in the picture shows her height: she starts
   * far down, at the part `riseFrom` of her size. First her carriers bring her low up the tunnel and down the ramp
   * (the first part `crawl.part` of the time, up to the size `crawl.rise`). Then they take off: she flies in a curve to
   * the side and up to her first place (`swoop`: the two middle points of the curve), and she grows to her full size,
   * a little over it at the end (`overshoot`), and back. Her shade stays on the floor (`render/court-view.ts`). The
   * user did not like a straight way up.
   */
  hall: {
    hill: { x: -108, y: 265, radius: 340 },
    tunnel: { x: 0, y: 168 },
    rampFoot: { x: 72, y: 2 },
    riseSeconds: 3.6,
    riseFrom: 0.15,
    crawl: { part: 0.35, rise: 0.4 },
    swoop: [
      { x: 290, y: 110 },
      { x: 250, y: 320 },
    ] as const,
    overshoot: 1.2,
  },
  squad: {
    rows: 1,
    spacingX: 125,
    spacingY: 85,
    top: 395,
    swayDistance: 160,
    swaySeconds: 7,
    entrySeconds: 1.8,
    entryGapSeconds: 0.15,
    formation: "block",
    entry: "corners",
    flights: 1,
    motion: "sway",
  } satisfies Omit<AntGroup, "columns">,
  /** The part of the damage that she takes with her armor, and with the skin of her back part open (the weak spot). */
  closedDamage: 0.6,
  openDamage: 1.5,
  /** When she dies, this many clumps of pollen fall. */
  lootClumps: 16,
  /**
   * The alarm of her nest (the user's wish, 2026-12-08: something for her, as the storm for the big caterpillar). In
   * her entrance, her hall gets darker (`gloom`, as the clouds of the storm). From phase 2 on, her court drums to her
   * with their heads in the beat of a heart (`drum`: how far, `beats` per second). In her cries, they drum fully. No
   * red light: the user said that a red pulse looks as if Seven is near his death.
   */
  alarm: {
    gloom: { 1: 0.35, 2: 0.45, 3: 0.55, 4: 0.65, 5: 0.78 },
    drum: { 1: 0, 2: 0.5, 3: 0.7, 4: 0.9, 5: 1 },
    beats: { 1: 0.6, 2: 1, 3: 1.3, 4: 1.6, 5: 2.1 },
    /** Her court (`render/court.ts`) is calm (0), restless, or frantic (1). */
    frenzy: { 1: 0, 2: 0.35, 3: 0.65, 4: 0.85, 5: 1 },
    /**
     * In these phases, her hall trembles with each beat of the drums (the event `court-drum` with `tremble`): the
     * picture shakes a little, and crumbs of earth trickle down from her hill.
     */
    trembles: { 1: false, 2: false, 3: false, 4: false, 5: true },
  } satisfies Record<"gloom" | "drum" | "beats" | "frenzy", Record<PhaseNumber, number>> & {
    trembles: Record<PhaseNumber, boolean>;
  },
};

/** The carriers of the queen: their group has four, at the rim of her cap. */
export type BearerGroup = {
  count: number;
};

/**
 * A carrier of the queen of the ants: a small flying ant, pale sand, in armor, at the rim of her cap. It follows
 * her. Its body hurts Seven, but not while nothing hurts her, and not when it flies away. Its armor takes most of the
 * force of a hit (with sparks): it is hard to kill. Dead carriers make her fly slower, a new carrier comes for a dead
 * one after a while, and without carriers she falls (`ANT_QUEEN`). When she dies, her carriers fly away.
 * All lengths are in field units, all times in seconds.
 */
export const BEARER = {
  radius: 24,
  /** With its armor, about 15 cherry stones at level 1. */
  hitPoints: 40,
  /** The part of the damage of a hit that its armor lets through. */
  armor: 0.35,
  /**
   * The places at the rim of her cap, from her middle, and the depth of the carrier in the picture: the back carriers
   * fly behind her cap, the front carriers in front of it.
   */
  slots: [
    { x: -125, y: -72, depth: -150 },
    { x: 125, y: -72, depth: -150 },
    { x: -82, y: -168, depth: 150 },
    { x: 82, y: -168, depth: 150 },
  ],
  /** When she dies, her carriers fly up and away at this speed. */
  fleeSpeed: 420,
};

/** The soldiers of the queen. They come only when she commands them: their group has none at the start. */
export type SoldierGroup = {
  count: number;
};

/**
 * A soldier of the queen of the ants: a big worker with a big head and big jaws. It flies out of the queen to a place
 * over the field, waits a moment, and dives at Seven in a straight line. Out of the field at the bottom, it comes back
 * from the top to a new place and dives again, until a weapon kills it. All lengths are in field units, all times in
 * seconds.
 */
export const SOLDIER = {
  radius: 22,
  /** One cherry stone at level 1. */
  hitPoints: 8,
  /** It flies out of the queen to its place in this time, then it waits there and aims for `aimSeconds`. */
  outSeconds: 0.9,
  aimSeconds: 1,
  /** It dives at this speed. */
  diveSpeed: 520,
  /** After its dive, it comes back from the top to a new place in this time. */
  returnSeconds: 1.5,
  /** The height of its places over the middle of the field. */
  placeY: 120,
};

/** The boss fight with the seed cracker: the height of the line on which it hovers. */
export type SeedCrackerGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/** The attacks of the seed cracker (`SEED_CRACKER`). */
export type SeedCrackerAttack = "crack" | "toss" | "rain" | "leap";

/** One phase of the seed cracker. */
export type SeedCrackerPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. */
  attacks: readonly SeedCrackerAttack[];
  /** Between two attacks it hovers this long, and it follows Seven at `follow` units per second. */
  waitSeconds: number;
  follow: number;
  /** Its crack: a fan of this many shards, or two fans one after the other (`fans`). */
  shards: number;
  fans: 1 | 2;
  /** Its toss: this many big seeds at once. */
  seeds: number;
  /** Its rain of grains: this many rows, one after the other, and the speed of their fall. */
  rows: number;
  rainSpeed: number;
};

/**
 * The seed cracker ("Körnerknacker"): the mini boss of chapter 1, in the middle of the ant nest (the user's wish,
 * 2026-12-10: each chapter has a mini boss at about its middle; the user let Claude choose the ant). A major worker of
 * the harvester ants: a huge head with huge jaws, made to crack seeds. It guards the storerooms of the nest. It hovers
 * on a line over the field and follows Seven slowly. It holds a seed in its jaws. Its attacks:
 * - "crack": it squeezes the seed in its jaws (its head is down: the weak spot), then the seed cracks into a fan of
 *   shards at Seven.
 * - "toss": it swings its head back and tosses a big seed at Seven. The seed bounces off the sides of the field. Seven
 *   can shoot it apart: it drops pollen.
 * - "rain": it slams its head against the roof of the storeroom. A row of grains falls from the top edge, with one gap.
 * - "leap" (from phase 2 on): it crouches, and a mark shows where it lands: under Seven. It jumps, lands with a ring
 *   of shards, and is dazed for a moment (the weak spot again). Then it flies back up to its line.
 * In the air of its leap, nothing hurts Seven: it is over him. All lengths are in field units, all times in seconds.
 */
export const SEED_CRACKER = {
  /** Its body is about 190 units wide: the circle covers its head and its middle. */
  radius: 85,
  /** 1600 first. The user found the fight too short and chose 2000 (2026-12-12). */
  hitPoints: 2000,
  /**
   * Its entrance (the user's wish, 2026-12-10: as the entrance of the big caterpillar): it sits on its pile of grains,
   * and the pile comes with the ground in the arrival (`ARRIVAL`, `entrySeconds`). It cracks grains on for
   * `unawareSeconds`: it has not seen Seven. Then it sees him (`noticeSeconds`): it stares, drops its grain and gets
   * furious. It lifts off its pile and flies up to its line in `riseSeconds`. Then it cries out for `roarSeconds`. In a
   * new try after a death, the pile is there at once, and the entrance is short (`again`).
   */
  entrySeconds: ARRIVAL.seconds,
  entrance: {
    /**
     * The height of its pile of grains over the middle of the field: near the top edge, over its line. It sits on it,
     * then it flies down to its line in front of its store.
     */
    pileY: 330,
    unawareSeconds: 1.2,
    noticeSeconds: 0.9,
    riseSeconds: 1.1,
    /** On its pile it looks this much smaller: it sits on the floor, far from the camera. */
    sitting: 0.22,
    again: { unawareSeconds: 0, noticeSeconds: 0.5, riseSeconds: 0.7 },
  },
  roarSeconds: 1.8,
  rageSeconds: 1.8,
  /**
   * Its jaws, with the grain, are this far over its middle (a negative number: under it). The cry, the shards and the
   * big seeds come out of them.
   */
  mouthY: -13,
  /** It stays this far from the side edges. */
  edge: 240,
  /**
   * On its line it bobs up and down by `bob` units, `bobPerSecond` times a second. Under its line (after a cry in its
   * leap), it climbs back at `climb` units per second, and its next attack waits until it is within `near` of its line.
   */
  hover: { bob: 6, bobPerSecond: 0.38, climb: 340, near: 20 },
  /** The part of the damage that it takes on its weak spot, and else (its head is armor). */
  openDamage: 1.5,
  closedDamage: 0.6,
  phases: {
    1: {
      from: 1,
      attacks: ["crack", "toss", "crack", "rain"],
      waitSeconds: 1.1,
      follow: 150,
      shards: 7,
      fans: 1,
      seeds: 1,
      rows: 1,
      rainSpeed: 210,
    },
    2: {
      from: 2 / 3,
      attacks: ["leap", "crack", "toss", "rain", "crack"],
      waitSeconds: 0.8,
      follow: 200,
      shards: 9,
      fans: 1,
      seeds: 2,
      rows: 1,
      rainSpeed: 240,
    },
    3: {
      from: 1 / 3,
      attacks: ["leap", "crack", "leap", "toss", "rain"],
      waitSeconds: 0.55,
      follow: 250,
      shards: 9,
      fans: 2,
      seeds: 2,
      rows: 2,
      rainSpeed: 270,
    },
  } satisfies Record<1 | 2 | 3, SeedCrackerPhase>,
  /**
   * Its crack: it squeezes for `squeezeSeconds`, then the shards fly across `arc` (radians). A second fan comes
   * `fanGapSeconds` after the first.
   */
  crack: {
    squeezeSeconds: 0.9,
    shardSpeed: 300,
    shardRadius: 10,
    arc: 1.4,
    fanGapSeconds: 0.35,
    afterSeconds: 0.45,
  },
  /** Its toss: it swings its head back for `windSeconds`, then the seeds fly. Two seeds fly `spread` apart. */
  toss: { windSeconds: 0.6, spread: 0.45, afterSeconds: 0.5 },
  /**
   * Its rain: it slams its head against the roof for `slamSeconds`. Then a row of grains falls from the top edge: one
   * grain each `spacing` across the field, but none in a gap of `gap` units near Seven. A second row comes
   * `rowGapSeconds` later, with its own gap.
   */
  rain: {
    slamSeconds: 0.8,
    spacing: 92,
    gap: 200,
    gapReach: 330,
    grainRadius: 14,
    rowGapSeconds: 1.3,
    afterSeconds: 0.6,
  },
  /**
   * Its leap: it crouches for `aimSeconds` while the mark of its landing shows under Seven, then it jumps there in
   * `flightSeconds` (at the top of the jump it looks `high` larger: it is near the camera). It lands with a ring of
   * `ringShards` shards, is dazed for `dazedSeconds`, and flies back to its line in `backSeconds`. It lands no lower
   * than `lowest`.
   */
  leap: {
    aimSeconds: 0.9,
    flightSeconds: 0.85,
    high: 0.55,
    markRadius: 95,
    ringShards: 12,
    ringSpeed: 230,
    dazedSeconds: 1.2,
    backSeconds: 1,
    lowest: -300,
  },
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
};

/** The big seeds of the seed cracker. They come only when it tosses them: their group has none at the start. */
export type BigSeedGroup = {
  count: number;
};

/**
 * A big seed that the seed cracker tosses: it flies in a straight line at `speed`, always down, bounces off the sides
 * of the field, and leaves the field at the bottom. It spins. Its body hurts Seven. Three stones crack it: it drops
 * pollen. All lengths are in field units, all times in seconds.
 */
export const BIG_SEED = {
  radius: 24,
  /** Three cherry stones at level 1. */
  hitPoints: 24,
  speed: 330,
  /** It flies at least this far down (radians under the line across the field). */
  down: 0.45,
  /** It spins this many turns in a second. */
  spin: 1.3,
  pollen: 2,
};

const BODIES: Record<EnemyKindName, EnemyBody> = {
  ant: ANT,
  carpenter: CARPENTER,
  fireant: FIREANT,
  leafcutter: LEAFCUTTER,
  woodant: WOODANT,
  armyant: ARMYANT,
  kamikaze: KAMIKAZE,
  hoverfly: HOVERFLY,
  trapjaw: TRAPJAW,
  mosquito: MOSQUITO,
  anopheles: ANOPHELES,
  firefly: FIREFLY,
  glowworm: GLOWWORM,
  caterpillar: CATERPILLAR,
  peacock: PEACOCK,
  processionary: PROCESSIONARY,
  earwig: EARWIG,
  beetle: BEETLE,
  chafer: CHAFER,
  guard: GUARD,
  bombardier: BOMBARDIER,
  mortar: MORTAR,
  stinkbug: STINKBUG,
  nest: NEST,
  wasp: WASP,
  hornet: HORNET,
  harlequinlead: HARLEQUIN_LEAD,
  harlequin: HARLEQUIN,
  cuckoowasp: CUCKOO_WASP,
  housefly: HOUSEFLY,
  fruitfly: FRUIT_FLY,
  greenbottle: GREENBOTTLE,
  eggcluster: EGG_CLUSTER,
  divingbeetle: DIVING_BEETLE,
  waterscorpion: WATER_SCORPION,
  whirligig: WHIRLIGIG,
  strider: STRIDER,
  damselfly: DAMSELFLY,
  mayfly: MAYFLY,
  woodlouse: WOODLOUSE,
  cockroach: COCKROACH,
  cellarspider: CELLAR_SPIDER,
  millipede: MILLIPEDE,
  mealmoth: MEAL_MOTH,
  silverfish: SILVERFISH,
  fungusgnat: FUNGUS_GNAT,
  potatobeetle: POTATO_BEETLE,
  froghopper: FROGHOPPER,
  weaver: WEAVER,
  argiope: ARGIOPE,
  mother: MOTHER,
  eggsac: EGGSAC,
  spiderling: SPIDERLING,
  bigcaterpillar: BIG_CATERPILLAR,
  antqueen: ANT_QUEEN,
  soldier: SOLDIER,
  bearer: BEARER,
  seedcracker: SEED_CRACKER,
  bigseed: BIG_SEED,
  giantcutter: GIANT_CUTTER,
  leafblade: LEAF_BLADE,
  bulletant: BULLET_ANT,
  stagbeetle: STAG_BEETLE,
  ironwoodlouse: IRON_WOODLOUSE,
  ironpart: IRON_PART,
  stagbranch: STAG_BRANCH,
  centipede: CENTIPEDE,
  centipedesegment: CENTIPEDE_SEGMENT,
  harvestman: HARVESTMAN,
  harvestmanfoot: HARVESTMAN_FOOT,
  flylord: FLYLORD,
  courtier: COURTIER,
  pupa: PUPA,
  roachking: ROACH_KING,
  roachkinghead: ROACH_KING_HEAD,
  caddis: CADDIS,
  caddispart: CADDIS_PART,
  caddisthing: CADDIS_THING,
  caddisnet: CADDIS_NET,
  deathwatch: DEATHWATCH,
  deathwatchpart: DEATHWATCH_PART,
  waspqueen: WASP_QUEEN,
  paperwall: PAPER_WALL,
  waspguard: WASP_GUARD,
  dragonfly: DRAGONFLY,
  giantmosquito: GIANT_MOSQUITO,
  mosquitodouble: MOSQUITO_DOUBLE,
  eggraft: EGG_RAFT,
  wriggler: WRIGGLER,
  hatchling: HATCHLING,
  walkingleaf: WALKING_LEAF,
  fallenleaf: FALLEN_LEAF,
  leafnymph: LEAF_NYMPH,
  mantis: MANTIS,
  ootheca: OOTHECA,
  mantisnymph: MANTIS_NYMPH,
  atlasmoth: ATLAS_MOTH,
  blackbiker: BLACK_BIKER,
  bikerpost: BIKER_POST,
  bikerbee: BIKER_BEE,
  diva: DIVA,
  divachoir: DIVA_CHOIR,
  greenknight: GREEN_KNIGHT,
  knightsquire: KNIGHT_SQUIRE,
  knightshield: KNIGHT_SHIELD,
  watchman: WATCHMAN,
  watchcrystal: WATCH_CRYSTAL,
  count: THE_COUNT,
  countmoth: COUNT_MOTH,
  countbat: COUNT_BAT,
  greatweaver: GREAT_WEAVER,
  weavernet: WEAVER_NET,
  weavercocoon: WEAVER_COCOON,
  weaverling: WEAVERLING,
  thornking: THORN_KING,
  fogcrow: FOG_CROW,
  crowthing: CROW_THING,
  drillmaster: DRILLMASTER,
  drillgrub: DRILL_GRUB,
  drilllog: DRILL_LOG,
  aphid: APHID,
  raindrop: RAINDROP,
  clod: CLOD,
  drone: DRONE,
  princess: PRINCESS,
  honeypot: HONEYPOT,
  raft: RAFT,
  puffball: PUFFBALL,
  thief: THIEF,
  roller: ROLLER,
  rollball: ROLL_BALL,
  bottle: BOTTLE,
  chaser: CHASER,
  lazyfly: LAZY_FLY,
  kernel: KERNEL,
  lump: LUMP,
  pearl: PEARL_BODY,
  pondtile: POND_TILE,
  dancemidge: DANCE_MIDGE,
  midge: MIDGE,
  waternut: WATER_NUT,
  cattail: CATTAIL,
  cleg: CLEG,
  cricket: CRICKET,
  hawkmoth: HAWKMOTH,
  mealybug: MEALYBUG,
  herder: HERDER,
  owlbutterfly: OWL_BUTTERFLY,
  crabspider: CRAB_SPIDER,
  robberfly: ROBBER_FLY,
  cicada: CICADA,
  locust: LOCUST,
  clickbeetle: CLICK_BEETLE,
  springtail: SPRINGTAIL,
  cavecricket: CAVE_CRICKET,
  trapdoor: TRAPDOOR,
  whipspider: WHIP_SPIDER,
  spitter: SPITTER,
  ivybee: IVY_BEE,
  cranefly: CRANE_FLY,
  admiral: ADMIRAL,
  acornweevil: ACORN_WEEVIL,
  wintermoth: WINTER_MOTH,
  wintermothfemale: WINTER_MOTH.female,
};

/** The size and the hit points of a kind of enemy. */
export function bodyOf(kind: EnemyKindName): EnemyBody {
  return BODIES[kind];
}
