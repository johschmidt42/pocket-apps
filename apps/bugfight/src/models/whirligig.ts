import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The whirligig beetle, alone and large: the gallery and the setup show it. In the game, there are many of them:
// `render/whirligigs-view.ts` draws them as small painted pictures in the same colors. Its marks, from above: a black drop
// of lacquer with a pale rim, eyes that are split in two (a white one that looks over the water and a green one that looks
// under it), long front legs that grip, and four short paddles.

export const WHIRLIGIG_COLORS = {
  shell: "#1c2336",
  front: "#262f48",
  groove: "#4d628f",
  rim: "#efe3b8",
  gloss: "#a9c8ff",
  leg: "#e08a35",
  eye: "#fff6df",
  eyeUnder: "#7fe0c4",
  pupil: "#140f18",
  bubble: "#e4f7ff",
};

const C = WHIRLIGIG_COLORS;

/** The length of its death. */
export const WHIRLIGIG_DEATH_SECONDS = 0.7;

/** A short flat paddle with a fringe: the middle and the rear legs. */
function paddle(name: string, at: [number, number, number], turn: number): Part {
  return {
    name: `paddle-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [2.7, 7.4, 1] },
    shapeAt: [0, 6.4, 0],
    color: C.leg,
    parts: [-0.45, 0, 0.45].map((angle, index): Part => ({
      name: `fringe-${name}-${String(index)}-right`,
      at: [angle * 3, 12, 0],
      turn: [0, 0, -angle],
      shape: { kind: "capsule", radius: 0.5, length: 3.4 },
      shapeAt: [0, 1.6, 0],
      color: C.rim,
      outline: false,
    })),
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair({
          name: "arm-right",
          at: [6.5, 12, -2],
          turn: [0, 0, -0.55],
          shape: { kind: "capsule", radius: 1.25, length: 9 },
          shapeAt: [0, 5, 0],
          color: C.leg,
          parts: [
            {
              name: "hand-right",
              at: [0, 10, 0],
              turn: [0, 0, 0.85],
              shape: { kind: "capsule", radius: 1.1, length: 7 },
              shapeAt: [0, 4, 0],
              color: C.leg,
            },
          ],
        }),
        ...pair(paddle("mid", [9.5, 0, -2], -1.5)),
        ...pair(paddle("rear", [8, -8, -2], -2.15)),
        {
          // The pale rim around the shell. It shows the black beetle on black water.
          name: "rim",
          at: [0, -3.5, -1.5],
          shape: { kind: "sphere", size: [13.2, 19, 4] },
          color: C.rim,
        },
        {
          // The tip of the tail: the body is a drop.
          name: "tail",
          at: [0, -19, -1],
          shape: { kind: "sphere", size: [6, 6.5, 3.6] },
          color: C.shell,
        },
        {
          name: "shell",
          at: [0, -3.5, 0],
          shape: { kind: "sphere", size: [11.6, 17.6, 7.5] },
          color: C.shell,
          shine: 1,
          parts: [
            {
              name: "seam",
              at: [0, -1.5, 7.2],
              shape: { kind: "capsule", radius: 0.5, length: 22 },
              color: C.groove,
              outline: false,
            },
            ...pair({
              name: "groove-right",
              at: [4.6, -2, 6.5],
              turn: [0, 0, 0.06],
              shape: { kind: "capsule", radius: 0.42, length: 17 },
              color: C.groove,
              outline: false,
            }),
            ...pair({
              name: "groove-outer-right",
              at: [8, -2, 5],
              turn: [0, 0, 0.12],
              shape: { kind: "capsule", radius: 0.42, length: 12 },
              color: C.groove,
              outline: false,
            }),
          ],
        },
        {
          name: "front",
          at: [0, 11, 0],
          shape: { kind: "sphere", size: [10.2, 5.6, 6.4] },
          color: C.front,
          shine: 0.8,
        },
        {
          name: "head",
          at: [0, 15.6, 0],
          shape: { kind: "sphere", size: [7.4, 5.4, 5.2] },
          color: C.shell,
          parts: [
            ...pair({
              // The half of the eye that looks under the water: low, at the side.
              name: "eye-under-right",
              at: [6.1, 0.6, -0.6],
              shape: { kind: "sphere", size: [3.1, 3.6, 2.6] },
              color: C.eyeUnder,
            }),
            ...pair({
              // The half that looks over it.
              name: "eye-right",
              at: [3.7, 2, 3.4],
              shape: { kind: "sphere", size: [3.2, 3.5, 2.4] },
              color: C.eye,
              parts: [
                {
                  name: "pupil-right",
                  at: [0.4, 0.9, 2],
                  shape: { kind: "sphere", size: [1.35, 1.7, 0.8] },
                  color: C.pupil,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [2.6, 5, 0],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.8, length: 2.4 },
              shapeAt: [0, 1.4, 0],
              color: C.leg,
              outline: false,
            }),
          ],
        },
        {
          // The silver bubble of air that it takes down. Over the water, it has no size.
          name: "bubble",
          at: [0, -31, 2],
          shape: { kind: "sphere", size: [6, 6, 5] },
          color: C.bubble,
          shine: 1,
          flash: false,
        },
      ],
    },
  ],
};

const DRY: Pose = { bubble: { grow: 0 } };

/** It paddles: four quick strokes, and the body wags. */
function swim(time: number, hurry = 1): Pose {
  const beat = 7 * hurry;
  return addPoses(
    DRY,
    { torso: { turn: [0, 0, wave(time, beat / 2) * 0.07], move: [0, wave(time, 1.3) * 0.8, 0] } },
    bothSides(
      "paddle-mid-right",
      { turn: [0, 0, wave(time, beat) * 0.5] },
      { turn: [0, 0, wave(time, beat, 0.5) * 0.5] },
    ),
    bothSides(
      "paddle-rear-right",
      { turn: [0, 0, wave(time, beat, 0.3) * 0.45] },
      { turn: [0, 0, wave(time, beat, 0.8) * 0.45] },
    ),
    bothSides("arm-right", { turn: [0, 0, wave(time, 1.6) * 0.12] }),
  );
}

function motionOf({ time, motionTime: t, motion }: FigureInput): FigurePose {
  switch (motion) {
    case "spin": {
      // The sling: it turns around itself faster and faster, long and thin, and blinks.
      const wound = ease(t / 0.8);
      return {
        parts: addPoses(swim(time, 1 + wound), {
          torso: { turn: [0, 0, -t * t * 9], grow: [1 - 0.18 * wound, 1 + 0.22 * wound, 1] },
        }),
        flash: Math.max(wave(t * t * 1.5 + t * 2, 1), 0) * 0.7,
      };
    }
    case "skip": {
      // It hops over the water as a flat stone: high in the air it is large, at the water it is flat and wide.
      const hop = Math.abs(Math.sin(Math.PI * t * 2.4));
      return {
        parts: addPoses(DRY, {
          torso: { grow: [1.16 - 0.16 * hop + 0.3 * hop, 0.88 + 0.5 * hop, 1 + hop * 0.3] },
        }),
        flash: 0,
      };
    }
    case "submerge": {
      // Down, and the bubble at its tail shines.
      const down = ease(t / 0.2) * (1 - ease((t - 1) / 0.2));
      return {
        parts: addPoses(swim(time, 1.6), {
          torso: { grow: 1 - 0.2 * down },
          bubble: { grow: down * (1.15 + 0.15 * wave(time, 5)) },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(swim(time), {
          torso: { turn: [0, 0, 0.7 * squash], grow: [1 + 0.25 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It spins as a top, smaller and smaller: the water swallows it, as in a drain.
      const size = keys(
        [
          [0, 1],
          [0.08, 1.3],
          [0.2, 1],
          [WHIRLIGIG_DEATH_SECONDS, 0],
        ],
        t,
      );
      return {
        parts: addPoses(DRY, { torso: { turn: [0, 0, t * t * 46 + t * 8], grow: size } }),
        flash: 1 - ease(t / 0.15),
      };
    }
    default:
      return { parts: swim(time), flash: 0 };
  }
}

export const whirligig: Figure = {
  name: "whirligig",
  label: "Taumelkäfer",
  spec: { root, shine: 0.7 },
  motions: [
    { name: "hover", label: "Schwimmen", seconds: null },
    { name: "spin", label: "Schleudern", seconds: 1 },
    { name: "skip", label: "Hüpfen", seconds: null },
    { name: "submerge", label: "Tauchen", seconds: 1.2 },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: WHIRLIGIG_DEATH_SECONDS },
  ],
  pose: motionOf,
};
