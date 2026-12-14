import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, wave, type Pose, type Vec3 } from "./pose.ts";

// The giant pond frog ("Teichfrosch", Pelophylax) from above: +y is its head. It is as large as a third of the field. The
// marks of the real frog: a light line along its back, two folds of skin beside it, dark spots, golden eyes on the top of
// its head with flat black pupils, long folded hind legs with webs between the toes, and two grey bubbles at the corners
// of its mouth when it croaks. Its eyes are the sign of the whole level: wide open and golden, or shut under green lids.

const GREEN = "#5fae3a";
const LIGHT = "#b6e05a";
const FOLD = "#8f8b3f";
const SPOT = "#2f5a26";
const LEG = "#4f9a34";
const WEB = "#86b94a";
const MOUTH = "#8e2340";
const LIP = "#3c6a24";
const GOLD = "#ffd23c";
const GOLD_DARK = "#d9871d";
const PUPIL = "#0f130f";
const LID = "#6fbb42";
const LASH = "#27421c";
const GLINT = "#ffffff";
const ANGER = "#ff4f86";
const SAC = "#cfd6cf";

/** A dark round spot on the back. */
function spot(index: number, x: number, y: number, size: number): Part {
  const high = 47 - (x * x) / 260 - ((y + 24) * (y + 24)) / 420;
  return {
    name: `spot-${String(index)}-right`,
    at: [x, y, high],
    shape: { kind: "sphere", size: [size, size * 1.15, 4] },
    color: SPOT,
    outline: false,
  };
}

/** A foot with toes. `web`: the toes of a hind foot have webs between them. */
function foot(name: string, toes: number, long: number, web: boolean): Part[] {
  const turns = Array.from({ length: toes }, (_, index) => (index - (toes - 1) / 2) * 0.42);
  return [
    ...(web
      ? [
          {
            name: `web-${name}-right`,
            shape: { kind: "sphere" as const, size: [long * 0.62, long * 0.7, 2] satisfies Vec3 },
            shapeAt: [0, long * 0.5, -2] satisfies Vec3,
            color: WEB,
            outline: false,
          },
        ]
      : []),
    ...turns.map((turn, index) => ({
      name: `toe-${name}-${String(index)}-right`,
      turn: [0, 0, turn] satisfies Vec3,
      shape: { kind: "capsule" as const, radius: 3.6, length: long },
      shapeAt: [0, long / 2, 0] satisfies Vec3,
      color: LEG,
    })),
  ];
}

const eye: Part = {
  name: "eye-right",
  at: [47, 24, 30],
  shape: { kind: "sphere", size: [31, 31, 26] },
  color: GREEN,
  surface: "soft",
  parts: [
    {
      name: "ball-right",
      at: [0, 2, 13],
      shape: { kind: "sphere", size: [25.5, 25.5, 15] },
      color: GOLD,
      surface: "flat",
      parts: [
        {
          name: "iris-right",
          at: [0, 0, 12.5],
          shape: { kind: "sphere", size: [17.5, 16, 4] },
          color: GOLD_DARK,
          surface: "flat",
          outline: false,
        },
        {
          name: "anger-right",
          at: [0, 0, 13],
          shape: { kind: "sphere", size: [22.5, 21.5, 4] },
          color: ANGER,
          surface: "flat",
          outline: false,
        },
        {
          name: "pupil-right",
          at: [0, 0, 16],
          shape: { kind: "sphere", size: [15.5, 10.5, 3.5] },
          color: PUPIL,
          surface: "flat",
          outline: false,
        },
        {
          name: "glint-right",
          at: [-7, 9, 18],
          shape: { kind: "sphere", size: [5, 4, 2] },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    {
      // The lid goes from the back of the eye over it.
      name: "lid-right",
      at: [0, 2, 13.5],
      shape: { kind: "sphere", size: [28.5, 28.5, 22] },
      color: LID,
      surface: "soft",
      parts: [
        {
          name: "lash-right",
          at: [0, 3, 19.5],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 2.6, length: 36 },
          color: LASH,
          outline: false,
        },
      ],
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    ...pair({
      name: "thigh-right",
      at: [56, -62, -14],
      turn: [0, 0, -0.62],
      shape: { kind: "capsule", radius: 25, length: 66 },
      shapeAt: [4, 22, 0],
      color: LEG,
      surface: "soft",
      parts: [
        {
          name: "thigh-bar-right",
          at: [4, 34, 21],
          turn: [0, 0, 1.5],
          shape: { kind: "capsule", radius: 5, length: 24 },
          color: SPOT,
          outline: false,
        },
        {
          name: "thigh-bar-2-right",
          at: [4, 8, 22],
          turn: [0, 0, 1.5],
          shape: { kind: "capsule", radius: 5, length: 24 },
          color: SPOT,
          outline: false,
        },
        {
          name: "shin-right",
          at: [16, 58, -8],
          turn: [0, 0, -2.75],
          shape: { kind: "capsule", radius: 15, length: 74 },
          shapeAt: [0, 40, 0],
          color: LEG,
          surface: "soft",
          parts: [
            {
              name: "hindfoot-right",
              at: [0, 86, -6],
              turn: [0, 0, 1.75],
              parts: foot("hind", 5, 50, true),
            },
          ],
        },
      ],
    }),
    ...pair({
      name: "arm-right",
      at: [70, 24, -18],
      turn: [0, 0, -1.2],
      shape: { kind: "capsule", radius: 13, length: 34 },
      shapeAt: [0, 18, 0],
      color: LEG,
      surface: "soft",
      parts: [
        {
          name: "hand-right",
          at: [0, 42, -4],
          turn: [0, 0, 0.95],
          shape: { kind: "capsule", radius: 10, length: 20 },
          shapeAt: [0, 8, 0],
          color: LEG,
          parts: [{ name: "fingers-right", at: [0, 20, 0], parts: foot("front", 4, 25, false) }],
        },
      ],
    }),
    {
      name: "trunk",
      at: [0, -22, 0],
      shape: { kind: "sphere", size: [84, 94, 50] },
      color: GREEN,
      surface: "soft",
      shine: 0.12,
      parts: [
        {
          name: "line",
          at: [0, -4, 47],
          shape: { kind: "capsule", radius: 6, length: 112 },
          color: LIGHT,
          outline: false,
        },
        ...pair({
          name: "fold-right",
          at: [38, 0, 41],
          turn: [0, 0.3, 0.09],
          shape: { kind: "capsule", radius: 6, length: 106 },
          color: FOLD,
          outline: false,
        }),
        ...pair(spot(0, 20, 24, 9)),
        ...pair(spot(1, 21, -14, 11)),
        ...pair(spot(2, 18, -50, 9)),
        ...pair(spot(3, 58, 8, 10)),
        ...pair(spot(4, 60, -30, 11)),
      ],
    },
    {
      name: "head",
      at: [0, 48, 4],
      parts: [
        ...pair({
          name: "sac-right",
          at: [70, 8, -10],
          shape: { kind: "sphere", size: [34, 34, 26] },
          color: SAC,
          surface: "soft",
          shine: 1,
        }),
        {
          // The dark throat: it shows when the mouth opens.
          name: "jaw",
          at: [0, 22, -16],
          shape: { kind: "sphere", size: [66, 42, 22] },
          color: LIP,
          surface: "soft",
          parts: [
            {
              name: "throat",
              at: [0, 6, 14],
              shape: { kind: "sphere", size: [55, 31, 10] },
              color: MOUTH,
              outline: false,
            },
          ],
        },
        {
          name: "skull",
          at: [0, 6, 4],
          shape: { kind: "sphere", size: [74, 54, 34] },
          color: GREEN,
          surface: "soft",
          shine: 0.12,
          parts: [
            {
              name: "snout",
              at: [0, 38, 22],
              shape: { kind: "capsule", radius: 4.5, length: 20 },
              color: LIGHT,
              outline: false,
            },
            ...pair({
              name: "nostril-right",
              at: [13, 41, 19],
              turn: [0, 0, -0.5],
              shape: { kind: "sphere", size: [3.4, 5, 3] },
              color: LASH,
              outline: false,
            }),
            ...pair({
              name: "ear-right",
              at: [63, -18, 14],
              shape: { kind: "sphere", size: [9, 10, 7] },
              color: FOLD,
              outline: false,
            }),
          ],
        },
        ...pair(eye),
      ],
    },
  ],
};

/** What the frog does now: each value from 0 to 1. */
type Look = {
  lids: number;
  alarm: number;
  gulp: number;
  dazed: number;
  mouth: number;
  croak: number;
};

/** The values of its motion in the gallery. In the game, the view gives them. */
function lookOf(input: FigureInput): Look {
  const t = input.motionTime;
  const base = { lids: 1, alarm: 0, gulp: 0, dazed: 0, mouth: 0, croak: 0 };
  const game = {
    lids: input.open,
    alarm: input.ripe,
    gulp: input.fat,
    dazed: input.sick,
    mouth: input.mouth,
  };
  const given = Object.fromEntries(Object.entries(game).filter(([, value]) => value !== undefined));
  switch (input.motion) {
    case "sleep":
      return { ...base, lids: 0, ...given };
    case "croak":
      return { ...base, lids: 0, croak: Math.sin(clamp(t / 1, 0, 1) * Math.PI) ** 0.5, ...given };
    case "lick":
      return { ...base, mouth: Math.sin(clamp(t / 0.5, 0, 1) * Math.PI), ...given };
    default:
      return { ...base, ...given };
  }
}

function pose(input: FigureInput): FigurePose {
  const { time } = input;
  const { lids, alarm, gulp, dazed, mouth, croak } = lookOf(input);
  const [lookX, lookY] = input.look;
  const breath = wave(time, 0.45);
  const swallow = Math.sin(clamp(gulp, 0, 1) * Math.PI);
  // The pupils turn in circles while the frog sees stars.
  const spin = time * 9;
  const x = lookX * 8.5 * (1 - dazed) + Math.cos(spin) * 8 * dazed;
  const y = lookY * 8.5 * (1 - dazed) + Math.sin(spin) * 8 * dazed;
  const stare = 1 + 0.14 * ease(lids) + 0.08 * alarm;
  // A shut eye sinks into the head, as a frog does it when it swallows.
  const shut = 1 - ease(lids);
  const shake = alarm * alarm * wave(time, 13) * 0.9;
  const parts: Pose = addPoses(
    {
      trunk: {
        grow: [1 + 0.015 * breath + 0.05 * swallow, 1 + 0.01 * breath, 1 + 0.05 * breath],
      },
      head: {
        turn: [0, 0, dazed * wave(time, 1.1) * 0.12 - lookX * 0.05 * (1 - dazed)],
        move: [shake, -5 * swallow + mouth * 6, 0],
      },
      skull: { turn: [mouth * 0.5, 0, 0], move: [0, -mouth * 12, mouth * 8] },
      jaw: { move: [0, mouth * 20, 0], grow: [1, 1 + 0.12 * mouth, 1] },
    },
    bothSides("eye-right", {
      grow: [stare, stare, 1 - 0.25 * shut],
      move: [0, -2 * shut - mouth * 5, -9 * shut - 8 * swallow],
    }),
    // The lid: behind the open eye it is only a thin rim, then it goes over the whole eye.
    bothSides("lid-right", {
      move: [0, -19 * ease(lids), -15 * ease(lids)],
      grow: [1, 1 - 0.3 * ease(lids), 1],
    }),
    bothSides("pupil-right", {
      move: [x, y, 0],
      grow: [1 - 0.38 * alarm, 1 - 0.55 * alarm, 1],
    }),
    bothSides("iris-right", { move: [x * 0.6, y * 0.6, 0] }),
    bothSides("anger-right", { grow: Math.max(alarm, 0.001) }),
    bothSides("sac-right", {
      grow: Math.max(croak * (1 + 0.08 * wave(time, 9)), 0.001),
      move: [croak * 16, 0, 0],
    }),
    bothSides("thigh-right", { turn: [0, 0, 0.03 * breath] }),
    bothSides("hand-right", { turn: [0, 0, 0.04 * wave(time, 0.3)] }),
  );
  return { parts, flash: 0 };
}

export const pondFrog: Figure = {
  name: "pondfrog",
  label: "Teichfrosch",
  spec: { root, shine: 0.25 },
  motions: [
    { name: "look", label: "Schauen", seconds: null },
    { name: "sleep", label: "Augen zu", seconds: null },
    { name: "lick", label: "Zunge", seconds: 0.5 },
    { name: "croak", label: "Quaken", seconds: 1 },
  ],
  pose,
};
