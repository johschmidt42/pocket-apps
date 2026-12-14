import { expect, test } from "vitest";
import {
  CAP,
  edgeOf,
  lumpOf,
  MOUND,
  PUPA,
  THINGS_ON_TOP,
  TOP_REACH,
  type MoundKind,
} from "./mound-painter.ts";

/** How far the edge of the top is from its middle in the direction of a place (y up, from the sister). */
function room(place: { x: number; y: number }, kind: MoundKind) {
  const x = place.x - MOUND.top.x;
  const y = place.y - MOUND.top.y;
  return { distance: Math.hypot(x, y), edge: MOUND.radius * edgeOf(Math.atan2(y, x), kind) };
}

test.each(["tunnels", "brood", "stump", "basket", "raft", "barrel"] as const)(
  "each thing on the top of the mound (%s) lies inside its edge",
  (kind) => {
    for (const thing of [...THINGS_ON_TOP[kind], { ...CAP, radius: CAP.radius * 1.1 }]) {
      const { distance, edge } = room(thing, kind);
      expect(distance + thing.radius).toBeLessThan(edge);
    }
  },
);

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
