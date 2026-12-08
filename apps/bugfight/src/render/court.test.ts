import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { courtierPose, courtiers, fleeOpacity, FLEE_SECONDS, type CourtMoment } from "./court.ts";

/** A calm moment long after the court came: all workers stand in their places. */
const CALM: CourtMoment = { time: 10, queen: { x: 0, y: 200 }, drum: 0, frenzy: 0, fled: null };

const inField = (point: { x: number; y: number }) =>
  Math.abs(point.x) < FIELD.width / 2 && Math.abs(point.y) < FIELD.height / 2;

describe("the court of the queen", () => {
  it("stands in a half circle on the left, at the top and on the right, in the field, the same each time", () => {
    const court = courtiers();
    expect(court).toEqual(courtiers());
    expect(court.length).toBeGreaterThan(80);
    expect(court.every(inField)).toBe(true);
    // Left, top and right: the bottom of the field, where Seven flies, stays open.
    expect(court.some((courtier) => courtier.x < -600)).toBe(true);
    expect(court.some((courtier) => courtier.x > 600)).toBe(true);
    expect(court.some((courtier) => courtier.y > 300 && Math.abs(courtier.x) < 50)).toBe(true);
    expect(court.every((courtier) => courtier.y > -FIELD.height / 2 + 80)).toBe(true);
    expect(court.filter((courtier) => Math.abs(courtier.x) < 400 && courtier.y < 0)).toEqual([]);
  });

  it("walks in from out of the picture, one after the other, and stands in its place", () => {
    const court = courtiers();
    const at = (time: number) => court.map((courtier) => courtierPose(courtier, { ...CALM, time }));
    expect(at(0).some(inField)).toBe(false);
    const coming = at(2.5);
    expect(coming.filter(inField).length).toBeGreaterThan(0);
    expect(coming.filter(inField).length).toBeLessThan(court.length);
    at(CALM.time).forEach((pose, index) => {
      expect(pose.x).toBeCloseTo(court[index]!.x, 5);
      expect(pose.y).toBeCloseTo(court[index]!.y, 5);
    });
  });

  it("looks at the queen when it stands: the head of each worker points to her", () => {
    for (const courtier of courtiers()) {
      const pose = courtierPose(courtier, CALM);
      const head = { x: -Math.sin(pose.turn), y: Math.cos(pose.turn) };
      const toQueen = { x: 0 - pose.x, y: 200 - pose.y };
      const length = Math.hypot(toQueen.x, toQueen.y);
      expect((head.x * toQueen.x + head.y * toQueen.y) / length).toBeGreaterThan(0.99);
    }
  });

  it("drums to the queen, rears up in a drum, and shakes when frantic", () => {
    const [courtier] = courtiers();
    const calm = courtierPose(courtier!, CALM);
    const drum = courtierPose(courtier!, { ...CALM, drum: 1 });
    const queen = { x: 0, y: 200 };
    expect(Math.hypot(drum.x - queen.x, drum.y - queen.y)).toBeLessThan(
      Math.hypot(calm.x - queen.x, calm.y - queen.y) - 3,
    );
    expect(drum.size).toBeGreaterThan(calm.size);
    // Frantic workers step much faster.
    const steps = (frenzy: number) =>
      Array.from(
        { length: 120 },
        (_, tick) => courtierPose(courtier!, { ...CALM, frenzy, time: CALM.time + tick / 60 }).step,
      ).filter((step, index, all) => index > 0 && step !== all[index - 1]).length;
    expect(steps(1)).toBeGreaterThan(3 * steps(0));
  });

  it("runs away after her death, each worker to its own side, out of the picture, and fades", () => {
    const court = courtiers();
    const gone = court.map((courtier) =>
      courtierPose(courtier, { ...CALM, queen: null, fled: FLEE_SECONDS }),
    );
    expect(gone.some(inField)).toBe(false);
    // A jumble: the ways of the workers are not all straight out of the half circle.
    const turns = court.map((courtier) => courtier.panic.turn);
    expect(Math.min(...turns)).toBeLessThan(-0.8);
    expect(Math.max(...turns)).toBeGreaterThan(0.8);
    expect(fleeOpacity(null)).toBe(1);
    expect(fleeOpacity(0.5)).toBe(1);
    expect(fleeOpacity(FLEE_SECONDS - 0.3)).toBeCloseTo(0.5);
    expect(fleeOpacity(FLEE_SECONDS * 2)).toBe(0);
  });
});
