import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";
import {
  evenLoop,
  floorToField,
  laneLoop,
  LOAD_TONES,
  loneSpiders,
  pathLength,
  runsAt,
  placeWorkers,
  smoothPath,
  trailAlong,
  wanderLoop,
  wayAt,
  WORKER_SHINE,
  WORKER_TONE,
  workerAt,
  wrap,
  type Trail,
  type TrailLook,
} from "./workers.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

/** A straight path of 100 field units to the right. */
const STRAIGHT: Point[] = [
  { x: 0, y: 50 },
  { x: 50, y: 50 },
  { x: 100, y: 50 },
];

const LOOK: TrailLook = {
  gap: 6,
  ends: "turn",
  speed: 10,
  opacity: 1,
  spacing: { least: 10, most: 20 },
  carriers: 1,
  load: "grain",
  carried: "out",
  walker: "ant",
  gait: null,
};

describe("the colors of the workers", () => {
  it("makes a worker dark and dull: never like the larger red brown enemy ant (14, 61 %, 43 %)", () => {
    for (const tone of [WORKER_TONE, WORKER_SHINE]) {
      expect(looksPink(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(25);
      expect(tone.lightness).toBeLessThanOrEqual(25);
    }
    expect(WORKER_TONE.lightness).toBeLessThanOrEqual(10);
  });

  it("gives the loads pale, dull colors: no gold of the pollen and no cream white of the seeds of Seven", () => {
    for (const tone of Object.values(LOAD_TONES)) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(25);
      // The seed of Seven is #f3d39a: about 38, 79 %, 78 %.
      expect(tone.lightness).toBeLessThan(60);
    }
  });
});

describe("the lines of a trail", () => {
  it("measures a line, open or closed", () => {
    expect(pathLength(STRAIGHT)).toBeCloseTo(100, 9);
    expect(pathLength(STRAIGHT, true)).toBeCloseTo(200, 9);
    expect(pathLength([])).toBe(0);
  });

  it("draws a soft curve through all the points", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 40, y: 30 },
      { x: 80, y: 0 },
    ];
    const curve = smoothPath(points, 8);
    expect(curve).toHaveLength(17);
    expect(curve[0]).toEqual(points[0]);
    expect(curve[8]!.x).toBeCloseTo(40, 9);
    expect(curve[8]!.y).toBeCloseTo(30, 9);
    expect(curve.at(-1)).toEqual(points[2]);
    // No sharp corner: the curve goes up and down in small steps.
    curve.slice(1).forEach((point, index) => {
      expect(far(curve[index]!, point)).toBeLessThan(10);
    });
  });

  it("puts the points of a closed line at even distances", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const even = evenLoop(square, 1);
    expect(even).toHaveLength(40);
    expect(even[0]).toEqual({ x: 0, y: 0 });
    even.forEach((point, index) => {
      const next = even[(index + 1) % even.length]!;
      expect(far(point, next)).toBeCloseTo(1, 6);
    });
    // A point twice is no problem.
    const twice = evenLoop([square[0]!, ...square], 1);
    expect(twice).toHaveLength(40);
    expect(twice[0]).toEqual({ x: 0, y: 0 });
    expect(twice[1]!.x).toBeCloseTo(1, 6);
    // A very short line still has three points.
    expect(
      evenLoop(
        [
          { x: 0, y: 0 },
          { x: 0.5, y: 0 },
        ],
        1,
      ),
    ).toHaveLength(3);
  });

  it("makes a loop of two lanes: out on one side of the path and back on the other", () => {
    const loop = laneLoop(STRAIGHT, 6);
    expect(loop).toHaveLength(6);
    // The path goes to the right on the floor (y down): the out lane is 3 units above it (at its left), the back lane
    // 3 units below it.
    expect(loop.slice(0, 3).map((point) => point.y)).toEqual([47, 47, 47]);
    expect(loop.slice(3).map((point) => point.y)).toEqual([53, 53, 53]);
    expect(loop[2]!.x).toBe(100);
    expect(loop[3]!.x).toBe(100);
    expect(loop[5]!.x).toBe(0);
    // A path of one point has no direction: its two lanes are on it.
    expect(laneLoop([{ x: 5, y: 5 }], 4)).toEqual([
      { x: 5, y: 5 },
      { x: 5, y: 5 },
    ]);
  });
});

describe("a trail of workers", () => {
  const trail = trailAlong(STRAIGHT, LOOK);

  it("closes its loop with points one field unit apart, and puts its hole at the start and the turn at the far end", () => {
    // Two lanes of 100 units, the turn and the way back into the hole: 6 units each.
    expect(trail.loop.length).toBe(212);
    expect(trail.holes).toEqual([0]);
    const turn = trail.loop[Math.round(trail.drop * trail.loop.length)]!;
    expect(turn.x).toBeGreaterThan(97);
    expect(trailAlong(STRAIGHT, { ...LOOK, ends: "holes" }).holes).toEqual([0, trail.drop]);
  });

  it("puts the workers in a thin line, with a distance in the range of the trail, and keeps the distance around the loop", () => {
    const workers = placeWorkers(cosmeticRandom(3), [trail, trail]);
    const first = workers.filter((worker) => worker.trail === 0);
    expect(first.length).toBeGreaterThanOrEqual(Math.floor(trail.loop.length / 20));
    expect(first.length).toBeLessThanOrEqual(Math.ceil(trail.loop.length / 10));
    first.forEach((worker, index) => {
      const next = first[index + 1]?.start ?? first[0]!.start + trail.loop.length;
      expect(next - worker.start).toBeGreaterThanOrEqual(10 - 1e-9);
      // From the last worker around the loop to the first, the distance can be one least distance more.
      expect(next - worker.start).toBeLessThanOrEqual(index === first.length - 1 ? 30 : 20 + 1e-9);
      expect(worker.carries).toBe(true);
    });
    expect(workers.some((worker) => worker.trail === 1)).toBe(true);
    // The same random numbers give the same workers.
    expect(placeWorkers(cosmeticRandom(3), [trail, trail])).toEqual(workers);
    // A trail with no carriers has no loads.
    const empty = placeWorkers(cosmeticRandom(3), [{ ...trail, carriers: 0 }]);
    expect(empty.every((worker) => !worker.carries)).toBe(true);
  });
});

describe("the gait of a walker", () => {
  const trail = trailAlong(STRAIGHT, LOOK);

  it("walks at a steady speed without a gait", () => {
    expect(wayAt(trail, 3, 0.4)).toBeCloseTo(30, 9);
  });

  it("runs in dashes and stands still between them with a gait, and stands still in its step", () => {
    const dashing = { ...trail, gait: { run: 0.5, pause: 1.5 } };
    // In the first half second, it runs 5 units. Then it stands still for 1.5 seconds.
    expect(wayAt(dashing, 0.5, 0)).toBeCloseTo(5, 9);
    expect(wayAt(dashing, 1.9, 0)).toBeCloseTo(5, 9);
    expect(wayAt(dashing, 2.25, 0)).toBeCloseTo(7.5, 9);
    // The phase shifts the dashes.
    expect(wayAt(dashing, 0, 0.5)).toBeCloseTo(5, 9);
    const worker = { trail: 0, start: 30, phase: 0, carries: false };
    const still = workerAt(dashing, worker, 1);
    expect(workerAt(dashing, worker, 1.8).at).toEqual(still.at);
    expect(workerAt(dashing, worker, 1.8).step).toBe(still.step);
    expect(still.walker).toBe("ant");
  });
});

describe("a worker at a time", () => {
  const trail: Trail = trailAlong(STRAIGHT, LOOK);
  const worker = { trail: 0, start: 30, phase: 0, carries: true };

  it("walks along its lane at the speed of the trail, in the direction of the lane", () => {
    const now = workerAt(trail, worker, 0);
    const later = workerAt(trail, worker, 2);
    // The out lane goes to the right: 20 units in 2 seconds.
    expect(later.at.x - now.at.x).toBeCloseTo(20, 0);
    expect(Math.abs(later.at.y - 47)).toBeLessThan(0.5);
    expect(Math.cos(now.angle)).toBeGreaterThan(0.95);
    // On the back lane, it walks to the left.
    const back = workerAt(trail, worker, 15);
    expect(back.at.y).toBeGreaterThan(52);
    expect(Math.cos(back.angle)).toBeLessThan(-0.95);
  });

  it("carries its load to the far end, puts it down there, and walks back with no load", () => {
    expect(workerAt(trail, worker, 0).load).toBe("grain");
    expect(workerAt(trail, worker, 15).load).toBeNull();
    expect(workerAt(trail, { ...worker, carries: false }, 0).load).toBeNull();
  });

  it("can also pick up its load at the far end and carry it back to the hole", () => {
    const back = { ...trail, carried: "back" as const };
    expect(workerAt(back, worker, 0).load).toBeNull();
    expect(workerAt(back, worker, 15).load).toBe("grain");
  });

  it("gets smaller where it goes into the hole, and comes out of it again", () => {
    const length = trail.loop.length;
    expect(workerAt(trail, { ...worker, start: 0 }, 0).size).toBe(0);
    expect(workerAt(trail, { ...worker, start: 6 }, 0).size).toBeGreaterThan(0);
    expect(workerAt(trail, { ...worker, start: 6 }, 0).size).toBeLessThan(1);
    expect(workerAt(trail, { ...worker, start: length - 3 }, 0).size).toBeLessThan(0.2);
    expect(workerAt(trail, { ...worker, start: 40 }, 0).size).toBe(1);
    // After one round, it is at the same place.
    const round = length / trail.speed;
    expect(workerAt(trail, worker, round).at.x).toBeCloseTo(workerAt(trail, worker, 0).at.x, 6);
  });

  it("moves its legs step by step as it walks, and shows as strongly as its trail", () => {
    const steps = Array.from(
      { length: 40 },
      (_, index) => workerAt(trail, worker, index * 0.05).step,
    );
    expect(new Set(steps)).toEqual(new Set([0, 1]));
    expect(workerAt({ ...trail, opacity: 0.5 }, worker, 0).opacity).toBe(0.5);
  });
});

describe("the floor in the field", () => {
  it("puts the top of the floor tile at the bottom edge of the field at the start, as the painted layer does", () => {
    expect(floorToField({ x: 0, y: 0 }, 0, 26, 1600)).toEqual({
      x: -FIELD.width / 2,
      y: -FIELD.height / 2,
    });
    // The part of the tile from 700 to 1600 is in the field: 700 at its top edge.
    expect(floorToField({ x: 800, y: 700 }, 0, 26, 1600)).toEqual({ x: 0, y: FIELD.height / 2 });
  });

  it("moves a place on the floor down at the speed of the floor, and brings it back after one tile", () => {
    const start = floorToField({ x: 100, y: 1200 }, 0, 26, 1600);
    const later = floorToField({ x: 100, y: 1200 }, 2, 26, 1600);
    expect(start.y - later.y).toBeCloseTo(52, 9);
    expect(later.x).toBe(start.x);
    const round = floorToField({ x: 100, y: 1200 }, 1600 / 26, 26, 1600);
    expect(round.y).toBeCloseTo(start.y, 6);
    // A place out of the tile is the same place as its copy in the tile.
    expect(floorToField({ x: 100, y: -400 }, 1, 26, 1600).y).toBeCloseTo(
      floorToField({ x: 100, y: 1200 }, 1, 26, 1600).y,
      9,
    );
  });

  it("keeps the rest of a division positive", () => {
    expect(wrap(-1, 10)).toBe(9);
    expect(wrap(23, 10)).toBe(3);
  });
});

describe("the loop of a walker that wanders alone", () => {
  const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

  it("wander on a closed loop around a place", () => {
    const center = { x: 500, y: 500 };
    const loop = wanderLoop(cosmeticRandom(8), center, 100, 7);
    expect(far(loop[0]!, loop.at(-1)!)).toBeLessThan(2);
    for (const point of loop) expect(far(center, point)).toBeLessThan(120);
  });
});

describe("the spiders that hunt alone", () => {
  it("walk alone, in dashes, each on its own loop, in their part of the floor", () => {
    const trails = loneSpiders(cosmeticRandom(4), {
      tile: 1600,
      count: 6,
      left: 200,
      right: 1400,
      keepFree: [],
    });
    expect(trails).toHaveLength(6);
    expect(placeWorkers(cosmeticRandom(5), trails)).toHaveLength(6);
    for (const trail of trails) {
      expect(trail.walker).toBe("spider");
      expect(trail.holes).toEqual([]);
      expect(trail.gait!.pause).toBeGreaterThan(trail.gait!.run);
      const xs = trail.loop.map((point) => point.x);
      expect(Math.min(...xs)).toBeGreaterThan(200 - 130);
      expect(Math.max(...xs)).toBeLessThan(1400 + 130);
    }
  });

  it("keep the spots free, and give up after many tries", () => {
    const lantern = { center: { x: 800, y: 800 }, radius: 40 };
    const trails = loneSpiders(cosmeticRandom(6), {
      tile: 1600,
      count: 5,
      left: 200,
      right: 1400,
      keepFree: [lantern],
    });
    for (const trail of trails) {
      for (const point of trail.loop) {
        expect(Math.hypot(point.x - 800, point.y - 800)).toBeGreaterThan(40);
      }
    }
    // A spot that covers the whole floor leaves no place: no spider.
    const everywhere = { center: { x: 800, y: 800 }, radius: 5000 };
    const none = loneSpiders(cosmeticRandom(7), {
      tile: 1600,
      count: 3,
      left: 200,
      right: 1400,
      keepFree: [everywhere],
    });
    expect(none).toEqual([]);
  });
});

describe("a water strider", () => {
  it("rows with its legs in a dash and spreads them in a pause", () => {
    const trail: Trail = {
      ...trailAlong(
        [
          { x: 0, y: 0 },
          { x: 500, y: 0 },
        ],
        {
          gap: 7,
          ends: "turn",
          speed: 100,
          opacity: 1,
          spacing: { least: 2000, most: 2000 },
          carriers: 0,
          load: null,
          carried: "out",
          walker: "strider",
          gait: { run: 0.2, pause: 1 },
        },
      ),
      holes: [],
    };
    const worker = { trail: 0, start: 0, phase: 0, carries: false };
    expect(runsAt(trail, 0.1, 0)).toBe(true);
    expect(workerAt(trail, worker, 0.1).step).toBe(1);
    expect(runsAt(trail, 0.5, 0)).toBe(false);
    expect(workerAt(trail, worker, 0.5).step).toBe(0);
    // A walker with no gait always runs.
    expect(runsAt({ ...trail, gait: null }, 0.5, 0)).toBe(true);
  });
});
