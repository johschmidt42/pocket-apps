import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  DUNG_TONE,
  dungPlace,
  dungSeats,
  dungSpot,
  GLINT_TONE,
  glints,
  HEDGEHOG_DROPPING,
  hedgehogOutline,
  PELLET_RADIUS,
  PELLET_TONE,
  pelletHeap,
  turned,
  type Dung,
} from "./dung-shapes.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";
import { BOLETE } from "./forest-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

const HEDGEHOG: Dung = { kind: "hedgehog", center: { x: 300, y: 500 }, angle: 0.7 };
const PELLETS: Dung = { kind: "pellets", center: { x: 1300, y: 900 }, angle: 0 };

describe("a pile of dung", () => {
  it("is dull and dark: darker than the figures, no gold, no pink", () => {
    for (const tone of [DUNG_TONE, PELLET_TONE, GLINT_TONE]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(30);
      expect(tone.lightness).toBeLessThanOrEqual(35);
    }
  });

  it("has pellets much darker than the caps of the boletes, so that a heap does not look like mushrooms", () => {
    expect(BOLETE.lightness - PELLET_TONE.lightness).toBeGreaterThanOrEqual(12);
  });

  it("has the size of real dung next to an ant of 16 units (about 5 mm)", () => {
    // A hedgehog dropping is about 3 cm long, a pellet about 8 to 12 mm wide.
    expect(HEDGEHOG_DROPPING.length).toBeLessThanOrEqual(110);
    expect(2 * PELLET_RADIUS.least).toBeGreaterThanOrEqual(25);
    expect(2 * PELLET_RADIUS.most).toBeLessThanOrEqual(40);
    expect(dungSpot(HEDGEHOG).radius).toBeGreaterThan(HEDGEHOG_DROPPING.length / 2);
    expect(dungSpot(PELLETS).radius).toBeLessThan(80);
  });

  it("lies at a side of the field, never in the middle, at a free place", () => {
    const random = cosmeticRandom(3);
    for (let index = 0; index < 50; index++) {
      const place = dungPlace(random, 1600, (at) => at.y > 800)!;
      const fromEdge = Math.min(place.x, FIELD.width - place.x);
      expect(fromEdge).toBeGreaterThanOrEqual(200);
      expect(fromEdge).toBeLessThanOrEqual(360);
      expect(place.y).toBeGreaterThan(800);
    }
    expect(dungPlace(random, 1600, () => false)).toBeNull();
  });

  it("is a small heap of round pellets that touch at most a little", () => {
    const pellets = pelletHeap(cosmeticRandom(4), 6);
    expect(pellets).toHaveLength(6);
    pellets.forEach((one, index) => {
      expect(far(one.center, { x: 0, y: 0 }) + one.radius).toBeLessThanOrEqual(
        dungSpot(PELLETS).radius,
      );
      for (const other of pellets.slice(index + 1)) {
        expect(far(one.center, other.center)).toBeGreaterThanOrEqual(
          (one.radius + other.radius) * 0.85,
        );
      }
    });
  });

  it("is a short, bent piece for a hedgehog, with glints on it", () => {
    const outline = hedgehogOutline(15);
    const xs = outline.map((point) => point.x);
    // Its length, with its round back end and its thin front end.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(HEDGEHOG_DROPPING.length);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(HEDGEHOG_DROPPING.length + 30);
    const ys = outline.map((point) => point.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(2 * HEDGEHOG_DROPPING.radius + 16);
    for (const glint of glints(cosmeticRandom(5), 6)) {
      expect(Math.abs(glint.x)).toBeLessThan(HEDGEHOG_DROPPING.length / 2);
      expect(Math.abs(glint.y)).toBeLessThan(HEDGEHOG_DROPPING.radius);
    }
  });

  it("has seats for the flies on it: along the dropping, or on the heap", () => {
    for (const seat of dungSeats(cosmeticRandom(6), HEDGEHOG, 20)) {
      // Back in the units of the pile: along x, near the middle line.
      const local = turned({ x: seat.x - 300, y: seat.y - 500 }, -HEDGEHOG.angle);
      expect(Math.abs(local.x)).toBeLessThanOrEqual(HEDGEHOG_DROPPING.length * 0.35);
      expect(Math.abs(local.y)).toBeLessThanOrEqual(HEDGEHOG_DROPPING.radius * 0.3 + 1e-9);
    }
    for (const seat of dungSeats(cosmeticRandom(7), PELLETS, 20)) {
      expect(far(seat, PELLETS.center)).toBeLessThanOrEqual(26);
    }
  });
});
