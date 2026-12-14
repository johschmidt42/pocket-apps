import { DRAGONFLY } from "../content/dragonfly.ts";
import { bossEye } from "./boss-face.ts";
import { pair, prefixParts, recolorParts, type Figure, type Part } from "./model.ts";
import { type Pose, type Vec3, wave } from "./pose.ts";

// The larva of the Emperor Dragonfly, seen from above, with its head at -y: a wide, armored hunter of the water. It has the
// parts of a real larva of Anax imperator: the big eyes at the sides of its flat head, the four cases of its wings on its
// back, the belly with a spike at each ring, the five points of its tail (the jet of water comes out of them), and the
// mask: an arm of segments that slide out of each other, with two hooks at its end. `dragonfly.ts` puts it into the figure
// of the boss. `dragonSkin` is its empty skin: the same body, dry and clear as amber, with a torn back.

const SHELL = "#7d8436";
const SHELL_DARK = "#4c5524";
const SHELL_LIGHT = "#c3c169";
const MARK = "#e2d98a";
const BONE = "#b8a75c";
const BONE_DARK = "#6d5f2c";
const HOOK = "#f1e7b6";
const HOOK_DARK = "#8a3b22";
const EYE = "#2f8f84";
const EYE_LIGHT = "#93e0cf";
const DARK = "#23280f";
const BROW = "#1d210c";

/** The figure is this much larger than its parts. */
export const DRAGONFLY_SIZE = 2.8;

/** The names of all its parts start with this: the same names without it are the parts of the dragonfly. */
export const LARVA = "larva-";

/** The rings of its belly: the height, and the half width. */
const RINGS: [number, number][] = [
  [6, 17.5],
  [13, 20.5],
  [20.5, 21.5],
  [28, 20],
  [35, 16.5],
  [41.5, 12],
];

/** One ring of the belly: a plate with a spike at each side, a light arrow on it, and a dark seam. */
function ring([y, wide]: [number, number], index: number): Part {
  const high = 12 - Math.abs(index - 2) * 1.2;
  return {
    name: `ring-${String(index)}`,
    at: [0, y - 4, 0],
    shape: { kind: "sphere", size: [wide, 6.4, high] },
    color: index % 2 === 0 ? SHELL : "#6b742d",
    surface: "soft",
    parts: [
      ...pair({
        name: `spike-${String(index)}-right`,
        at: [wide - 2.6, 1.8, 0],
        turn: [0, 0, -0.95 + index * 0.09],
        shape: { kind: "cone", radius: 3, length: 10 },
        shapeAt: [0, 4, 0],
        color: SHELL_LIGHT,
        shine: 0.4,
      }),
      ...pair({
        name: `arrow-${String(index)}-right`,
        at: [3.7 - index * 0.25, 1.2, high * 0.94],
        turn: [0, 0, 0.8],
        shape: { kind: "capsule", radius: 1.15, length: 7 - index * 0.7 },
        color: MARK,
        outline: false,
      }),
      ...pair({
        name: `dot-${String(index)}-right`,
        at: [wide * 0.62, 0.4, high * 0.74],
        shape: { kind: "sphere", size: [2, 1.5, 0.9] },
        color: SHELL_DARK,
        outline: false,
      }),
    ],
  };
}

/** Its belly with the five points of its tail at the end. */
const BELLY: Part = {
  name: "belly",
  at: [0, 4, 0],
  parts: [
    {
      name: "tail",
      at: [0, 41, 0],
      parts: [
        {
          name: "vent",
          at: [0, 1, -2],
          shape: { kind: "sphere", size: [5.2, 5, 5] },
          color: DARK,
        },
        ...[-0.62, -0.3, 0, 0.3, 0.62].map((turn, index): Part => ({
          name: `point-${String(index)}`,
          at: [-turn * 9, 1, 2 - Math.abs(index - 2)],
          turn: [0, 0, turn],
          shape: { kind: "cone", radius: 2.7, length: 13 - Math.abs(index - 2) * 1.6 },
          shapeAt: [0, 5.5, 0],
          color: index % 2 === 0 ? SHELL_LIGHT : SHELL,
          shine: 0.4,
        })),
      ],
    },
    ...[...RINGS].map(ring).reverse(),
  ],
};

/** A leg of three parts, long and bent, with dark bands. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.7, length: long },
    shapeAt: [0, long / 2 + 1, 0],
    color: SHELL,
    parts: [
      {
        name: `band-${name}-right`,
        at: [0, long * 0.62, 0.4],
        shape: { kind: "cylinder", radius: 2.95, length: 2.6 },
        color: SHELL_DARK,
        outline: false,
      },
      {
        name: `shin-${name}-right`,
        at: [0, long + 2, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.9, length: long },
        shapeAt: [0, long / 2, 0],
        color: SHELL_LIGHT,
        parts: [
          {
            name: `claw-${name}-right`,
            at: [0, long + 0.6, 0],
            turn: [0, 0, lower * 0.5],
            shape: { kind: "cone", radius: 1.5, length: 6 },
            shapeAt: [0, 2.4, 0],
            color: BONE_DARK,
          },
        ],
      },
    ],
  };
}

/** Its back: the plate behind the head, the breast, and the four cases in which its wings grow. */
const BACK: Part = {
  name: "back",
  at: [0, -5, 3],
  shape: { kind: "sphere", size: [17.5, 11.5, 11] },
  color: SHELL,
  surface: "soft",
  parts: [
    {
      name: "neck-plate",
      at: [0, -7.5, 2],
      shape: { kind: "sphere", size: [14, 5.4, 8.6] },
      color: "#6b742d",
      surface: "soft",
    },
    ...pair({
      name: "case-right",
      at: [5.6, 1, 8],
      turn: [0, 0, -0.16],
      shape: { kind: "sphere", size: [4.8, 11.5, 2.8] },
      shapeAt: [0, 7.5, 0],
      color: SHELL_LIGHT,
      shine: 0.5,
      parts: [
        {
          name: "case-line-right",
          at: [0.6, 7.5, 2.5],
          shape: { kind: "capsule", radius: 0.7, length: 13 },
          color: SHELL_DARK,
          outline: false,
        },
      ],
    }),
    ...pair({
      name: "outer-case-right",
      at: [10.5, 0, 5.5],
      turn: [0, 0, -0.42],
      shape: { kind: "sphere", size: [3.9, 9.5, 2.4] },
      shapeAt: [0, 6.5, 0],
      color: BONE,
    }),
    {
      // The line along its back where its skin splits. It has no size before the hatching.
      name: "crack",
      at: [0, 3, 14],
      shape: { kind: "sphere", size: [3.4, 14, 1.2] },
      color: "#fdfbd2",
      surface: "flat",
      outline: false,
      flash: false,
    },
  ],
};

/** The big eye at the side of its head: a dome with the facets as light dots. */
const DOME: Part = {
  name: "dome-right",
  at: [15, -3.5, 1.5],
  turn: [0, 0, 0.35],
  shape: { kind: "sphere", size: [8.6, 10, 8.4] },
  color: EYE,
  surface: "soft",
  shine: 1,
  parts: [
    [4.6, 5.4],
    [6.4, 1.4],
    [6.2, -3],
    [3.8, -6.6],
  ].map(([x = 0, y = 0], index): Part => ({
    name: `facet-${String(index)}-right`,
    at: [x, y, 5.6 - index * 0.1],
    shape: { kind: "sphere", size: [1.05, 1.05, 0.8] },
    color: EYE_LIGHT,
    outline: false,
  })),
};

/** Its head: flat and wide, the eyes, the feelers, and the folded mask over its mouth. `face`: with eyes that look. */
function head(face: boolean): Part {
  return {
    name: "head",
    at: [0, -17, 2],
    parts: [
      {
        name: "skull",
        at: [0, -2, 0],
        shape: { kind: "sphere", size: [17.5, 9.6, 8.2] },
        color: SHELL,
        surface: "soft",
        parts: [
          {
            name: "brow-plate",
            at: [0, -2.4, 5],
            shape: { kind: "sphere", size: [11, 5.4, 3.6] },
            color: SHELL_LIGHT,
            surface: "soft",
          },
        ],
      },
      ...pair(DOME),
      ...pair({
        name: "feeler-right",
        at: [6, -10, 4],
        turn: [0, 0, -2.75],
        shape: { kind: "cone", radius: 1, length: 12 },
        shapeAt: [0, 5.5, 0],
        color: SHELL_DARK,
        outline: false,
      }),
      // The mask at rest: two hooks under the face. While the arm is out, only the arm shows (`maskPose`).
      {
        name: "mask",
        at: [0, -9.5, 4],
        shape: { kind: "sphere", size: [9.4, 5.2, 4.4] },
        color: BONE,
        surface: "soft",
        parts: [
          ...pair({
            name: "fold-right",
            at: [4.2, -2.2, 3],
            turn: [0, 0, 0.5],
            shape: { kind: "sphere", size: [4.4, 3.4, 2] },
            color: HOOK,
            shine: 0.6,
          }),
          {
            name: "mask-seam",
            at: [0, -2, 5],
            shape: { kind: "capsule", radius: 0.5, length: 5 },
            color: BONE_DARK,
            outline: false,
          },
        ],
      },
      ...(face
        ? [
            ...pair(bossEye([8.4, 0.4, 7.4], SHELL_DARK, 0.74)),
            ...pair({
              name: "brow-right",
              at: [8.6, 7, 11],
              turn: [0, 0, Math.PI / 2 + 0.08],
              shape: { kind: "capsule", radius: 1.35, length: 9.5 },
              color: BROW,
              outline: false,
            }),
          ]
        : []),
    ],
  };
}

/** The arm slides out in this many segments, each of this length. */
const SEGMENTS = 7;
const SEGMENT = 54;

/** The mask: an arm of segments that slide out of each other. At rest, all lie hidden under the body. */
const ARM: Part = {
  name: "arm",
  at: [0, -25, -3],
  parts: [
    ...Array.from({ length: SEGMENTS }, (_, index): Part => ({
      name: `arm-${String(index)}`,
      at: [0, 0, -index * 0.5],
      shape: { kind: "cylinder", radius: 5.6 - index * 0.42, length: SEGMENT },
      shapeAt: [0, SEGMENT / 2, 0],
      color: index % 2 === 0 ? BONE : "#a39148",
      shine: 0.5,
      parts: [
        {
          name: `cuff-${String(index)}`,
          at: [0, 1.2, 0],
          shape: { kind: "cylinder", radius: 6.7 - index * 0.42, length: 4 },
          color: BONE_DARK,
        },
        {
          name: `sinew-${String(index)}`,
          at: [-1.6, SEGMENT / 2, 5 - index * 0.4],
          shape: { kind: "capsule", radius: 0.7, length: SEGMENT - 14 },
          color: HOOK,
          outline: false,
        },
      ],
    })),
    {
      name: "hand",
      shape: { kind: "sphere", size: [7.6, 6.4, 4.6] },
      color: BONE,
      surface: "soft",
      parts: pair({
        name: "hook-right",
        at: [5, -2.6, 0.6],
        turn: [0, 0, -1.9],
        shape: { kind: "sphere", size: [3.4, 6.4, 2.6] },
        shapeAt: [0, 4.6, 0],
        color: HOOK,
        shine: 0.8,
        parts: [
          {
            name: "hook-tip-right",
            at: [0.4, 9.4, 0],
            turn: [0, 0, -1.15],
            shape: { kind: "cone", radius: 2.5, length: 12 },
            shapeAt: [0, 5, 0],
            color: HOOK_DARK,
            shine: 0.8,
          },
        ],
      }),
    },
  ],
};

function body(face: boolean, arm: boolean): Part {
  return {
    name: "body",
    parts: [
      ...(arm ? [ARM] : []),
      ...pair(leg("front", [12, -9, -2], -2.1, -0.75, 13)),
      ...pair(leg("mid", [15, -3, -2], -1.45, 0.5, 14)),
      ...pair(leg("rear", [15, 3, -2], -0.95, 0.72, 16)),
      BELLY,
      BACK,
      head(face),
    ],
  };
}

/** The body of the larva for the figure of the boss. */
export const LARVA_BODY: Part = prefixParts(body(true, true), LARVA);

/** A pose with the names of the larva. */
export function forLarva(pose: Pose): Pose {
  return Object.fromEntries(Object.entries(pose).map(([name, part]) => [`${LARVA}${name}`, part]));
}

/**
 * The arm of the mask, `out` field units long: each segment slides out of the one before it. `open` turns its hooks:
 * 0 closed, 1 wide open. The names are the ones without `LARVA`.
 */
export function armPose(out: number, open: number): Pose {
  const long = out / DRAGONFLY_SIZE;
  if (long < 0.5) return { arm: { grow: 0 } };
  const pose: Pose = {
    mask: { grow: 0.6 },
    hand: { move: [0, -long, 0] },
    "hook-right": { turn: [0, 0, 0.75 * open] },
    "hook-left": { turn: [0, 0, -0.75 * open] },
  };
  for (let index = 0; index < SEGMENTS; index++)
    pose[`arm-${String(index)}`] = { move: [0, (-long * (index + 1)) / SEGMENTS, 0] };
  return pose;
}

/** The colors of the empty skin: dry, clear amber. */
const AMBER: Readonly<Record<string, string>> = {
  [SHELL]: "#d9a75a",
  "#6b742d": "#c99446",
  [SHELL_DARK]: "#a8702f",
  [SHELL_LIGHT]: "#f0cf8e",
  [MARK]: "#f7e3b0",
  [BONE]: "#e3bb74",
  [BONE_DARK]: "#a8702f",
  [HOOK]: "#f3dcae",
  [EYE]: "#e9c88c",
  [EYE_LIGHT]: "#fbeccb",
  [DARK]: "#8a5a26",
  "#fdfbd2": "#5b3715",
};

/** The empty skin of the larva: it drifts on the water and catches drops. Its back is torn open. */
export const dragonSkin: Figure = {
  name: "dragonSkin",
  label: "Leere Libellenhaut",
  spec: {
    root: { name: "figure", parts: [recolorParts(body(false, false), AMBER)] },
    shine: 0.8,
  },
  motions: [
    { name: "drift", label: "Treiben", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
  ],
  pose: (input) => {
    const { time } = input;
    const knock = input.motion === "hit" ? Math.max(1 - input.motionTime / 0.25, 0) : 0;
    const limp = 0.06 * wave(time, 0.3);
    return {
      parts: {
        figure: { grow: DRAGONFLY_SIZE * (1 + 0.06 * knock) },
        body: { turn: [0.05 * wave(time, 0.37), 0.07 * wave(time, 0.29, 0.2), 0] },
        crack: { grow: [1.5, 1.1, 1] },
        head: { turn: [0, 0, limp] },
        "leg-front-right": { turn: [0, 0, limp + 0.3 * knock] },
        "leg-front-left": { turn: [0, 0, limp - 0.3 * knock] },
        "leg-rear-right": { turn: [0, 0, -limp] },
        "leg-rear-left": { turn: [0, 0, -limp] },
      },
      flash: knock * 0.15,
    };
  },
};

/** The length of the arm in the gallery, where no fight gives it. */
export const SHOWN_ARM = DRAGONFLY.mask.least * 0.7;
