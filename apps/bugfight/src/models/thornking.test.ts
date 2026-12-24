import { describe, expect, it } from "vitest";
import type { ThornLook } from "../content/thornking.ts";
import type { FigureInput } from "./model.ts";
import { thornKing } from "./thornking.ts";

const INPUT: FigureInput = {
  time: 1.37,
  motion: "guard",
  motionTime: 0,
  lean: [0, 0],
  look: [0, 0],
  spots: 4,
};
const STAND: ThornLook = {
  ...{ head: 0, snout: 1, quills: 0, waves: [], curl: 0, roll: 0 },
  ...{ belly: 0, dug: 0, glow: 0, tickle: 0, cover: 0 },
};

const posed = (input: Partial<FigureInput>) => thornKing.pose({ ...INPUT, ...input });
const shaped = (look: Partial<ThornLook>, input: Partial<FigureInput> = {}) =>
  posed({ ...input, thorns: { ...STAND, ...look } });

/** The names of the parts that a pose hides. */
const hiddenIn = (pose: ReturnType<typeof posed>) =>
  Object.entries(pose.parts)
    .filter(([, { grow }]) => grow !== undefined && [grow].flat().every((size) => size === 0))
    .map(([name]) => name);

describe("the figure of the Thorn King", () => {
  it("stands on his feet: his belly, his ball and the heap do not show", () => {
    const hidden = hiddenIn(shaped({}));
    expect(hidden).toEqual(expect.arrayContaining(["belly", "ballcore", "heap", "peep"]));
    expect(hidden).not.toContain("head");
    expect(hidden).not.toContain("apple");
  });

  it("as a ball he has no head and no feet, and the apple goes around with the roll", () => {
    const up = hiddenIn(shaped({ curl: 1, snout: 0, roll: 0 }));
    expect(up).toEqual(expect.arrayContaining(["head", "under", "core"]));
    expect(up).not.toContain("apple");
    expect(hiddenIn(shaped({ curl: 1, snout: 0, roll: Math.PI }))).toContain("apple");
  });

  it("on his back he shows his belly, and nothing sticks on it", () => {
    const hidden = hiddenIn(shaped({ belly: 1 }, { motion: "flipped" }));
    expect(hidden).not.toContain("belly");
    expect(hidden).toEqual(expect.arrayContaining(["under", "apple"]));
  });

  it("under the leaves, only his crown is left", () => {
    const pose = shaped({ dug: 1, snout: 0, cover: 1, quills: 1 }, { motion: "hunt" });
    expect(hiddenIn(pose)).toEqual(expect.arrayContaining(["head", "under", "core", "apple"]));
    expect(hiddenIn(pose)).not.toContain("heap");
    expect(pose.thorns).toMatchObject({ dug: 1, cover: 1 });
  });

  it("the eye in the dark opens in his entrance", () => {
    expect(hiddenIn(posed({ motion: "notice", motionTime: 0 }))).toContain("peep");
    const open = hiddenIn(posed({ motion: "notice", motionTime: 1.1 }));
    expect(open).not.toContain("peep");
    expect(open).not.toContain("peep-eye");
  });

  it("gives his spines the waves of the sim, and turns his head to Seven", () => {
    const waves = [{ at: 0.2, turn: 0 }];
    expect(shaped({ waves }).thorns?.waves).toEqual(waves);
    expect(shaped({ head: 0.4 }).parts.head?.turn?.[2]).toBeCloseTo(0.4);
  });

  it("a hit throws his head back and makes him flash", () => {
    const y = (hurt: number) => shaped({}, { hurt }).parts.head?.move?.[1] ?? 0;
    expect(y(1)).toBeGreaterThan(y(0));
    expect(shaped({}, { hurt: 1 }).flash).toBeGreaterThan(0);
  });

  it("dies: his spines stand up, fall in a wave, and at the blast he is gone", () => {
    const at = (motionTime: number) => posed({ motion: "death", motionTime });
    expect(at(0.4).thorns?.quills).toBe(1);
    expect(at(1.1).thorns?.waves).toHaveLength(1);
    expect(at(1.7).thorns?.quills).toBe(0);
    expect(at(1.85).parts.figure?.grow).toEqual([0, 0, 0]);
  });

  it("has a pose at each moment of each of his motions", () => {
    for (const { name } of thornKing.motions)
      for (const motionTime of [0, 0.3, 0.9, 1.6]) {
        const { parts, thorns } = posed({ motion: name, motionTime, angry: true, mad: 1 });
        expect(Object.keys(parts).length).toBeGreaterThan(8);
        const numbers = Object.values(parts).flatMap(({ move, turn, grow }) =>
          [move, turn, grow].flat(),
        );
        expect(numbers.every((value) => value === undefined || Number.isFinite(value))).toBe(true);
        expect(thorns).toBeDefined();
      }
  });
});
