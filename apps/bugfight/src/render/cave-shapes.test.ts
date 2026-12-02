import { describe, expect, it } from "vitest";
import {
  CAVE_TILE,
  caveSpiders,
  caveWebs,
  DAYLIGHT,
  FERN,
  LEAF_TONES,
  lightAt,
  MOSS_TONES,
  MUSHROOM_TONES,
  OPENINGS,
  PREY,
  SHELL,
  SILK,
  SPIDER_SHINE,
  SPIDER_TONE,
  STONE_TONES,
  wallFoot,
  WATER,
  wanderLoop,
  webThreads,
  WING_CASE,
  type Web,
} from "./cave-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";
import { placeWorkers } from "./workers.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);
const tile = CAVE_TILE;

describe("the colors of the cave", () => {
  it("has no pink and no gold", () => {
    for (const tone of [
      ...STONE_TONES,
      ...MOSS_TONES,
      ...LEAF_TONES,
      SILK,
      PREY,
      DAYLIGHT,
      WATER,
      ...MUSHROOM_TONES,
      FERN,
      WING_CASE,
      SHELL,
    ]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
    }
  });

  it("keeps the rock dark and dull: the enemies stand out in the dark parts too", () => {
    for (const tone of [...STONE_TONES, ...MOSS_TONES, WATER]) {
      expect(tone.lightness).toBeLessThanOrEqual(26);
      expect(tone.saturation).toBeLessThanOrEqual(32);
    }
    // The silk and the prey are gray, not cream white like the seeds of Seven.
    for (const tone of [SILK, PREY]) expect(tone.saturation).toBeLessThanOrEqual(10);
  });
});

describe("the daylight on the floor", () => {
  it("is bright in the middle of a pool, soft at its edge, and dark between the pools", () => {
    for (const { center, radius } of OPENINGS) {
      expect(lightAt(center, tile)).toBeCloseTo(1, 6);
      const edge = lightAt({ x: center.x + radius * 0.5, y: center.y - radius * 0.5 }, tile);
      expect(edge).toBeGreaterThan(0);
      expect(edge).toBeLessThan(0.5);
    }
    // Between the first and the second pool, the floor is dark.
    expect(lightAt({ x: 800, y: 800 }, tile)).toBe(0);
  });

  it("is long along the light from the top left, and fits at the seam", () => {
    const first = OPENINGS[0]!;
    const step = first.radius * 0.7;
    const along = lightAt({ x: first.center.x + step, y: first.center.y + step }, tile);
    const across = lightAt({ x: first.center.x + step, y: first.center.y - step }, tile);
    expect(along).toBeGreaterThan(across);
    expect(lightAt({ x: 640, y: -40 }, tile)).toBeCloseTo(
      lightAt({ x: 640, y: tile - 40 }, tile),
      6,
    );
  });

  it("keeps each pool away from the walls and in the tile", () => {
    for (const { center, radius } of OPENINGS) {
      expect(center.x - radius).toBeGreaterThan(250);
      expect(center.x + radius).toBeLessThan(1600 - 250);
    }
  });
});

describe("the walls", () => {
  it("bend in and out, stay at the sides, and fit at the seam", () => {
    for (const right of [false, true]) {
      expect(wallFoot(0, right, tile, 0.6)).toBeCloseTo(wallFoot(tile, right, tile, 0.6), 6);
      let least = Infinity;
      let most = 0;
      for (let y = 0; y < tile; y += 20) {
        const foot = wallFoot(y, right, tile, 0.6);
        least = Math.min(least, foot);
        most = Math.max(most, foot);
      }
      expect(least).toBeGreaterThan(120);
      expect(most).toBeLessThan(340);
      expect(most - least).toBeGreaterThan(100);
    }
    // The two walls do not bend in step.
    expect(wallFoot(500, false, tile, 0.6)).not.toBeCloseTo(wallFoot(500, true, tile, 0.6), 1);
  });
});

describe("the webs", () => {
  const hub = { x: 400, y: 400 };

  it("gives an orb web spokes and closed rings", () => {
    const web: Web = { hub, radius: 100, angle: 0, kind: "orb" };
    const { lines, outline } = webThreads(cosmeticRandom(2), web);
    expect(lines).toHaveLength(12 + 6);
    expect(outline).toHaveLength(12);
    for (const ring of lines.slice(12)) expect(ring.at(-1)).toEqual(ring[0]);
    for (const point of lines.flat()) expect(far(hub, point)).toBeLessThanOrEqual(100 + 1e-9);
  });

  it("spreads a funnel web as a fan from its hub, with open rings", () => {
    const web: Web = { hub, radius: 90, angle: 0, kind: "funnel" };
    const { lines, outline } = webThreads(cosmeticRandom(3), web);
    expect(outline[0]).toEqual(hub);
    for (const point of outline.slice(1)) {
      // A fan of 140 degrees to the right: no thread goes back to the left.
      expect(point.x).toBeGreaterThan(hub.x + 20);
    }
    for (const ring of lines.slice(9)) expect(ring.at(-1)).not.toEqual(ring[0]);
  });

  it("makes a sheet web an untidy tangle in its outline, tied to anchors outside it", () => {
    const web: Web = { hub, radius: 70, angle: 0.4, kind: "sheet" };
    const { lines, outline, anchors } = webThreads(cosmeticRandom(4), web);
    expect(outline).toHaveLength(9);
    expect(anchors).toHaveLength(9);
    anchors.forEach((anchor, index) => {
      expect(far(hub, anchor)).toBeGreaterThan(far(hub, outline[index]!));
    });
    expect(lines.length).toBeGreaterThan(30);
    for (const point of [...outline, ...anchors, ...lines.flat()]) {
      expect(far(hub, point)).toBeLessThanOrEqual(70 + 1e-9);
    }
  });

  it("puts funnel webs at the foot of the walls, opening to the middle, and sheet webs away from the middle", () => {
    const phase = { left: 0.6, right: 2.4 };
    const webs = caveWebs(cosmeticRandom(5), tile, phase);
    const funnels = webs.filter((web) => web.kind === "funnel");
    expect(funnels).toHaveLength(10);
    for (const web of funnels) {
      const right = web.hub.x > 800;
      const foot = wallFoot(web.hub.y, right, tile, right ? phase.right : phase.left);
      expect(Math.abs((right ? 1600 - web.hub.x : web.hub.x) - foot)).toBeLessThan(10);
      // It opens to the middle of the field.
      expect(Math.cos(web.angle) * (right ? -1 : 1)).toBeGreaterThan(0.9);
    }
    for (const web of webs.filter((one) => one.kind === "sheet")) {
      expect(Math.abs(web.hub.x - 800)).toBeGreaterThan(200);
    }
  });
});

describe("the small spiders", () => {
  const phase = { left: 0.6, right: 2.4 };

  it("are dark gray brown, not red and not black, with a dull light", () => {
    for (const tone of [SPIDER_TONE, SPIDER_SHINE]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(20);
    }
    expect(SPIDER_TONE.lightness).toBeGreaterThan(10);
  });

  it("wander on a closed loop around a place", () => {
    const center = { x: 500, y: 500 };
    const loop = wanderLoop(cosmeticRandom(8), center, 100, 7);
    expect(far(loop[0]!, loop.at(-1)!)).toBeLessThan(2);
    for (const point of loop) expect(far(center, point)).toBeLessThan(120);
  });

  it("walk alone, in dashes, each on its own loop, most of them near the walls", () => {
    const trails = caveSpiders(cosmeticRandom(9), tile, phase);
    expect(trails).toHaveLength(14);
    const walkers = placeWorkers(cosmeticRandom(10), trails);
    expect(walkers).toHaveLength(trails.length);
    let nearWalls = 0;
    trails.forEach((trail, index) => {
      expect(walkers[index]!.trail).toBe(index);
      expect(trail.walker).toBe("spider");
      expect(trail.gait).not.toBeNull();
      expect(trail.gait!.pause).toBeGreaterThan(trail.gait!.run);
      expect(trail.holes).toEqual([]);
      const xs = trail.loop.map((point) => point.x);
      expect(Math.min(...xs)).toBeGreaterThan(40);
      expect(Math.max(...xs)).toBeLessThan(1560);
      const middle = xs.reduce((sum, x) => sum + x, 0) / xs.length;
      if (Math.abs(middle - 800) > 300) nearWalls += 1;
    });
    expect(nearWalls).toBeGreaterThan(trails.length / 2);
  });
});
