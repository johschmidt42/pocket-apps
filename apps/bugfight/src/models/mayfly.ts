import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The mayfly from above: +y is forward (its head). Its marks: large pale wings, a fine body, and three threads at its tail
// that are longer than its body. In the game, `render/mayflies-view.ts` draws it as a painted picture in these colors: 36
// of them are too many for a figure each. This figure is for the gallery, the setup screen and the armory.

export const MAYFLY_COLORS = {
  /** In its skin: dull and grey, the wings as milk. */
  skinBody: "#b9ab8e",
  skinBand: "#8d7d66",
  skinWing: "#cdd3cf",
  /** After its moult: light and clear. */
  body: "#fff1cf",
  band: "#e0a468",
  wing: "#e9fbff",
  vein: "#7fb8cc",
  thread: "#fff8e6",
  eye: "#b4442f",
  pupil: "#2a1420",
  outline: "#2b2a3a",
};
const C = MAYFLY_COLORS;

export const MAYFLY_DEATH_SECONDS = 0.7;

function wing(name: "fore" | "hind", at: Vec3, turn: number, long: number, wide: number): Part {
  return {
    name: `wing-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [wide, long / 2, 0.6] },
    shapeAt: [0, long / 2, 0],
    color: C.wing,
    surface: "wing",
    parts: [
      {
        name: `vein-${name}-right`,
        at: [wide * 0.2, long * 0.5, 0.8],
        shape: { kind: "capsule", radius: 0.5, length: long * 0.7 },
        color: C.vein,
        surface: "flat",
        outline: false,
      },
    ],
  };
}

const thread = (name: string, turn: number, long: number): Part => ({
  name: `thread-${name}`,
  at: [0, -24, 0],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 0.8, length: long },
  shapeAt: [0, -long / 2, 0],
  color: C.thread,
  surface: "flat",
  outline: false,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(wing("hind", [2.6, 0, 2], -2.1, 17, 7)),
        ...pair(wing("fore", [3, 4, 3], -1.35, 36, 11)),
        {
          name: "tail",
          at: [0, -2, 0],
          shape: { kind: "capsule", radius: 2.7, length: 19 },
          shapeAt: [0, -11, 0],
          color: C.body,
          parts: [
            ...[0, 1, 2].map((index): Part => ({
              name: `band-${String(index)}`,
              at: [0, -6 - index * 6, 0.4],
              shape: { kind: "sphere", size: [2.9, 1.3, 2.9] },
              color: C.band,
              outline: false,
            })),
            thread("middle", 0, 34),
            thread("right", 0.3, 32),
            thread("left", -0.3, 32),
          ],
        },
        {
          name: "chest",
          at: [0, 4, 1.5],
          shape: { kind: "sphere", size: [5, 7.6, 4.8] },
          color: C.body,
        },
        ...pair({
          // The long front legs: it holds them out in front of it in the dance.
          name: "arm-right",
          at: [2.6, 10, 0],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.9, length: 13 },
          shapeAt: [0, 7, 0],
          color: C.band,
        }),
        {
          name: "head",
          at: [0, 12, 2],
          shape: { kind: "sphere", size: [5, 4, 4] },
          color: C.body,
          parts: pair({
            name: "eye-right",
            at: [4, 1.4, 1.6],
            shape: { kind: "sphere", size: [3.6, 3.8, 3.2] },
            color: C.eye,
            parts: [
              {
                name: "pupil-right",
                at: [-0.2, 1.3, 2.8],
                shape: { kind: "sphere", size: [1.4, 1.7, 0.6] },
                color: C.pupil,
                surface: "flat",
                outline: false,
              },
            ],
          }),
        },
      ],
    },
  ],
};

/** The wings from wide (0) to raised over its back (1), and the threads from a fan (0) to one line (1). */
function shape(raised: number, line: number): Pose {
  return addPoses(
    bothSides("wing-fore-right", {
      turn: [0, 0, -0.95 * raised],
      grow: [1 - 0.45 * raised, 1, 1],
    }),
    bothSides("wing-hind-right", { turn: [0, 0, -0.5 * raised] }),
    {
      "thread-right": { turn: [0, 0, -0.24 * line] },
      "thread-left": { turn: [0, 0, 0.24 * line] },
    },
  );
}

/** The dance: steeply up with fast wings, then down on wide wings with its threads as a fan. */
function dance(time: number): Pose {
  const part = (time / 1.9) % 1;
  const up = part < 0.3;
  const height = up ? ease(part / 0.3) : 1 - ease((part - 0.3) / 0.7);
  const beat = up ? wave(time, 13) * 0.35 : wave(time, 3) * 0.12;
  return addPoses(
    { torso: { move: [wave(time, 0.5) * 3, height * 26 - 13, 0] } },
    shape((up ? 0.45 : 0.08) + beat, up ? 0.9 : 0),
  );
}

/** It breaks as dry paper: a puff of scales, its wings sail away. */
function death(t: number): FigurePose {
  const part = ease(t / MAYFLY_DEATH_SECONDS);
  const size = keys(
    [
      [0, 1],
      [0.07, 1.35],
      [0.2, 1],
      [MAYFLY_DEATH_SECONDS, 0],
    ],
    t,
  );
  return {
    parts: addPoses(
      { torso: { turn: [0, 0, 3 * part], grow: size } },
      bothSides("wing-fore-right", {
        move: [30 * part, 10 * part, 0],
        turn: [0, t * 12, 2 * part],
      }),
      bothSides("wing-hind-right", { move: [22 * part, -14 * part, 0], turn: [0, t * 10, 0] }),
    ),
    flash: 1 - ease(t / 0.16),
  };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "flare":
      return {
        parts: addPoses({ torso: { move: [wave(t, 14) * 0.8, 0, 0] } }, shape(ease(t / 0.2), 0.6)),
        flash: Math.max(wave(t * t * 2 + t, 1), 0) * 0.5,
      };
    case "fall":
      return {
        parts: addPoses({ torso: { grow: [0.85, 1.2, 1] } }, shape(1, 1)),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(dance(time), { torso: { grow: [1 + 0.2 * squash, 1 - 0.1 * squash, 1] } }),
        flash: squash,
      };
    }
    case "death":
      return death(t);
    default:
      return { parts: dance(time), flash: 0 };
  }
}

export const mayfly: Figure = {
  name: "mayfly",
  label: "Eintagsfliege",
  spec: { root, shine: 0.2 },
  motions: [
    { name: "hover", label: "Tanz", seconds: null },
    { name: "flare", label: "Flügel hoch", seconds: null },
    { name: "fall", label: "Fall", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: MAYFLY_DEATH_SECONDS },
  ],
  pose,
};
