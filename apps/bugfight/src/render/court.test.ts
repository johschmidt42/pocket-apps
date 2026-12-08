import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { courtierPose, courtiers, fleeOpacity, FLEE_SECONDS, type CourtMoment } from "./court.ts";

const CALM: CourtMoment = { time: 3, queen: { x: 0, y: 200 }, alarm: 0, frenzy: 0, fled: null };

describe("the court of the queen", () => {
  it("stands in rows along both walls, in the field, the same each time", () => {
    const court = courtiers();
    expect(court).toEqual(courtiers());
    expect(court.filter((courtier) => courtier.side < 0).length).toBeGreaterThan(15);
    expect(court.filter((courtier) => courtier.side > 0).length).toBeGreaterThan(15);
    for (const courtier of court) {
      expect(Math.sign(courtier.x)).toBe(courtier.side);
      expect(Math.abs(courtier.x)).toBeLessThan(FIELD.width / 2);
      expect(Math.abs(courtier.x)).toBeGreaterThan(FIELD.width / 2 - 300);
      expect(Math.abs(courtier.y)).toBeLessThan(FIELD.height / 2);
    }
  });

  it("looks at the queen: the head of each worker points to her", () => {
    for (const courtier of courtiers()) {
      const pose = courtierPose(courtier, CALM);
      const head = { x: -Math.sin(pose.turn), y: Math.cos(pose.turn) };
      const toQueen = { x: 0 - pose.x, y: 200 - pose.y };
      const length = Math.hypot(toQueen.x, toQueen.y);
      expect((head.x * toQueen.x + head.y * toQueen.y) / length).toBeGreaterThan(0.99);
    }
  });

  it("drums to the queen in the beat of the alarm, and shakes when frantic", () => {
    const [courtier] = courtiers();
    const calm = courtierPose(courtier!, CALM);
    const drum = courtierPose(courtier!, { ...CALM, alarm: 1 });
    const queen = { x: 0, y: 200 };
    expect(Math.hypot(drum.x - queen.x, drum.y - queen.y)).toBeLessThan(
      Math.hypot(calm.x - queen.x, calm.y - queen.y) - 5,
    );
    // Frantic workers step much faster.
    const steps = (frenzy: number) =>
      Array.from(
        { length: 120 },
        (_, tick) => courtierPose(courtier!, { ...CALM, frenzy, time: tick / 60 }).step,
      ).filter((step, index, all) => index > 0 && step !== all[index - 1]).length;
    expect(steps(1)).toBeGreaterThan(3 * steps(0));
  });

  it("flees into the walls after her death and fades", () => {
    for (const courtier of courtiers()) {
      const pose = courtierPose(courtier, { ...CALM, queen: null, fled: 1 });
      expect(Math.abs(pose.x)).toBeGreaterThan(Math.abs(courtier.x) + 200);
    }
    expect(fleeOpacity(null)).toBe(1);
    expect(fleeOpacity(FLEE_SECONDS / 2)).toBeCloseTo(0.5);
    expect(fleeOpacity(FLEE_SECONDS * 2)).toBe(0);
  });
});
