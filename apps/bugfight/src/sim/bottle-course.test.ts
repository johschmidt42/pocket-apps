import { describe, expect, it } from "vitest";
import { BOTTLES, bottlePollen } from "../content/bottles.ts";
import { courseOf, sideOf, type Course } from "./bottle-course.ts";
import { searchWay, type Hurdle } from "./bottle-way.ts";
import { bottleEnds } from "./bottles.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Bottle } from "./state.ts";

const GROUP = { sections: BOTTLES.sections };
const courseWith = (seed: number): Course => {
  const dice = { seed };
  return courseOf(GROUP, () => random(dice));
};
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Seven flies at this height. */
const HEIGHT = -190;

/** All solid circles of a course at its start, with a margin around them. The run has its full speed all the time. */
function hurdlesOf(course: Course, margin: number): Hurdle[] {
  return course.things.flatMap((plan) => {
    const x = sideOf(plan, 0);
    const speed = { speedX: plan.slant * BOTTLES.speed, speedY: -BOTTLES.speed };
    const lying = { thing: plan.thing, x, y: plan.way, aimX: 0, aimY: 1 } as Bottle;
    const circles = [{ x, y: plan.way, radius: BOTTLES.radius[plan.thing] }, ...bottleEnds(lying)];
    return circles.map((circle) => ({
      ...{ x: circle.x, y: circle.y, ...speed },
      keep: circle.radius * 0.8 + PLAYER_HIT_RADIUS + margin,
    }));
  });
}

describe("the course of the bottle run", () => {
  it.each(SEEDS)(
    "leaves a free way with a margin from its start to its finish, without a stone (seed %i)",
    (seed) => {
      const course = courseWith(seed);
      const { hits } = searchWay({
        ...{ x: 0, y: HEIGHT, prizes: [] },
        hurdles: hurdlesOf(course, 22),
        seconds: (course.length - HEIGHT) / BOTTLES.speed,
        // A calm player. The mouse is much faster.
        sideSpeed: 420,
      });
      expect(hits).toBe(0);
    },
  );

  it("takes about a minute and has the same pollen in each game", () => {
    for (const seed of SEEDS) {
      const course = courseWith(seed);
      const seconds = course.length / BOTTLES.speed;
      expect(seconds).toBeGreaterThan(50);
      expect(seconds).toBeLessThan(70);
      const grains = course.grains.reduce((sum, clump) => sum + clump.grains, 0);
      const wasps = course.troops.reduce((sum, { count }) => sum + count, 0);
      expect(grains + wasps * BOTTLES.chaser.pollen.crashed).toBe(bottlePollen(GROUP));
    }
    expect(bottlePollen(GROUP)).toBe(80);
    expect(bottlePollen({ sections: ["start"] })).toBe(BOTTLES.pollen.start);
  });

  it("is another one in each game: the order in the middle and the sides change", () => {
    const orders = SEEDS.map((seed) =>
      courseWith(seed)
        .sections.map(({ section }) => section)
        .join(" "),
    );
    expect(new Set(orders)).toEqual(
      new Set([
        "start lanes slalom gates forest chase finish",
        "start lanes gates slalom forest chase finish",
      ]),
    );
    expect(courseWith(1).things).not.toEqual(courseWith(2).things);
    expect(courseWith(1)).toEqual(courseWith(1));
  });

  it("no grain lies in a thick thing, and the things come in the order of the way", () => {
    for (const seed of SEEDS) {
      const { things, grains } = courseWith(seed);
      const ways = things.map(({ way }) => way);
      expect(ways).toEqual([...ways].sort((a, b) => a - b));
      const hidden = grains.filter((grain) =>
        things.some(
          ({ way, x, thing, slant }) =>
            thing !== "glass" &&
            slant === 0 &&
            Math.hypot(way - grain.way, x - grain.x) < BOTTLES.radius[thing] * 0.8 + 10,
        ),
      );
      expect(hidden).toEqual([]);
    }
  });
});
