import type { Part } from "./model.ts";

// The two attachments for the barrel of the "Kernspucker" (the fork of chapter 5): the fan and the crank. Each one is a thing on
// the workbench (`workshop-items.ts`) and a small part on the gun of Seven (`seven.ts`). Brass and dark iron, as the barrels.

const BRASS = "#d9a441";
const DARK_BRASS = "#8a5a1c";
const IRON = "#4a4f5c";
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

/** The teeth of the wheel of the crank. */
const TEETH = 8;

/** A wheel with teeth, seen from above, with an arm and a red knob that go around with it. */
function wheel(name: string, at: [number, number, number], radius: number, arm: number): Part {
  return {
    name,
    at,
    parts: [
      {
        name: `${name}-disc`,
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "cylinder", radius, length: radius * 0.45 },
        color: BRASS,
        shine: 0.9,
      },
      ...Array.from({ length: TEETH }, (_, index): Part => {
        const angle = (index / TEETH) * 2 * Math.PI;
        return {
          name: `${name}-tooth-${String(index)}`,
          at: [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
          turn: [0, 0, angle],
          shape: { kind: "sphere", size: [radius * 0.28, radius * 0.2, radius * 0.22] },
          color: BRASS,
          shine: 0.6,
        };
      }),
      {
        name: `${name}-arm`,
        at: [0, 0, radius * 0.45],
        turn: [0, 0, -Math.PI / 2],
        shape: { kind: "capsule", radius: radius * 0.2, length: arm },
        shapeAt: [0, arm / 2, 0],
        color: IRON,
        shine: 0.6,
      },
      {
        name: `${name}-hub`,
        at: [0, 0, radius * 0.5],
        shape: { kind: "sphere", size: [radius * 0.34, radius * 0.34, radius * 0.3] },
        color: "#ffd97a",
        shine: 0.9,
        outline: false,
      },
      {
        name: `${name}-knob`,
        at: [arm, 0, radius * 0.75],
        shape: { kind: "sphere", size: [radius * 0.42, radius * 0.42, radius * 0.5] },
        color: KNOB,
        shine: 1,
      },
    ],
  };
}

/** The part of the thing "crank" that turns around on the workbench (`workshop-items.ts`). */
export const CRANK_WHEEL = "wheel";

/**
 * The crank (the other way of the fork of the attachment): a collar of dark iron on a piece of the barrel, with a wheel of brass on
 * it. Its arm ends in a red knob. Two lines of speed go around it.
 */
export const CRANK_ITEM: Part = {
  name: "body",
  parts: [
    {
      name: "barrel",
      at: [-6.5, 0, -3],
      turn: [0, 0, 0.12],
      shape: { kind: "cylinder", radius: 4.2, length: 28 },
      color: BRASS,
      shine: 0.9,
      parts: [
        ...[12.4, -12.4].map((y): Part => ({
          name: `barrel-ring-${y > 0 ? "top" : "bottom"}`,
          at: [0, y, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 4.4, tube: 1.1 },
          color: DARK_BRASS,
          shine: 0.6,
        })),
        {
          name: "collar",
          shape: { kind: "cylinder", radius: 5.8, length: 9 },
          color: IRON,
          shine: 0.5,
        },
      ],
    },
    wheel(CRANK_WHEEL, [1.5, -0.5, 4], 7.4, 11.5),
    ...[0, 1].map((side): Part => ({
      name: `speed-${String(side)}`,
      at: [1.5, -0.5, 2],
      turn: [0, 0, side * Math.PI],
      parts: [0, 1, 2].map((index): Part => {
        const angle = 0.5 + index * 0.34;
        return {
          name: `speed-${String(side)}-${String(index)}`,
          at: [Math.cos(angle) * 16, Math.sin(angle) * 16, 0],
          turn: [0, 0, angle],
          shape: { kind: "capsule", radius: 0.6 + index * 0.35, length: 3.4 },
          color: "#ffe9a8",
          surface: "flat",
          outline: false,
        };
      }),
    })),
  ],
};

/** The parts of the attachments on Seven (`seven.ts` shows one of them, or none). */
export const TOP_PART_NAMES = { fan: "top-fan", crank: "top-crank" } as const;
/** The part of the crank on Seven that turns with each shot. */
export const SEVEN_CRANK_WHEEL = "top-wheel";
/** PROTOTYPE (`?sight`): the sight ("Kimme") on Seven, on top of the other attachments. */
export const SEVEN_SIGHT = "top-sight";

/**
 * The attachments on the barrel of Seven, as children of his barrels: the fan is a collar with two small nozzles that lean out,
 * and the crank is a wheel with its arm on top of the barrel. The game shows Seven from above: the wheel lies flat.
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
  {
    name: TOP_PART_NAMES.crank,
    at: [0, 7, 3.4],
    parts: [
      {
        // The axle: it also joins the two barrels of the double barrel.
        name: "top-axle",
        at: [0, 0, -1.6],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 2.2, length: 13 },
        color: IRON,
        shine: 0.6,
      },
      wheel(SEVEN_CRANK_WHEEL, [0, 0, 1], 5.6, 8.6),
    ],
  },
  {
    // PROTOTYPE: the sight, seen from above. A bar of brass across the barrel with two posts (the notch, "Kimme"), and
    // a red bead at the front (the front sight, "Korn"). The eye looks from the notch over the bead.
    name: SEVEN_SIGHT,
    at: [0, 3, 6],
    parts: [
      {
        name: "sight-bar",
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 1.7, length: 12 },
        color: "#f0c050",
        shine: 0.9,
      },
      {
        name: "sight-post-left",
        at: [-2.4, 0.8, 0.6],
        shape: { kind: "sphere", size: [1.6, 2.2, 1.6] },
        color: DARK_BRASS,
        shine: 0.7,
      },
      {
        name: "sight-post-right",
        at: [2.4, 0.8, 0.6],
        shape: { kind: "sphere", size: [1.6, 2.2, 1.6] },
        color: DARK_BRASS,
        shine: 0.7,
      },
      {
        name: "sight-bead",
        at: [0, 9, 0.4],
        shape: { kind: "sphere", size: [2.2, 2.2, 2.2] },
        color: KNOB,
        shine: 1,
      },
    ],
  },
];
