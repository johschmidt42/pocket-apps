import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The potato beetle ("Kartoffelkäfer", Leptinotarsa decemlineata) from above: +y is its head. Its marks: ten black stripes on
// cream wing covers, an orange neck shield with black dots, and amber hind wings. It flies as all beetles do, with open covers:
// they stand out to its sides like two striped sleeves. It plays volleyball: a white sweatband with a red dot and two loose
// ends, and white bands at its wrists.

export const POTATO_BEETLE_COLORS = {
  cover: "#ead9a4",
  stripe: "#2b2320",
  belly: "#b8622f",
  bellyBand: "#7c3b1e",
  shield: "#d9803a",
  head: "#cf7434",
  dot: "#2b2320",
  eye: "#1b1414",
  leg: "#a9562a",
  band: "#ece7da",
  sun: "#c4392f",
  wing: "#d9a36a",
  juice: "#c9382a",
};
const C = POTATO_BEETLE_COLORS;

/** An open wing cover: it stands out to the side and a little to the front, with its long black stripes. */
const cover: Part = {
  name: "cover-right",
  at: [4.5, 4.5, 4],
  turn: [0, 0.18, -1.22],
  shape: { kind: "sphere", size: [8.2, 14.5, 4.2] },
  shapeAt: [0, 13, 0],
  color: C.cover,
  shine: 0.7,
  parts: [-5.4, -1.9, 1.8, 5.3].map((x, index): Part => {
    const outer = Math.abs(x) > 4;
    return {
      name: `stripe-${String(index)}-right`,
      at: [x, 13, outer ? 2.6 : 3.7],
      turn: [0, outer ? x * 0.1 : 0, -x * 0.012],
      shape: { kind: "sphere", size: [1.05, outer ? 8.6 : 12, 0.8] },
      color: C.stripe,
      outline: false,
    };
  }),
};

/** A front leg as an arm: the upper arm, the lower arm with its white wristband, and the hand. */
const arm: Part = {
  name: "arm-right",
  at: [7.5, 10, 0],
  turn: [0, 0, -0.75],
  shape: { kind: "capsule", radius: 1.7, length: 6 },
  shapeAt: [0, 3, 0],
  color: C.leg,
  parts: [
    {
      name: "forearm-right",
      at: [0, 6.5, 0],
      turn: [0, 0, 0.95],
      shape: { kind: "capsule", radius: 1.5, length: 6.5 },
      shapeAt: [0, 3.2, 0],
      color: C.leg,
      parts: [
        {
          name: "wristband-right",
          at: [0, 5, 0],
          shape: { kind: "cylinder", radius: 2.3, length: 2.4 },
          color: C.band,
          outline: false,
        },
        {
          name: "hand-right",
          at: [0, 8, 0.4],
          shape: { kind: "sphere", size: [2.5, 2.3, 2] },
          color: C.shield,
        },
      ],
    },
  ],
};

/** A short leg that hangs to the back. */
function leg(name: string, y: number, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at: [6, y, -2.5],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.2, length: 9 },
    shapeAt: [0, 4.5, 0],
    color: C.leg,
  };
}

/** The sweatband around the head, its red dot, and the two loose ends that flutter behind the left cheek. */
const sweatband: Part[] = [
  {
    name: "sweatband",
    at: [0, 0.4, 0.5],
    shape: { kind: "sphere", size: [9.1, 2.5, 6.8] },
    color: C.band,
    outline: false,
  },
  {
    name: "sun",
    at: [0, 0.4, 6.6],
    shape: { kind: "sphere", size: [2, 1.9, 0.9] },
    color: C.sun,
    outline: false,
  },
  ...[2.1, 2.6].map((turn, index): Part => ({
    name: `band-end-${String(index)}`,
    at: [-8.2, 0.2, 2],
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [1.4, 5.4, 0.7] },
    shapeAt: [0, 5, 0],
    color: C.band,
    outline: false,
  })),
];

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("mid", 1, -2.2)),
        ...pair(leg("rear", -6, -2.6)),
        ...pair({
          name: "wing-right",
          at: [4, 2, 2.4],
          turn: [0, 0, -2.1],
          shape: { kind: "sphere", size: [6, 14, 0.4] },
          shapeAt: [0, 13, 0],
          color: C.wing,
          surface: "wing",
        }),
        {
          name: "belly",
          at: [0, -5, 0],
          shape: { kind: "sphere", size: [9.4, 13.5, 6.5] },
          color: C.belly,
          shine: 0.35,
          parts: [2, -3, -7.5].map((y, index): Part => ({
            name: `belly-band-${String(index)}`,
            at: [0, y, 5.6 - index * 0.9],
            shape: { kind: "sphere", size: [6.6 - index * 1.1, 1.1, 1.2] },
            color: C.bellyBand,
            outline: false,
          })),
        },
        ...pair(cover),
        ...pair(arm),
        {
          name: "shield",
          at: [0, 8.5, 3],
          shape: { kind: "sphere", size: [10.6, 6.4, 6.2] },
          color: C.shield,
          shine: 0.6,
          parts: [
            ...pair({
              name: "shield-dot-right",
              at: [6.2, 0.4, 4.7],
              shape: { kind: "sphere", size: [1.5, 1.5, 0.9] },
              color: C.dot,
              outline: false,
            }),
            ...pair({
              name: "shield-mark-right",
              at: [1.7, -0.6, 5.8],
              turn: [0, 0, 0.4],
              shape: { kind: "sphere", size: [0.9, 2.5, 0.8] },
              color: C.dot,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 17, 3],
          shape: { kind: "sphere", size: [8.6, 6.8, 6] },
          color: C.head,
          shine: 0.5,
          parts: [
            ...sweatband,
            ...pair({
              name: "eye-right",
              at: [5.4, 4.2, 3],
              shape: { kind: "sphere", size: [2.5, 2.6, 2.4] },
              color: C.eye,
              shine: 1,
              outline: false,
            }),
            ...pair({
              name: "feeler-right",
              at: [3.4, 5.6, 2],
              turn: [0, 0, -0.55],
              shape: { kind: "capsule", radius: 0.7, length: 6 },
              shapeAt: [0, 3, 0],
              color: C.stripe,
              outline: false,
            }),
          ],
        },
        {
          // The juice of a burst tomato on its face: it shows only while the beetle is dazed.
          name: "splash",
          at: [0, 16.5, 9.2],
          shape: { kind: "sphere", size: [6.6, 5.4, 1.6] },
          color: C.juice,
          shine: 0.9,
          outline: false,
          parts: (
            [
              [6, 1.6, 2],
              [-5.4, 3, 1.7],
              [-3, -4.6, 1.9],
              [3.6, -4.2, 1.4],
            ] as const
          ).map(([x, y, size], index): Part => ({
            name: `splash-drop-${String(index)}`,
            at: [x, y, -0.4],
            shape: { kind: "sphere", size: [size, size, 1] },
            color: C.juice,
            shine: 0.9,
            outline: false,
          })),
        },
      ],
    },
  ],
};

/** The flight: the amber wings beat fast, the open covers rock a little, the ends of the sweatband flutter. */
function flight(time: number, hard = 1): Pose {
  return addPoses(
    { torso: { move: [0, wave(time, 1.9) * 0.9, 0], turn: [0, 0, wave(time, 1.1) * 0.05] } },
    bothSides("wing-right", {
      turn: [0, wave(time, 27 * hard) * 0.75, wave(time, 27 * hard, 0.25) * 0.2],
    }),
    bothSides("cover-right", { turn: [0, wave(time, 5) * 0.08, wave(time, 5, 0.3) * 0.05] }),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 2.7) * 0.16] }),
    {
      "band-end-0": { turn: [0, 0, wave(time, 4.6) * 0.3] },
      "band-end-1": { turn: [0, 0, wave(time, 4.1, 0.3) * 0.34] },
    },
  );
}

const NO_SPLASH: Pose = { splash: { grow: 0.001 } };

/** Both arms: how far they go to the front, and how much the elbows close. */
function arms(shoulder: number, elbow: number): Pose {
  return addPoses(
    bothSides("arm-right", { turn: [0, 0, shoulder] }),
    bothSides("forearm-right", { turn: [0, 0, elbow] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const flying = addPoses(flight(time), NO_SPLASH);
  switch (input.motion) {
    // It holds the new tomato between its hands.
    case "hold":
      return { parts: addPoses(flying, arms(0.15 * ease(t / 0.15), 0.3)), flash: 0 };
    case "touch": {
      // The arms shoot to the front, and the whole beetle stretches.
      const push = keys(
        [
          [0, 0],
          [0.06, 1],
          [0.28, 0],
        ],
        t,
      );
      return {
        parts: addPoses(flying, arms(0.6 * push, -0.7 * push), {
          torso: { grow: [1 - 0.08 * push, 1 + 0.12 * push, 1], move: [0, 3 * push, 0] },
        }),
        flash: 0,
      };
    }
    case "windup": {
      // It rises: it leans back, one arm far behind it, the other one points at the tomato.
      const back = ease(t / 0.6);
      return {
        parts: addPoses(
          flight(time, 1.3),
          NO_SPLASH,
          { torso: { grow: 1 + 0.2 * back, turn: [0, 0, 0.35 * back + wave(time, 15) * 0.02] } },
          bothSides("arm-right", { turn: [0, 0, -1.3 * back] }, { turn: [0, 0, 0.6 * back] }),
          bothSides("forearm-right", { turn: [0, 0, -0.3 * back] }, { turn: [0, 0, -0.8 * back] }),
        ),
        flash: 0,
      };
    }
    case "smash": {
      // The arm swings through, and the body turns with it.
      const swing = ease(t / 0.09);
      const rest = 1 - ease((t - 0.14) / 0.26);
      return {
        parts: addPoses(
          flying,
          {
            torso: {
              grow: 1 + 0.2 * rest,
              turn: [0, 0, (0.35 - 0.95 * swing) * rest],
              move: [0, 5 * swing * rest, 0],
            },
          },
          bothSides(
            "arm-right",
            { turn: [0, 0, (-1.3 + 2.3 * swing) * rest] },
            { turn: [0, 0, 0.3 * rest] },
          ),
          bothSides("forearm-right", { turn: [0, 0, -0.75 * swing * rest] }),
        ),
        flash: 0,
      };
    }
    case "dazed": {
      // Full of juice: it turns in slow circles, its arms hang, its covers droop.
      const hang = ease(t / 0.2);
      return {
        parts: addPoses(
          flight(time, 0.6),
          arms(-0.6 * hang, 0.2 * hang),
          { splash: { grow: ease(t / 0.08) } },
          { torso: { turn: [0, 0, Math.sin(t * 5) * 0.55 * hang] } },
          bothSides("cover-right", { turn: [0, 0.2 * hang, -0.4 * hang] }),
        ),
        flash: 0,
      };
    }
    case "hit": {
      const dent = 1 - ease(t / 0.18);
      return {
        parts: addPoses(flying, { torso: { grow: [1 + 0.14 * dent, 1 - 0.12 * dent, 1] } }),
        flash: dent * 0.75,
      };
    }
    case "death": {
      // It flips on its back, its legs kick, and it is gone.
      const flip = ease(t / 0.24);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.4, 1],
          [0.7, 0.001],
        ],
        t,
      );
      return {
        parts: addPoses(
          flight(time, 0.4),
          NO_SPLASH,
          { torso: { turn: [0, Math.PI * flip, 1.4 * flip], grow: small } },
          arms(wave(t, 7) * 0.4, 0.3),
          bothSides("cover-right", { turn: [0, 0, -1.2 * flip] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: flying, flash: 0 };
  }
}

export const potatobeetle: Figure = {
  name: "potatobeetle",
  label: "Kartoffelkäfer",
  spec: { root, shine: 0.45 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "hold", label: "Halten", seconds: null },
    { name: "touch", label: "Pritschen", seconds: 0.28 },
    { name: "windup", label: "Ausholen", seconds: null },
    { name: "smash", label: "Schmettern", seconds: 0.4 },
    { name: "dazed", label: "Benommen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Tod", seconds: 0.7 },
  ],
  pose,
};
