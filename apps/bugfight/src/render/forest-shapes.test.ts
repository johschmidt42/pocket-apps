import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  BARK,
  BERRY,
  BILBERRY_LEAF,
  BOLETE,
  CONE,
  coneScales,
  domeLight,
  FOREST_FERN,
  FOREST_GRASS,
  FOREST_MOSS,
  FOREST_TILE,
  forestTrails,
  fromLog,
  leavesFree,
  LOG,
  MOUND,
  MOUND_HOLES,
  moundTrails,
  NEEDLE_TONES,
  SEEDLING,
  SORREL,
  SOIL,
  SUN,
  sunAt,
  sunFlecks,
  WOOD,
} from "./forest-shapes.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);
const tile = FOREST_TILE;

describe("the colors of the forest floor", () => {
  it("has no pink and no gold, also in the sun", () => {
    for (const tone of [
      ...NEEDLE_TONES,
      ...FOREST_MOSS,
      SOIL,
      BARK,
      WOOD,
      CONE,
      BILBERRY_LEAF,
      BERRY,
      BOLETE,
      SUN,
      FOREST_FERN,
      FOREST_GRASS,
      SORREL,
      SEEDLING,
    ]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
    }
  });

  it("keeps the needles darker than the figures, from dark to light", () => {
    // The flying ant is #b04a2b: about 14, 61 %, 43 %.
    for (const tone of NEEDLE_TONES) expect(tone.lightness).toBeLessThan(43);
    NEEDLE_TONES.slice(1).forEach((tone, index) => {
      expect(tone.lightness).toBeGreaterThan(NEEDLE_TONES[index]!.lightness);
    });
  });
});

describe("the flecks of sun", () => {
  const flecks = sunFlecks(cosmeticRandom(8123), tile);

  it("are groups of flecks of different sizes, with shade between the groups", () => {
    expect(flecks.length).toBeGreaterThanOrEqual(16);
    const sizes = flecks.map((fleck) => fleck.radius);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThan(40);
    for (const fleck of flecks) expect(sunAt(fleck.center, flecks, tile)).toBeCloseTo(1, 6);
    // Somewhere in the tile, the floor is in deep shade.
    let shade = 0;
    for (let y = 0; y < tile; y += 40) {
      if (sunAt({ x: 800, y }, flecks, tile) === 0) shade += 1;
    }
    expect(shade).toBeGreaterThan(20);
  });

  it("is soft at its edge and fits at the seam", () => {
    const one = { center: { x: 400, y: 20 }, radius: 100 };
    expect(sunAt({ x: 450, y: 20 }, [one], tile)).toBeGreaterThan(0);
    expect(sunAt({ x: 450, y: 20 }, [one], tile)).toBeLessThan(1);
    expect(sunAt({ x: 400, y: tile - 30 }, [one], tile)).toBeGreaterThan(0);
  });
});

describe("the trunk and the mound", () => {
  it("lay the fallen trunk inside the tile, with two ends", () => {
    for (const end of [LOG.from, LOG.to]) {
      expect(end.y - LOG.radius).toBeGreaterThan(0);
      expect(end.y + LOG.radius).toBeLessThan(tile);
    }
    expect(fromLog(LOG.from)).toBeCloseTo(0, 6);
    expect(fromLog({ x: (LOG.from.x + LOG.to.x) / 2, y: (LOG.from.y + LOG.to.y) / 2 })).toBeCloseTo(
      0,
      6,
    );
    // Past an end, the distance is to that end.
    expect(fromLog({ x: LOG.to.x, y: LOG.to.y + 100 })).toBeCloseTo(100, 6);
  });

  it("keep things off the trunk and the mound", () => {
    expect(leavesFree(LOG.from, 10, tile)).toBe(false);
    expect(leavesFree(MOUND.center, 10, tile)).toBe(false);
    expect(leavesFree({ x: 800, y: 3000 }, 10, tile)).toBe(true);
  });
});

describe("the trails of the wood ants", () => {
  const trails = forestTrails(cosmeticRandom(8221));

  it("come out of holes at the foot of the mound, and the ants carry their loads back to it", () => {
    expect(trails).toHaveLength(3);
    for (const trail of trails) {
      const start = trail.loop[0]!;
      expect(far(start, MOUND.center)).toBeGreaterThan(MOUND.radius * 0.8);
      expect(far(start, MOUND.center)).toBeLessThan(MOUND.radius * 1.1);
      expect(trail.walker).toBe("ant");
      expect(trail.gait).toBeNull();
      expect(trail.carried).toBe("back");
    }
  });

  it("go to the trees out of the field and to the trunk", () => {
    const ends = trails.map((trail) => trail.loop[Math.round(trail.drop * trail.loop.length)]!);
    expect(ends.filter((end) => end.x > 1600).length).toBe(2);
    expect(ends.some((end) => fromLog(end) < LOG.radius + 80)).toBe(true);
  });
});

describe("a pine cone", () => {
  it("has rows of scales from its base to its tip, the largest in its middle", () => {
    const scales = coneScales(44, 22, 8);
    expect(scales.length).toBeGreaterThan(16);
    for (const { center } of scales) {
      expect(Math.abs(center.x)).toBeLessThanOrEqual(22);
      expect(Math.abs(center.y)).toBeLessThanOrEqual(11);
    }
    const middle = Math.max(
      ...scales.filter((one) => Math.abs(one.center.x) < 8).map((one) => one.size),
    );
    const tip = Math.max(...scales.filter((one) => one.center.x > 16).map((one) => one.size));
    expect(middle).toBeGreaterThan(tip);
  });
});

describe("the mound of the wood ants", () => {
  it("is lit as a dome: light at the top left, dark at the bottom right, nothing out of its outline", () => {
    expect(domeLight(-0.5, -0.55)).toBeGreaterThan(domeLight(0, 0));
    expect(domeLight(0, 0)).toBeGreaterThan(domeLight(0.6, 0.6));
    expect(domeLight(0.7, 0.7)).toBeLessThan(0.2);
    expect(domeLight(1, 1)).toBe(0);
  });

  it("has its entrances on the mound, and ants that walk from one entrance into another", () => {
    for (const hole of MOUND_HOLES) expect(Math.hypot(hole.x, hole.y)).toBeLessThan(0.8);
    const trails = moundTrails(cosmeticRandom(4));
    expect(trails.length).toBe(MOUND_HOLES.length);
    for (const trail of trails) {
      expect(trail.holes).toHaveLength(2);
      for (const point of trail.loop) {
        expect(far(point, MOUND.center)).toBeLessThan(MOUND.radius);
      }
    }
  });
});
