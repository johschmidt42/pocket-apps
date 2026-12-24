import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// The red admiral ("Admiral", Vanessa atalanta) from above: +y is its head. Its marks: velvet wings, nearly black, with a band
// of fire red across the fore wing and at the edge of the hind wing, and gray spots in the tips. It is drunk: its large
// eyes look in two directions, its feelers hang, its nose is red, and its snout is not rolled up well. Its belly swells before
// a hiccup. The wings are painted (`render/autumn-wings-painter.ts`): one picture for each side.

export const ADMIRAL_COLORS = {
  root: "#7e5a3e",
  velvet: "#4a342d",
  dark: "#1f191c",
  rim: "#86705e",
  band: "#d64a22",
  bandLight: "#f0814a",
  bandDark: "#7c2515",
  spot: "#aca79e",
  fur: "#6e4e3a",
  furLight: "#8a6548",
  belly: "#5d4335",
  bellyLight: "#94694a",
  head: "#6a4a36",
  eye: "#c9a66a",
  pupil: "#1b1215",
  lid: "#7d583f",
  nose: "#c8432f",
  feeler: "#7a5a44",
  club: "#d9934a",
};
const C = ADMIRAL_COLORS;

/** The frame of the picture of the wings, with their root at (0, 0). */
export const ADMIRAL_WING = { width: 58, height: 74, middle: { x: 24, y: 0 } };

const FULL = 2 * Math.PI;

const wing: Part = {
  name: "wing-right",
  at: [4, 5, 1],
  shape: {
    kind: "picture",
    picture: "admiral-wing-right",
    width: ADMIRAL_WING.width,
    height: ADMIRAL_WING.height,
  },
  shapeAt: [ADMIRAL_WING.middle.x, ADMIRAL_WING.middle.y, 0],
};
const wings: Part[] = [
  wing,
  {
    ...wing,
    name: "wing-left",
    at: [-4, 5, 1],
    shape: {
      kind: "picture",
      picture: "admiral-wing-left",
      width: ADMIRAL_WING.width,
      height: ADMIRAL_WING.height,
    },
    shapeAt: [-ADMIRAL_WING.middle.x, ADMIRAL_WING.middle.y, 0],
  },
];

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...wings,
        {
          name: "belly",
          at: [0, 0, 4],
          shape: { kind: "sphere", size: [6.6, 15, 6.6] },
          shapeAt: [0, -12, 0],
          color: C.belly,
          shine: 0.1,
          parts: [-6, -12, -18].map((y, index): Part => ({
            name: `belly-ring-${String(index)}`,
            at: [0, y, 1.2],
            shape: { kind: "sphere", size: [6.2 - index * 0.8, 1.3, 6] },
            color: C.bellyLight,
            outline: false,
          })),
        },
        {
          name: "back",
          at: [0, 7, 5],
          shape: { kind: "sphere", size: [8, 9.5, 7.4] },
          color: C.fur,
          shine: 0.05,
          parts: [
            {
              name: "back-light",
              at: [-1.6, 1.8, 5.6],
              shape: { kind: "sphere", size: [4.4, 5.4, 2] },
              color: C.furLight,
              outline: false,
            },
          ],
        },
        {
          name: "head",
          at: [0, 17, 5],
          shape: { kind: "sphere", size: [7, 6, 6] },
          color: C.head,
          parts: [
            ...pair({
              name: "eye-right",
              at: [5.2, 2.6, 2.6],
              shape: { kind: "sphere", size: [4.6, 4.8, 4.2] },
              color: C.eye,
              shine: 0.5,
              shines: true,
              parts: [
                {
                  // The pupil goes around on the eye: nobody is home.
                  name: "gaze-right",
                  parts: [
                    {
                      name: "pupil-right",
                      at: [0, 0, 3.6],
                      shape: { kind: "sphere", size: [2, 2, 1.1] },
                      color: C.pupil,
                      outline: false,
                    },
                  ],
                },
                {
                  name: "lid-right",
                  at: [0, -1.8, 1],
                  shape: { kind: "sphere", size: [4.9, 3.5, 3.9] },
                  color: C.lid,
                  outline: false,
                },
              ],
            }),
            {
              name: "nose",
              at: [0, 5.6, 1.6],
              shape: { kind: "sphere", size: [2.5, 2.4, 2.4] },
              color: C.nose,
              shine: 0.6,
              parts: [
                {
                  // The snout: it hangs out in a loose curl.
                  name: "snout",
                  at: [0, 1.6, -1],
                  turn: [0, 0, 0.5],
                  shape: { kind: "capsule", radius: 0.8, length: 6 },
                  shapeAt: [0, 3.4, 0],
                  color: C.pupil,
                  outline: false,
                  parts: [
                    {
                      name: "snout-tip",
                      at: [0, 7, 0],
                      turn: [0, 0, 1.5],
                      shape: { kind: "capsule", radius: 0.7, length: 3.4 },
                      shapeAt: [0, 2, 0],
                      color: C.pupil,
                      outline: false,
                    },
                  ],
                },
              ],
            },
            ...pair({
              name: "feeler-right",
              at: [2.6, 4.4, 2],
              turn: [0, 0, -0.55],
              shape: { kind: "capsule", radius: 0.8, length: 11 },
              shapeAt: [0, 5.5, 0],
              color: C.feeler,
              outline: false,
              parts: [
                {
                  name: "feeler-tip-right",
                  at: [0, 11, 0],
                  turn: [0, 0, -0.75],
                  shape: { kind: "capsule", radius: 0.8, length: 6 },
                  shapeAt: [0, 3, 0],
                  color: C.feeler,
                  outline: false,
                  parts: [
                    {
                      name: "club-right",
                      at: [0, 7.4, 0],
                      shape: { kind: "sphere", size: [1.8, 2.6, 1.8] },
                      color: C.club,
                    },
                  ],
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The wings fold up over the back: from above, they get narrow. `open` from 0 to 1. */
const opened = (right: number, left: number): Pose =>
  bothSides(
    "wing-right",
    { grow: [0.3 + 0.7 * right, 1, 1], turn: [0, 0, 0.16 * (1 - right)] },
    { grow: [0.3 + 0.7 * left, 1, 1], turn: [0, 0, 0.16 * (1 - left)] },
  );

/** The pupils go around, each one in its own way. */
function dizzyEyes(time: number, pace: number): Pose {
  const gaze = (turns: number): Pose[string] => ({
    move: [Math.cos(time * turns * FULL) * 1.7, Math.sin(time * turns * FULL) * 1.7, 0],
  });
  return {
    "gaze-right": gaze(0.55 * pace),
    "gaze-left": gaze(-0.42 * pace),
    "lid-right": { move: [0, wave(time, 0.35) * 0.9, 0] },
    "lid-left": { move: [0, wave(time, 0.27, 0.4) * 1.4, 0] },
  };
}

/** It reels: one wing is late, the head hangs to a side, the belly swings after it. */
function reeling(time: number): Pose {
  const beat = (phase: number) => 0.62 + 0.38 * wave(time, 4.3, phase);
  return addPoses(
    opened(beat(0), beat(0.13 + 0.09 * wave(time, 0.6))),
    dizzyEyes(time, 1),
    {
      torso: { turn: [0, 0, wave(time, 0.9) * 0.2], move: [wave(time, 1.3) * 2, 0, 0] },
      belly: { turn: [0, 0, wave(time, 0.9, 0.7) * 0.32] },
      head: { turn: [0, 0, wave(time, 0.7, 0.3) * 0.34] },
      snout: { turn: [0, 0, wave(time, 1.4) * 0.5] },
    },
    bothSides(
      "feeler-right",
      { turn: [0, 0, -0.4 + wave(time, 0.8) * 0.3] },
      { turn: [0, 0, 0.1 + wave(time, 0.6, 0.5) * 0.35] },
    ),
  );
}

/** Its belly and its cheeks fill with air. `full` from 0 to 1. */
function puffed(time: number, full: number): Pose {
  const tremble = wave(time, 15) * 0.05 * full;
  return addPoses(dizzyEyes(time, 0.4), opened(1, 1), {
    torso: { grow: 1 + 0.12 * full, turn: [0, 0, tremble] },
    belly: { grow: [1 + 1.35 * full + tremble, 1 + 0.25 * full, 1 + 1.1 * full] },
    head: { grow: [1 + 0.35 * full, 1 + 0.12 * full, 1 + 0.2 * full], move: [0, -1.5 * full, 0] },
    nose: { grow: 1 + 0.5 * full },
    // The eyes pop out: the lids go back.
    "lid-right": { grow: 1 - 0.75 * full },
    "lid-left": { grow: 1 - 0.75 * full },
    snout: { turn: [0, 0, -0.5 * full], grow: [1, 1 - 0.45 * full, 1] },
  });
}

const DEATH_SECONDS = 0.9;

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "puff":
      return { parts: puffed(time, ease(t / 0.5)), flash: 0 };
    case "hiccup": {
      // Hic: the air comes out at once, and the whole butterfly jerks.
      const jerk = Math.exp(-t * 9);
      return {
        parts: addPoses(reeling(time), puffed(time, 0.55 * jerk), {
          torso: { grow: [1 - 0.22 * jerk, 1 + 0.34 * jerk, 1] },
          snout: { grow: [1, 1 + 1.6 * jerk, 1] },
        }),
        flash: 0.25 * jerk,
      };
    }
    case "whizz": {
      // A balloon: thick at first, then thin. The wings flap behind it as rags.
      const air = 1 - clamp(t / 0.95, 0, 1);
      const rag = wave(time, 17);
      return {
        parts: addPoses(puffed(time, air), {
          torso: { grow: [0.92, 1.12, 1], turn: [0, 0, rag * 0.12] },
          "wing-right": { turn: [0, 0, -0.5 + rag * 0.16], grow: [0.75, 1, 1] },
          "wing-left": { turn: [0, 0, 0.5 + rag * 0.16], grow: [0.75, 1, 1] },
        }),
        flash: 0,
      };
    }
    case "top": {
      // It spins as a top, slower and slower.
      const turned = 16 * (1 - Math.exp(-t * 1.9));
      return {
        parts: addPoses(opened(0.95, 0.72), dizzyEyes(time, 3), {
          torso: { turn: [0, 0, turned] },
          belly: { turn: [0, 0, -0.45] },
          head: { turn: [0, 0, 0.4] },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(reeling(time), { torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1] } }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      // The last hiccup. Then it falls asleep on its way down.
      const swell = keys(
        [
          [0, 0],
          [0.16, 1],
          [0.3, 0],
        ],
        t,
      );
      const small = keys(
        [
          [0.2, 1],
          [DEATH_SECONDS, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          puffed(time, swell),
          opened(1 - 0.9 * ease(t / 0.6), 1 - 0.9 * ease(t / 0.7)),
          {
            torso: { turn: [0, 0, t * 5], grow: Math.max(small, 0.001) },
          },
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: reeling(time), flash: 0 };
  }
}

export const admiral: Figure = {
  name: "admiral",
  label: "Admiral",
  spec: { root, shine: 0.15 },
  motions: [
    { name: "reel", label: "Torkeln", seconds: null },
    { name: "puff", label: "Aufblähen", seconds: null },
    { name: "hiccup", label: "Hicksen", seconds: null },
    { name: "whizz", label: "Davonsausen", seconds: null },
    { name: "top", label: "Kreiseln", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: DEATH_SECONDS },
  ],
  pose,
};
