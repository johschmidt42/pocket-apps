import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { wave } from "./pose.ts";

// The things on the workbench of the workshop (`render/workbench-view.ts`): each offer of the mechanic is a thing that
// the player buys. A glowing cherry stone for the strength, a drum full of stones for a larger magazine, and a pot of
// black paint with a brush for a spot of Seven.

/** A thing on the workbench floats a little: it calls the player. */
function float(input: FigureInput): FigurePose {
  return { parts: { body: { move: [0, wave(input.time, 0.6) * 1.2, 0] } }, flash: 0 };
}

/** The one motion of a thing. */
const MOTIONS = [{ name: "idle", label: "Ruhe", seconds: null }];

/** The strength: a cherry stone with a hot glowing heart. Its stones hit harder. */
const glowStone: Part = {
  name: "body",
  parts: [
    {
      name: "stone",
      shape: { kind: "sphere", size: [9, 11.5, 8.5] },
      color: "#e9b56c",
      shine: 0.7,
      parts: [
        {
          name: "seam",
          at: [0, 0, 8.2],
          shape: { kind: "capsule", radius: 0.7, length: 18 },
          color: "#a8742e",
          outline: false,
        },
        {
          name: "heart",
          at: [0, -1, 6.5],
          shape: { kind: "sphere", size: [4.5, 6, 2.5] },
          color: "#ff8a1c",
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "heart-core",
              at: [0, 0, 1.5],
              shape: { kind: "sphere", size: [2.2, 3.2, 1.2] },
              color: "#fff1a8",
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** A band of the drum. */
function band(name: string, y: number): Part {
  return {
    name,
    at: [0, y, 0],
    turn: [Math.PI / 2, 0, 0],
    shape: { kind: "torus", radius: 10.4, tube: 1.3 },
    color: "#5a3a14",
  };
}

/** The magazine: a drum of wood with dark bands, full of cherry stones that peek out of its top. */
const drum: Part = {
  name: "body",
  parts: [
    {
      name: "drum",
      turn: [0.5, 0, 0],
      shape: { kind: "cylinder", radius: 10, length: 16 },
      color: "#b8863b",
      shine: 0.4,
      parts: [
        band("band-top", 5.5),
        band("band-bottom", -5.5),
        ...[
          [-4, 3],
          [3.5, 4],
          [0, -1],
          [-3, -5],
          [4, -4],
        ].map(([x = 0, z = 0], index): Part => ({
          name: `stone-${String(index)}`,
          at: [x, 8.5, z],
          shape: { kind: "sphere", size: [3, 3.6, 3] },
          color: "#e9c48c",
        })),
      ],
    },
  ],
};

/** A spot of Seven: a small pot of clay with black paint, and a brush in it. */
const paintPot: Part = {
  name: "body",
  parts: [
    {
      name: "pot",
      turn: [0.6, 0, 0],
      shape: { kind: "cylinder", radius: 9, length: 12 },
      color: "#b0603a",
      shine: 0.3,
      parts: [
        {
          name: "rim",
          at: [0, 6, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 9, tube: 1.4 },
          color: "#8a4426",
        },
        {
          name: "paint",
          at: [0, 6.2, 0],
          shape: { kind: "cylinder", radius: 8.2, length: 0.8 },
          color: "#140608",
          shine: 0.9,
          outline: false,
        },
        {
          name: "brush",
          at: [3, 6, 0],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 1.1, length: 22 },
          shapeAt: [0, 10, 0],
          color: "#c8a26a",
          parts: [
            {
              name: "bristles",
              at: [0, 0, 0],
              shape: { kind: "sphere", size: [2, 3.5, 2] },
              color: "#140608",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** A thing on the workbench: its figure. */
function item(name: string, label: string, root: Part): Figure {
  return { name, label, spec: { root }, motions: MOTIONS, pose: float };
}

export const WORKSHOP_ITEMS = {
  strength: item("item-strength", "Glutkern", glowStone),
  magazine: item("item-magazine", "Trommel", drum),
  spot: item("item-spot", "Farbtopf", paintPot),
} satisfies Record<string, Figure>;
