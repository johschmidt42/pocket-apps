import { MEALYBUG } from "../content/mealybugs.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// A mealybug ("Wolllaus", Pseudococcidae) from above: +y is its head, where its ant holds it. It is a soft oval bug,
// pink gray, under a coat of white wax wool: rows of wax across its back, soft tufts on top, and wax threads at its rim
// and two long ones at its back end. The input `wear` (0 to 1) is the part of its wax that it lost: the wax gets
// smaller, and its pink gray body shows. The input `fall` (0 to 1) is the part of its fall that is over: it tumbles and
// gets smaller (far from the camera).

export const MEALYBUG_COLORS = {
  body: "#a88a8e",
  bodyDark: "#7d6266",
  wax: "#ece6dc",
  waxShade: "#d6cec2",
  leg: "#6a5550",
  eye: "#2a2024",
  honeydew: "#d98aa2",
};
const C = MEALYBUG_COLORS;

/** The figure is as large as the bug in the sim: the body below is 34 units to each side. */
const SIZE = MEALYBUG.radius / 34;

/** The rows of wax across its back: their height on the back and their width. */
const ROWS: readonly (readonly [number, number])[] = [
  [24, 0.55],
  [16, 0.82],
  [8, 0.96],
  [0, 1],
  [-8, 0.97],
  [-16, 0.85],
  [-24, 0.6],
];

/** The wax threads at its rim (right side): their height and their angle out of the side. */
const THREADS: readonly (readonly [number, number])[] = [
  [26, -0.75],
  [17, -1.15],
  [8, -1.4],
  [-1, -1.6],
  [-10, -1.8],
  [-19, -2.05],
  [-27, -2.4],
];

const waxRows: Part[] = ROWS.map(([y, wide], index) => ({
  name: `wax-row-${String(index)}`,
  at: [0, y, 9],
  shape: { kind: "sphere", size: [28 * wide, 5.4, 6.5] },
  color: index % 2 === 0 ? C.wax : C.waxShade,
  shine: 0,
}));

/** Soft tufts of wax on top: the wool. */
const tufts: Part[] = [
  [-7, 12],
  [8, 5],
  [-5, -6],
  [7, -15],
  [0, 20],
].map(([x = 0, y = 0], index) => ({
  name: `wax-tuft-${String(index)}`,
  at: [x, y, 13],
  shape: { kind: "sphere", size: [7, 6.5, 4.5] },
  color: C.wax,
  outline: false,
  shine: 0,
}));

const threads: Part[] = THREADS.flatMap(([y, turn], index) =>
  pair({
    name: `wax-thread-${String(index)}-right`,
    at: [24 * Math.sqrt(1 - (y / 36) ** 2), y, 3],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.7, length: 9 },
    shapeAt: [0, 4.5, 0],
    color: C.wax,
    shine: 0,
  }),
);

const leg = (name: string, y: number, turn: number): Part => ({
  name: `leg-${name}-right`,
  at: [20, y, -5],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.3, length: 8 },
  shapeAt: [0, 4, 0],
  color: C.leg,
  outline: false,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "bug",
      parts: [
        ...pair(leg("front", 14, -1.1)),
        ...pair(leg("mid", 2, -1.6)),
        ...pair(leg("rear", -11, -2.1)),
        {
          name: "belly",
          shape: { kind: "sphere", size: [26, 33, 11] },
          color: C.body,
          shine: 0.15,
          parts: [
            ...ROWS.slice(0, -1).map(([y, wide], index): Part => ({
              name: `fold-${String(index)}`,
              at: [0, y - 4, 7.5],
              shape: { kind: "sphere", size: [25 * wide, 1.4, 4] },
              color: C.bodyDark,
              outline: false,
            })),
            ...waxRows,
            ...tufts,
            ...threads,
            ...pair({
              name: "tail-thread-right",
              at: [5, -30, 2],
              turn: [0, 0, -2.85],
              shape: { kind: "capsule", radius: 1.9, length: 17 },
              shapeAt: [0, 8.5, 0],
              color: C.wax,
              shine: 0,
            }),
            {
              name: "honeydew",
              at: [0, -36, 6],
              shape: { kind: "sphere", size: [5, 5, 5] },
              color: C.honeydew,
              shine: 0.7,
              outline: false,
            },
          ],
        },
        {
          name: "head",
          at: [0, 30, 1],
          shape: { kind: "sphere", size: [10, 6, 6] },
          color: C.body,
          parts: [
            ...pair({
              name: "eye-right",
              at: [5, 2, 4],
              shape: { kind: "sphere", size: [1.6, 1.6, 1] },
              color: C.eye,
              surface: "flat",
              outline: false,
            }),
            ...pair({
              name: "antenna-right",
              at: [4, 4, 1],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.9, length: 9 },
              shapeAt: [0, 4.5, 0],
              color: C.leg,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The wax for the part of its wax that it lost: smaller and smaller, but a little stays to the end. */
function waxPose(wear: number): Pose {
  const left = 1 - clamp(wear, 0, 1);
  const rows = 0.25 + 0.75 * left;
  const tuft = left;
  const thread = 0.15 + 0.85 * left;
  const pose: Pose = {};
  ROWS.forEach((_row, index) => {
    pose[`wax-row-${String(index)}`] = { grow: [1, rows, rows] };
  });
  tufts.forEach((tuftPart) => {
    pose[tuftPart.name] = { grow: Math.max(tuft, 0.001) };
  });
  return addPoses(
    pose,
    ...THREADS.map((_thread, index) =>
      bothSides(`wax-thread-${String(index)}-right`, { grow: [1, thread, 1] }),
    ),
    bothSides("tail-thread-right", { grow: [1, thread, 1] }),
  );
}

/** It hangs from its ant: its legs paddle in the air, and its tail threads sway. */
function hanging(time: number): Pose {
  return addPoses(
    { bug: { turn: [0, 0, wave(time, 0.6) * 0.05], grow: SIZE } },
    bothSides("leg-front-right", { turn: [0, 0, wave(time, 3.1) * 0.3] }),
    bothSides("leg-mid-right", { turn: [0, 0, wave(time, 3.1, 0.33) * 0.3] }),
    bothSides("leg-rear-right", { turn: [0, 0, wave(time, 3.1, 0.66) * 0.3] }),
    bothSides("tail-thread-right", { turn: [0, 0, wave(time, 0.9) * 0.12] }),
    bothSides("antenna-right", { turn: [0, 0, wave(time, 1.4) * 0.15] }),
    { honeydew: { grow: 0.001 } },
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const base = addPoses(hanging(input.time), waxPose(input.wear ?? 0));
  switch (input.motion) {
    case "flick": {
      // It lifts its back end, a pink drop swells at its tip, and it flicks the drop away.
      const warn = MEALYBUG.honeydew.warnSeconds;
      const lift = keys(
        [
          [0, 0],
          [warn, 1],
          [warn + 0.08, -0.6],
          [warn + 0.25, 0],
        ],
        t,
      );
      const drop = t < warn ? ease(t / warn) : 0.001;
      return {
        parts: addPoses(base, {
          belly: { turn: [-0.35 * lift, 0, 0], grow: [1, 1 + 0.04 * lift, 1] },
          honeydew: { grow: Math.max(drop * 1.4, 0.001) },
        }),
        flash: 0,
      };
    }
    case "fall": {
      // Its ant died: it tumbles down, slowly, and gets smaller (far from the camera, down on the floor).
      const fall = clamp(input.fall ?? t / MEALYBUG.fall.seconds, 0, 1);
      return {
        parts: addPoses(base, {
          bug: { turn: [0, 0, fall * 2.4], grow: 1 - 0.45 * fall },
          belly: { turn: [0.5 * Math.sin(fall * 6), 0, 0] },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(base, {
          belly: { grow: [1 + 0.1 * dent, 1 - 0.08 * dent, 1 - 0.1 * dent] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      // It squashes flat, and its wax puffs apart.
      const squash = ease(t / 0.35);
      const gone = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base, {
          bug: { grow: Math.max(gone, 0.001) },
          belly: { grow: [1 + 0.3 * squash, 1 - 0.2 * squash, 1 - 0.6 * squash] },
        }),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const mealybug: Figure = {
  name: "mealybug",
  label: "Wolllaus",
  spec: { root, shine: 0.1 },
  motions: [
    { name: "hang", label: "Hängen", seconds: null },
    { name: "flick", label: "Honigtau schnippen", seconds: MEALYBUG.honeydew.warnSeconds + 0.25 },
    { name: "fall", label: "Fallen", seconds: MEALYBUG.fall.seconds },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
