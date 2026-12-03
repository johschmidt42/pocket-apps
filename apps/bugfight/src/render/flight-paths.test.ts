import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  chaseAt,
  circuitAt,
  danceAt,
  flightAt,
  LAND_TURN_SECONDS,
  stopsFlight,
  turnBetween,
  wanderAt,
  type Circuit,
  type MoveStyle,
  type StopPlan,
  type Wander,
} from "./flight-paths.ts";
import type { Point } from "./paint-shapes.ts";
import { wanderLoop } from "./workers.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

/** The distance of a point from the straight line through two points. */
function offLine(point: Point, from: Point, to: Point): number {
  const length = far(from, to) || 1;
  return (
    Math.abs((to.x - from.x) * (from.y - point.y) - (from.x - point.x) * (to.y - from.y)) / length
  );
}

const NONE = { least: 0, most: 0 };

function landPlan(move: Partial<MoveStyle>): StopPlan {
  return {
    stop: "land",
    seconds: { least: 1, most: 2 },
    heights: NONE,
    moves: [
      {
        kind: "bumble",
        share: 1,
        speed: { least: 120, most: 120 },
        bend: { least: 0.2, most: 0.2 },
        swing: { least: 10, most: 10 },
        turns: { least: 2, most: 2 },
        peak: 0.5,
        ...move,
      },
    ],
  };
}

const PLACES: Point[] = [
  { x: 100, y: 100 },
  { x: 300, y: 140 },
  { x: 260, y: 360 },
  { x: 80, y: 300 },
];

describe("a round of landings", () => {
  it("sits exactly on its place, at the height 0, with its wings folded", () => {
    const flight = stopsFlight(cosmeticRandom(1), PLACES, landPlan({}));
    for (const leg of flight.legs.filter((one) => one.kind === "land")) {
      for (const part of [0.01, 0.3, 0.7, 0.99]) {
        const motion = flightAt(flight, leg.start + part * leg.seconds);
        expect(motion.at).toEqual(leg.from);
        expect(motion.height).toBe(0);
        expect(motion.flap).toBeLessThan(0.5);
      }
    }
  });

  it("hops from one place to the next: up in the middle of the move, down at its ends", () => {
    const flight = stopsFlight(cosmeticRandom(2), PLACES, landPlan({}));
    const move = flight.legs[1]!;
    expect(move.kind).toBe("bumble");
    expect(flightAt(flight, move.start + move.seconds / 2).height).toBeCloseTo(0.5, 6);
    expect(flightAt(flight, move.start + 0.0001).height).toBeLessThan(0.01);
  });

  it("moves without jumps over its round, and turns its head before it flies on", () => {
    for (const kind of ["bumble", "loop", "dart", "glide"] as const) {
      const flight = stopsFlight(
        cosmeticRandom(3),
        PLACES,
        landPlan({ kind, bend: { least: 0.3, most: 0.3 } }),
      );
      const step = 1 / 240;
      let before = flightAt(flight, 0);
      for (let time = step; time < flight.seconds + 0.5; time += step) {
        const now = flightAt(flight, time);
        expect(far(before.at, now.at)).toBeLessThan(6);
        expect(Math.abs(now.height - before.height)).toBeLessThan(0.05);
        before = now;
      }
      // At the end of a landing, the head points to the way of the next move.
      const land = flight.legs[2]!;
      const next = flight.legs[3]!;
      const end = flightAt(flight, land.start + land.seconds - 0.001);
      expect(Math.abs(turnBetween(end.angle, next.angles.from))).toBeLessThan(0.02);
      // It turns only at the end: before, its head still points where it came from.
      const sitting = flightAt(flight, land.start + land.seconds - LAND_TURN_SECONDS - 0.05);
      expect(sitting.angle).toBeCloseTo(land.angles.from, 6);
    }
  });

  it("swings from side to side as a bumblebee, and makes tight loops as a fly", () => {
    const widest = (kind: "bumble" | "loop") => {
      const flight = stopsFlight(cosmeticRandom(4), PLACES, landPlan({ kind }));
      const move = flight.legs[1]!;
      let most = 0;
      for (let part = 0; part <= 1; part += 0.01) {
        const { at } = flightAt(flight, move.start + part * move.seconds);
        most = Math.max(most, offLine(at, move.from, move.to));
      }
      return most;
    };
    expect(widest("bumble")).toBeGreaterThan(5);
    expect(widest("bumble")).toBeLessThan(40);
    expect(widest("loop")).toBeGreaterThan(8);
  });

  it("chooses its ways of moving by their shares", () => {
    const plan: StopPlan = {
      ...landPlan({ kind: "dart", share: 0.7 }),
      moves: [
        { ...landPlan({ kind: "dart", share: 0.7 }).moves[0]! },
        { ...landPlan({ kind: "loop", share: 0.3 }).moves[0]! },
      ],
    };
    const places = Array.from({ length: 200 }, (_, index) => ({
      x: (index % 2) * 200,
      y: index * 10,
    }));
    const moves = stopsFlight(cosmeticRandom(5), places, plan).legs.filter(
      (leg) => leg.kind !== "land",
    );
    const darts = moves.filter((leg) => leg.kind === "dart").length;
    expect(darts / moves.length).toBeGreaterThan(0.55);
    expect(darts / moves.length).toBeLessThan(0.85);
  });

  it("moves in a dart, also with a plan that has no ways of moving", () => {
    const flight = stopsFlight(cosmeticRandom(6), PLACES, { ...landPlan({}), moves: [] });
    expect(flight.legs[1]!.kind).toBe("dart");
  });
});

function testWander(): Wander {
  return {
    loop: wanderLoop(cosmeticRandom(7), { x: 300, y: 300 }, 150, 6),
    speed: 80,
    start: 0,
    zig: { size: 14, length: 60 },
    beats: 5,
    glide: { every: 8, seconds: 1 },
    height: 0.7,
    phase: 0.2,
  };
}

describe("a butterfly", () => {
  it("wanders near its loop in a zig-zag, and stays near its home", () => {
    const wander = testWander();
    let most = 0;
    for (let time = 0; time < 30; time += 0.05) {
      const { at, height } = wanderAt(wander, time);
      const nearest = Math.min(...wander.loop.map((point) => far(point, at)));
      expect(nearest).toBeLessThan(wander.zig.size + 1);
      most = Math.max(most, nearest);
      expect(height).toBeGreaterThan(0.4);
      expect(height).toBeLessThan(1);
    }
    expect(most).toBeGreaterThan(wander.zig.size * 0.8);
  });

  it("beats its wings, and spreads them while it glides", () => {
    const wander = testWander();
    // The glide is from 6.4 to 7.4 seconds in each 8 seconds (its phase is 0.2 of 8 seconds).
    for (const time of [6.5, 7, 7.3]) expect(wanderAt(wander, time).flap).toBe(1);
    const flaps = Array.from({ length: 40 }, (_, index) => wanderAt(wander, 1 + index / 100).flap);
    expect(Math.min(...flaps)).toBeLessThan(0.25);
    expect(Math.max(...flaps)).toBeGreaterThan(0.95);
  });

  it("has a partner that chases it: behind it and around it", () => {
    const wander = testWander();
    const chase = { lag: 0.8, radius: 20, turns: 1 };
    for (let time = 1; time < 20; time += 0.37) {
      const partner = chaseAt(wander, chase, time);
      const leader = wanderAt(wander, time - chase.lag);
      expect(far(partner.at, leader.at)).toBeCloseTo(20, 6);
      // It flies at about the same height. Its wings do not beat in step with the leader.
      expect(Math.abs(partner.height - leader.height)).toBeLessThan(0.45);
    }
  });
});

describe("a fly under a lamp", () => {
  const circuit: Circuit = {
    corners: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ],
    speed: 50,
    start: 0,
    height: 0.8,
  };
  const total = 200 + Math.hypot(100, 100);

  it("flies on straight lines from corner to corner, and around again", () => {
    // On the first line: 1 second is 50 units.
    const first = circuitAt(circuit, 1);
    expect(first.at.x).toBeCloseTo(50, 6);
    expect(first.at.y).toBeCloseTo(0, 6);
    expect(first.angle).toBeCloseTo(0, 6);
    // On the second line, 30 units after the corner: the head points down the line.
    const second = circuitAt(circuit, 2.6);
    expect(second.at.x).toBeCloseTo(100, 6);
    expect(second.at.y).toBeCloseTo(30, 6);
    expect(second.angle).toBeCloseTo(Math.PI / 2, 6);
    const again = circuitAt(circuit, 1 + total / circuit.speed);
    expect(again.at.x).toBeCloseTo(50, 6);
  });

  it("turns its head sharply at a corner, with no jump", () => {
    const before = circuitAt(circuit, 1.8);
    const at = circuitAt(circuit, 2);
    const after = circuitAt(circuit, 2.2);
    expect(before.angle).toBeCloseTo(0, 6);
    expect(after.angle).toBeCloseTo(Math.PI / 2, 6);
    expect(at.angle).toBeCloseTo(Math.PI / 4, 1);
    let previous = circuitAt(circuit, 0).angle;
    for (let time = 0.01; time < total / circuit.speed; time += 0.01) {
      const angle = circuitAt(circuit, time).angle;
      expect(Math.abs(turnBetween(previous, angle))).toBeLessThan(0.5);
      previous = angle;
    }
  });

  it("is at a place, also with no corners", () => {
    expect(circuitAt({ ...circuit, corners: [] }, 1).at).toEqual({ x: 0, y: 0 });
  });
});

describe("a gnat", () => {
  it("dances on the spot and bobs up and down", () => {
    const dance = {
      center: { x: 50, y: 60 },
      reach: { x: 20, y: 15 },
      phases: [0.1, 0.2, 0.3, 0.4, 0.5],
    };
    const heights: number[] = [];
    for (let time = 0; time < 10; time += 0.05) {
      const { at, height } = danceAt(dance, time);
      expect(Math.abs(at.x - 50)).toBeLessThanOrEqual(20);
      expect(Math.abs(at.y - 60)).toBeLessThanOrEqual(15);
      heights.push(height);
    }
    expect(Math.min(...heights)).toBeLessThan(0.2);
    expect(Math.max(...heights)).toBeGreaterThan(0.8);
    expect(danceAt({ ...dance, phases: [] }, 1).flap).toBe(1);
  });
});
