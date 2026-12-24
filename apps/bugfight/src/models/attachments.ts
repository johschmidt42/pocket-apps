import type { Part } from "./model.ts";

// The two attachments for the barrel of the "Kernspucker" (the fork of chapter 4): the fan and the sight. Each one is a thing on
// the workbench (`workshop-items.ts`) and a small part on the gun of Seven (`seven.ts`). Brass and dark iron, as the barrels.

const BRASS = "#d9a441";
const DARK_BRASS = "#8a5a1c";
const IRON = "#4a4f5c";
const BRIGHT_BRASS = "#f0c050";
const KNOB = "#d3261c";
const STONE = "#f3d39a";

/** A nozzle of the fan: a short tube that gets wider to its mouth, with a bright ring. It leans out by `lean`. */
function nozzle(name: string, at: [number, number, number], lean: number, size: number): Part {
  return {
    name,
    at,
    turn: [0, 0, -lean],
    shape: { kind: "cylinder", radius: size, length: size * 4.4 },
    shapeAt: [0, size * 2.2, 0],
    color: BRASS,
    shine: 0.9,
    parts: [
      {
        name: `${name}-ring`,
        at: [0, size * 4.2, 0],
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "torus", radius: size * 1.06, tube: size * 0.34 },
        color: "#ffd97a",
        shine: 0.9,
      },
    ],
  };
}

/** A stone that flies out of a nozzle, with a short light line behind it. */
function flyingStone(name: string, x: number, y: number, lean: number, size: number): Part {
  return {
    name,
    at: [x, y, 3],
    turn: [0, 0, -lean],
    shape: { kind: "sphere", size: [size * 0.8, size * 1.15, size * 0.8] },
    color: STONE,
    shine: 0.6,
  };
}

/** The blades of the fan: thin plates of blue enamel between the nozzles, as an open paper fan. */
const BLADES = [-0.92, -0.55, -0.18, 0.18, 0.55, 0.92];

/**
 * The fan (a way of the fork of the attachment): a collar of brass with a big nozzle and a small one at each side, on an open
 * fan of blue plates. A stone flies out of each nozzle.
 */
export const FAN_ITEM: Part = {
  name: "body",
  parts: [
    ...BLADES.map((lean, index): Part => ({
      name: `blade-${String(index)}`,
      at: [0, -11, -2.5 + (index % 2) * 0.6],
      turn: [0, 0, -lean],
      shape: { kind: "sphere", size: [3.9, 10.5, 0.9] },
      shapeAt: [0, 11, 0],
      color: index % 2 === 0 ? "#2f7fa6" : "#4fb0cf",
      shine: 0.4,
    })),
    nozzle("nozzle-left", [-3.2, -7, 1.5], -0.72, 2.5),
    nozzle("nozzle-right", [3.2, -7, 1.5], 0.72, 2.5),
    nozzle("nozzle-middle", [0, -8, 2.5], 0, 3.5),
    {
      name: "collar",
      at: [0, -10.5, 2],
      shape: { kind: "cylinder", radius: 6.4, length: 5.4 },
      color: DARK_BRASS,
      shine: 0.7,
      parts: [
        {
          name: "collar-ring",
          at: [0, 2.6, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 6.4, tube: 1 },
          color: "#ffd97a",
          shine: 0.9,
        },
      ],
    },
    flyingStone("stone-middle", 0, 14.5, 0, 3.3),
    flyingStone("stone-left", -14.5, 7, -0.72, 2.5),
    flyingStone("stone-right", 14.5, 7, 0.72, 2.5),
  ],
};

/** One of the two posts of the notch on the gun of Seven. */
function post(side: -1 | 1): Part {
  return {
    name: `sight-post-${side < 0 ? "left" : "right"}`,
    at: [2.4 * side, 0.8, 0.6],
    shape: { kind: "sphere", size: [1.6, 2.2, 1.6] },
    color: DARK_BRASS,
    shine: 0.7,
  };
}

/**
 * The sight on the gun of Seven (the other way of the fork of the attachment), seen from above: a bar of brass across the
 * barrel with two posts (the notch), and a red bead at the front. The eye looks from the notch over the bead.
 */
const SEVEN_SIGHT: Part[] = [
  {
    name: "sight-bar",
    turn: [0, 0, Math.PI / 2],
    shape: { kind: "capsule", radius: 1.7, length: 12 },
    color: BRIGHT_BRASS,
    shine: 0.9,
  },
  post(-1),
  post(1),
  {
    name: "sight-bead",
    at: [0, 9, 0.4],
    shape: { kind: "sphere", size: [2.2, 2.2, 2.2] },
    color: KNOB,
    shine: 1,
  },
];

/**
 * The sight on the workbench: a dark barrel with a wide notch of brass (a U with two high posts) and a small red bead that
 * stands between the posts, as the eye sees them when it aims.
 */
export const SIGHT_ITEM: Part = {
  name: "body",
  parts: [
    {
      name: "barrel",
      at: [0, 0, -5],
      shape: { kind: "cylinder", radius: 5.4, length: 32 },
      color: IRON,
      shine: 0.6,
      parts: [13.6, -13.6].map((y): Part => ({
        name: `barrel-ring-${y > 0 ? "top" : "bottom"}`,
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "torus", radius: 5.6, tube: 1.3 },
        color: BRASS,
        shine: 0.8,
      })),
    },
    {
      name: "notch",
      at: [0, -6, 4],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 3, length: 19 },
      color: BRIGHT_BRASS,
      shine: 0.9,
    },
    ...[-1, 1].map((side): Part => ({
      name: `notch-post-${side < 0 ? "left" : "right"}`,
      at: [9.4 * side, 0.5, 4],
      shape: { kind: "capsule", radius: 3, length: 12 },
      color: BRIGHT_BRASS,
      shine: 0.9,
    })),
    {
      name: "bead-post",
      at: [0, 1, 4],
      shape: { kind: "capsule", radius: 1.2, length: 9 },
      color: DARK_BRASS,
      shine: 0.7,
    },
    {
      name: "bead",
      at: [0, 6.4, 5],
      shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
      color: KNOB,
      shine: 1,
    },
  ],
};

/** The parts of the attachments on Seven (`seven.ts` shows one of them, or none). */
export const TOP_PART_NAMES = { fan: "top-fan", sight: "top-sight" } as const;
/**
 * The attachments on the barrel of Seven, as children of his barrels: the fan is a collar with two small nozzles that lean out,
 * and the sight is a bar with a notch and a bead on top of the barrel.
 */
export const SEVEN_TOPS: Part[] = [
  {
    name: TOP_PART_NAMES.fan,
    at: [0, 7, 4],
    parts: [
      nozzle("top-nozzle-left", [-4, 0, 0], -0.7, 2.7),
      nozzle("top-nozzle-right", [4, 0, 0], 0.7, 2.7),
      {
        name: "top-collar",
        at: [0, 0, 1.6],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 3.4, length: 8 },
        color: "#4fb0cf",
        shine: 0.7,
      },
    ],
  },
  { name: TOP_PART_NAMES.sight, at: [0, 3, 6], parts: SEVEN_SIGHT },
];
