import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point, type Tone } from "./paint-shapes.ts";
import {
  bandStarts,
  BUFFALO,
  CUP_TONES,
  LID_TONES,
  STRIPES,
  BLANKET_THINGS,
  blanketOutline,
  BLANKETS,
  blanketSpan,
  crumbsAround,
  FOOD_TONES,
  foldLight,
  GINGHAM,
  grapeBunch,
  isFood,
  LAWN_THINGS,
  LAWN_TONES,
  NEST_HOLES,
  onBlanket,
  PICNIC_TILE,
  picnicTrails,
  placeThings,
  TARTAN,
  THING_REACH,
  toBlanket,
  toTile,
} from "./picnic-shapes.ts";
import { wrap } from "./workers.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);
const tile = PICNIC_TILE;
/** The distance between two places in the tile, also over its seam. */
const apart = (one: Point, two: Point) =>
  Math.hypot(two.x - one.x, wrap(two.y - one.y + tile / 2, tile) - tile / 2);

describe("the colors of the picnic", () => {
  const plaidTones = (plaid: typeof GINGHAM): Tone[] => [
    plaid.base,
    plaid.hem,
    ...plaid.bands.map((band) => band.tone),
  ];

  it("has no pink and no gold", () => {
    for (const tone of [
      ...[GINGHAM, TARTAN, STRIPES, BUFFALO].flatMap(plaidTones),
      ...CUP_TONES,
      ...LID_TONES,
      ...LAWN_TONES,
      ...Object.values(FOOD_TONES),
    ]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
    }
  });

  it("keeps the blankets dull and darker than the red figures, and not red", () => {
    // The flying ant is #b04a2b: about 14, 61 %, 43 %. Seven is red too.
    const ant = { hue: 14, saturation: 61, lightness: 43 };
    for (const plaid of [GINGHAM, TARTAN, STRIPES, BUFFALO]) {
      expect(plaid.base.lightness).toBeLessThanOrEqual(ant.lightness);
      expect(plaid.base.saturation).toBeLessThan(20);
      expect(plaid.hem.lightness).toBeLessThan(plaid.base.lightness - 10);
      for (const band of plaid.bands) {
        // A light thin line may be lighter, but it shows only a little.
        expect(band.tone.lightness <= plaid.base.lightness || band.alpha <= 0.4).toBe(true);
        expect(band.tone.saturation).toBeLessThan(40);
      }
      expect(BLANKETS.some((blanket) => blanket.plaid === plaid)).toBe(true);
    }
  });
});

describe("the blankets", () => {
  it("turns a place onto a blanket and back", () => {
    for (const blanket of BLANKETS) {
      const local = { x: 120, y: -340 };
      const back = toBlanket(blanket, toTile(blanket, local));
      expect(back.x).toBeCloseTo(local.x, 6);
      expect(back.y).toBeCloseTo(local.y, 6);
      expect(onBlanket(blanket, blanket.center)).toBe(true);
      expect(onBlanket(blanket, toTile(blanket, { x: blanket.across / 2 + 10, y: 0 }))).toBe(false);
      expect(onBlanket(blanket, toTile(blanket, { x: blanket.across / 2 + 10, y: 0 }), 20)).toBe(
        true,
      );
    }
  });

  it("has ends: each blanket stays inside the tile, and lawn lies between the blankets and at the seam", () => {
    const spans = BLANKETS.map(blanketSpan).toSorted((one, two) => one.top - two.top);
    expect(spans).toHaveLength(4);
    // No blanket crosses the seam of the tile.
    for (const span of spans) {
      expect(span.top).toBeGreaterThan(0);
      expect(span.bottom).toBeLessThan(tile);
    }
    for (const [index, span] of spans.entries()) {
      const next = spans[index + 1]?.top ?? spans[0]!.top + tile;
      // Each strip of lawn is longer than a quarter of the height of the field.
      expect(next - span.bottom).toBeGreaterThan(250);
    }
  });

  it("has an outline with small waves around its four edges, and its corners in their places", () => {
    for (const blanket of BLANKETS) {
      const outline = blanketOutline(blanket);
      expect(outline[0]).toEqual({ x: -blanket.across / 2, y: -blanket.along / 2 });
      for (const point of outline) {
        const outX = Math.abs(point.x) - blanket.across / 2;
        const outY = Math.abs(point.y) - blanket.along / 2;
        // Each point is on an edge, at most a small wave away from it.
        expect(Math.min(Math.abs(outX), Math.abs(outY))).toBeLessThan(9);
        expect(Math.max(outX, outY)).toBeLessThan(9);
      }
      outline.forEach((point, index) => {
        const next = outline[(index + 1) % outline.length]!;
        expect(far(point, next)).toBeLessThan(20);
      });
    }
  });

  it("repeats the stripes of the pattern after its period, over the whole range", () => {
    const band = TARTAN.bands[1]!;
    const starts = bandStarts(TARTAN, band, -500, 500);
    expect(starts[0]!).toBeLessThanOrEqual(-500 + TARTAN.period);
    expect(starts[0]! + band.width).toBeGreaterThan(-500);
    expect(starts.at(-1)!).toBeLessThan(500);
    expect(starts.at(-1)! + TARTAN.period).toBeGreaterThanOrEqual(500);
    starts.slice(1).forEach((start, index) => {
      expect(start - starts[index]!).toBeCloseTo(TARTAN.period, 6);
    });
    expect(Math.abs(wrap(starts[0]! - band.offset, TARTAN.period))).toBeCloseTo(0, 6);
  });

  it("has soft folds from shade to light", () => {
    let darkest = 0;
    let lightest = 0;
    for (let y = -600; y < 600; y += 10) {
      const light = foldLight(y, 1.3);
      expect(Math.abs(light)).toBeLessThanOrEqual(1);
      darkest = Math.min(darkest, light);
      lightest = Math.max(lightest, light);
    }
    expect(darkest).toBeLessThan(-0.5);
    expect(lightest).toBeGreaterThan(0.5);
  });
});

describe("the things of the picnic", () => {
  const things = placeThings(cosmeticRandom(7331), tile);

  it("puts all the things on the blankets and the lawn, and the same random numbers give the same places", () => {
    expect(things).toHaveLength(BLANKET_THINGS.flat().length + LAWN_THINGS.length);
    expect(placeThings(cosmeticRandom(7331), tile)).toEqual(things);
  });

  it("spreads the things over the whole blanket, away from its hem, and no thing touches another", () => {
    let index = 0;
    BLANKETS.forEach((blanket, number) => {
      const own = things.slice(index, index + (BLANKET_THINGS[number]?.length ?? 0));
      index += own.length;
      for (const thing of own) {
        expect(onBlanket(blanket, thing.center, -THING_REACH[thing.kind] - 39)).toBe(true);
      }
      // Some things are in the middle of the blanket, not only at its edges.
      const middle = own.filter((thing) => Math.abs(toBlanket(blanket, thing.center).x) < 200);
      expect(middle.length).toBeGreaterThan(0);
    });
    for (const thing of things.slice(index)) {
      for (const blanket of BLANKETS) {
        for (const shift of [0, tile, -tile]) {
          const center = { x: thing.center.x, y: thing.center.y + shift };
          expect(onBlanket(blanket, center, THING_REACH[thing.kind] + 29)).toBe(false);
        }
      }
    }
    things.forEach((thing, number) => {
      for (const other of things.slice(number + 1)) {
        expect(apart(thing.center, other.center)).toBeGreaterThan(
          THING_REACH[thing.kind] + THING_REACH[other.kind],
        );
      }
    });
  });

  it("leaves out a thing that finds no free place", () => {
    // The random numbers always give the same place: the second thing on a blanket finds no free place.
    expect(placeThings(() => 0.5, tile).length).toBeLessThan(things.length);
  });

  it("knows the food", () => {
    expect(isFood("sandwich")).toBe(true);
    expect(isFood("apple")).toBe(true);
    expect(isFood("cup")).toBe(false);
    expect(isFood("napkin")).toBe(false);
  });
});

describe("the food", () => {
  it("makes a bunch of close grapes, wide at the stem, with the high grapes along its middle at the end", () => {
    const center = { x: 0, y: 0 };
    const grapes = grapeBunch(cosmeticRandom(3), center, 0, 22);
    expect(grapes).toHaveLength(22);
    for (const [index, grape] of grapes.entries()) {
      expect(far(center, grape.center)).toBeLessThan(50);
      for (const other of grapes.slice(index + 1)) {
        expect(far(grape.center, other.center)).toBeGreaterThan(
          (grape.radius + other.radius) * 0.72 - 1e-9,
        );
      }
    }
    // The stem end (angle 0 points to +x: the stem is at -x) is wider than the far end.
    const spread = (near: boolean) => {
      const half = grapes.filter((grape) => grape.center.x < 0 === near);
      return Math.max(...half.map((grape) => Math.abs(grape.center.y)));
    };
    expect(spread(true)).toBeGreaterThan(spread(false));
    // The last grapes (painted last, on top) are nearer to the middle line than the first.
    const side = (list: typeof grapes) =>
      list.reduce((sum, grape) => sum + Math.abs(grape.center.y), 0) / list.length;
    expect(side(grapes.slice(-6))).toBeLessThan(side(grapes.slice(0, 6)));
  });

  it("stops after many tries if the bunch is full", () => {
    expect(grapeBunch(cosmeticRandom(5), { x: 0, y: 0 }, 0, 400).length).toBeLessThan(400);
  });

  it("puts crumbs in a ring around a piece of food", () => {
    const center = { x: 100, y: 100 };
    const crumbs = crumbsAround(cosmeticRandom(7), center, 60, 110, 30);
    expect(crumbs).toHaveLength(30);
    for (const crumb of crumbs) {
      expect(far(center, crumb.center)).toBeGreaterThanOrEqual(60);
      expect(far(center, crumb.center)).toBeLessThanOrEqual(110);
      expect(crumb.radius).toBeLessThanOrEqual(4);
    }
  });
});

describe("the trails of the ants", () => {
  const things = placeThings(cosmeticRandom(7331), tile);
  const trails = picnicTrails(cosmeticRandom(7433), things, tile);

  it("puts the holes of the nests on the lawn", () => {
    for (const hole of NEST_HOLES) {
      for (const blanket of BLANKETS) expect(onBlanket(blanket, hole, 60)).toBe(false);
    }
  });

  it("goes from each hole up to the food on one blanket and down to the food on the other", () => {
    expect(trails).toHaveLength(NEST_HOLES.length * 2);
    const foods = things.filter((thing) => isFood(thing.kind));
    trails.forEach((trail, index) => {
      const hole = NEST_HOLES[Math.floor(index / 2)]!;
      expect(far(trail.loop[0]!, hole)).toBeLessThan(10);
      const end = trail.loop[Math.round(trail.drop * trail.loop.length)]!;
      // The far end is on a piece of food, and it is above the hole for the first trail, below it for the second.
      expect(foods.some((food) => apart(food.center, end) < THING_REACH[food.kind])).toBe(true);
      expect(Math.sign(end.y - hole.y)).toBe(index % 2 === 0 ? -1 : 1);
      expect(trail.carried).toBe("back");
      expect(trail.load).toBe("grain");
    });
  });

  it("makes no trail if there is no food in a direction", () => {
    expect(picnicTrails(cosmeticRandom(1), [], tile)).toEqual([]);
  });
});
