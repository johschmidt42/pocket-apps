import type { Talisman } from "../content/talismans.ts";
import type { Part } from "./model.ts";

// The talismans (`content/talismans.ts`) as things on the workbench: each hangs on a short loop of red thread, the mark of
// a talisman. The workshop and the gear show them (`workshop-items.ts`).

/** The loop of red thread at the top of a talisman, at this height. */
function loop(y: number): Part {
  return {
    name: "loop",
    at: [0, y + 3.2, 0],
    shape: { kind: "torus", radius: 3.4, tube: 0.8 },
    color: "#c8323a",
  };
}

/** The pollen pouch: a small bag of leaf with a drawn neck, full of golden pollen. */
const pouch: Part = {
  name: "body",
  parts: [
    loop(10),
    {
      name: "bag",
      at: [0, -3, 0],
      shape: { kind: "sphere", size: [10, 9.5, 8] },
      color: "#7d9a3c",
      shine: 0.2,
      parts: [
        {
          name: "neck",
          at: [0, 9, 0],
          shape: { kind: "cylinder", radius: 4, length: 5 },
          color: "#6b8632",
        },
        {
          name: "tie",
          at: [0, 8, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 4.4, tube: 1 },
          color: "#c8323a",
        },
        ...[
          [-3, 12, 1],
          [2.5, 12.5, 2],
          [0, 13.5, -1],
        ].map(([x = 0, y = 0, z = 0], index): Part => ({
          name: `grain-${String(index)}`,
          at: [x, y, z],
          shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
          color: "#ffd23a",
          outline: false,
        })),
      ],
    },
  ],
};

/** The eggshell: the lower half of a speckled egg with a broken edge. */
const eggshell: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "shell",
      at: [0, -3, 0],
      shape: { kind: "sphere", size: [9.5, 11, 9.5] },
      color: "#f4ead2",
      shine: 0.5,
      parts: [
        ...[
          [-5, 2, 7.5],
          [3, -3, 8.6],
          [5, 4, 6.8],
          [-2, -7, 6.8],
          [-1, 6, 7.4],
        ].map(([x = 0, y = 0, z = 0], index): Part => ({
          name: `speckle-${String(index)}`,
          at: [x, y, z],
          shape: { kind: "sphere", size: [1.3, 1, 0.6] },
          color: "#9a7650",
          outline: false,
        })),
        // The crack runs around the shell in a zigzag.
        ...[-1, 0, 1].flatMap((step): Part[] =>
          ([1, -1] as const).map((side) => ({
            name: `crack-${String(step)}-${side > 0 ? "up" : "down"}`,
            at: [step * 5 + side * 1.25, 1.2, 9.2 - Math.abs(step) * 1.6],
            turn: [0, step * 0.5, side * 0.7],
            shape: { kind: "capsule", radius: 0.45, length: 3.4 },
            color: "#6b4a2a",
            outline: false,
          })),
        ),
      ],
    },
  ],
};

/** The amber: a drop of clear golden resin with a tiny mosquito in it. */
const amber: Part = {
  name: "body",
  parts: [
    loop(10),
    {
      name: "drop",
      at: [0, -2, 0],
      shape: { kind: "sphere", size: [9, 11.5, 7] },
      color: "#f0951a",
      shine: 1,
      parts: [
        {
          name: "light",
          at: [-2.5, 4, 5.4],
          shape: { kind: "sphere", size: [3, 4.2, 1] },
          color: "#ffd27a",
          outline: false,
        },
        {
          name: "gnat",
          at: [1.8, -2.4, 6.4],
          turn: [0, 0, 0.5],
          shape: { kind: "sphere", size: [1, 3.2, 0.7] },
          color: "#3a1c08",
          outline: false,
          parts: [
            {
              name: "gnat-wings",
              at: [0, 0.6, 0.2],
              turn: [0, 0, Math.PI / 2],
              shape: { kind: "sphere", size: [0.8, 3.4, 0.4] },
              color: "#7a4a18",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** One wing of a dragonfly: long, clear and blue, with a dark mark near its tip. */
function dragonflyWing(name: string, lean: number): Part {
  return {
    name,
    at: [0, -9, 0],
    turn: [0, 0, lean],
    shape: { kind: "sphere", size: [4.2, 12, 0.7] },
    shapeAt: [0, 11, 0],
    color: "#8fe0f5",
    shine: 0.9,
    parts: [
      {
        name: `${name}-vein`,
        at: [0, 10, 0.8],
        shape: { kind: "capsule", radius: 0.4, length: 18 },
        color: "#2b6d8c",
        outline: false,
      },
      {
        name: `${name}-mark`,
        at: [1.6, 19, 0.8],
        shape: { kind: "sphere", size: [1.1, 2.2, 0.4] },
        color: "#173c50",
        outline: false,
      },
    ],
  };
}

/** The wing of a dragonfly: two wings as a fan, tied with red thread. */
const wing: Part = {
  name: "body",
  parts: [
    dragonflyWing("wing-right", -0.42),
    dragonflyWing("wing-left", 0.42),
    {
      name: "knot",
      at: [0, -9, 1],
      shape: { kind: "sphere", size: [3, 2.4, 2.4] },
      color: "#c8323a",
    },
  ],
};

/** The clover: four leaves in the shape of hearts on a stalk. */
const clover: Part = {
  name: "body",
  parts: [
    {
      name: "stalk",
      at: [0, -2, -1],
      turn: [0, 0, 0.25],
      shape: { kind: "capsule", radius: 1, length: 14 },
      shapeAt: [0, -8, 0],
      color: "#4c8a2a",
    },
    ...[0, 1, 2, 3].map((index): Part => ({
      name: `leaf-${String(index)}`,
      turn: [0, 0, Math.PI / 4 + (index * Math.PI) / 2],
      at: [0, 1, 0],
      parts: ([1, -1] as const).map((side) => ({
        name: `leaf-${String(index)}-${side > 0 ? "right" : "left"}`,
        at: [side * 2.6, 7.4, 0],
        turn: [0, 0, side * 0.35],
        shape: { kind: "sphere", size: [3.8, 5.6, 1.4] },
        color: "#5fb135",
        shine: 0.4,
        parts: [
          {
            name: `leaf-${String(index)}-${side > 0 ? "right" : "left"}-light`,
            at: [0, 0.6, 1.2],
            shape: { kind: "sphere", size: [1.4, 3, 0.5] },
            color: "#b9e67c",
            outline: false,
          },
        ],
      })),
    })),
  ],
};

/** The royal jelly: a small cup of honey wax, full of pearly jelly that runs over its rim. */
const jelly: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "cup",
      at: [0, -4, 0],
      shape: { kind: "cylinder", radius: 8.6, length: 13 },
      color: "#d98a1e",
      shine: 0.5,
      parts: [
        {
          name: "foot",
          at: [0, -6.4, 0],
          shape: { kind: "sphere", size: [8.6, 4, 8.6] },
          color: "#c2761a",
        },
        {
          name: "rim",
          at: [0, 6.5, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 8.4, tube: 1.5 },
          color: "#f0ab3c",
        },
        {
          name: "jelly",
          at: [0, 7, 0],
          shape: { kind: "sphere", size: [7.6, 5.4, 7.6] },
          color: "#fff2c4",
          shine: 1,
        },
        ...[
          [-4, 2.4, 7.4, 5],
          [1.5, 3.6, 8.4, 3.2],
          [5.4, 2.6, 6.4, 4.4],
        ].map(([x = 0, y = 0, z = 0, long = 0], index): Part => ({
          name: `run-${String(index)}`,
          at: [x, y, z],
          shape: { kind: "capsule", radius: 1.5, length: long },
          color: "#fff2c4",
          shine: 0.8,
          outline: false,
        })),
      ],
    },
  ],
};

/** The horn of a rhino beetle: a black, glossy, bent horn with a fork at its tip, on a brass cap. */
const horn: Part = {
  name: "body",
  turn: [0, 0, -0.35],
  parts: [
    {
      name: "cap",
      at: [0, -9, 0],
      shape: { kind: "cylinder", radius: 6, length: 5 },
      color: "#d39a2f",
      shine: 0.9,
    },
    {
      name: "horn-low",
      at: [0, -7, 0],
      shape: { kind: "cone", radius: 5.4, length: 18 },
      shapeAt: [0, 8, 0],
      color: "#2a1a22",
      shine: 1,
      outline: false,
      parts: [
        {
          name: "horn-high",
          at: [0, 13, 0],
          turn: [0, 0, 0.5],
          shape: { kind: "capsule", radius: 2, length: 8 },
          shapeAt: [0, 4, 0],
          color: "#2a1a22",
          shine: 1,
          parts: ([1, -1] as const).map((side) => ({
            name: `tip-${side > 0 ? "right" : "left"}`,
            at: [0, 8.5, 0],
            turn: [0, 0, side * 0.7],
            shape: { kind: "cone", radius: 1.8, length: 6 },
            shapeAt: [0, 2.4, 0],
            color: "#2a1a22",
            shine: 1,
            outline: false,
          })),
        },
      ],
    },
  ],
};

/** The top part of the figure of each talisman. */
export const TALISMAN_PARTS: Record<Talisman, Part> = {
  pouch,
  eggshell,
  amber,
  wing,
  clover,
  jelly,
  horn,
};
