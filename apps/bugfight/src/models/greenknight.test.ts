import { describe, expect, it } from "vitest";
import { greenKnight } from "./greenknight.ts";
import { knightShield } from "./knightshield.ts";
import { knightSquire } from "./knightsquire.ts";
import type { FigureInput } from "./model.ts";

const WHOLE = { helm: 0, collar: 0, right: 0, left: 0, croup: 0 };
const INPUT: FigureInput = {
  time: 1.37,
  motion: "guard",
  motionTime: 0,
  lean: [0, 0],
  look: [0, 0],
  spots: 4,
};

/** The names of the parts that a pose hides. */
const hiddenIn = (pose: ReturnType<typeof greenKnight.pose>) =>
  Object.entries(pose.parts)
    .filter(([, { grow }]) => grow !== undefined && [grow].flat().every((size) => size === 0))
    .map(([name]) => name);

const posed = (input: Partial<FigureInput>) => greenKnight.pose({ ...INPUT, ...input });

describe("the figure of the Green Knight", () => {
  it("shows one picture of each plate, and none after it broke off: the spike goes with the helmet", () => {
    const whole = hiddenIn(posed({ knight: { head: 0, air: 0, plates: WHOLE } }));
    expect(whole).not.toContain("plate-helm-0");
    expect(whole).toContain("plate-helm-1");
    expect(whole).not.toContain("spike");
    const worn = hiddenIn(
      posed({ knight: { head: 0, air: 0, plates: { ...WHOLE, helm: 3, collar: 2 } } }),
    );
    expect(worn).toEqual(expect.arrayContaining(["plate-helm-0", "plate-helm-1", "plate-helm-2"]));
    expect(worn).toContain("spike");
    expect(worn).not.toContain("plate-collar-2");
  });

  it("one of his lances is broken in phase 5", () => {
    expect(hiddenIn(posed({}))).not.toContain("lance-2-left");
    expect(hiddenIn(posed({ wear: 1 }))).toContain("lance-2-left");
  });

  it("turns his head to Seven, and a hit throws it back", () => {
    const head = (input: Partial<FigureInput>) => posed(input).parts.head;
    const turned = head({ knight: { head: 0.8, air: 0, plates: WHOLE } })?.turn?.[2] ?? 0;
    expect(turned - (head({})?.turn?.[2] ?? 0)).toBeCloseTo(0.8);
    expect(head({ hurt: 1 })?.move?.[1]).toBeGreaterThan(head({})?.move?.[1] ?? 0);
    expect(posed({ hurt: 1 }).flash).toBeGreaterThan(0.2);
  });

  it("dies without his armor", () => {
    const hidden = hiddenIn(posed({ motion: "death", motionTime: 0.5 }));
    expect(hidden).toEqual(expect.arrayContaining(["plate-helm-0", "plate-croup-2", "spike"]));
  });

  it("is angry in the later phases, in each of his motions", () => {
    for (const { name, seconds } of greenKnight.motions) {
      const pose = posed({ motion: name, motionTime: (seconds ?? 1) / 2, angry: true, mad: 1 });
      expect(Object.keys(pose.parts).length).toBeGreaterThan(10);
    }
  });
});

describe("his shield and his squires", () => {
  it.each([
    [0, 0],
    [0.4, 1],
    [0.9, 2],
  ])("the shield with the wear %f shows its picture %i", (wear, stage) => {
    for (const motion of ["hold", "spin", "hit"]) {
      const hidden = hiddenIn(knightShield.pose({ ...INPUT, motion, wear, motionTime: 0.1 }));
      expect(hidden).toHaveLength(2);
      expect(hidden).not.toContain(`shield-${String(stage)}`);
    }
  });

  it("a stone makes the shield and a squire flash", () => {
    const flash = (figure: typeof greenKnight, motion: string) =>
      figure.pose({ ...INPUT, motion }).flash;
    for (const figure of [knightShield, knightSquire]) {
      expect(flash(figure, "hit")).toBeGreaterThan(0.3);
      expect(flash(figure, figure.motions[0]!.name)).toBe(0);
    }
  });
});
