import { describe, expect, it } from "vitest";
import type { WeaverLook } from "../content/greatweaver.ts";
import { greatWeaver, WEAVER_SIZE } from "./greatweaver.ts";
import type { FigureInput } from "./model.ts";
import { weaverCocoon, weaverling, weaverNet } from "./weaverprey.ts";

const INPUT: FigureInput = {
  time: 1.37,
  motion: "stand",
  motionTime: 0,
  lean: [0, 0],
  look: [0, 0],
  spots: 4,
};

const posed = (input: Partial<FigureInput>) => greatWeaver.pose({ ...INPUT, ...input });

/** Her feet at these places, in field units from her middle. */
const look = (feet: WeaverLook["feet"], young = 0): WeaverLook => ({
  feet,
  air: 0,
  sunk: 0,
  young,
});

const FEET: WeaverLook["feet"] = [150, 258, 222, 168, -150, -258, -222, -168].map((x, number) => ({
  x,
  y: [-272, -128, 62, 230][number % 4] ?? 0,
  lift: 0,
}));

const turnOf = (pose: ReturnType<typeof posed>, part: string) => pose.parts[part]?.turn?.[2] ?? 0;

describe("the figure of the Great Weaver", () => {
  it("her legs go to the places of her feet, the same on both sides", () => {
    const pose = posed({ weaver: look(FEET) });
    for (const number of [0, 1, 2, 3])
      expect(turnOf(pose, `leg-${String(number)}`)).toBeCloseTo(
        -turnOf(pose, `leg-${String(number + 4)}`),
        5,
      );
    // Without the places of the sim, for example in the gallery, she stands as at rest.
    expect(turnOf(posed({}), "leg-0")).toBeCloseTo(turnOf(pose, "leg-0"), 5);
    expect(turnOf(posed({ weaver: look([]) }), "leg-0")).toBeCloseTo(turnOf(pose, "leg-0"), 5);
    // A foot that comes nearer bends the knee more.
    const near = posed({ weaver: look(FEET.map(({ x, y }) => ({ x: x / 2, y: y / 2, lift: 1 }))) });
    expect(Math.abs(turnOf(near, "knee-0"))).toBeGreaterThan(Math.abs(turnOf(pose, "knee-0")));
  });

  it("her young sit on her back only when the sim says so", () => {
    const size = (young: number) =>
      [posed({ weaver: look(FEET, young) }).parts["riders-1"]?.grow].flat()[0];
    expect(size(0)).toBe(0);
    expect(size(1)).toBeCloseTo(1);
  });

  it("in her cry her fangs open wide, and a hit throws her back", () => {
    const jaw = (input: Partial<FigureInput>) => Math.abs(turnOf(posed(input), "jaw-right"));
    expect(jaw({ motion: "roar", motionTime: 1 })).toBeGreaterThan(jaw({}) + 0.2);
    expect(posed({ hurt: 1 }).parts.body?.move?.[1]).toBeGreaterThan(
      posed({}).parts.body?.move?.[1] ?? 0,
    );
    expect(posed({ hurt: 1 }).flash).toBeGreaterThan(0.2);
  });

  it("each motion moves many parts, in each phase", () => {
    for (const { name, seconds } of greatWeaver.motions)
      for (const part of [0.05, 0.3, 0.7]) {
        const motionTime = part * (seconds ?? 1);
        const pose = posed({ motion: name, motionTime, angry: true, weaver: look(FEET, 1) });
        expect(Object.keys(pose.parts).length).toBeGreaterThan(20);
      }
  });

  it("dies: she lets the threads go, falls into the shaft, and is gone", () => {
    const size = (motionTime: number) => {
      const grow = posed({ motion: "death", motionTime }).parts.figure?.grow;
      return typeof grow === "number" ? grow : (grow?.[0] ?? 1);
    };
    expect(size(1)).toBeLessThan(WEAVER_SIZE);
    expect(size(1.5)).toBeLessThan(size(1) / 1.5);
    expect(size(2.5)).toBe(0);
  });
});

describe("her nets, her cocoons and her young", () => {
  it.each([weaverNet, weaverCocoon, weaverling])(
    "$name flashes at a hit and bursts at its end",
    (figure) => {
      const flash = (motion: string, motionTime = 0) =>
        figure.pose({ ...INPUT, motion, motionTime }).flash;
      for (const { name } of figure.motions)
        expect(flash(name) > 0.3).toBe(name === "hit" || name === "death");
      const gone = figure.pose({ ...INPUT, motion: "death", motionTime: 1 }).parts.figure?.grow;
      expect(gone).toBeCloseTo(0);
    },
  );

  it("a ripe cocoon is larger than a new one", () => {
    const size = (ripe: number) =>
      [
        weaverCocoon.pose({ ...INPUT, time: 0, motion: "ripen", ripe }).parts.figure?.grow,
      ].flat()[0] ?? 1;
    expect(size(1)).toBeGreaterThan(size(0));
  });
});
