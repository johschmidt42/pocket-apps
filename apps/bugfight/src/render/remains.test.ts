import { describe, expect, it } from "vitest";
import { ant } from "../models/ant.ts";
import { partNames } from "../models/model.ts";
import { lookOf } from "./enemy-looks.ts";
import {
  fadeOf,
  fallSize,
  flown,
  partsToLose,
  pieceOf,
  REMAINS,
  REMAINS_LOOK,
  remainsOf,
  spreadOf,
  tiltOf,
} from "./remains.ts";

describe("the remains of the enemies", () => {
  it("names only parts that the figure of each kind has, and the wings first", () => {
    for (const [kind, remains] of Object.entries(REMAINS)) {
      const names = partNames(lookOf(kind as keyof typeof REMAINS).figure.spec.root);
      for (const part of remains.loose) expect(names, `${kind} ${part}`).toContain(part);
      for (const part of remains.wings) expect(remains.loose).toContain(part);
    }
    expect(remainsOf("ant")?.stain).toBe("juice");
    expect(remainsOf("wasp")).toBeNull();
  });

  it("tears off each part once, and no more than it asks for", () => {
    const parts = ["a", "b", "c"];
    const always = () => 0.99;
    expect(partsToLose(parts, new Set(["b"]), 5, always)).toEqual(["c", "a"]);
    expect(partsToLose(parts, new Set(), 1, () => 0)).toEqual(["a"]);
    expect(partsToLose(parts, new Set(parts), 2, always)).toEqual([]);
  });

  it("tilts an enemy to the side of the wings that it lost", () => {
    const remains = remainsOf("ant")!;
    expect(tiltOf(remains, new Set())).toBe(0);
    expect(tiltOf(remains, new Set(["wing-right"]))).toBeCloseTo(-REMAINS_LOOK.tilt);
    expect(tiltOf(remains, new Set(["wing-right", "wing-left", "leg-mid-left"]))).toBeCloseTo(0);
  });

  it("lets a part fly away slower and slower, smaller as it falls, and stop on the ground", () => {
    const { flySeconds, landedSize } = REMAINS_LOOK;
    expect(flown(200, 0)).toBe(0);
    const half = flown(200, flySeconds / 2);
    expect(flown(200, flySeconds) - half).toBeLessThan(half);
    expect(flown(200, flySeconds * 3)).toBe(flown(200, flySeconds));
    expect(fallSize(0)).toBe(1);
    expect(fallSize(flySeconds)).toBeCloseTo(landedSize);
    expect(fallSize(flySeconds * 2)).toBeCloseTo(landedSize);
  });

  it("spreads a stain fast at first, and fades a thing after its time", () => {
    expect(spreadOf(-1)).toBe(0);
    expect(spreadOf(REMAINS_LOOK.spreadSeconds / 2)).toBeGreaterThan(0.5);
    expect(spreadOf(REMAINS_LOOK.spreadSeconds)).toBe(1);
    expect(fadeOf(2, 3, 1)).toBe(1);
    expect(fadeOf(3.5, 3, 1)).toBeCloseTo(0.5);
    expect(fadeOf(5, 3, 1)).toBe(0);
  });

  it("makes a figure of one part, with its children, at the middle", () => {
    const leg = pieceOf(ant, "leg-front-right")!;
    expect(partNames(leg.spec.root)).toEqual(["piece", "leg-front-right", "shin-front-right"]);
    const part = leg.spec.root.parts![0]!;
    expect([part.at, part.turn]).toEqual([undefined, undefined]);
    expect(
      leg.pose({ time: 0, motion: "still", motionTime: 0, lean: [0, 0], look: [0, 0], spots: 0 }),
    ).toEqual({
      parts: {},
      flash: 0,
    });
    // The same figure each time, and none for a part that the ant does not have.
    expect(pieceOf(ant, "leg-front-right")).toBe(leg);
    expect(pieceOf(ant, "tail")).toBeNull();
  });
});
