import { describe, expect, test } from "vitest";
import { LOCUST } from "../content/hoppers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FRONT_FIELD, SIDE_FIELD } from "./field.ts";
import {
  aroundStones,
  COURSE_STEP,
  courseLength,
  courseOf,
  LOCUST_COURSES,
  onCourse,
  openingOf,
  placeInRiver,
  pointInRiver,
  riverLength,
} from "./locust-river.ts";

const SEVEN = { x: 60, y: -140 };
/** His place in a level from the side: near the left edge of the screen, that is the bottom of the field. */
const SEVEN_AT_LEFT = { x: 60, y: -760 };

describe("the courses", () => {
  test.each(
    LOCUST_COURSES.flatMap((course) =>
      [FRONT_FIELD, SIDE_FIELD].flatMap((field) =>
        ([-1, 1] as const).map((side) => ({ course, field, side, width: field.width })),
      ),
    ),
  )("$course from side $side on a field $width wide: in, near Seven, out", (one) => {
    const { course, field, side } = one;
    const seven = field === SIDE_FIELD ? SEVEN_AT_LEFT : SEVEN;
    const points = courseOf(course, side, seven, field);
    const isOut = ({ x, y }: { x: number; y: number }) =>
      Math.abs(x) > field.right || y > field.top || y < field.bottom;
    expect(isOut(points[0]!)).toBe(true);
    expect(isOut(points.at(-1)!)).toBe(true);
    // Even steps: the river flows with the same speed everywhere.
    points.slice(1).forEach((point, index) => {
      const before = points[index]!;
      expect(Math.hypot(point.x - before.x, point.y - before.y)).toBeLessThan(COURSE_STEP * 1.7);
    });
    const nearest = Math.min(...points.map(({ x, y }) => Math.hypot(x - seven.x, y - seven.y)));
    // The plunge goes around him.
    expect(nearest).toBeLessThan(course === "plunge" ? 260 : 60);
  });

  test("a course comes from its side, and goes straight on before its start and after its end", () => {
    const left = courseOf("valley", -1, SEVEN, FRONT_FIELD);
    expect(left[0]!.x).toBeLessThan(0);
    expect(courseOf("valley", 1, SEVEN, FRONT_FIELD)[0]!.x).toBeGreaterThan(0);
    expect(onCourse(left, -200).x).toBeLessThan(left[0]!.x - 100);
    expect(onCourse(left, courseLength(left) + 200).x).toBeGreaterThan(left.at(-1)!.x + 100);
    expect(onCourse([], 10)).toMatchObject({ x: 0, y: 0 });
  });
});

describe("the river", () => {
  test("scouts fly in front, and there is a gap after each clump: a lane for Seven", () => {
    const places = Array.from({ length: 40 }, (_, rank) => placeInRiver(rank, 40).behind);
    const gaps = places.slice(1).map((behind, index) => behind - places[index]!);
    expect(gaps[LOCUST.flock.scouts - 1]).toBe(LOCUST.flock.lead);
    expect(gaps.filter((gap) => gap >= LOCUST.river.gap)).toHaveLength(4);
    expect(riverLength(40)).toBe(places.at(-1));
    // A small flock has no scouts.
    expect(placeInRiver(1, 4).behind).toBe(LOCUST.river.spacing);
  });

  test("a locust keeps to its side of the river", () => {
    const course = courseOf("valley", -1, SEVEN, FRONT_FIELD);
    const middle = onCourse(course, 400);
    const at = (lane: number) => pointInRiver(course, 400, lane, 0, 0);
    expect(Math.hypot(at(1).x - at(-1).x, at(1).y - at(-1).y)).toBeGreaterThan(
      LOCUST.river.width * 1.5,
    );
    expect(at(0)).toMatchObject({ aimX: middle.aimX, aimY: middle.aimY });
  });

  test("it flows around a stone at both sides, and it closes again", () => {
    const { openSeconds, holdSeconds, closeSeconds, radius } = LOCUST.stone;
    const stone = { x: 0, y: 0, radius, ticks: ticksOf(openSeconds) + 1 };
    expect(openingOf(stone)).toBeCloseTo(1);
    expect(openingOf({ ...stone, ticks: 0 })).toBe(0);
    expect(
      openingOf({ ...stone, ticks: ticksOf(openSeconds + holdSeconds + closeSeconds) }),
    ).toBeCloseTo(0);
    const inside = { x: 0, y: 0, aimX: 1, aimY: 0 };
    const upper = aroundStones(inside, 1, [stone]);
    const lower = aroundStones(inside, -1, [stone]);
    expect(Math.hypot(upper.x, upper.y)).toBeGreaterThanOrEqual(radius - 1);
    expect(upper.y * lower.y).toBeLessThan(0);
    // Far away, and with a stone that is closed, nothing changes.
    expect(aroundStones({ ...inside, x: 600 }, 1, [stone])).toEqual({ x: 600, y: 0 });
    expect(aroundStones(inside, 1, [{ ...stone, ticks: 0 }])).toEqual({ x: 0, y: 0 });
  });
});
