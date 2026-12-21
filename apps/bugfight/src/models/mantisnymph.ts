import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { pair } from "./model.ts";
import { addPoses, bothSides, ease, wave } from "./pose.ts";

// A nymph of the praying mantis, seen from above: a tiny mantis with no wings, pale green, with a large head and large
// dark eyes. It hops. Its head is at +y.

const GREEN = "#a9c46a";
const GREEN_DARK = "#6f8c3c";
const EYE = "#2b2a22";
const GLINT = "#f4f1df";

/** A thin leg: its two parts. The angles are for the right side (0 is to the front, negative is to its right). */
function leg(
  name: string,
  at: [number, number, number],
  turn: number,
  knee: number,
  long: number,
): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.9, length: long },
    shapeAt: [0, long / 2, 0],
    color: GREEN,
    outline: false,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 0.7, length: long },
        shapeAt: [0, long / 2, 0],
        color: GREEN_DARK,
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("mid", [3, 2, 0], -1.25, 0.9, 10)),
        ...pair(leg("rear", [3, -3, 0], -2.2, -0.7, 11)),
        {
          name: "abdomen",
          at: [0, -12, 0],
          turn: [0.25, 0, 0],
          shape: { kind: "sphere", size: [5, 11, 4] },
          color: GREEN,
          surface: "soft",
        },
        {
          name: "thorax",
          at: [0, 2, 1],
          shape: { kind: "capsule", radius: 2.6, length: 10 },
          color: GREEN,
        },
        ...pair({
          name: "arm-right",
          at: [2, 8, 1.5],
          turn: [0, 0, -0.15],
          shape: { kind: "capsule", radius: 1.5, length: 6 },
          shapeAt: [0, 3, 0],
          color: GREEN,
          parts: [
            {
              name: "claw-right",
              at: [0, 7, 0],
              turn: [0, 0, 2.6],
              shape: { kind: "capsule", radius: 1.1, length: 5 },
              shapeAt: [0, 2.5, 0],
              color: GREEN_DARK,
              outline: false,
            },
          ],
        }),
        {
          name: "head",
          at: [0, 13, 2],
          shape: { kind: "sphere", size: [7, 4.6, 3.6] },
          color: GREEN,
          surface: "soft",
          parts: [
            ...pair({
              name: "eye-right",
              at: [5.4, 0.6, 1.4],
              shape: { kind: "sphere", size: [2.8, 3, 2.6] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "glint-right",
                  at: [-0.6, 0.8, 2.2],
                  shape: { kind: "sphere", size: [0.8, 0.8, 0.4] },
                  color: GLINT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "antenna-right",
              at: [1.4, 3.6, 1],
              turn: [0, 0, -0.35],
              shape: { kind: "capsule", radius: 0.35, length: 10 },
              shapeAt: [0, 5, 0],
              color: GREEN_DARK,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** "hop": its hops, with its legs that kick. "hatch": it comes out of the egg case, crumpled and pale. */
function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  if (input.motion === "death") {
    const out = ease(motionTime / 0.3);
    return { parts: { figure: { grow: 1 - 0.7 * out, turn: [0, 0, 2 * out] } }, flash: 1 - out };
  }
  const hop = (time * 3.3) % 1;
  const air = Math.sin(hop * Math.PI);
  const kick = 1 - hop;
  const hatch = input.motion === "hatch" ? 1 - ease(motionTime / 0.4) : 0;
  return {
    parts: addPoses(
      {
        body: { move: [0, 0, 6 * air], grow: (1 + 0.12 * air) * (1 - 0.35 * hatch) },
        abdomen: { turn: [0.25 * air, 0, wave(time, 2) * 0.1] },
      },
      bothSides("leg-rear-right", { turn: [0, 0, 0.6 * kick] }),
      bothSides("shin-rear-right", { turn: [0, 0, -0.5 * kick] }),
      bothSides("leg-mid-right", { turn: [0, 0, -0.3 * air] }),
      bothSides("antenna-right", { turn: [0, 0, wave(time, 3) * 0.2] }),
      bothSides("claw-right", { turn: [0, 0, 0.3 * air] }),
    ),
    flash: 0.4 * hatch,
  };
}

export const mantisNymph: Figure = {
  name: "mantisnymph",
  label: "Fangschrecken-Nymphe",
  spec: { root },
  motions: [
    { name: "hop", label: "Hüpfen", seconds: null },
    { name: "hatch", label: "Schlüpfen", seconds: 0.4 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
