import { describe, expect, test } from "vitest";
import { FIGURES } from "./figures.ts";
import type { WeaponName } from "../content/weapons.ts";
import { GAIN_DELAY, gainGrow, mirror, partNames, type FigureInput } from "./model.ts";
import { sevenFigure } from "./seven-looks.ts";
import { WEAPON_PARTS } from "./seven.ts";

const INPUT: FigureInput = {
  time: 1.37,
  motion: "hover",
  motionTime: 0,
  lean: [0.6, -0.4],
  look: [0.5, -0.5],
  spots: 4,
};

describe.each(FIGURES)("the figure $name", (figure) => {
  const names = partNames(figure.spec.root);

  test("has a unique name for each part", () => {
    expect(new Set(names).size).toBe(names.length);
  });

  test("has a left part for each right part", () => {
    for (const name of names.filter((name) => name.includes("right"))) {
      expect(names).toContain(name.replace("right", "left"));
    }
  });

  test("starts with a motion that repeats, and each other motion has a length or repeats", () => {
    expect(figure.motions[0]?.seconds).toBeNull();
    for (const motion of figure.motions) {
      expect(motion.seconds === null || motion.seconds > 0).toBe(true);
    }
  });

  test.each(figure.motions)(
    "the motion $name moves only parts that exist, with real numbers",
    (motion) => {
      const length = motion.seconds ?? 1;
      for (let step = 0; step <= 20; step++) {
        const motionTime = (length * step) / 20;
        const pose = figure.pose({
          ...INPUT,
          motion: motion.name,
          motionTime,
          time: 1.37 + motionTime,
        });
        expect(pose.flash).toBeGreaterThanOrEqual(0);
        expect(pose.flash).toBeLessThanOrEqual(1);
        for (const [name, part] of Object.entries(pose.parts)) {
          expect(names).toContain(name);
          const numbers = [part.turn, part.move, part.grow]
            .flat()
            .filter((number) => number !== undefined);
          expect(numbers.every((number) => Number.isFinite(number))).toBe(true);
        }
      }
    },
  );

  test("an unknown motion gives the base motion", () => {
    const unknown = figure.pose({ ...INPUT, motion: "no-such-motion" });
    expect(unknown).toEqual(figure.pose(INPUT));
  });
});

test("Seven hides the spots that he lost, the spot in the middle last", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven");
  const hidden = (spots: number) =>
    Object.entries(seven?.pose({ ...INPUT, spots }).parts ?? {})
      .filter(([name, part]) => name.startsWith("spot-") && part.grow !== undefined)
      .filter(([, part]) => [part.grow].flat().every((size) => size === 0))
      .map(([name]) => name);
  expect(hidden(7)).toEqual([]);
  expect(hidden(6)).toEqual(["spot-right-3"]);
  expect(hidden(1)).toHaveLength(6);
  expect(hidden(1)).not.toContain("spot-center-right");
  // The spot in the middle has two halves, one on each wing cover. They go together.
  expect(hidden(0)).toEqual(expect.arrayContaining(["spot-center-right", "spot-center-left"]));
});

test("Seven carries his weapon between the open wing covers, and under the closed ones", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven");
  const lift = (motion: string, weapon: "seeds" | "spray") =>
    seven?.pose({ ...INPUT, motion, weapon }).parts[weapon === "seeds" ? "drum" : "tank"]
      ?.move?.[2] ?? 0;
  expect(lift("hover", "seeds")).toBe(0);
  expect(lift("perch", "seeds")).toBeLessThan(-5);
  expect(lift("perch", "spray")).toBeLessThan(-5);
});

/** The size of a part in x: a pose can give one number or three. */
const sizeOf = (grow: number | [number, number, number] | undefined) =>
  grow === undefined ? undefined : [grow].flat()[0];

test("Seven shows the pressure of his tank with the gas in it, and blinks red while the tank is locked", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven")!;
  const parts = (input: Partial<FigureInput>) =>
    seven.pose({ ...INPUT, weapon: "spray", ...input }).parts;
  expect(parts({})["tank-gas"]?.grow).toEqual([1, 1, 1]);
  expect(parts({ pressure: 0.4 })["tank-gas"]?.grow).toEqual([1, 0.4, 1]);
  // The back end of the gas stays in its place: the gas moves back by half of what it lost.
  expect(parts({ pressure: 0.4 })["tank-gas"]?.move?.[1]).toBeLessThan(0);
  expect(sizeOf(parts({ pressure: 0 })["tank-gas"]?.grow)).toBe(0);
  expect(sizeOf(parts({})["tank-alarm"]?.grow)).toBe(0);
  // A locked tank blinks: the red light is on for one half of each blink, off for the other half.
  const alarm = [0, 0.2].map((time) => sizeOf(parts({ locked: true, time })["tank-alarm"]?.grow));
  expect(alarm).toEqual([1, 0]);
});

test("Seven's last spots beat as a heart when he has few left", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven")!;
  // At this time, the first beat is at its peak.
  const center = (spots: number) =>
    sizeOf(seven.pose({ ...INPUT, spots, time: 0.07 / 1.25 }).parts["spot-center-right"]?.grow);
  expect(center(3)).toBeUndefined();
  expect(center(2)).toBeGreaterThan(1.4);
  expect(center(1)).toBeGreaterThan(1.4);
});

test("Seven's new weapon pops up and settles", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven")!;
  const drum = (switched: number | undefined) =>
    sizeOf(
      seven.pose({ ...INPUT, weapon: "seeds", ...(switched === undefined ? {} : { switched }) })
        .parts.drum?.grow,
    );
  expect(drum(0)).toBeLessThan(1);
  expect(drum(0.12)).toBeGreaterThan(1.3);
  expect(drum(1) ?? 1).toBe(1);
  expect(drum(undefined) ?? 1).toBe(1);
  // Each weapon pops with parts that exist in the figure.
  const names = partNames(seven.spec.root);
  for (const [weapon, parts] of Object.entries(WEAPON_PARTS)) {
    const pose = seven.pose({ ...INPUT, weapon: weapon as WeaponName, switched: 0.12 }).parts;
    for (const part of parts) {
      expect(names).toContain(part);
      expect(sizeOf(pose[part]?.grow)).toBeGreaterThan(1.3);
    }
  }
});

test("the mirror picture of a part has the other side in each name and the other sign in x", () => {
  const left = mirror({
    name: "leg-right",
    at: [3, 1, 2],
    turn: [0.1, 0.2, 0.3],
    face: [1, 0, 0],
    shape: { kind: "half", size: [2, 3, 4] },
    shapeAt: [5, 0, 0],
    shapeTurn: [0, 1, 1],
    parts: [{ name: "foot-right", at: [1, 1, 1] }],
  });
  expect(left).toEqual({
    name: "leg-left",
    at: [-3, 1, 2],
    turn: [0.1, -0.2, -0.3],
    face: [-1, 0, 0],
    shape: { kind: "half", size: [-2, 3, 4] },
    shapeAt: [-5, 0, 0],
    shapeTurn: [0, -1, -1],
    parts: [{ name: "foot-left", at: [-1, 1, 1] }],
  });
});

test("Seven has the attachment on his gun, and the wheel of the crank turns", () => {
  const seven = FIGURES.find((figure) => figure.name === "seven")!;
  const partsWith = (top: "none" | "fan" | "crank") =>
    seven.pose({ ...INPUT, weapon: "seeds", top, crankTurn: 1.5 }).parts;
  const shown = (top: "none" | "fan" | "crank") =>
    ["top-fan", "top-crank"].filter((part) => String(partsWith(top)[part]!.grow) !== "0,0,0");
  expect(["none", "fan", "crank"].map((top) => shown(top as "fan"))).toEqual([
    [],
    ["top-fan"],
    ["top-crank"],
  ]);
  expect(partsWith("crank")["top-wheel"]!.turn).toEqual([0, 0, 1.5]);
});

test("Seven pops a spot that came back, in both looks: hidden first, then large, then normal", () => {
  expect(gainGrow(0)).toBe(0);
  expect(gainGrow(GAIN_DELAY + 0.12)).toBeCloseTo(2);
  expect(gainGrow(GAIN_DELAY + 0.23)).toBeCloseTo(1.5);
  expect(gainGrow(GAIN_DELAY + 1)).toBe(1);
  for (const look of ["new", "classic"] as const) {
    const seven = sevenFigure(look, "red");
    const popping = (spotGain?: number) =>
      Object.entries(
        seven.pose({ ...INPUT, spots: 6, ...(spotGain === undefined ? {} : { spotGain }) }).parts,
      )
        .filter(
          ([name, part]) =>
            name.startsWith("spot-") &&
            [part.grow].flat().some((size) => size !== undefined && size > 1.5),
        )
        .map(([name]) => name);
    expect(popping()).toEqual([]);
    expect(popping(GAIN_DELAY + 0.12).length).toBeGreaterThan(0);
  }
});
