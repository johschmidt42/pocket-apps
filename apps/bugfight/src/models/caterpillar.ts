import { CATERPILLAR } from "../content/enemies.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The caterpillar on a silk thread, the third enemy. It hangs upright, as the ant does, and shows its face
// to the player: +y is up, +z is to the camera. Its head is at the top. The thread goes up from its head
// to a small tuft of silk, which the wind carries. Its body is a row of round segments with yellow spots.
// When its fuse burns, it swells and blinks: it is a living bomb.

const GREEN = "#86cf45";
const DARK_GREEN = "#5e9e2f";
const SPOT = "#ffd23a";
const SILK = "#f4f6ee";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const MOUTH = "#2a1410";

/** The segments of the body, from the head down: the place of each one and its size. */
const SEGMENTS: { y: number; size: [number, number, number] }[] = [
  { y: 0, size: [9.5, 8.5, 8.5] },
  { y: -9, size: [10.5, 9, 9.5] },
  { y: -18, size: [10, 8.5, 9] },
  { y: -26.5, size: [8.5, 7.8, 8] },
  { y: -33.5, size: [6.5, 6, 6.5] },
];

/** One segment of the body. A segment hangs under the one before it, so the body can wriggle. */
function segment(index: number): Part {
  const now = SEGMENTS[index];
  const before = SEGMENTS[index - 1];
  if (now === undefined) throw new Error(`No segment ${String(index)}.`);
  const parts: Part[] = [
    {
      // A yellow spot on the front.
      name: `spot-${String(index + 1)}`,
      at: [0, 0.5, now.size[2] - 0.4],
      shape: { kind: "sphere", size: [2.6, 2.4, 1] },
      color: SPOT,
      surface: "flat",
      outline: false,
    },
  ];
  // The front segments have short legs.
  if (index < 3) {
    parts.push(
      ...pair({
        name: `leg-${String(index + 1)}-right`,
        at: [now.size[0] - 1.5, -2.5, 2],
        turn: [0, 0, 2.3],
        shape: { kind: "capsule", radius: 1.1, length: 2.5 },
        shapeAt: [0, 2, 0],
        color: DARK_GREEN,
      }),
    );
  }
  const next = SEGMENTS[index + 1] === undefined ? [] : [segment(index + 1)];
  return {
    name: `segment-${String(index + 1)}`,
    at: [0, before === undefined ? 0 : now.y - before.y, 0],
    shape: { kind: "sphere", size: now.size },
    color: index % 2 === 0 ? GREEN : DARK_GREEN,
    parts: [...parts, ...next],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      // The thread from the head up to the silk.
      name: "thread",
      at: [0, 17, -1],
      shape: { kind: "capsule", radius: 0.35, length: 26 },
      shapeAt: [0, 13, 0],
      color: SILK,
      surface: "flat",
      outline: false,
      parts: [
        {
          // The tuft of silk that the wind carries: three soft, bright balls.
          name: "silk",
          at: [0, 30, 0],
          parts: [
            {
              name: "silk-1",
              shape: { kind: "sphere", size: [13, 6.5, 6] },
              color: SILK,
              surface: "wing",
            },
            {
              name: "silk-2",
              at: [-6, 4, 0.5],
              shape: { kind: "sphere", size: [8, 5.5, 5] },
              color: SILK,
              surface: "wing",
            },
            {
              name: "silk-3",
              at: [6, 4.5, -0.5],
              shape: { kind: "sphere", size: [8.5, 5, 5] },
              color: SILK,
              surface: "wing",
            },
          ],
        },
      ],
    },
    {
      name: "head",
      at: [0, 9, 0],
      shape: { kind: "sphere", size: [9.5, 9, 9] },
      color: GREEN,
      parts: [
        ...pair({
          name: "eye-right",
          at: [3.8, 2, 7.6],
          turn: [0, 0.3, 0],
          shape: { kind: "sphere", size: [3.4, 4, 2.2] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.5, -0.6, 1.8],
              shape: { kind: "sphere", size: [1.6, 1.9, 0.8] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          // A brow that goes up at the middle: a mean, happy look.
          name: "brow-right",
          at: [4, 6.6, 7.8],
          turn: [0, 0, -1.9],
          shape: { kind: "capsule", radius: 0.9, length: 3.6 },
          color: MOUTH,
          outline: false,
        }),
        {
          // A wide grin.
          name: "mouth",
          at: [0, -4, 8.4],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 0.9, length: 5.5 },
          color: MOUTH,
          outline: false,
        },
        ...pair({
          name: "antenna-right",
          at: [3.5, 7.5, 2],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.7, length: 4 },
          shapeAt: [0, 2.5, 0],
          color: DARK_GREEN,
        }),
      ],
    },
    segment(0),
  ],
};

/** The motion in the air: the caterpillar swings on its thread, and its body wriggles. */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const [side] = input.lean;
  const [lookX, lookY] = input.look;
  const wriggle: Pose = {};
  SEGMENTS.forEach((_, index) => {
    wriggle[`segment-${String(index + 1)}`] = {
      turn: [0, 0, wave(time, 0.9, index * 0.18) * 0.09],
    };
  });
  // The caterpillar closes its eyes for a moment, about each 3.8 seconds.
  const blink = (time + 0.9) % 3.8 < 0.11 ? 0.15 : 1;
  return addPoses(
    {
      // It leans against the swing: its body lags behind the silk.
      body: { move: [0, wave(time, 0.6) * 1.5, 0], turn: [0, 0, -side * 0.3] },
      silk: { move: [wave(time, 0.5) * 1.2, 0, 0], grow: 1 + wave(time, 0.7) * 0.05 },
      head: { turn: [0, lookX * 0.15, wave(time, 0.9) * 0.05] },
      "pupil-right": { move: [lookX * 1.2, lookY * 1.2, 0] },
      "pupil-left": { move: [lookX * 1.2, lookY * 1.2, 0] },
    },
    wriggle,
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", { turn: [0, 0, wave(time, 1.3) * 0.15] }),
  );
}

/**
 * The fuse: the caterpillar swells more and more, opens its eyes wide and blinks faster and faster.
 * `amount` goes from 0 (start) to 1 (it bursts).
 */
function fuse(input: FigureInput, amount: number): FigurePose {
  const swell = 1 + 0.45 * ease(amount);
  const grow: Pose = {};
  SEGMENTS.forEach((_, index) => {
    // The first segment grows with the head: the others grow on top of it.
    grow[`segment-${String(index + 1)}`] = { grow: index === 0 ? swell : 1 + 0.06 * amount };
  });
  // The blinks come faster: from 3 to 14 per second.
  const blinks = 3 * input.motionTime + 5.5 * input.motionTime * input.motionTime;
  const on = Math.sin(2 * Math.PI * blinks) > 0 ? 1 : 0;
  return {
    parts: addPoses(
      hover(input),
      grow,
      { head: { grow: 1 + 0.2 * ease(amount) }, mouth: { grow: [1, 1 + 0.6 * amount, 1] } },
      bothSides("eye-right", { grow: 1 + 0.35 * amount }),
      // A small shake just before the burst.
      { body: { move: [wave(input.time, 23) * 1.5 * amount, 0, 0] } },
    ),
    flash: on * (0.5 + 0.45 * amount),
  };
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "fuse":
      return fuse(input, Math.min(t / CATERPILLAR.fuseSeconds, 1));
    case "chain":
      // In a chain, the fuse is short: the same swell, but fast.
      return fuse(input, Math.min(t / CATERPILLAR.chainSeconds, 1));
    case "death": {
      // It bursts: it grows fast and is gone. The burst of the effects covers it.
      const size = keys(
        [
          [0, 1.4],
          [0.06, 1.8],
          [0.15, 0],
        ],
        t,
      );
      return { parts: addPoses(hover(input), { body: { grow: size } }), flash: 1 };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

export const caterpillar: Figure = {
  name: "caterpillar",
  label: "Raupe",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    // The sim ends the fuse: the motions repeat until the caterpillar bursts.
    { name: "fuse", label: "Zünden", seconds: null },
    { name: "chain", label: "Kette", seconds: null },
    // The view removes a dead enemy after 0.5 second. Until then, the caterpillar has no size.
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose,
};
