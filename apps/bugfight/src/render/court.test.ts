import { describe, expect, it } from "vitest";
import { ANT_QUEEN } from "../content/enemies.ts";
import { FIELD } from "../sim/field.ts";
import {
  courtierPose,
  courtiers,
  fleeOpacity,
  FLEE_SECONDS,
  HILL,
  onHill,
  type CourtMoment,
} from "./court.ts";
import { ENTRANCE_WAY } from "./hall-painter.ts";

/** A calm moment long after the court came: all workers stand in their places. */
const CALM: CourtMoment = { time: 20, queen: { x: 0, y: 200 }, drum: 0, frenzy: 0, fled: null };

const inField = (point: { x: number; y: number }) =>
  Math.abs(point.x) < FIELD.width / 2 && Math.abs(point.y) < FIELD.height / 2;

describe("the court of the queen", () => {
  it("stands in a loose crowd on the left, at the top and on the right, around the hill, the same each time", () => {
    const court = courtiers();
    expect(court).toEqual(courtiers());
    expect(court.length).toBeGreaterThan(150);
    expect(court.every(inField)).toBe(true);
    // Left, top and right, also in the top corners: the bottom of the field, where Seven flies, stays open.
    expect(court.some((courtier) => courtier.x < -600)).toBe(true);
    expect(court.some((courtier) => courtier.x > 600)).toBe(true);
    expect(court.some((courtier) => courtier.x < -650 && courtier.y > 350)).toBe(true);
    expect(court.some((courtier) => courtier.x > 650 && courtier.y > 350)).toBe(true);
    expect(court.every((courtier) => courtier.y > -FIELD.height / 2 + 80)).toBe(true);
    expect(court.filter((courtier) => Math.abs(courtier.x) < 400 && courtier.y < 0)).toEqual([]);
    // Nobody stands on the hill.
    expect(
      court.every((courtier) => Math.hypot(courtier.x - HILL.x, courtier.y - HILL.y) > HILL.radius),
    ).toBe(true);
    // Some come out of the tunnel, the others from out of the picture.
    expect(court.some((courtier) => courtier.fromHill)).toBe(true);
    expect(court.some((courtier) => !courtier.fromHill)).toBe(true);
  });

  it("comes one after the other: out of the tunnel (it climbs up and grows) and from out of the picture", () => {
    const court = courtiers();
    const at = (time: number) => court.map((courtier) => courtierPose(courtier, { ...CALM, time }));
    const start = at(0);
    const deep = onHill(ENTRANCE_WAY.deep);
    const fromHill = court.flatMap((courtier, index) => (courtier.fromHill ? [start[index]!] : []));
    // Deep in the tunnel, a worker is not to be seen yet, and it is small: it is far down.
    expect(fromHill.every((pose) => pose.size === 0.5 && pose.opacity === 0)).toBe(true);
    // In its lane: a little to the side of the deep end of the tunnel.
    expect(fromHill.every((pose) => Math.abs(pose.y - deep.y) < 1e-6)).toBe(true);
    expect(fromHill.every((pose) => Math.abs(Math.abs(pose.x - deep.x) - 18) < 1e-6)).toBe(true);
    const fromOut = court.flatMap((courtier, index) => (courtier.fromHill ? [] : [start[index]!]));
    expect(fromOut.some(inField)).toBe(false);
    const coming = at(4);
    const placed = coming.filter((pose, index) => pose.x === court[index]!.x);
    expect(placed.length).toBeGreaterThan(0);
    expect(placed.length).toBeLessThan(court.length);
    at(CALM.time).forEach((pose, index) => {
      expect(pose.x).toBeCloseTo(court[index]!.x, 5);
      expect(pose.y).toBeCloseTo(court[index]!.y, 5);
      expect(pose.size).toBe(1);
      expect(pose.opacity).toBe(1);
    });
  });

  it("lets the queen come up out of the deep end of the tunnel of the picture of her hill", () => {
    const deep = onHill(ENTRANCE_WAY.deep);
    expect(ANT_QUEEN.hall.tunnel.x).toBeCloseTo(deep.x, 0);
    expect(ANT_QUEEN.hall.tunnel.y).toBeCloseTo(deep.y, 0);
  });

  it("lets her carriers take off at the foot of the ramp of the picture, where its trails go out", () => {
    const foot = onHill(ENTRANCE_WAY.rampFoot);
    expect(ANT_QUEEN.hall.rampFoot.x).toBeCloseTo(foot.x, 0);
    expect(ANT_QUEEN.hall.rampFoot.y).toBeCloseTo(foot.y, 0);
  });

  it("comes out of the tunnel in two lanes, and gets clear as it comes up out of the dark", () => {
    const fromHill = courtiers().filter((courtier) => courtier.fromHill);
    const lanes = new Set(fromHill.map((courtier) => Math.round(courtier.way[0]!.x)));
    expect(lanes.size).toBe(2);
    const [courtier] = fromHill;
    const clearness = [0, 1, 2, 3, 4].map(
      (step) =>
        courtierPose(courtier!, { ...CALM, time: 1.2 + courtier!.seed * 2.4 + step * 0.1 }).opacity,
    );
    expect(clearness[0]).toBe(0);
    expect(clearness.every((value, index) => index === 0 || value > clearness[index - 1]!)).toBe(
      true,
    );
  });

  it("stands complete before the queen comes into her hall", () => {
    for (const courtier of courtiers()) {
      const pose = courtierPose(courtier, { ...CALM, time: ANT_QUEEN.gatherSeconds });
      expect(Math.hypot(pose.x - courtier.x, pose.y - courtier.y)).toBeLessThan(5);
    }
  });

  it("looks at the queen when it stands, each worker a little in its own way", () => {
    const cosines = courtiers().map((courtier) => {
      const pose = courtierPose(courtier, CALM);
      const head = { x: -Math.sin(pose.turn), y: Math.cos(pose.turn) };
      const toQueen = { x: 0 - pose.x, y: 200 - pose.y };
      return (head.x * toQueen.x + head.y * toQueen.y) / Math.hypot(toQueen.x, toQueen.y);
    });
    expect(Math.min(...cosines)).toBeGreaterThan(0.93);
    expect(Math.min(...cosines)).toBeLessThan(0.99);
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

  it("runs away after her death, all in a jumble: out of the picture or down into the tunnel, and fades", () => {
    const court = courtiers();
    const gone = court.map((courtier) =>
      courtierPose(courtier, { ...CALM, queen: null, fled: FLEE_SECONDS }),
    );
    // Each one is out of the picture, or gone down into the tunnel. Some run home.
    expect(gone.every((pose) => !inField(pose) || pose.opacity === 0)).toBe(true);
    expect(gone.some((pose) => pose.opacity === 0)).toBe(true);
    const halfway = court.map((courtier) =>
      courtierPose(courtier, { ...CALM, queen: null, fled: 0.8 }),
    );
    expect(halfway.some((pose) => pose.size > 0.5 && pose.size < 1)).toBe(true);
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
