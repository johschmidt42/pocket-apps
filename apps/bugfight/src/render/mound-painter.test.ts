import { expect, test } from "vitest";
import {
  CAP,
  edgeOf,
  GLOWS,
  lumpOf,
  MOUND,
  PUPA,
  THINGS_ON_TOP,
  TOP_REACH,
  WARMTHS,
  type MoundKind,
} from "./mound-painter.ts";
import { looksGolden, looksPink } from "./paint-shapes.ts";
import {
  FLOWER_CELL,
  FLOWER_GREEN,
  FLOWER_HONEY,
  FLOWER_LINEN,
  FLOWER_PETAL,
  FLOWER_SEED,
  PETALS_REACH,
} from "./flower-stand-painter.ts";
import {
  GEODE_AGATE,
  GEODE_GRAY,
  GEODE_LIGHT,
  GEODE_PARTS,
  GEODE_SHELL,
  GEODE_SMOKE,
  GEODE_VIOLET,
} from "./geode-stand-painter.ts";
import {
  PUMPKIN_BOARD,
  PUMPKIN_FLESH,
  PUMPKIN_LEAVES,
  PUMPKIN_PARTS,
  PUMPKIN_RIBS,
  PUMPKIN_SEED,
  PUMPKIN_SKIN,
  PUMPKIN_STEM,
  PUMPKIN_STRAW,
  ribAt,
} from "./pumpkin-stand-painter.ts";
import {
  PACKET_PAPER,
  PACKET_TOMATO,
  POT_CLAY,
  POT_MOSS,
  POT_RIM,
  POT_SOIL,
} from "./pot-stand-painter.ts";

/** How far the edge of the top is from its middle in the direction of a place (y up, from the sister). */
function room(place: { x: number; y: number }, kind: MoundKind) {
  const x = place.x - MOUND.top.x;
  const y = place.y - MOUND.top.y;
  return { distance: Math.hypot(x, y), edge: MOUND.radius * edgeOf(Math.atan2(y, x), kind) };
}

test.each([
  ...(["tunnels", "brood", "stump", "basket", "raft", "barrel", "pot", "flower"] as const),
  ...(["geode", "pumpkin"] as const),
])("each thing on the top of the mound (%s) lies inside its edge", (kind) => {
  for (const thing of [...THINGS_ON_TOP[kind], { ...CAP, radius: CAP.radius * 1.1 }]) {
    const { distance, edge } = room(thing, kind);
    expect(distance + thing.radius).toBeLessThan(edge);
  }
});

test("the mound of the brood chambers is long: the pupa case fits on it, and the round mound is shorter", () => {
  const closed = {
    x: PUPA.x + Math.cos(PUPA.turn) * PUPA.length,
    y: PUPA.y + Math.sin(PUPA.turn) * PUPA.length,
  };
  const brood = room(closed, "brood");
  expect(brood.distance + PUPA.radius * 0.5).toBeLessThan(brood.edge);
  const edges = (kind: "tunnels" | "brood") =>
    Array.from({ length: 360 }, (_, step) => edgeOf((step / 180) * Math.PI, kind));
  const spread = (kind: "tunnels" | "brood") => Math.max(...edges(kind)) - Math.min(...edges(kind));
  expect(spread("brood")).toBeGreaterThan(1.5 * spread("tunnels"));
});

test("the slopes of the brood chambers are lumpy, but not at the foot and the top; the tunnels have none", () => {
  const lumps = Array.from({ length: 36 }, (_, step) => Math.abs(lumpOf(step / 6, 0.5, "brood")));
  expect(Math.max(...lumps)).toBeGreaterThan(0.03);
  for (const height of [0, 1]) expect(Math.abs(lumpOf(1.2, height, "brood"))).toBeLessThan(1e-9);
  expect(lumpOf(1.2, 0.5, "tunnels")).toBe(0);
});

test("the stump is wider at its foot where its roots begin, and it has no lumps at its top", () => {
  const steps = Array.from({ length: 72 }, (_, step) => (step / 36) * Math.PI);
  const foot = steps.map((angle) => lumpOf(angle, 0, "stump"));
  expect(Math.max(...foot)).toBeGreaterThan(0.1);
  expect(Math.min(...foot)).toBeGreaterThanOrEqual(0);
  for (const angle of steps) {
    expect(lumpOf(angle, 1, "stump")).toBeCloseTo(0, 6);
    expect(lumpOf(angle, 0.5, "stump")).toBeLessThan(lumpOf(angle, 0, "stump") + 0.02);
  }
});

test("the basket is a square with round corners, and its sides have no lumps", () => {
  const edges = Array.from({ length: 360 }, (_, step) => edgeOf((step / 180) * Math.PI, "basket"));
  const [least, most] = [Math.min(...edges), Math.max(...edges)];
  expect(least).toBeGreaterThan(0.95);
  // A circle has 1, a square with sharp corners has 1.41.
  expect(most / least).toBeGreaterThan(1.1);
  expect(most / least).toBeLessThan(1.25);
  // Its picture reaches over its corners.
  expect(MOUND.radius * most).toBeLessThan(TOP_REACH);
  expect(lumpOf(1.2, 0.5, "basket")).toBe(0);
});

test("the raft is a turned rectangle, and its picture has room for the ends of its sticks", () => {
  const edges = Array.from({ length: 360 }, (_, step) => edgeOf((step / 180) * Math.PI, "raft"));
  expect(Math.max(...edges) / Math.min(...edges)).toBeGreaterThan(1.3);
  // The sticks are 197 long at most from the middle.
  expect(197 + 8).toBeLessThan(TOP_REACH);
  expect(lumpOf(1.2, 0.5, "raft")).toBe(0);
});

test("the barrel is nearly round, with a small flat side for each stave", () => {
  const edges = Array.from({ length: 720 }, (_, step) => edgeOf((step / 360) * Math.PI, "barrel"));
  expect(Math.min(...edges)).toBeGreaterThan(0.97);
  expect(Math.max(...edges)).toBeLessThan(1.02);
  expect(lumpOf(1.2, 0.5, "barrel")).toBe(0);
});

test("the clay pot is round, only a little uneven, as a pot made by hand", () => {
  const edges = Array.from({ length: 720 }, (_, step) => edgeOf((step / 360) * Math.PI, "pot"));
  expect(Math.min(...edges)).toBeGreaterThan(0.985);
  expect(Math.max(...edges)).toBeLessThan(1.015);
  expect(Math.max(...edges) - Math.min(...edges)).toBeGreaterThan(0.005);
  expect(lumpOf(1.2, 0.5, "pot")).toBe(0);
});

test("the things on the pot lie on its soil, inside its rim; only the drop of water lies on the rim", () => {
  const [drop, ...things] = [...THINGS_ON_TOP.pot].sort(
    (one, other) => room(other, "pot").distance - room(one, "pot").distance,
  );
  expect(drop?.radius).toBeLessThan(12);
  for (const thing of things) {
    const { distance } = room(thing, "pot");
    // The sign stands in a heap of soil at the edge of the soil: its board is a 3D model over the rim.
    const reach = thing.radius === 36 ? thing.radius * 0.6 : thing.radius;
    expect(distance + reach).toBeLessThan(MOUND.radius * POT_RIM.inner);
  }
});

test("the colors of the clay pot are dull: nothing looks like an enemy shot or like pollen", () => {
  for (const tone of [POT_CLAY, POT_SOIL, POT_MOSS, PACKET_PAPER, PACKET_TOMATO]) {
    expect(looksPink(tone)).toBe(false);
    expect(looksGolden(tone)).toBe(false);
    expect(tone.saturation).toBeLessThanOrEqual(50);
  }
});

test("the giant sunflower is round with small bumps of seeds, and its colors are dull", () => {
  const edges = Array.from({ length: 720 }, (_, step) => edgeOf((step / 360) * Math.PI, "flower"));
  expect(Math.min(...edges)).toBeGreaterThan(0.98);
  expect(Math.max(...edges)).toBeLessThan(1.02);
  expect(lumpOf(1.2, 0.5, "flower")).toBe(0);
  // Its petals reach far over the picture of its disc.
  expect(PETALS_REACH).toBeGreaterThan(TOP_REACH * 1.4);
  const tones = [FLOWER_CELL, FLOWER_GREEN, FLOWER_HONEY, FLOWER_LINEN, FLOWER_PETAL, FLOWER_SEED];
  for (const tone of tones) {
    expect(looksPink(tone)).toBe(false);
    expect(looksGolden(tone)).toBe(false);
  }
});

test("the geode has a broken edge and lumpy sides, but no lumps at its foot and at its top", () => {
  const steps = Array.from({ length: 360 }, (_, step) => (step / 180) * Math.PI);
  const edges = steps.map((angle) => edgeOf(angle, "geode"));
  expect(Math.min(...edges)).toBeGreaterThan(0.94);
  expect(MOUND.radius * Math.max(...edges)).toBeLessThan(TOP_REACH);
  expect(Math.max(...edges) - Math.min(...edges)).toBeGreaterThan(0.04);
  const lumps = steps.map((angle) => Math.abs(lumpOf(angle, 0.5, "geode")));
  expect(Math.max(...lumps)).toBeGreaterThan(0.03);
  for (const height of [0, 1]) expect(Math.abs(lumpOf(1.2, height, "geode"))).toBeLessThan(1e-9);
});

test("the pumpkin has deep ribs at its belly, and they fit to the picture of its sides", () => {
  // The picture shows a third of the way around.
  expect(PUMPKIN_RIBS % 3).toBe(0);
  const groove = (2 * Math.PI) / PUMPKIN_RIBS;
  expect(ribAt(groove)).toBeLessThan(0.001);
  expect(ribAt(groove / 2)).toBeCloseTo(1, 6);
  const depth = (height: number) =>
    lumpOf(groove / 2, height, "pumpkin") - lumpOf(groove, height, "pumpkin");
  expect(depth(0.5)).toBeGreaterThan(0.07);
  for (const height of [0, 1]) expect(depth(height)).toBeLessThan(1e-6);
  // Rounding can put a point a little over the top.
  expect(lumpOf(1, 1.0000001, "pumpkin")).toBeCloseTo(0, 6);
  const edges = Array.from({ length: 720 }, (_, step) => edgeOf((step / 360) * Math.PI, "pumpkin"));
  expect(MOUND.radius * Math.max(...edges)).toBeLessThan(TOP_REACH);
});

test.each([
  ["geode", GEODE_PARTS.floor],
  ["pumpkin", PUMPKIN_PARTS.floor],
] as const)("the bench and the tools on the %s stand on its floor", (kind, floor) => {
  // The sign leans over the edge, and small things (fungi, a leaf) can lie at the edge.
  const tools = THINGS_ON_TOP[kind].filter(({ radius }) => radius >= 25 && radius !== 36);
  expect(tools.length).toBeGreaterThanOrEqual(4);
  for (const tool of tools) {
    expect(room(tool, kind).distance + tool.radius * 0.7).toBeLessThan(MOUND.radius * floor);
  }
});

test("the colors of the geode and of the pumpkin are dull: nothing looks like a shot or like pollen", () => {
  const tones = [
    ...[GEODE_AGATE, GEODE_GRAY, GEODE_LIGHT, GEODE_SHELL, GEODE_SMOKE, GEODE_VIOLET],
    ...[PUMPKIN_BOARD, PUMPKIN_FLESH, PUMPKIN_SEED, PUMPKIN_SKIN, PUMPKIN_STEM, PUMPKIN_STRAW],
    ...PUMPKIN_LEAVES,
  ];
  for (const tone of tones) {
    expect(looksPink(tone)).toBe(false);
    expect(looksGolden(tone)).toBe(false);
  }
});

test("the light of the fungi is weaker than the hanging lamp of the cellar and falls behind the bench", () => {
  expect(WARMTHS.geode.strength).toBeLessThan(WARMTHS.barrel.strength);
  expect(GLOWS.geode.y).toBeGreaterThan(0);
  expect(WARMTHS.pumpkin.color).not.toBe(WARMTHS.geode.color);
});

test("the sun on the pot comes from the top left, high over the figures", () => {
  expect(WARMTHS.pot.x).toBeLessThan(0);
  expect(WARMTHS.pot.y).toBeGreaterThan(0);
  expect(WARMTHS.pot.height).toBeGreaterThan(WARMTHS.barrel.height);
  expect(GLOWS.pot.x).toBeLessThan(0);
  expect(GLOWS.pot.y).toBeGreaterThan(0);
});
