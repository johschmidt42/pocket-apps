import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  gardenStones,
  gardenTrails,
  GARDEN_TILE,
  leavesFree,
  NEST_HOLES,
  PATH_HALF,
  pathCenter,
  TRAIL_LINES,
} from "./garden-shapes.ts";
import { placeWorkers } from "./workers.ts";

const TILE = GARDEN_TILE;
const far = (from: { x: number; y: number }, to: { x: number; y: number }) =>
  Math.hypot(to.x - from.x, to.y - from.y);

describe("the places of the garden", () => {
  it("gives the path the same value at the top and at the bottom of the tile", () => {
    expect(pathCenter(0, TILE)).toBeCloseTo(pathCenter(TILE, TILE), 6);
  });

  it("keeps the path in the field", () => {
    for (let y = 0; y < TILE; y += 50) {
      const x = pathCenter(y, TILE);
      expect(x).toBeGreaterThan(300);
      expect(x).toBeLessThan(1300);
    }
  });

  it("lays the stepping stones on the path, one after the other", () => {
    const stones = gardenStones(cosmeticRandom(1), TILE);
    expect(stones).toHaveLength(8);
    stones.forEach((stone, index) => {
      expect(Math.abs(stone.center.x - pathCenter(stone.center.y, TILE))).toBeLessThanOrEqual(24);
      expect(stone.center.y).toBeGreaterThan((index * TILE) / 8);
      expect(stone.center.y).toBeLessThan(((index + 1) * TILE) / 8);
    });
  });

  it("puts the entrances of the nest in the lawn at the edge of the path, in the tile", () => {
    for (const { center, radius } of NEST_HOLES) {
      expect(center.y).toBeGreaterThan(0);
      expect(center.y).toBeLessThan(TILE);
      expect(center.x - pathCenter(center.y, TILE)).toBeGreaterThan(PATH_HALF + radius);
    }
  });

  it("lets the ants walk from the nest along the path to the other entrance, and out of the field", () => {
    const [along, out] = TRAIL_LINES;
    expect(far(along![0]!, NEST_HOLES[0]!.center)).toBeLessThan(1);
    expect(far(along!.at(-1)!, NEST_HOLES[1]!.center)).toBeLessThan(1);
    // On the way along the path, the ants walk in the lawn, beside the stones.
    for (const point of along!) {
      expect(point.x - pathCenter(point.y, TILE)).toBeGreaterThan(PATH_HALF + 20);
    }
    expect(far(out![0]!, NEST_HOLES[0]!.center)).toBeLessThan(1);
    expect(out!.at(-1)!.x).toBeGreaterThan(FIELD.width);
    const trails = gardenTrails(cosmeticRandom(2));
    expect(trails.map((trail) => trail.holes.length)).toEqual([2, 1]);
    expect(trails.map((trail) => trail.load)).toEqual([null, "grain"]);
    expect(placeWorkers(cosmeticRandom(3), trails).length).toBeGreaterThan(20);
  });

  it("lets a plant grow only where it leaves the path, the stones, the nest and the trails free", () => {
    const stones = gardenStones(cosmeticRandom(1), TILE);
    const stone = stones[0]!;
    const onPath = { x: pathCenter(400, TILE), y: 400 };
    expect(leavesFree(onPath, 20, [], TILE)).toBe(false);
    expect(leavesFree(stone.center, 20, stones, TILE)).toBe(false);
    expect(leavesFree(NEST_HOLES[0]!.center, 20, [], TILE)).toBe(false);
    expect(leavesFree(TRAIL_LINES[1]![30]!, 20, [], TILE)).toBe(false);
    // The left edge of the field at the top: far from the path, which swings to the right there.
    const lawn = { x: 60, y: 100 };
    expect(pathCenter(lawn.y, TILE)).toBeGreaterThan(600);
    expect(leavesFree(lawn, 20, stones, TILE)).toBe(true);
  });
});
