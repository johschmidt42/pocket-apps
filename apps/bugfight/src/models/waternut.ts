import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { ease, wave } from "./pose.ts";

// A water caltrop ("Wassernuss", Trapa natans) from above: the black, hard fruit of a water plant. It has four horns with
// barbs: two long ones to the sides, which bend as the horns of a bull, and two short ones. No stone breaks its shell.

const SHELL = "#4b3344";
const RIDGE = "#8a6379";
const DARK = "#2b1b29";
const HORN = "#5d4053";
const TIP = "#f2d9c4";
const CROWN = "#b58a6a";

/** A horn out of two bent parts, with a pale tip and a barb. */
function horn(name: string, at: [number, number], turn: number, size: number): Part {
  return {
    name: `horn-${name}-right`,
    at: [at[0], at[1], 0],
    turn: [0, 0, turn],
    shape: { kind: "cone", radius: 10 * size, length: 24 * size },
    shapeAt: [0, 9 * size, 0],
    color: HORN,
    parts: [
      {
        name: `bend-${name}-right`,
        at: [0, 16 * size, 0],
        turn: [0, 0, 0.75],
        shape: { kind: "cone", radius: 5.6 * size, length: 21 * size },
        shapeAt: [0, 8 * size, 0],
        color: HORN,
        parts: [
          {
            name: `tip-${name}-right`,
            at: [0, 15.5 * size, 0.5],
            shape: { kind: "cone", radius: 2.9 * size, length: 11 * size },
            color: TIP,
          },
        ],
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "nut",
      parts: [
        ...pair(horn("long", [17, 4], -1.25, 1.18)),
        ...pair(horn("short", [10, -13], -2.5, 0.72)),
        {
          name: "shell",
          shape: { kind: "sphere", size: [25, 21, 17] },
          color: SHELL,
          shine: 0.9,
          parts: [
            ...pair({
              name: "ridge-right",
              at: [11, 1, 12],
              turn: [0, 0, 0.35],
              shape: { kind: "capsule", radius: 2.1, length: 19 },
              color: RIDGE,
              outline: false,
            }),
            ...pair({
              name: "groove-right",
              at: [5.5, -1, 15],
              turn: [0, 0, 0.16],
              shape: { kind: "capsule", radius: 1.4, length: 20 },
              color: DARK,
              outline: false,
            }),
            {
              name: "crown",
              at: [0, 6, 15.5],
              shape: { kind: "torus", radius: 5, tube: 1.9 },
              color: CROWN,
              outline: false,
              parts: [
                {
                  name: "pit",
                  shape: { kind: "sphere", size: [4.2, 4.2, 1.2] },
                  color: DARK,
                  outline: false,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const { time, motion, motionTime } = input;
  const dent = input.hurt ?? (motion === "hit" ? 1 - ease(motionTime / 0.2) : 0);
  const gone = motion === "death" ? ease(motionTime / 0.4) : 0;
  return {
    parts: {
      nut: {
        turn: [
          wave(time, 0.31) * 0.14 + dent * 0.25,
          wave(time, 0.23, 0.2) * 0.18,
          wave(time, 0.09) * 0.5,
        ],
        grow: (1 + wave(time, 0.5) * 0.02 - dent * 0.08) * (1 - gone),
      },
    },
    flash: dent * 0.35,
  };
}

export const waternut: Figure = {
  name: "waternut",
  label: "Wassernuss",
  spec: { root },
  motions: [
    { name: "drift", label: "Treiben", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.4 },
  ],
  pose,
};
