import { describe, expect, it } from "vitest";
import {
  BROOD_TONES,
  grain,
  heap,
  larva,
  LOAM_TONES,
  nestPlan,
  root,
  SAND_TONES,
  SEED_TONES,
  wallFoot,
} from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point, type Tone } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

/** The flying ant is #b04a2b: about 14, 61 %, 43 %. The fire ant and the leafcutter ant are lighter. */
const ANT: Tone = { hue: 14, saturation: 61, lightness: 43 };

describe("the colors of the ant nest", () => {
  it("gives the floor a dark gray brown loam: much darker and duller than the brown ants", () => {
    expect(LOAM_TONES.length).toBeGreaterThanOrEqual(4);
    for (const tone of LOAM_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      // The painter makes the floor up to 4 % lighter in its lightest strokes.
      expect(tone.lightness + 4).toBeLessThan(ANT.lightness - 14);
      expect(tone.saturation).toBeLessThanOrEqual(14);
    }
  });

  it("gives the sand at the walls more light than the floor, but less than the ants and much less color", () => {
    const floor = Math.max(...LOAM_TONES.map((tone) => tone.lightness));
    for (const tone of SAND_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.lightness).toBeGreaterThan(floor);
      // The lit lumps of the right wall are up to 5 % lighter.
      expect(tone.lightness + 5).toBeLessThan(ANT.lightness - 5);
      expect(tone.saturation).toBeLessThan(ANT.saturation - 35);
    }
  });

  it("gives the brood a dull cream: much darker and duller than the seeds that Seven shoots", () => {
    // The seed of Seven is #f3d39a: about 38, 79 %, 78 %.
    const seed = { hue: 38, saturation: 79, lightness: 78 };
    for (const tone of BROOD_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      // The top of a pile is up to 3 % lighter, and the light on an egg 2 % more.
      expect(tone.lightness + 5).toBeLessThan(seed.lightness - 12);
      expect(tone.saturation).toBeLessThan(seed.saturation - 50);
    }
  });

  it("gives the seeds in the stores dull browns and beiges, never gold", () => {
    for (const tone of SEED_TONES) {
      expect(looksPink(tone)).toBe(false);
      // The painter makes a grain up to 7 % lighter: it must still not look like pollen.
      expect(looksGolden({ ...tone, lightness: tone.lightness + 7 })).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(35);
      expect(tone.lightness).toBeLessThan(ANT.lightness);
    }
  });
});

describe("the plan of the nest", () => {
  const width = 1600;
  const tile = 1600;
  const plan = nestPlan(cosmeticRandom(4417), width, tile, 4);
  /** The distance from one place to another along the flight: the tile repeats. */
  const alongFlight = (one: number, other: number) => {
    const down = Math.abs(one - other) % tile;
    return Math.min(down, tile - down);
  };

  it("puts four side chambers at each side, and keeps the middle free for the fight", () => {
    expect(plan.chambers).toHaveLength(8);
    for (const chamber of plan.chambers) {
      const fromEdge = Math.min(chamber.center.x, width - chamber.center.x);
      // The chamber reaches no farther than a quarter of the width into the field.
      expect(fromEdge + chamber.radiusX).toBeLessThanOrEqual(width / 4);
      expect(chamber.center.y).toBeGreaterThanOrEqual(0);
      expect(chamber.center.y).toBeLessThan(tile);
    }
    // All kinds of things are in the chambers.
    expect(new Set(plan.chambers.map((chamber) => chamber.kind))).toEqual(
      new Set(["eggs", "larvae", "pupae", "seeds"]),
    );
  });

  it("puts a tunnel between each two chambers of a side, and no tunnel touches a chamber, also at the seam", () => {
    expect(plan.tunnels).toHaveLength(8);
    for (const tunnel of plan.tunnels) {
      expect(tunnel.y).toBeGreaterThanOrEqual(0);
      expect(tunnel.y).toBeLessThan(tile);
      for (const chamber of plan.chambers) {
        if (chamber.center.x > width / 2 !== tunnel.right) continue;
        expect(alongFlight(tunnel.y, chamber.center.y)).toBeGreaterThan(
          chamber.radiusY + tunnel.width / 2,
        );
      }
    }
  });

  it("never lets two chambers of a side touch", () => {
    for (const one of plan.chambers) {
      for (const other of plan.chambers) {
        if (one === other || one.center.x > width / 2 !== other.center.x > width / 2) continue;
        expect(alongFlight(one.center.y, other.center.y)).toBeGreaterThan(
          one.radiusY + other.radiusY,
        );
      }
    }
  });

  it("gives the same plan for the same random numbers: the floor and the things on it fit together", () => {
    expect(nestPlan(cosmeticRandom(4417), width, tile, 4)).toEqual(plan);
  });
});

describe("the foot of a wall", () => {
  it("waves at the side of the field and closes after one tile: the wall has no seam", () => {
    for (const phase of [0.7, 2.9]) {
      expect(wallFoot(0, 1600, phase)).toBeCloseTo(wallFoot(1600, 1600, phase), 9);
      const values = Array.from({ length: 160 }, (_, index) => wallFoot(index * 10, 1600, phase));
      expect(Math.min(...values)).toBeGreaterThanOrEqual(180);
      expect(Math.max(...values)).toBeLessThanOrEqual(240);
      expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(30);
    }
  });
});

describe("the shapes of the brood and the stores", () => {
  it("curls a larva into a C: its rings lie on an arc, thickest in the middle, with an opening", () => {
    const center = { x: 100, y: 200 };
    const rings = larva(center, 0.4, 8, 9);
    expect(rings).toHaveLength(9);
    for (const ring of rings) expect(far(center, ring.center)).toBeCloseTo(8, 9);
    const radii = rings.map((ring) => ring.radius);
    const middle = radii[4]!;
    expect(middle).toBe(Math.max(...radii));
    // The head end is the thinnest.
    expect(radii.at(-1)!).toBe(Math.min(...radii));
    // The two ends do not meet: the C is open.
    expect(far(rings[0]!.center, rings.at(-1)!.center)).toBeGreaterThan(
      rings[0]!.radius + rings.at(-1)!.radius,
    );
  });

  it("gives a grain two pointed ends along its direction", () => {
    const center = { x: 50, y: 60 };
    const outline = grain(center, Math.PI / 2, 12, 6, 14);
    expect(outline).toHaveLength(14);
    for (const point of outline) expect(far(center, point)).toBeLessThanOrEqual(6 + 1e-9);
    // Its length goes down (the direction is a quarter turn): the first point is the tip at the bottom.
    expect(outline[0]!.x).toBeCloseTo(50, 9);
    expect(outline[0]!.y).toBeCloseTo(66, 9);
    const across = Math.max(...outline.map((point) => Math.abs(point.x - center.x)));
    expect(across).toBeGreaterThan(2.8);
    expect(across).toBeLessThanOrEqual(3);
  });

  it("puts the things of a heap inside its oval, more of them near the middle, from the top down", () => {
    const middle = { x: 300, y: 400 };
    const places = heap(cosmeticRandom(3), middle, 50, 0.6, 200);
    expect(places).toHaveLength(200);
    for (const place of places) {
      const dx = (place.x - middle.x) / 50;
      const dy = (place.y - middle.y) / 30;
      expect(dx * dx + dy * dy).toBeLessThanOrEqual(1 + 1e-9);
    }
    places.slice(1).forEach((place, index) => {
      expect(place.y).toBeGreaterThanOrEqual(places[index]!.y);
    });
    // More than 30 % of the things are in the inner half of the heap: a quarter of its area.
    const inner = places.filter(
      (place) => Math.hypot((place.x - middle.x) / 50, (place.y - middle.y) / 30) < 0.5,
    );
    expect(inner.length).toBeGreaterThan(60);
  });

  it("lets a root grow from the wall, thick at the wall and thin at its tip", () => {
    const start = { x: -10, y: 500 };
    const one = root(cosmeticRandom(5), start, 0, 200, 12, 8);
    expect(one.points).toHaveLength(9);
    expect(one.widths).toHaveLength(9);
    expect(one.points[0]).toEqual(start);
    one.points.slice(1).forEach((point, index) => {
      expect(far(one.points[index]!, point)).toBeCloseTo(25, 9);
    });
    one.widths.slice(1).forEach((width, index) => {
      expect(width).toBeLessThan(one.widths[index]!);
    });
    expect(one.widths[0]).toBe(12);
    expect(one.widths.at(-1)).toBeCloseTo(12 * 0.15, 9);
    // It grows into the field, to the right.
    expect(one.points.at(-1)!.x).toBeGreaterThan(start.x + 100);
  });
});
