import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Drifters, Fish, Marks } from "./scene-art.ts";
import { drifterAt, fishAt, makeDrifters, makeMarks, makeSchools, markAt } from "./water-things.ts";

const RAIN: Marks = {
  ...{ kind: "rain", count: 30, seconds: 0.8, size: 20, color: "#9fb8cc", strength: 0.3 },
};
const BUBBLES: Marks = { ...RAIN, kind: "bubbles", seconds: 3, size: 13 };
const FISH: Fish = {
  ...{ paint: () => undefined, length: 60, slim: 0.4, schools: 2, each: 4, speed: 50, opacity: 1 },
};
const DRIFTERS: Drifters = {
  ...{ paints: [], count: 12, sizes: [50, 120], down: 200, side: 5, swing: 20, turns: 0.1 },
};
const TIMES = Array.from({ length: 60 }, (_, step) => step * 0.37);

describe("the marks on the water", () => {
  it("are small rings of rain that grow and fade, in the whole field", () => {
    const marks = makeMarks(cosmeticRandom(3), RAIN.count);
    const poses = marks.flatMap((mark) => TIMES.map((time) => markAt(mark, RAIN, time, 0)));
    for (const { x, size, bright } of poses) {
      expect(Math.abs(x)).toBeLessThanOrEqual(FIELD.width / 2);
      // The warning rings of the enemies are larger.
      expect(size).toBeLessThanOrEqual(RAIN.size);
      expect(bright).toBeGreaterThanOrEqual(0);
      expect(bright).toBeLessThanOrEqual(1);
    }
    expect(poses.some(({ x }) => Math.abs(x) < 100)).toBe(true);
    const young = poses.filter(({ bright }) => bright > 0.9);
    const old = poses.filter(({ bright }) => bright < 0.05);
    const mean = (list: { size: number }[]) =>
      list.reduce((sum, { size }) => sum + size, 0) / list.length;
    expect(mean(old)).toBeGreaterThan(mean(young) * 2);
  });

  it("are bubbles only in the outer thirds: in the middle, one would look like a warning", () => {
    for (const mark of makeMarks(cosmeticRandom(3), 20)) {
      for (const time of TIMES) {
        const { x, size } = markAt(mark, BUBBLES, time, 0);
        expect(Math.abs(x)).toBeGreaterThan(FIELD.width * 0.17);
        expect(size).toBeLessThanOrEqual(BUBBLES.size * 1.5);
      }
    }
  });

  it("go down with the surface", () => {
    const [mark] = makeMarks(() => 0.5, 1);
    const at = (way: number) => markAt(mark!, RAIN, 0.1, way).y;
    expect(at(40)).toBeCloseTo(at(0) - 40, 6);
  });
});

describe("the fish under the water", () => {
  it("cross the field, each with its head in the direction of its way", () => {
    const schools = makeSchools(cosmeticRandom(8), FISH);
    expect(schools).toHaveLength(2);
    for (const school of schools) {
      expect(school.fish).toHaveLength(4);
      let seen = 0;
      for (let time = 0; time < 120; time += 0.5) {
        const here = fishAt(school, 0, FISH, time);
        const next = fishAt(school, 0, FISH, time + 0.05);
        if (Math.abs(here.x) > FIELD.width / 2) continue;
        seen += 1;
        const way = { x: next.x - here.x, y: next.y - here.y };
        expect(Math.hypot(way.x, way.y)).toBeLessThan(10);
        const ahead = Math.cos(here.angle) * way.x + Math.sin(here.angle) * way.y;
        expect(ahead).toBeGreaterThan(0.5 * Math.hypot(way.x, way.y));
      }
      expect(seen).toBeGreaterThan(20);
    }
  });

  it("start out of the field: nobody sees a fish appear", () => {
    for (const school of makeSchools(cosmeticRandom(9), FISH)) {
      for (const nth of school.fish.keys()) {
        for (let time = 0; time < 100; time += 0.1) {
          const here = fishAt(school, nth, FISH, time);
          const next = fishAt(school, nth, FISH, time + 0.1);
          const jumps = Math.hypot(next.x - here.x, next.y - here.y) > 60;
          const seen = Math.min(Math.abs(here.x), Math.abs(next.x)) < FIELD.width / 2;
          expect(jumps && seen).toBe(false);
        }
      }
    }
  });
});

describe("the leaves and sticks that the stream carries along", () => {
  it("go down the field with the stream, and come again at the top", () => {
    const drifters = makeDrifters(cosmeticRandom(4), DRIFTERS);
    expect(drifters).toHaveLength(12);
    const steps = drifters.flatMap((one) =>
      TIMES.map((time) => ({
        size: one.size,
        here: drifterAt(one, DRIFTERS, time, 30 * time).y,
        next: drifterAt(one, DRIFTERS, time + 0.1, 30 * (time + 0.1)).y,
      })),
    );
    const down = steps.filter(({ here, next }) => next < here);
    expect(down.length).toBeGreaterThan(steps.length * 0.9);
    for (const { here, next } of down) expect(here - next).toBeGreaterThan(8);
    // The others jump from under the field to over it: nobody sees it.
    for (const { size, here, next } of steps.filter((step) => step.next > step.here)) {
      expect(here + size / 2).toBeLessThan(-FIELD.height / 2);
      expect(next - size / 2).toBeGreaterThan(FIELD.height / 2);
    }
  });
});
