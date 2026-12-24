import { SPOTS } from "../sim/lesson.ts";
import {
  barrelEdge,
  BENCH,
  paintBarrelFoot,
  paintBarrelHead,
  paintBarrelSide,
  paintBench,
  paintCorks,
  paintHangingLamp,
  paintToolCan,
} from "./barrel-stand-painter.ts";
import {
  basketEdge,
  paintBasketLid,
  paintBasketNapkin,
  paintBasketSide,
  paintCorkscrew,
  paintJarLid,
  paintSugar,
} from "./basket-stand-painter.ts";
import { paintCandleStump } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCrumbs } from "./hall-painter.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { trunkEdge } from "./forest-form-shapes.ts";
import {
  DRAWER_SIZE,
  flareAt,
  paintAcornCup,
  paintDrawer,
  paintRimMushrooms,
  paintStumpBark,
  paintStumpRoots,
  paintStumpWood,
} from "./stump-stand-painter.ts";
import {
  flowerEdge,
  paintFeather,
  paintFlowerDisc,
  paintFlowerFoot,
  paintHoneyDrop,
  paintLooseSeed,
  paintSeedSack,
} from "./flower-stand-painter.ts";
import {
  geodeEdge,
  geodeLump,
  paintFungusLamp,
  paintGeodeFoot,
  paintGeodeSide,
  paintGeodeTop,
  paintLooseCrystals,
  paintPick,
  paintStoneTray,
  paintWildFungi,
} from "./geode-stand-painter.ts";
import { at } from "./picnic-form-kit.ts";
import {
  paintNutShell,
  paintOakLeaf,
  paintPumpkinFoot,
  paintPumpkinLight,
  paintPumpkinSaw,
  paintPumpkinSide,
  paintPumpkinTop,
  paintSeedHeap,
  PUMPKIN_LEAVES,
  pumpkinEdge,
  pumpkinLump,
} from "./pumpkin-stand-painter.ts";
import {
  paintMusselBowl,
  paintPaddle,
  paintRaft,
  paintRaftPads,
  paintRopeCoil,
  paintShellHut,
  raftEdge,
} from "./raft-stand-painter.ts";
import { liftScale } from "./tree-perspective.ts";
import {
  paintMossRing,
  paintPlantLabel,
  paintPotFoot,
  paintPotSide,
  paintPotTop,
  paintSeedPacket,
  paintSunlight,
  paintTrowel,
  paintWaterDrop,
  potEdge,
} from "./pot-stand-painter.ts";

/**
 * The pictures of the workshop of the ant nest (see "The workshops of the ant nest" in CAMPAIGN.md): a sister of the
 * mechanic has her workshop on the flat top of a high mound of earth in the tunnels. The mound is a 3D shape with the
 * perspective of the tall tree (`mound-view.ts`): its top is near the camera, as the deck of the tree, and the
 * workshop looks as large as Seven, while the small ants walk on the floor far under it (the user, 2026-12-09).
 *
 * The warm light of the entrance falls on her and on Seven too: `WARMTHS`, a light of the scene (`shop-view.ts`).
 *
 * The places are in field units around the sister (`MOUND` and the others, y up), on the top of the mound. The light
 * comes from the top left, as in all of the nest.
 */

/**
 * The mound: the height of its top (the height of the deck of the tree: Seven lands there), the middle of its top
 * from the sister, the radius of its top, and the radius of its foot on the floor.
 */
export const MOUND = { lift: 260, top: { x: 20, y: -10 }, radius: 185, foot: 265 };

/** The perspective makes the top of the mound this many times larger than the floor. */
export const MOUND_SCALE = liftScale(MOUND.lift);

/** The bottle cap where Seven lands: at his place (`SPOTS.mound` in the view), on the top. */
export const CAP = {
  x: SPOTS.mound.x / MOUND_SCALE,
  y: SPOTS.mound.y / MOUND_SCALE,
  radius: 44,
};

/**
 * The kinds of mound (the user's wish, 2026-12-09: a workshop in the tunnels and one just before the queen, each
 * with its own shape and its own things):
 * - "tunnels": a round, steep mound. The entrance of her workshop is a hole in the top, with a ladder in it. Pins, a
 *   thimble and a lantern lie on the top.
 * - "brood": in the brood chambers, a long mound in the shape of a bean, with a round, lumpy belly. The earth is warmer
 *   and redder, and her workshop is an empty pupa case that lies on the top, cut open at its end, with a curtain of
 *   silk in its opening (`mound-view.ts`). A pile of ant eggs, a spool of thread, a burnt match and glowing mushrooms
 *   lie on the top.
 * - "stump": in the forest (chapter 2), the stump of a tree with bark and moss on its sides and roots that run out on the
 *   floor. Its top is a cut disc of wood with year rings (`stump-stand-painter.ts`). The entrance is a hollow in the wood.
 *   An acorn cup full of nails, the drawer of a matchbox, a thimble, a lantern and small mushrooms are on the top.
 * - "basket": at the picnic (chapter 3), a closed basket of wicker, square with round corners, on a checked napkin
 *   (`basket-stand-painter.ts`). Her entrance is an open hatch in its lid, with the cloth of the lining around it. A
 *   corkscrew, the lid of a jam jar with small parts in it, cubes of sugar and a lantern are on the top.
 * - "raft": on the pond (chapter 4), a raft of sticks and birch bark, tied with grass (`raft-stand-painter.ts`). It has no
 *   mound under it: it floats on lily pads, and the surface of the water is nearly as high as its top. Her workshop is
 *   the empty shell of a pond snail. Half a mussel with small parts, a coil of rope, a paddle and a lantern are on it.
 * - "barrel": in the vaulted cellar (chapter 5), the head of a large wine barrel (`barrel-stand-painter.ts`) between crates and
 *   small barrels. It has no entrance: the bench of the mechanic stands open on it, under a hanging lamp. A can with tools,
 *   a candle and some corks are on it.
 * - "pot": in the greenhouse (chapter 6), a large clay pot full of potting soil (`pot-stand-painter.ts`), in a saucer, with
 *   small pots at its foot. It has no entrance: the bench of the mechanic stands open on the soil, in the sun that comes
 *   through the glass from the top left. A seed packet, a plant label, a small trowel, a ring of moss and a drop of water
 *   are on it.
 * - "flower": in the sunflower field (chapter 7), the disc of a giant sunflower (`flower-stand-painter.ts`) with two rings
 *   of petals around it and its leaves far under it. It has no slopes, and it sways a little on its stem. The bench of the
 *   mechanic stands open on the ripe seeds. A small sack of seeds, a drop of honey, a feather and loose seeds are on it.
 * - "geode": in the cave (chapter 8), a round stone, broken open (`geode-stand-painter.ts`): a crown of dull crystals around a
 *   floor of polished agate. The bench stands open on it, in the pale green light of a glass with glowing fungi. A tray of
 *   sorted stones, a small pick and loose crystals are on it. Shards of the shell lie at its foot.
 * - "pumpkin": in the autumn garden (chapter 9), a giant pumpkin, open at its top (`pumpkin-stand-painter.ts`). The bench
 *   stands on a floor of boards, and the warm light from inside shines through the gaps. A heap of seeds, a small saw, half a
 *   hazelnut with nails and red-brown leaves are on it. The lid with its stem lies on the ground.
 */
export type MoundKind =
  | "tunnels"
  | "brood"
  | "stump"
  | "basket"
  | "raft"
  | "barrel"
  | "pot"
  | "flower"
  | "geode"
  | "pumpkin";

/** The color over the pictures of each kind: the brood chambers have a warm, red light. */
const TINT: Record<MoundKind, string | null> = {
  tunnels: null,
  brood: "rgba(160, 60, 34, 0.17)",
  stump: null,
  basket: null,
  raft: null,
  barrel: null,
  pot: null,
  flower: null,
  geode: null,
  pumpkin: null,
};

/** The entrance of her workshop into the mound, behind her: a dark hole with a warm light in it. */
const DOOR = { x: 72, y: 22, wide: 36, high: 30 };

/**
 * The empty pupa case of the workshop in the brood chambers: the middle of its open end (behind her, where the
 * entrance of the tunnels is), the direction to its closed end (radians), its length and its largest radius.
 */
export const PUPA = { x: 74, y: 26, turn: 0.3, length: 120, radius: 30 };

/**
 * The warm light out of the entrance, which falls on the figures on the top: its place from the sister (over the
 * entrance, in the height of the figures), its color, its strength and how far it reaches.
 */
export const WARMTH = {
  x: DOOR.x * MOUND_SCALE,
  y: DOOR.y * MOUND_SCALE,
  height: 70,
  color: "#ffb45a",
  strength: 6,
  reach: 320,
};

/** The warm light of each kind: the light out of the pupa case in the brood chambers is redder. */
export const WARMTHS: Record<MoundKind, typeof WARMTH> = {
  tunnels: WARMTH,
  brood: { ...WARMTH, color: "#ff8a5a" },
  stump: WARMTH,
  basket: WARMTH,
  raft: WARMTH,
  // From the hanging lamp: it is higher, and it reaches farther in the dark cellar.
  barrel: { ...WARMTH, y: 64 * MOUND_SCALE, height: 110, strength: 8, reach: 380 },
  // The sun through the glass: high at the top left, pale and warm, and it reaches far.
  pot: {
    x: -150 * MOUND_SCALE,
    y: 150 * MOUND_SCALE,
    height: 260,
    color: "#ffe6c0",
    strength: 5,
    reach: 620,
  },
  // The open sky over the field: weak and pale, so that the light of the morning, of the noon and of the evening stays.
  flower: {
    x: -150 * MOUND_SCALE,
    y: 150 * MOUND_SCALE,
    height: 260,
    color: "#ffe4bc",
    strength: 3,
    reach: 620,
  },
  // The glass with the glowing fungi: pale green, soft and low.
  geode: {
    x: 100 * MOUND_SCALE,
    y: 72 * MOUND_SCALE,
    height: 90,
    color: "#d2f0cc",
    strength: 5,
    reach: 400,
  },
  // From inside the pumpkin: warm, under the bench.
  pumpkin: { ...WARMTH, color: "#ffa860", strength: 6, reach: 380 },
};

/** The lantern of the tunnels: a glass bead with a glowworm in it. */
const LANTERN = { x: -42, y: 82, radius: 12 };
/** The same lantern on the basket: at its other side, as the sign of the basket stands to the left. */
const BASKET_LANTERN = { x: 92, y: 98, radius: 12 };

/** The same lantern on the raft: behind the shell. */
const RAFT_LANTERN = { x: 92, y: 118, radius: 12 };

/** The hanging lamp over the bench on the barrel. */
const HANGING_LAMP = { x: 104, y: 70, radius: 27 };

/** The brightest place of the sun on the pot: on the soil at the top left, next to the sister. */
const SUN_SPOT = { x: -62, y: 66 };

/** The glass with the glowing fungi on the geode, behind the bench. */
const FUNGUS_LAMP = { x: 100, y: 73, radius: 17 };
/** The brightest place of the light from inside the pumpkin: at the bench. */
const PUMPKIN_GLOW = { x: 58, y: 4 };

/** The glowing mushrooms of the brood chambers: small caps that glow pale green. */
const MUSHROOMS = { x: -48, y: 96 };

/**
 * The light of the top of each kind (the lantern, or the mushrooms): its place and its color. The view adds its
 * flickering light there.
 */
export const GLOWS: Record<MoundKind, { x: number; y: number; color: string }> = {
  tunnels: { x: LANTERN.x, y: LANTERN.y, color: "#ffd27a" },
  brood: { x: MUSHROOMS.x, y: MUSHROOMS.y, color: "#a8f0c8" },
  stump: { x: LANTERN.x, y: LANTERN.y, color: "#ffd27a" },
  basket: { x: BASKET_LANTERN.x, y: BASKET_LANTERN.y, color: "#ffd27a" },
  raft: { x: RAFT_LANTERN.x, y: RAFT_LANTERN.y, color: "#ffd27a" },
  barrel: { x: HANGING_LAMP.x, y: HANGING_LAMP.y, color: "#ffd27a" },
  pot: { x: SUN_SPOT.x, y: SUN_SPOT.y, color: "#fff0d8" },
  flower: { x: SUN_SPOT.x, y: SUN_SPOT.y, color: "#ffe2b4" },
  geode: { x: FUNGUS_LAMP.x, y: FUNGUS_LAMP.y, color: "#b4e8b0" },
  pumpkin: { x: PUMPKIN_GLOW.x, y: PUMPKIN_GLOW.y, color: "#ffa050" },
};

/** The sign of the workshop: a 3D model (`mound-view.ts`), stuck in a heap of earth at this place on each kind. */
export const MOUND_SIGNS: Record<MoundKind, { x: number; y: number }> = {
  tunnels: { x: 58, y: 108 },
  brood: { x: -100, y: 40 },
  stump: { x: 58, y: 108 },
  basket: { x: -44, y: 102 },
  raft: { x: -30, y: 108 },
  barrel: { x: -44, y: 102 },
  pot: { x: -40, y: 92 },
  flower: { x: -40, y: 96 },
  geode: { x: -34, y: 86 },
  pumpkin: { x: -40, y: 92 },
};
const THIMBLE = { x: 96, y: -92 };
const PINS = [
  { from: { x: -128, y: 52 }, to: { x: -62, y: 24 }, head: hsl(352, 70, 52) },
  { from: { x: -120, y: 72 }, to: { x: -52, y: 66 }, head: hsl(48, 80, 56) },
];
const EGGS = { x: 108, y: -72 };
/** The spool lies on its side: its middle, and the direction of its axis (radians). */
const SPOOL = { x: 38, y: 118, turn: 0.35 };
/** The things on the stump: the drawer of a matchbox (its middle, its direction), and the rest. */
const DRAWER = { x: 112, y: -70, turn: 0.35 };
const ACORN_CUP = { x: -8, y: -128 };
const STUMP_THIMBLE = { x: 50, y: -124 };
const RIM_MUSHROOMS = { x: -98, y: 62 };
/** The things on the basket. */
const CORKSCREW = { x: 22, y: -112, turn: 0.3 };
const JAR_LID = { x: 124, y: -84, radius: 34 };
const SUGAR = { x: -112, y: -114 };
/** The things on the raft: the shell (the middle of its opening, and the direction of its tip), and the rest. */
const SHELL = { x: 66, y: 16, turn: 0.3, length: 122, high: 43 };
const MUSSEL = { x: 122, y: -84, turn: -0.5 };
const ROPE = { x: 46, y: -128 };
const PADDLE = { x: -66, y: -134, turn: 0.12 };
/** The things on the barrel: the bench (its middle and its direction), and the rest. */
const BENCH_PLACE = { x: 88, y: 34, turn: 0.12 };
const TOOL_CAN = { x: 128, y: -62 };
const CORKS = { x: 62, y: -118 };
const CANDLE = { x: -104, y: 58, size: 11 };
/** The things on the pot: the bench (its middle and its direction), and the rest. */
const POT_BENCH = { x: 76, y: 26, turn: -0.3 };
const SEED_PACKET = { x: 124, y: -58, turn: 0.4 };
const TROWEL = { x: 55, y: -100, turn: 0.25 };
const LABEL = { x: -100, y: 34, turn: -0.35 };
const MOSS_RING = { x: -20, y: -120 };
/** The drop of water lies on the rim, at the top left. */
const WATER_DROP = { x: -94, y: 118, size: 8 };
/** The things on the giant sunflower: the bench stands as on the pot. */
const SEED_SACK = { x: 134, y: -62 };
/** The empty cells next to the sack: the seeds in it came from there. */
const EMPTY_CELLS = { x: 82, y: -92 };
const HONEY = { x: -118, y: 44, size: 11 };
const FEATHER = { x: 6, y: -138, turn: 0.22 };
const LOOSE_SEEDS = [
  { x: 92, y: -78, turn: 0.6 },
  { x: 76, y: -104, turn: 2.4 },
  { x: 104, y: -102, turn: -0.4 },
];
/** The things on the geode: the bench stands as on the pot. */
const STONE_TRAY = { x: 110, y: -54, turn: 0.42 };
const PICK = { x: 42, y: -100, turn: 0.22 };
const LOOSE_CRYSTALS = { x: -26, y: -108 };
/** The wild fungi grow between the crystals. */
const WILD_FUNGI = { x: -106, y: 60 };
/** The things on the pumpkin. */
const SEED_HEAP = { x: 118, y: -56 };
const PUMPKIN_SAW = { x: 52, y: -102, turn: 0.25 };
const NUT_SHELL = { x: -94, y: 40 };
const OAK_LEAVES = [
  { x: -24, y: -116, size: 22, turn: 0.6, kind: 0 },
  { x: 2, y: -132, size: 15, turn: -0.5, kind: 1 },
  { x: 118, y: 92, size: 19, turn: -0.7, kind: 2 },
];
const MATCH = { from: { x: -6, y: -128 }, to: { x: 62, y: -110 } };

/**
 * The things on the top of each kind, with the room that each takes (its middle and radius): they all lie inside the
 * edge of the top (a test checks it).
 */
export const THINGS_ON_TOP: Record<MoundKind, { x: number; y: number; radius: number }[]> = {
  tunnels: [
    { ...LANTERN, radius: LANTERN.radius },
    { ...THIMBLE, radius: 16 },
    ...PINS.flatMap((pin) => [
      { ...pin.from, radius: 5 },
      { ...pin.to, radius: 3 },
    ]),
    { ...MOUND_SIGNS.tunnels, radius: 36 },
  ],
  brood: [
    { ...MUSHROOMS, radius: 26 },
    { ...EGGS, radius: 28 },
    { ...SPOOL, radius: 30 },
    { ...MATCH.from, radius: 4 },
    { ...MATCH.to, radius: 6 },
    { ...MOUND_SIGNS.brood, radius: 36 },
  ],
  stump: [
    { ...LANTERN, radius: LANTERN.radius },
    { ...DRAWER, radius: DRAWER_SIZE.reach },
    { ...ACORN_CUP, radius: 20 },
    { ...STUMP_THIMBLE, radius: 16 },
    { ...RIM_MUSHROOMS, radius: 22 },
    { ...MOUND_SIGNS.stump, radius: 36 },
  ],
  basket: [
    { ...BASKET_LANTERN, radius: BASKET_LANTERN.radius },
    { ...CORKSCREW, radius: 56 },
    { ...JAR_LID, radius: JAR_LID.radius },
    { ...SUGAR, radius: 26 },
    { ...MOUND_SIGNS.basket, radius: 36 },
  ],
  raft: [
    { ...RAFT_LANTERN, radius: RAFT_LANTERN.radius },
    { ...SHELL, radius: 40 },
    {
      x: SHELL.x + Math.cos(SHELL.turn) * SHELL.length * 0.5,
      y: SHELL.y + Math.sin(SHELL.turn) * SHELL.length * 0.5,
      radius: SHELL.high,
    },
    { ...MUSSEL, radius: 32 },
    { ...ROPE, radius: 28 },
    { ...PADDLE, radius: 54 },
    { ...MOUND_SIGNS.raft, radius: 36 },
  ],
  barrel: [
    HANGING_LAMP,
    ...[-1, 1].map((side) => ({
      x: BENCH_PLACE.x + side * Math.cos(BENCH_PLACE.turn) * (BENCH.long - BENCH.high),
      y: BENCH_PLACE.y + side * Math.sin(BENCH_PLACE.turn) * (BENCH.long - BENCH.high),
      radius: BENCH.high * 1.1,
    })),
    { ...TOOL_CAN, radius: 28 },
    { ...CORKS, radius: 32 },
    { x: CANDLE.x, y: CANDLE.y, radius: CANDLE.size * 2 },
    { ...MOUND_SIGNS.barrel, radius: 36 },
  ],
  pot: [
    ...[-1, 1].map((side) => ({
      x: POT_BENCH.x + side * Math.cos(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      y: POT_BENCH.y + side * Math.sin(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      radius: BENCH.high * 1.1,
    })),
    { ...SEED_PACKET, radius: 30 },
    { ...TROWEL, radius: 42 },
    // The label leans to the top: its round end is about 36 above its foot.
    { ...LABEL, radius: 18 },
    { x: LABEL.x + 12, y: LABEL.y + 32, radius: 12 },
    { ...MOSS_RING, radius: 24 },
    { x: WATER_DROP.x, y: WATER_DROP.y, radius: WATER_DROP.size + 3 },
    { ...MOUND_SIGNS.pot, radius: 36 },
  ],
  flower: [
    ...[-1, 1].map((side) => ({
      x: POT_BENCH.x + side * Math.cos(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      y: POT_BENCH.y + side * Math.sin(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      radius: BENCH.high * 1.1,
    })),
    { ...SEED_SACK, radius: 32 },
    { x: HONEY.x, y: HONEY.y, radius: HONEY.size },
    { ...FEATHER, radius: 44 },
    ...LOOSE_SEEDS.map(({ x, y }) => ({ x, y, radius: 9 })),
    { ...MOUND_SIGNS.flower, radius: 36 },
  ],
  geode: [
    ...[-1, 1].map((side) => ({
      x: POT_BENCH.x + side * Math.cos(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      y: POT_BENCH.y + side * Math.sin(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      radius: BENCH.high * 1.1,
    })),
    FUNGUS_LAMP,
    { ...STONE_TRAY, radius: 29 },
    { ...PICK, radius: 39 },
    { ...LOOSE_CRYSTALS, radius: 25 },
    { ...WILD_FUNGI, radius: 14 },
    { ...MOUND_SIGNS.geode, radius: 36 },
  ],
  pumpkin: [
    ...[-1, 1].map((side) => ({
      x: POT_BENCH.x + side * Math.cos(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      y: POT_BENCH.y + side * Math.sin(POT_BENCH.turn) * (BENCH.long - BENCH.high),
      radius: BENCH.high * 1.1,
    })),
    { ...SEED_HEAP, radius: 28 },
    { ...PUMPKIN_SAW, radius: 41 },
    { ...NUT_SHELL, radius: 15 },
    ...OAK_LEAVES.map(({ x, y, size }) => ({ x, y, radius: size * 1.2 })),
    { ...MOUND_SIGNS.pumpkin, radius: 36 },
  ],
};

const FULL = 2 * Math.PI;

/** The earth of the mound: a little lighter and warmer than the floor of the tunnels. */
const EARTH: Tone = { hue: 27, saturation: 25, lightness: 20 };

/**
 * How far the edge of the mound is from its middle in the direction `angle`, as a part of its radius: not a perfect
 * circle (the user's wish for the hill of the queen). The mound of the brood chambers is long, in the shape of a bean:
 * longer to the top right, where the pupa case lies. The shape and the picture of its top use the same edge.
 */
export function edgeOf(angle: number, kind: MoundKind): number {
  switch (kind) {
    case "tunnels":
      return 1 + 0.07 * Math.sin(3 * angle + 0.6) + 0.04 * Math.sin(5 * angle + 2.1);
    case "brood":
      return (
        1 +
        0.13 * Math.cos(2 * (angle - 0.45)) +
        0.06 * Math.sin(3 * angle + 1.3) +
        0.03 * Math.sin(7 * angle + 0.4)
      );
    case "stump":
      // The edge of a cut trunk. The picture has y down: its angle goes the other way.
      return trunkEdge(-angle);
    case "basket":
      return basketEdge(-angle);
    case "raft":
      return raftEdge(-angle, MOUND.radius);
    case "barrel":
      return barrelEdge(-angle);
    case "pot":
      return potEdge(-angle);
    case "flower":
      return flowerEdge(-angle);
    case "geode":
      return geodeEdge(-angle);
    case "pumpkin":
      return pumpkinEdge(-angle);
  }
}

/**
 * The slopes of the mound of the brood chambers are lumpy: how far a point of the slope at `angle` and at the part
 * `height` (0 at the foot, 1 at the top) goes out or in, as a part of its radius. None at the foot and at the top. A
 * stump is wider at its foot where its roots begin.
 */
export function lumpOf(angle: number, height: number, kind: MoundKind): number {
  switch (kind) {
    case "tunnels":
    case "basket":
    case "raft":
    case "barrel":
    case "pot":
    case "flower":
      return 0;
    case "brood":
      return (
        Math.sin(Math.PI * height) *
        (0.05 * Math.sin(6 * angle + 7 * height) + 0.03 * Math.sin(11 * angle - 5 * height + 1))
      );
    case "stump":
      return flareAt(-angle, height);
    case "geode":
      return geodeLump(-angle, height);
    case "pumpkin":
      return pumpkinLump(-angle, height);
  }
}

/** The picture of the top reaches this far from its middle, in field units: a little more than its edge. */
export const TOP_REACH = MOUND.radius * 1.15;

/** A place on the top (y up, from the sister) in the picture of the top (y down, from its middle). */
function onTop(point: Point): Point {
  return { x: point.x - MOUND.top.x, y: -(point.y - MOUND.top.y) };
}

/**
 * Paints the top of the mound: trodden earth, lit at its top left, with a darker edge, crumbs, the entrance of the
 * workshop, the bottle cap, the lantern, the sign, pins and a thimble. `context` has its origin at the middle of the
 * top, in field units, y down.
 */
export function paintTop(context: CanvasRenderingContext2D, kind: MoundKind): void {
  if (kind === "stump") {
    paintStumpTop(context);
    return;
  }
  if (kind === "basket") {
    paintBasketTop(context);
    return;
  }
  if (kind === "raft") {
    paintRaftTop(context);
    return;
  }
  if (kind === "barrel") {
    paintBarrelTop(context);
    return;
  }
  if (kind === "pot") {
    paintClayPotTop(context);
    return;
  }
  if (kind === "flower") {
    paintFlowerTop(context);
    return;
  }
  if (kind === "geode") {
    paintOpenGeodeTop(context);
    return;
  }
  if (kind === "pumpkin") {
    paintOpenPumpkinTop(context);
    return;
  }
  const random = cosmeticRandom(9157);
  const edge = () => {
    const corners = 72;
    for (let index = 0; index <= corners; index++) {
      const angle = (FULL * index) / corners;
      // The picture has y down: the angle of the shape (y up) goes the other way.
      const point = away({ x: 0, y: 0 }, -angle, MOUND.radius * edgeOf(angle, kind));
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
  };
  fill(context, toneColor(EARTH, 4), () => {
    traceOval(context, { x: 0, y: 0 }, TOP_REACH, TOP_REACH, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -60, y: -60 }, 0, MOUND.radius * 1.6, [
      toneColor(EARTH, 16),
      toneColor(EARTH, 8),
      toneColor(EARTH, 0),
    ]),
    edge,
  );
  paintPatches(context, random);
  paintPath(context, random, kind);
  // The edge of the top bends down into the slopes: a little darker, with crumbs that lie on it.
  context.filter = "blur(6px)";
  stroke(context, toneColor(EARTH, -6, 0.6), 16, edge);
  context.filter = "none";
  paintCrumbs(context, random, { x: 0, y: 0 }, MOUND.radius * 0.95, 420, [0.8, 2.4]);
  paintPebbles(context, random);
  switch (kind) {
    case "tunnels":
      paintDoor(context, random);
      for (const pin of PINS) paintPin(context, onTop(pin.from), onTop(pin.to), pin.head);
      paintThimble(context, onTop(THIMBLE));
      paintLantern(context, onTop(LANTERN));
      break;
    case "brood":
      paintPupaBed(context);
      paintMatch(context, onTop(MATCH.from), onTop(MATCH.to));
      paintSpool(context, onTop(SPOOL), -SPOOL.turn);
      paintEggs(context, onTop(EGGS), random);
      paintMushrooms(context, onTop(MUSHROOMS));
      break;
  }
  paintCap(context, onTop(CAP));
  tint(context, kind, TOP_REACH);
}

/** Paints the top of the stump: the cut wood with its bark, the hollow with the ladder, and the things on it. */
function paintStumpTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9160);
  const door = { ...onTop(DOOR), wide: DOOR.wide, high: DOOR.high };
  paintStumpWood(context, random, MOUND.radius, TOP_REACH, door);
  paintLadder(context, door, random);
  paintRimMushrooms(context, onTop(RIM_MUSHROOMS), random);
  paintDrawer(context, onTop(DRAWER), -DRAWER.turn);
  paintAcornCup(context, onTop(ACORN_CUP));
  paintThimble(context, onTop(STUMP_THIMBLE));
  paintLantern(context, onTop(LANTERN));
  paintCap(context, onTop(CAP));
}

/** Paints the top of the basket: its lid with the open hatch and the ladder in it, and the things on it. */
function paintBasketTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9170);
  const door = { ...onTop(DOOR), wide: DOOR.wide, high: DOOR.high };
  paintBasketLid(context, random, MOUND.radius, TOP_REACH, door);
  paintLadder(context, door, random);
  paintSugar(context, onTop(SUGAR));
  paintCorkscrew(context, onTop(CORKSCREW), -CORKSCREW.turn);
  paintJarLid(context, onTop(JAR_LID), JAR_LID.radius);
  paintLantern(context, onTop(BASKET_LANTERN));
  paintCap(context, onTop(CAP));
}

/** Paints the top of the raft: its sticks and its deck, the shell with the workshop in it, and the things on it. */
function paintRaftTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9180);
  paintRaft(context, random);
  at(context, onTop(PADDLE), -PADDLE.turn, () => {
    paintPaddle(context);
  });
  at(context, onTop(ROPE), 0, () => {
    paintRopeCoil(context);
  });
  at(context, onTop(MUSSEL), -MUSSEL.turn, () => {
    paintMusselBowl(context, random);
  });
  paintLantern(context, onTop(RAFT_LANTERN));
  at(context, onTop(SHELL), -SHELL.turn, () => {
    paintShellHut(context, random);
  });
  paintCap(context, onTop(CAP));
}

/** Paints the top of the barrel: its head, the bench of the mechanic under the hanging lamp, and the things on it. */
function paintBarrelTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9192);
  paintBarrelHead(context, random, MOUND.radius, TOP_REACH);
  at(context, onTop(CORKS), 0, () => {
    paintCorks(context, random);
  });
  at(context, onTop(TOOL_CAN), 0, () => {
    paintToolCan(context);
  });
  at(context, onTop(CANDLE), 0, () => {
    paintCandleStump(context, random, CANDLE.size);
  });
  at(context, onTop(BENCH_PLACE), -BENCH_PLACE.turn, () => {
    paintBench(context, random);
  });
  at(context, onTop(HANGING_LAMP), 0, () => {
    paintHangingLamp(context, HANGING_LAMP.radius);
  });
  paintCap(context, onTop(CAP));
}

/**
 * Paints the top of the clay pot: its rim and the soil, the bench of the mechanic on the soil, the things around it, and
 * over all the sun through the glass.
 */
function paintClayPotTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9200);
  paintPotTop(context, random, MOUND.radius, TOP_REACH);
  at(context, onTop(MOSS_RING), 0, () => {
    paintMossRing(context, random);
  });
  at(context, onTop(LABEL), -LABEL.turn, () => {
    paintPlantLabel(context);
  });
  at(context, onTop(TROWEL), -TROWEL.turn, () => {
    paintTrowel(context, random);
  });
  at(context, onTop(SEED_PACKET), -SEED_PACKET.turn, () => {
    paintSeedPacket(context, random);
  });
  at(context, onTop(POT_BENCH), -POT_BENCH.turn, () => {
    paintBench(context, random);
  });
  at(context, onTop(WATER_DROP), 0, () => {
    paintWaterDrop(context, WATER_DROP.size);
  });
  paintCap(context, onTop(CAP));
  paintSunlight(context, MOUND.radius, TOP_REACH);
}

/** Paints the disc of the giant sunflower: its ripe seeds, the bench of the mechanic on them, and the things around it. */
function paintFlowerTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9210);
  paintFlowerDisc(context, random, MOUND.radius, TOP_REACH, onTop(EMPTY_CELLS));
  at(context, onTop(FEATHER), -FEATHER.turn, () => {
    paintFeather(context, random);
  });
  at(context, onTop(HONEY), 0, () => {
    paintHoneyDrop(context, HONEY.size);
  });
  for (const seed of LOOSE_SEEDS) {
    at(context, onTop(seed), -seed.turn, () => {
      paintLooseSeed(context, 9);
    });
  }
  at(context, onTop(SEED_SACK), 0, () => {
    paintSeedSack(context, random);
  });
  at(context, onTop(POT_BENCH), -POT_BENCH.turn, () => {
    paintBench(context, random);
  });
  paintCap(context, onTop(CAP));
}

/** Paints the top of the geode: its crystals and its floor, the bench of the mechanic, and the things around it. */
function paintOpenGeodeTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9400);
  paintGeodeTop(context, random, MOUND.radius, TOP_REACH, onTop(FUNGUS_LAMP));
  at(context, onTop(WILD_FUNGI), 0, () => {
    paintWildFungi(context);
  });
  at(context, onTop(LOOSE_CRYSTALS), 0, () => {
    paintLooseCrystals(context, random);
  });
  at(context, onTop(PICK), -PICK.turn, () => {
    paintPick(context);
  });
  at(context, onTop(STONE_TRAY), -STONE_TRAY.turn, () => {
    paintStoneTray(context, random);
  });
  at(context, onTop(POT_BENCH), -POT_BENCH.turn, () => {
    paintBench(context, random);
  });
  at(context, onTop(FUNGUS_LAMP), 0, () => {
    paintFungusLamp(context, FUNGUS_LAMP.radius);
  });
  paintCap(context, onTop(CAP));
}

/** Paints the top of the pumpkin: its cut edge, the floor of boards, the bench of the mechanic, and the things around it. */
function paintOpenPumpkinTop(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9500);
  paintPumpkinTop(context, random, MOUND.radius, TOP_REACH);
  at(context, onTop(NUT_SHELL), 0, () => {
    paintNutShell(context, random);
  });
  at(context, onTop(SEED_HEAP), 0, () => {
    paintSeedHeap(context, random);
  });
  at(context, onTop(PUMPKIN_SAW), -PUMPKIN_SAW.turn, () => {
    paintPumpkinSaw(context, random);
  });
  at(context, onTop(POT_BENCH), -POT_BENCH.turn, () => {
    paintBench(context, random);
  });
  PUMPKIN_LEAVES.forEach((tone, kind) => {
    for (const leaf of OAK_LEAVES.filter((one) => one.kind === kind)) {
      at(context, onTop(leaf), -leaf.turn, () => {
        paintOakLeaf(context, random, leaf.size, tone);
      });
    }
  });
  paintPumpkinLight(context, MOUND.radius, onTop(PUMPKIN_GLOW));
  paintCap(context, onTop(CAP));
}

/** Paints the earth of the slopes, for the whole way around the mound (x) from its foot (bottom) to its top (top). */
export function paintSlope(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  kind: MoundKind,
): void {
  if (kind === "stump") {
    paintStumpBark(context, width, height);
    return;
  }
  if (kind === "basket") {
    paintBasketSide(context, width, height);
    return;
  }
  if (kind === "barrel") {
    paintBarrelSide(context, width, height);
    return;
  }
  if (kind === "pot") {
    paintPotSide(context, width, height);
    return;
  }
  if (kind === "geode") {
    paintGeodeSide(context, width, height);
    return;
  }
  if (kind === "pumpkin") {
    paintPumpkinSide(context, width, height);
    return;
  }
  const random = cosmeticRandom(9158);
  const slope = context.createLinearGradient(0, height, 0, 0);
  slope.addColorStop(0, toneColor(EARTH, -6));
  slope.addColorStop(1, toneColor(EARTH, 10));
  context.fillStyle = slope;
  context.fillRect(0, 0, width, height);
  // Layers of earth: soft bands across the slope.
  for (let band = 0; band < 7; band++) {
    const y = between(random, 0.1, 0.9) * height;
    context.filter = "blur(3px)";
    stroke(context, toneColor(EARTH, between(random, -8, 8), 0.5), between(random, 3, 8), () => {
      traceLine(
        context,
        Array.from({ length: 13 }, (_, step) => ({
          x: (width * step) / 12,
          y: y + 6 * Math.sin(step * 1.7 + band),
        })),
        0,
      );
    });
  }
  context.filter = "none";
  // Pebbles and crumbs in the earth.
  for (let index = 0; index < 240; index++) {
    const at = { x: random() * width, y: random() * height };
    const size = between(random, 1, 4);
    fill(context, hsl(24, 30, 6, 0.5), () => {
      traceOval(context, { x: at.x + size * 0.4, y: at.y + size * 0.5 }, size, size * 0.8, 0, 0);
    });
    fill(context, toneColor(EARTH, between(random, 6, 20)), () => {
      traceOval(context, at, size, size * 0.8, 0, 0);
    });
  }
  const color = TINT[kind];
  if (color !== null) {
    context.globalCompositeOperation = "source-atop";
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
  }
}

/**
 * The shade of the mound on the floor, at its foot (the raft: the lily pads that carry it): soft, larger at its bottom right (the light comes from the top
 * left), with crumbs that rolled down. `context` has its origin at the middle of the foot, in field units, y down.
 */
export function paintFoot(context: CanvasRenderingContext2D, kind: MoundKind): void {
  if (kind === "raft") {
    paintRaftPads(context);
    return;
  }
  if (kind === "flower") {
    paintFlowerFoot(context, MOUND.foot);
    return;
  }
  const random = cosmeticRandom(9159);
  context.filter = "blur(22px)";
  fill(context, hsl(20, 30, 3, 0.7), () => {
    const corners = 48;
    for (let index = 0; index <= corners; index++) {
      const angle = (FULL * index) / corners;
      // The picture has y down: the angle of the shape (y up) goes the other way.
      const point = away({ x: 40, y: 46 }, -angle, MOUND.foot * 1.06 * edgeOf(angle, kind));
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
  });
  context.filter = "none";
  if (kind === "basket") {
    paintBasketNapkin(context, MOUND.foot);
    return;
  }
  if (kind === "barrel") {
    paintBarrelFoot(context, MOUND.foot);
    return;
  }
  if (kind === "pot") {
    paintPotFoot(context, MOUND.foot);
    return;
  }
  if (kind === "geode") {
    paintGeodeFoot(context, MOUND.foot);
    return;
  }
  if (kind === "pumpkin") {
    paintPumpkinFoot(context, MOUND.foot);
    return;
  }
  if (kind === "stump") paintStumpRoots(context, MOUND.foot);
  paintCrumbs(
    context,
    random,
    { x: 0, y: 0 },
    MOUND.foot * 1.25,
    220,
    [0.8, 2.4],
    MOUND.foot * 0.9,
  );
}

/**
 * Soft patches of lighter and darker earth: the top is dug and trodden, not smooth (the user found it much too smooth,
 * 2026-12-09).
 */
function paintPatches(context: CanvasRenderingContext2D, random: () => number): void {
  context.filter = "blur(6px)";
  for (let index = 0; index < 34; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * 0.9 * Math.sqrt(random()));
    const lighter = between(random, -10, 12);
    fill(context, toneColor(EARTH, 6 + lighter, 0.35), () => {
      traceBlob(context, blob(random, at, between(random, 10, 30), 0.35, 7), 0);
    });
  }
  // Fine grain: short strokes of a brush.
  context.filter = "none";
  for (let index = 0; index < 500; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * 0.97 * Math.sqrt(random()));
    const angle = random() * Math.PI;
    const length = between(random, 2, 6);
    stroke(context, toneColor(EARTH, between(random, -6, 18), 0.35), 1, () => {
      traceLine(
        context,
        [
          { x: at.x - Math.cos(angle) * length, y: at.y - Math.sin(angle) * length },
          { x: at.x + Math.cos(angle) * length, y: at.y + Math.sin(angle) * length },
        ],
        0,
      );
    });
  }
}

/** A trodden path from the entrance (or the pupa case) to the bottle cap: lighter and smoother earth where she walks. */
function paintPath(context: CanvasRenderingContext2D, random: () => number, kind: MoundKind): void {
  const from = onTop(kind === "tunnels" ? DOOR : PUPA);
  const to = onTop(CAP);
  const points = Array.from({ length: 7 }, (_, step) => {
    const part = step / 6;
    return {
      x: from.x + (to.x - from.x) * part + between(random, -6, 6),
      y: from.y + (to.y - from.y) * part + 10 * Math.sin(part * Math.PI) + between(random, -6, 6),
    };
  });
  context.filter = "blur(7px)";
  stroke(context, toneColor(EARTH, 14, 0.45), 30, () => {
    traceLine(context, points, 0);
  });
  context.filter = "none";
}

/** Small stones on the top, each lit at its top left, with a shade at its bottom right. */
function paintPebbles(context: CanvasRenderingContext2D, random: () => number): void {
  for (let index = 0; index < 16; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * (0.35 + 0.6 * random()));
    const size = between(random, 3, 7);
    const outline = blob(random, at, size, 0.25, 6);
    fill(context, hsl(20, 30, 4, 0.5), () => {
      traceBlob(
        context,
        outline.map((point) => ({ x: point.x + 2, y: point.y + 2.5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: at.x - size * 0.4, y: at.y - size * 0.4 }, 0, size * 1.6, [
        hsl(30, 10, between(random, 52, 66)),
        hsl(28, 12, 30),
      ]),
      () => {
        traceBlob(context, outline, 0);
      },
    );
  }
}

/**
 * Lays the color of the kind over all that is painted in a square of `reach` around the origin: the brood chambers
 * have a warm, red light. Only where paint is: the see-through parts stay see-through.
 */
function tint(context: CanvasRenderingContext2D, kind: MoundKind, reach: number): void {
  const color = TINT[kind];
  if (color === null) return;
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = color;
  context.fillRect(-reach, -reach, 2 * reach, 2 * reach);
  context.globalCompositeOperation = "source-over";
}

/**
 * Where the pupa case lies (`PUPA`, a 3D model in `mound-view.ts`): a soft shade under it, and threads of silk that
 * hold it to the earth.
 */
function paintPupaBed(context: CanvasRenderingContext2D): void {
  const open = onTop(PUPA);
  // The picture has y down: the direction of the case goes the other way.
  const middle = away(open, -PUPA.turn, PUPA.length / 2);
  context.filter = "blur(9px)";
  fill(context, hsl(20, 30, 3, 0.65), () => {
    traceOval(
      context,
      { x: middle.x + 10, y: middle.y + 12 },
      PUPA.length * 0.55,
      PUPA.radius * 1.15,
      -PUPA.turn,
      0,
    );
  });
  context.filter = "none";
  for (const side of [-1, 1]) {
    for (const part of [0.25, 0.55, 0.85]) {
      const at = away(open, -PUPA.turn, PUPA.length * part);
      const out = away(at, -PUPA.turn + (side * Math.PI) / 2, PUPA.radius * 1.5);
      stroke(context, hsl(40, 30, 88, 0.45), 0.9, () => {
        traceLine(
          context,
          [away(at, -PUPA.turn + (side * Math.PI) / 2, PUPA.radius * 0.8), out],
          0,
        );
      });
    }
  }
}

/**
 * The entrance of her workshop into the mound, from above: a hole with a raised rim of dug-out earth (lit at its top
 * left, dark at its bottom right), dark inside, its upper inner wall in shade and its lower inner wall in the warm
 * light that comes up from the workshop under it. The top of a small wooden ladder leans out of it: it is a way down.
 * (The first version had its brightest light in the middle: the user saw a lump, not a hole, 2026-12-09.)
 */
function paintDoor(context: CanvasRenderingContext2D, random: () => number): void {
  const center = onTop(DOOR);
  const { wide, high } = DOOR;
  // Not a perfect oval: an uneven hole.
  const outline = blob(random, { x: 0, y: 0 }, 1, 0.12, 11).map((point) => ({
    x: center.x + point.x * wide,
    y: center.y + point.y * high,
  }));
  const hole = () => {
    traceBlob(context, outline, 0);
  };
  // The bank of dug-out earth around it: a soft shade at its bottom right, then clods and crumbs on it.
  context.filter = "blur(5px)";
  fill(context, hsl(20, 30, 4, 0.45), () => {
    traceOval(context, { x: center.x + 5, y: center.y + 6 }, wide + 16, high + 16, 0, 0);
  });
  fill(context, toneColor(EARTH, 14, 0.8), () => {
    traceOval(context, { x: center.x - 2, y: center.y - 2 }, wide + 12, high + 12, 0, 0);
  });
  context.filter = "none";
  for (let index = 0; index < 16; index++) {
    const angle = (FULL * index) / 16 + between(random, -0.15, 0.15);
    const at = away(center, angle, 0);
    const reach = {
      x: Math.cos(angle) * (wide + between(random, 4, 11)),
      y: Math.sin(angle) * (high + between(random, 4, 11)),
    };
    const spot = { x: at.x + reach.x, y: at.y + reach.y };
    const size = between(random, 4, 8);
    const clod = blob(random, spot, size, 0.3, 6);
    // The light from the top left: the clods there are lit, the clods at the bottom right in shade.
    const light = -Math.cos(angle + Math.PI / 4);
    fill(context, hsl(20, 30, 4, 0.45), () => {
      traceBlob(
        context,
        clod.map((point) => ({ x: point.x + 2, y: point.y + 2.5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: spot.x - size * 0.4, y: spot.y - size * 0.4 }, 0, size * 1.6, [
        toneColor(EARTH, 22 + 10 * light),
        toneColor(EARTH, 6 + 6 * light),
      ]),
      () => {
        traceBlob(context, clod, 0);
      },
    );
  }
  paintCrumbs(context, random, center, wide + 22, 90, [0.8, 2.2], wide + 2);
  // The hole: dark, with the warm light of the workshop on its lower inner wall.
  context.save();
  context.beginPath();
  hole();
  context.clip();
  fill(context, hsl(22, 34, 5), hole);
  fill(
    context,
    glow(context, { x: center.x + wide * 0.25, y: center.y + high * 0.55 }, 0, wide * 1.1, [
      hsl(36, 92, 62, 0.95),
      hsl(30, 80, 40, 0.55),
      hsl(24, 60, 12, 0),
    ]),
    hole,
  );
  // Roots and stones in its wall, and the shade of the rim on its upper inner wall.
  for (let index = 0; index < 5; index++) {
    const angle = between(random, 0, FULL);
    const from = { x: center.x + Math.cos(angle) * wide, y: center.y + Math.sin(angle) * high };
    const to = {
      x: from.x - Math.cos(angle) * between(random, 6, 14),
      y: from.y - Math.sin(angle) * between(random, 6, 14),
    };
    stroke(context, hsl(26, 30, 18, 0.8), 1.6, () => {
      traceLine(context, [from, to], 0);
    });
  }
  context.filter = "blur(4px)";
  fill(context, hsl(20, 40, 2, 0.85), () => {
    traceOval(
      context,
      { x: center.x - wide * 0.25, y: center.y - high * 0.55 },
      wide * 0.95,
      high * 0.6,
      0,
      0,
    );
  });
  context.filter = "none";
  context.restore();
  // The rim of the hole is ragged: crumbs fall over its edge.
  stroke(context, toneColor(EARTH, -2, 0.5), 2, hole);
  paintLadder(context, center, random);
  // A little of the warm light falls out over the earth in front of it, to her.
  fill(
    context,
    glow(context, { x: center.x - wide, y: center.y + 10 }, 0, 90, [
      hsl(38, 80, 60, 0.18),
      hsl(34, 70, 50, 0),
    ]),
    () => {
      traceOval(context, { x: center.x - wide, y: center.y + 10 }, 90, 90, 0, 0);
    },
  );
}

/**
 * The top of a small ladder that leans out of the hole: two crooked twigs as rails and three short twigs as rungs,
 * tied with silk (she is a spider), with their shade.
 */
function paintLadder(context: CanvasRenderingContext2D, center: Point, random: () => number): void {
  // From deep in the hole up over its rim, to the top left.
  const foot = { x: center.x + 6, y: center.y + 4 };
  const top = { x: center.x - DOOR.wide * 0.55, y: center.y - DOOR.high * 1.05 };
  const along = { x: top.x - foot.x, y: top.y - foot.y };
  const length = Math.hypot(along.x, along.y);
  const side = { x: (-along.y / length) * 7, y: (along.x / length) * 7 };
  const crooked = (from: Point, to: Point): Point[] =>
    Array.from({ length: 5 }, (_, step) => {
      const part = step / 4;
      const bend = step === 0 || step === 4 ? 0 : between(random, -1.4, 1.4);
      return {
        x: from.x + (to.x - from.x) * part + side.x * 0.15 * bend,
        y: from.y + (to.y - from.y) * part + side.y * 0.15 * bend,
      };
    });
  const rails = ([1, -1] as const).map((sign) =>
    crooked(
      { x: foot.x + sign * side.x, y: foot.y + sign * side.y },
      {
        x: top.x + sign * side.x * 1.1 + between(random, -1, 1),
        y: top.y + sign * side.y * 1.1 + between(random, -1, 1),
      },
    ),
  );
  const rungs = [0.35, 0.62, 0.88].map((part) => {
    const at = { x: foot.x + along.x * part, y: foot.y + along.y * part };
    const tilt = between(random, -0.15, 0.15);
    return crooked(
      { x: at.x - side.x * (1.3 + tilt), y: at.y - side.y * (1.3 - tilt) },
      { x: at.x + side.x * (1.3 - tilt), y: at.y + side.y * (1.3 + tilt) },
    );
  });
  for (const twig of [...rails, ...rungs]) {
    stroke(context, hsl(20, 30, 3, 0.45), 3.6, () => {
      traceLine(context, twig, 4.5);
    });
  }
  for (const twig of rungs) {
    stroke(context, hsl(28, 36, 30), 2.6, () => {
      traceLine(context, twig, 0);
    });
  }
  for (const twig of rails) {
    stroke(context, hsl(26, 34, 26), 3.4, () => {
      traceLine(context, twig, 0);
    });
    stroke(context, hsl(32, 40, 50, 0.6), 1.1, () => {
      traceLine(
        context,
        twig.map((point) => ({ x: point.x - 0.8, y: point.y - 0.8 })),
        0,
      );
    });
  }
  // The knots of silk where a rung meets a rail.
  fill(context, hsl(40, 30, 92, 0.85), () => {
    for (const twig of rungs) {
      for (const end of [twig[0], twig.at(-1)]) {
        if (end !== undefined) traceOval(context, end, 1.8, 1.8, 0, 0);
      }
    }
  });
}

/**
 * The bottle cap, from above: the place where Seven lands. A teal top with a cream ring, a rim of crimps around it,
 * and the mark of the first workshop on it (a light ring of dashes and a dot).
 */
function paintCap(context: CanvasRenderingContext2D, center: Point): void {
  const { radius } = CAP;
  context.filter = "blur(4px)";
  fill(context, hsl(20, 30, 3, 0.6), () => {
    traceOval(context, { x: center.x + 6, y: center.y + 7 }, radius * 1.08, radius * 1.08, 0, 0);
  });
  context.filter = "none";
  const crimps = 21;
  const rim = Array.from({ length: crimps * 2 }, (_, index) =>
    away(center, (FULL * index) / (crimps * 2), index % 2 === 0 ? radius * 1.08 : radius * 0.98),
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.4, y: center.y - radius * 0.4 }, 0, radius * 1.8, [
      hsl(200, 8, 82),
      hsl(205, 10, 52),
      hsl(210, 12, 28),
    ]),
    () => {
      traceLine(context, rim, 0, true);
    },
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.3, y: center.y - radius * 0.3 }, 0, radius * 1.2, [
      hsl(176, 62, 46),
      hsl(178, 70, 30),
    ]),
    () => {
      traceOval(context, center, radius * 0.86, radius * 0.86, 0, 0);
    },
  );
  stroke(context, hsl(44, 60, 86, 0.9), 3, () => {
    traceOval(context, center, radius * 0.72, radius * 0.72, 0, 0);
  });
  for (let dash = 0; dash < 12; dash++) {
    const from = (dash / 12) * FULL;
    stroke(context, hsl(44, 70, 92, 0.95), 3, () => {
      context.arc(center.x, center.y, radius * 0.5, from, from + Math.PI * 0.11);
    });
  }
  fill(context, hsl(44, 70, 92, 0.95), () => {
    traceOval(context, center, 4.5, 4.5, 0, 0);
  });
  stroke(context, hsl(0, 0, 100, 0.5), 2.5, () => {
    context.arc(center.x, center.y, radius * 0.95, 1.1 * Math.PI, 1.4 * Math.PI);
  });
}

/** A pin: a long silver line with a round head, and its thin shade. */
function paintPin(context: CanvasRenderingContext2D, from: Point, to: Point, head: string): void {
  stroke(context, hsl(20, 30, 3, 0.5), 2.5, () => {
    traceLine(context, [from, to], 3);
  });
  stroke(context, hsl(210, 10, 78), 1.8, () => {
    traceLine(context, [from, to], 0);
  });
  fill(
    context,
    glow(context, { x: from.x - 1.5, y: from.y - 1.5 }, 0, 7, [hsl(0, 0, 100), head]),
    () => {
      traceOval(context, from, 5, 5, 0, 0);
    },
  );
}

/** A thimble from above: a grey circle with small pits. */
function paintThimble(context: CanvasRenderingContext2D, center: Point): void {
  context.filter = "blur(3px)";
  fill(context, hsl(20, 30, 3, 0.5), () => {
    traceOval(context, { x: center.x + 4, y: center.y + 5 }, 16, 16, 0, 0);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: center.x - 5, y: center.y - 5 }, 0, 21, [hsl(40, 10, 88), hsl(35, 8, 48)]),
    () => {
      traceOval(context, center, 14, 14, 0, 0);
    },
  );
  fill(context, hsl(30, 8, 30, 0.55), () => {
    for (let ring = 1; ring <= 2; ring++) {
      for (let pit = 0; pit < 6 * ring; pit++) {
        traceOval(context, away(center, (FULL * pit) / (6 * ring), ring * 4.6), 1.1, 1.1, 0, 0);
      }
    }
  });
}

/** The lantern: a clear glass bead with a glowworm in it, which glows green-yellow. */
function paintLantern(context: CanvasRenderingContext2D, center: Point): void {
  const { radius } = LANTERN;
  fill(context, hsl(20, 30, 3, 0.45), () => {
    traceOval(context, { x: center.x + 4, y: center.y + 5 }, radius, radius, 0, 0);
  });
  fill(
    context,
    glow(context, center, 0, radius, [
      hsl(70, 90, 80),
      hsl(80, 70, 50, 0.7),
      hsl(190, 30, 60, 0.35),
    ]),
    () => {
      traceOval(context, center, radius, radius, 0, 0);
    },
  );
  stroke(context, hsl(64, 100, 88), 2.5, () => {
    context.arc(center.x, center.y + 2, 4, 1.1 * Math.PI, 2 * Math.PI);
  });
  stroke(context, hsl(0, 0, 100, 0.7), 1.8, () => {
    context.arc(center.x, center.y, radius * 0.78, 1.15 * Math.PI, 1.45 * Math.PI);
  });
}

/**
 * A pile of ant eggs (the brood of the nest, which she keeps warm for the ants): small, shiny, cream ovals that lie on
 * each other, each with a soft shade and a light spot at its top left.
 */
function paintEggs(context: CanvasRenderingContext2D, center: Point, random: () => number): void {
  context.filter = "blur(5px)";
  fill(context, hsl(20, 30, 3, 0.45), () => {
    traceOval(context, { x: center.x + 5, y: center.y + 6 }, 28, 22, 0, 0);
  });
  context.filter = "none";
  // From the edge of the pile to its middle: the eggs in the middle lie on top.
  const eggs = Array.from({ length: 13 }, (_, index) => {
    const ring = index < 7 ? 17 : index < 11 ? 8 : 0;
    const angle = (FULL * index) / 7 + between(random, -0.3, 0.3);
    return { at: away(center, angle, ring + between(random, -2, 2)), turn: random() * Math.PI };
  });
  for (const { at, turn } of eggs) {
    fill(context, hsl(30, 30, 20, 0.35), () => {
      traceOval(context, { x: at.x + 1.5, y: at.y + 2 }, 9, 6, turn, 0);
    });
    fill(
      context,
      glow(context, { x: at.x - 2, y: at.y - 2 }, 0, 9, [
        hsl(48, 60, 97),
        hsl(42, 45, 84),
        hsl(34, 30, 62),
      ]),
      () => {
        traceOval(context, at, 9, 6, turn, 0);
      },
    );
    fill(context, hsl(0, 0, 100, 0.8), () => {
      traceOval(context, { x: at.x - 2.2, y: at.y - 1.6 }, 1.6, 1, turn, 0);
    });
  }
}

/**
 * A spool of thread that lies on its side, from above: red thread wound around its middle, a wooden disc at each end,
 * and a loose end of the thread that lies on the earth. `turn` is the direction of its axis in the picture.
 */
function paintSpool(context: CanvasRenderingContext2D, center: Point, turn: number): void {
  const along = { x: Math.cos(turn), y: Math.sin(turn) };
  const side = { x: -along.y, y: along.x };
  const at = (out: number, across: number): Point => ({
    x: center.x + along.x * out + side.x * across,
    y: center.y + along.y * out + side.y * across,
  });
  context.filter = "blur(4px)";
  fill(context, hsl(20, 30, 3, 0.5), () => {
    traceOval(context, { x: center.x + 6, y: center.y + 8 }, 30, 22, turn, 0);
  });
  context.filter = "none";
  // The loose end of the thread: from the spool in a soft curve over the earth.
  stroke(context, hsl(356, 62, 40, 0.9), 1.6, () => {
    traceLine(context, [at(-4, 14), at(-14, 30), at(-36, 34), at(-50, 22), at(-62, 26)], 8);
  });
  // The thread: a band across the middle, lit at its top left, with the lines of the windings.
  const thread = () => {
    traceLine(context, [at(-16, -15), at(16, -15), at(16, 15), at(-16, 15)], 0, true);
  };
  fill(
    context,
    glow(context, at(-4, -8), 0, 30, [hsl(356, 70, 58), hsl(356, 66, 42), hsl(354, 60, 26)]),
    thread,
  );
  for (let line = -14; line <= 14; line += 2.5) {
    stroke(context, hsl(354, 60, 22, 0.35), 0.7, () => {
      traceLine(context, [at(line, -15), at(line + 1.2, 15)], 0);
    });
  }
  // The two discs of wood at its ends: from above, narrow and as wide as the spool.
  for (const end of [-19, 19]) {
    fill(
      context,
      glow(context, at(end - 2, -12), 0, 30, [hsl(34, 48, 68), hsl(30, 44, 46), hsl(26, 40, 30)]),
      () => {
        traceOval(context, at(end, 0), 22, 5, turn + Math.PI / 2, 0);
      },
    );
  }
}

/** A burnt match: a light stick of wood with a black, burnt head and a dark part of charred wood next to it. */
function paintMatch(context: CanvasRenderingContext2D, from: Point, to: Point): void {
  stroke(context, hsl(20, 30, 3, 0.45), 6, () => {
    traceLine(context, [from, to], 4);
  });
  stroke(context, hsl(38, 50, 70), 5, () => {
    traceLine(context, [from, to], 0);
  });
  const burnt = { x: to.x + (from.x - to.x) * 0.25, y: to.y + (from.y - to.y) * 0.25 };
  stroke(context, hsl(20, 30, 14), 5, () => {
    traceLine(context, [burnt, to], 0);
  });
  fill(
    context,
    glow(context, { x: to.x - 2, y: to.y - 2 }, 0, 8, [hsl(0, 0, 30), hsl(0, 0, 6)]),
    () => {
      traceOval(context, to, 6.5, 5, Math.atan2(to.y - from.y, to.x - from.x), 0);
    },
  );
}

/** Glowing mushrooms: three small pale caps with a green light in them, and a soft green glow around them. */
function paintMushrooms(context: CanvasRenderingContext2D, center: Point): void {
  fill(context, glow(context, center, 0, 56, [hsl(140, 80, 72, 0.45), hsl(150, 60, 50, 0)]), () => {
    traceOval(context, center, 56, 56, 0, 0);
  });
  const caps = [
    { x: 0, y: 0, radius: 14 },
    { x: 18, y: 10, radius: 10 },
    { x: -12, y: 15, radius: 8 },
  ];
  for (const cap of caps) {
    const at = { x: center.x + cap.x, y: center.y + cap.y };
    fill(context, hsl(20, 30, 3, 0.4), () => {
      traceOval(context, { x: at.x + 3, y: at.y + 4 }, cap.radius, cap.radius, 0, 0);
    });
    fill(
      context,
      glow(
        context,
        { x: at.x - cap.radius * 0.3, y: at.y - cap.radius * 0.3 },
        0,
        cap.radius * 1.4,
        [hsl(120, 80, 92), hsl(140, 60, 70), hsl(160, 40, 42)],
      ),
      () => {
        traceOval(context, at, cap.radius, cap.radius, 0, 0);
      },
    );
    fill(context, hsl(150, 50, 96, 0.7), () => {
      for (let spot = 0; spot < 3; spot++) {
        traceOval(context, away(at, spot * 2.1 + cap.radius, cap.radius * 0.5), 1.2, 1.2, 0, 0);
      }
    });
  }
}
