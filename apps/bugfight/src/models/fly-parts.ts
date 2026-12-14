import type { Part } from "./model.ts";
import type { Vec3 } from "./pose.ts";

// The parts that the flies of the cream cake share: the Lord of the Flies (`flylord.ts`) and his courtiers
// (`courtier.ts`). A fly has only two wings, and its mouth is a trunk with a sponge at its end.

const WING = "#cfe0ee";
const VEIN = "#6d7f99";

/** The right wing of a fly: clear, with dark veins. Its joint is at its root. At rest it lies back and a little out. */
export function flyWing({ at, length, width }: { at: Vec3; length: number; width: number }): Part {
  return {
    name: "wing-right",
    at,
    turn: [0, 0, -0.5],
    shape: { kind: "sphere", size: [width, length / 2, 0.6] },
    shapeAt: [width * 0.35, length / 2, 0],
    color: WING,
    surface: "wing",
    parts: [
      // The strong vein at the front edge, three fine ones, and two across.
      { x: 1.18, y: 0.42, turn: -0.1, long: 0.74, radius: 0.036 },
      { x: 0.72, y: 0.46, turn: -0.06, long: 0.78, radius: 0.022 },
      { x: 0.24, y: 0.48, turn: 0.06, long: 0.74, radius: 0.022 },
      { x: -0.16, y: 0.4, turn: 0.2, long: 0.5, radius: 0.02 },
      { x: 0.5, y: 0.6, turn: 1.4, long: 0.12, radius: 0.02 },
      { x: 0.06, y: 0.5, turn: 1.2, long: 0.1, radius: 0.02 },
    ].map(({ x, y, turn, long, radius }, index): Part => ({
      name: `vein-${String(index)}-right`,
      at: [x * width, y * length, 0.5],
      turn: [0, 0, turn],
      shape: { kind: "capsule", radius: radius * length * 0.6, length: long * length },
      color: VEIN,
      outline: false,
    })),
  };
}

/** The colors of a trunk with a sponge. */
export type SpongeLook = { trunk: string; pad: string; rim: string; throat: string };

/**
 * The mouth of a fly: a trunk that grows along -y, and a soft pad with two lobes at its end. The part "throat" is the
 * dark hole in the pad: it has no size at rest, and it opens in a cry.
 */
export function sponge(look: SpongeLook, at: Vec3): Part {
  return {
    name: "trunk",
    at,
    shape: { kind: "capsule", radius: 2.9, length: 9 },
    shapeAt: [0, -5, 0],
    color: look.trunk,
    shine: 0.5,
    parts: [
      {
        name: "pad",
        at: [0, -11.5, 0.6],
        parts: [
          ...[-1, 1].map((side): Part => ({
            name: `lobe-${String(side + 1)}`,
            at: [side * 2.7, 0, 0],
            turn: [0, 0, side * 0.3],
            shape: { kind: "sphere", size: [4.4, 3.4, 3] },
            color: look.pad,
            surface: "soft",
            shine: 0.6,
            parts: [-1, 1].map((line): Part => ({
              name: `groove-${String(side + 1)}-${String(line + 1)}`,
              at: [line * 1.3, -0.4, 2.7],
              shape: { kind: "capsule", radius: 0.35, length: 3.2 },
              color: look.rim,
              outline: false,
            })),
          })),
          {
            name: "throat",
            at: [0, -0.2, 4.4],
            shape: { kind: "sphere", size: [4.4, 2.9, 0.8] },
            color: look.throat,
            surface: "flat",
            outline: false,
          },
        ],
      },
    ],
  };
}
