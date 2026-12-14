import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// The silverfish from above: +y is forward (its head). Its marks: a flat drop of liquid silver that gets narrow to its tail,
// rows of scales, two long antennas and three long threads at its tail, and no wings. In the game,
// `render/silverfish-view.ts` draws it as a band that bends on its way, in these colors. This figure is for the gallery and
// the setup.

export const SILVERFISH_COLORS = {
  silver: "#cfd9e6",
  light: "#f6fbff",
  shade: "#7f8fa8",
  deep: "#4a5670",
  /** Without its scales. */
  dull: "#8b8378",
  dullShade: "#5b5450",
  feeler: "#b9c4d6",
  leg: "#8d99b0",
  eye: "#f4ffff",
  pupil: "#101522",
  outline: "#161a26",
};
const C = SILVERFISH_COLORS;

export const SILVERFISH_DEATH_SECONDS = 0.75;

/** The segments of its body, from the neck to the tail: the place, the half width and the half length. */
const SEGMENTS = [
  { y: 6, wide: 9.2, long: 5.4 },
  { y: -0.5, wide: 9.8, long: 5.4 },
  { y: -7, wide: 9, long: 5.2 },
  { y: -13.2, wide: 7.6, long: 5 },
  { y: -19, wide: 5.9, long: 4.8 },
  { y: -24.4, wide: 4, long: 4.4 },
];

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...[-1, 0, 1].map((side): Part => ({
          name: `thread-${String(side + 1)}`,
          at: [side * 1.6, -27, 0],
          turn: [0, 0, Math.PI + side * 0.42],
          shape: { kind: "capsule", radius: 0.7, length: side === 0 ? 24 : 19 },
          shapeAt: [0, side === 0 ? 12 : 9.5, 0],
          color: C.feeler,
        })),
        ...[
          { name: "front", y: 8, turn: -1.1 },
          { name: "mid", y: 2, turn: -1.6 },
          { name: "rear", y: -5, turn: -2.2 },
        ].flatMap(({ name, y, turn }) =>
          pair({
            name: `leg-${name}-right`,
            at: [7, y, -2],
            turn: [0, 0, turn],
            shape: { kind: "capsule", radius: 0.9, length: 7 },
            shapeAt: [0, 4, 0],
            color: C.leg,
          }),
        ),
        // The front segments lie over the back ones, as the scales of a fish.
        ...SEGMENTS.toReversed().map(({ y, wide, long }, index): Part => {
          const number = SEGMENTS.length - 1 - index;
          return {
            name: `segment-${String(number)}`,
            at: [0, y, index * 0.5],
            shape: { kind: "sphere", size: [wide, long, 3.4] },
            color: number % 2 === 0 ? C.silver : C.light,
            shine: 1,
            parts: [
              {
                name: `scale-${String(number)}`,
                at: [0, -long * 0.3, 3],
                shape: { kind: "sphere", size: [wide * 0.62, 0.7, 0.5] },
                color: C.shade,
                outline: false,
              },
            ],
          };
        }),
        {
          name: "head",
          at: [0, 12.5, 3.2],
          shape: { kind: "sphere", size: [7, 5.2, 3.6] },
          color: C.silver,
          shine: 1,
          parts: [
            ...pair({
              name: "feeler-right",
              at: [2.6, 4, 0],
              turn: [0, 0, -0.45],
              shape: { kind: "capsule", radius: 0.65, length: 24 },
              shapeAt: [0, 12, 0],
              color: C.feeler,
            }),
            ...pair({
              name: "eye-right",
              at: [4.4, 1.6, 2.4],
              shape: { kind: "sphere", size: [2.6, 2.8, 1.8] },
              color: C.eye,
              surface: "flat",
              shines: true,
              parts: [
                {
                  name: "pupil-right",
                  at: [0.2, 0.8, 1.4],
                  shape: { kind: "sphere", size: [1.2, 1.4, 0.7] },
                  color: C.pupil,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** It wriggles as a fish: a wave runs from its head to its tail. */
function swim(time: number, hurry = 1, size = 1): Pose {
  const pose: Pose = {
    torso: { turn: [0, 0, wave(time, 1.6 * hurry) * 0.06 * size] },
    head: { move: [wave(time, 1.6 * hurry) * 0.8 * size, 0, 0] },
  };
  SEGMENTS.forEach((_, index) => {
    const lag = -0.11 * (index + 1);
    pose[`segment-${String(index)}`] = {
      move: [wave(time, 1.6 * hurry, lag) * (0.6 + index * 0.75) * size, 0, 0],
    };
  });
  [0, 1, 2].forEach((index) => {
    pose[`thread-${String(index)}`] = {
      move: [wave(time, 1.6 * hurry, -0.75) * 4.6 * size, 0, 0],
      turn: [0, 0, wave(time, 1.6 * hurry, -0.95) * 0.3 * size],
    };
  });
  return addPoses(
    pose,
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 1.1) * 0.16] },
      { turn: [0, 0, wave(time, 1.1, 0.35) * 0.16] },
    ),
    ...["front", "mid", "rear"].map((name, index) =>
      bothSides(
        `leg-${name}-right`,
        { turn: [0, 0, wave(time, 5 * hurry, index / 3) * 0.35] },
        { turn: [0, 0, wave(time, 5 * hurry, index / 3 + 0.5) * 0.35] },
      ),
    ),
  );
}

function motionOf({ time, motionTime: t, motion }: FigureInput): FigurePose {
  switch (motion) {
    case "warn":
      // It stands still and shivers, its feelers point ahead.
      return {
        parts: addPoses(swim(time, 3.5, 0.4), bothSides("feeler-right", { turn: [0, 0, 0.28] })),
        flash: Math.max(wave(t, 5), 0) * 0.5,
      };
    case "rush":
      return {
        parts: addPoses(swim(time, 2.4, 1.1), { torso: { grow: [0.9, 1.14, 1] } }),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(swim(time, 2), {
          torso: { grow: [1 + 0.25 * squash, 1 - 0.15 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It melts as a drop of silver: wide and flat, then nothing.
      const part = ease(t / SILVERFISH_DEATH_SECONDS);
      const swell = 1 + 0.35 * ease(t / 0.12);
      return {
        parts: addPoses(swim(time, 0.5, 1 - part), {
          torso: { grow: [swell * (1 - part), swell * (1 - part * part), 1 - part] },
        }),
        flash: 1 - 0.7 * ease(t / 0.3),
      };
    }
    default:
      return { parts: swim(time), flash: 0 };
  }
}

export const silverfish: Figure = {
  name: "silverfish",
  label: "Silberfischchen",
  spec: { root, shine: 0.9 },
  motions: [
    { name: "hover", label: "Schwimmen", seconds: null },
    { name: "warn", label: "Warnung", seconds: null },
    { name: "rush", label: "Angriff", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: SILVERFISH_DEATH_SECONDS },
  ],
  pose: motionOf,
};
