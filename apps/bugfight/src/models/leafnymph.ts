import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// An egg of the Walking Leaf and the nymph that hatches from it. Real leaf insects lay eggs that look like plant seeds:
// a hard brown shell with ridges and a pale cap at one end. Their young look like small red-brown ants. The egg lies on
// the floor and cracks while it gets ripe (`ripe`). Then the nymph runs on six thin legs. Seen from above: +y is the
// cap of the egg and the head of the nymph.

const SIZE = 2.4;
const SHELL = "#6e4a2a";
const RIDGE = "#4e331c";
const CAP = "#d8c89a";
const CRACK = "#2a1a0c";
const NYMPH = "#9a4428";
const NYMPH_DARK = "#6a2a18";
const LEG = "#4a2214";
const EYE = "#f2e6c8";
const PUPIL = "#1a0c06";
const BROW = "#1e0e06";

/** A ridge of the shell: a thin dark line along the egg. */
function ridge(index: number, x: number): Part {
  return {
    name: `ridge-${String(index)}`,
    at: [x, -0.5, 4.2 - Math.abs(x) * 0.5],
    shape: { kind: "capsule", radius: 0.32, length: 9 },
    color: RIDGE,
    surface: "flat",
    outline: false,
  };
}

/** A crack of the shell: it grows when the egg gets ripe. */
function crack(index: number, at: [number, number], turn: number): Part {
  return {
    name: `crack-${String(index)}`,
    at: [at[0], at[1], 4.3],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.38, length: 4 },
    color: CRACK,
    surface: "flat",
    outline: false,
  };
}

const EGG: Part = {
  name: "egg",
  shape: { kind: "sphere", size: [5, 6.6, 4.4] },
  color: SHELL,
  shine: 0,
  parts: [
    ridge(0, 0),
    ridge(1, -2.6),
    ridge(2, 2.6),
    {
      name: "cap",
      at: [0, 5.6, 1.8],
      shape: { kind: "sphere", size: [2.6, 1.8, 2.2] },
      color: CAP,
      shine: 0,
    },
    crack(0, [-1.2, 2.4], 0.7),
    crack(1, [1.4, 0.6], -0.5),
    crack(2, [-0.4, -2.2], 1.2),
  ],
};

/** A leg of the nymph: thin, in two parts. The angle is for the right side: a negative angle points out. */
function leg(name: string, y: number, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at: [1.8, y, -0.4],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.36, length: 3.4 },
    shapeAt: [0, 1.9, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 3.8, 0],
        turn: [0, 0, turn * -0.35],
        shape: { kind: "capsule", radius: 0.3, length: 3.2 },
        shapeAt: [0, 1.8, 0],
        color: LEG,
        outline: false,
      },
    ],
  };
}

const NYMPH_PART: Part = {
  name: "nymph",
  parts: [
    {
      name: "abdomen",
      at: [0, -4, 0],
      shape: { kind: "sphere", size: [3.4, 5, 2.4] },
      color: NYMPH_DARK,
      shine: 0.08,
    },
    {
      name: "thorax",
      at: [0, 1.4, 0.2],
      shape: { kind: "sphere", size: [2, 3, 1.8] },
      color: NYMPH,
      shine: 0.08,
    },
    ...pair(leg("front", 2.4, -0.6)),
    ...pair(leg("mid", 1.4, -1.5)),
    ...pair(leg("rear", 0.4, -2.3)),
    {
      name: "head",
      at: [0, 5.4, 0.4],
      shape: { kind: "sphere", size: [2.8, 2.5, 2] },
      color: NYMPH,
      shine: 0.1,
      parts: [
        ...pair({
          name: "eye-right",
          at: [1.4, 0.8, 1.4],
          shape: { kind: "sphere", size: [1, 1, 0.6] },
          color: EYE,
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "pupil-right",
              at: [0, 0.2, 0.4],
              shape: { kind: "sphere", size: [0.55, 0.55, 0.3] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        // Steep brows: a small angry face.
        ...pair({
          name: "brow-right",
          at: [1.3, 1.9, 1.8],
          turn: [0, 0, -1.05],
          shape: { kind: "capsule", radius: 0.35, length: 1.8 },
          color: BROW,
          surface: "flat",
          outline: false,
        }),
        ...pair({
          name: "feeler-right",
          at: [0.9, 2.2, 0.6],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.26, length: 4.4 },
          shapeAt: [0, 2.4, 0],
          color: LEG,
          outline: false,
        }),
      ],
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [{ name: "body", parts: [EGG, NYMPH_PART] }],
};

/** The legs in their steps: two groups of three legs, in turns. */
function gait(time: number): Pose {
  const step = wave(time, 7);
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, 0.35 * step] }, { turn: [0, 0, 0.35 * step] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.35 * step] }, { turn: [0, 0, -0.35 * step] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.35 * step] }, { turn: [0, 0, 0.35 * step] }),
    bothSides("feeler-right", { turn: [0, 0, 0.15 * step] }),
  );
}

/** The egg: it wobbles more as it gets ripe, and its cracks grow. The nymph is in it. */
function egg(input: FigureInput): Pose {
  const ripe = input.ripe ?? 0;
  const shake = wave(input.time, 11) * ease(ripe) * 0.18;
  return addPoses(
    { nymph: { grow: 0 }, body: { turn: [0, 0, shake] } },
    ...[0, 1, 2].map((index): Pose => ({
      [`crack-${String(index)}`]: { grow: [1, ease(ripe * 3 - index), 1] },
    })),
  );
}

/** The nymph runs: the shell is gone. */
function run(input: FigureInput): Pose {
  return addPoses({ egg: { grow: 0 } }, gait(input.time), {
    body: { turn: [0, 0, wave(input.time, 7) * 0.06] },
  });
}

function pose(input: FigureInput): FigurePose {
  const base: Pose = { figure: { grow: SIZE } };
  const t = input.motionTime;
  switch (input.motion) {
    case "egg":
      return { parts: addPoses(base, egg(input)), flash: 0 };
    case "hit": {
      const shake = 1 - ease(t / 0.25);
      const look = (input.ripe ?? 1) < 1 ? egg(input) : run(input);
      return {
        parts: addPoses(base, look, { body: { grow: 1 + 0.15 * shake } }),
        flash: 0.6 * shake,
      };
    }
    case "death": {
      // It squashes flat and is gone.
      const squash = keys(
        [
          [0, 1],
          [0.1, 1.3],
          [0.3, 0],
        ],
        t,
      );
      const look = (input.ripe ?? 1) < 1 ? egg(input) : run(input);
      return {
        parts: addPoses(base, look, { body: { grow: [squash, squash, 0.4] } }),
        flash: 0,
      };
    }
    default:
      return { parts: addPoses(base, run(input)), flash: 0 };
  }
}

export const leafNymph: Figure = {
  name: "leafnymph",
  label: "Ei und Nymphe",
  spec: { root, shine: 0.1 },
  motions: [
    { name: "run", label: "Rennen", seconds: null },
    { name: "egg", label: "Ei", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
