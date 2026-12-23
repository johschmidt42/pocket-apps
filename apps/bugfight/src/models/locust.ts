import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The locust ("Wanderheuschrecke", Locusta migratoria) in its swarm colors, from above: +y is its head. Its marks: a long,
// slim, sand yellow body, a saddle on its neck with dark bands, a blunt head with large brown eyes, long narrow fore wings
// with dark spots, wide clear hind wings as two fans, and the thick thighs of its hind legs folded at its sides. Up to 80 of
// them fly at the same time: thus it has few parts, and only the large ones have an outline.

export const LOCUST_COLORS = {
  body: "#d9a441",
  belly: "#a8702c",
  saddle: "#c98a2e",
  band: "#4a2f1c",
  head: "#e2b65a",
  eye: "#5a2416",
  wing: "#c4954e",
  spot: "#6b4526",
  fan: "#e6bd62",
  thigh: "#c67f33",
  shin: "#b5482e",
};
const C = LOCUST_COLORS;

/** A fore wing: long, narrow and leathery, with two dark spots. */
const foreWing: Part = {
  name: "wing-fore-right",
  at: [2.6, 4.6, 3],
  turn: [0, 0, -2.86],
  shape: { kind: "sphere", size: [3.1, 14.5, 0.9] },
  shapeAt: [0, 13, 0],
  color: C.wing,
  shine: 0.15,
  parts: [9.5, 18].map((y, index): Part => ({
    name: `spot-${String(index)}-right`,
    at: [0.3 - index * 0.5, y, 0.8],
    turn: [0, 0, 0.5],
    shape: { kind: "sphere", size: [2, 2.6 - index * 0.4, 0.4] },
    color: C.spot,
    outline: false,
  })),
};

/** The hind leg: a thick thigh along the side, and a thin red shin folded back under it. */
const hindLeg: Part = {
  name: "thigh-right",
  at: [4.2, -0.5, 0.4],
  turn: [0, 0, -2.75],
  shape: { kind: "sphere", size: [2.3, 8, 2.2] },
  shapeAt: [0, 6.5, 0],
  color: C.thigh,
  parts: [
    {
      name: "shin-right",
      at: [0, 13.6, 0],
      turn: [0, 0, -0.5],
      shape: { kind: "capsule", radius: 0.8, length: 11 },
      shapeAt: [0, 5.5, 0],
      color: C.shin,
      outline: false,
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        {
          name: "belly",
          at: [0, -9, 0],
          shape: { kind: "sphere", size: [4, 13, 3.8] },
          color: C.belly,
        },
        ...pair({
          // The clear fan of the hind wing.
          name: "wing-hind-right",
          at: [2.4, 1.5, 2],
          turn: [0, 0, -1.95],
          shape: { kind: "sphere", size: [8.6, 13, 0.4] },
          shapeAt: [-2, 12, 0],
          color: C.fan,
          surface: "wing",
        }),
        ...pair(hindLeg),
        ...pair(foreWing),
        {
          name: "saddle",
          at: [0, 5.5, 2.2],
          shape: { kind: "sphere", size: [5, 6.4, 4.6] },
          color: C.saddle,
          parts: [
            {
              // The keel of the saddle: a pale line with a dark band at each side.
              name: "keel",
              at: [0, -0.4, 4.1],
              shape: { kind: "sphere", size: [0.8, 5, 0.9] },
              color: C.head,
              outline: false,
            },
            ...pair({
              name: "band-right",
              at: [2.5, -0.2, 3.3],
              turn: [0, 0.6, 0.12],
              shape: { kind: "sphere", size: [1.1, 4.6, 0.8] },
              color: C.band,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 12.4, 1.8],
          shape: { kind: "sphere", size: [4.7, 4, 4.2] },
          color: C.head,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.7, 0.5, 1.7],
              shape: { kind: "sphere", size: [1.7, 2.3, 1.9] },
              color: C.eye,
              shine: 0.9,
              outline: false,
            }),
            ...pair({
              name: "feeler-right",
              at: [1.6, 3, 1.2],
              turn: [0, 0, -0.45],
              shape: { kind: "capsule", radius: 0.45, length: 6.5 },
              shapeAt: [0, 3.2, 0],
              color: C.band,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** In flight: the wings are spread and whirr, the hind legs trail, and the body rolls a little. `strong`: from 0 to 1. */
function flying(time: number, strong = 1): Pose {
  const beat = wave(time, 9);
  const late = wave(time, 9, 0.18);
  return addPoses(
    { torso: { turn: [0, wave(time, 1.3) * 0.16, 0], move: [0, 0, beat * 0.8] } },
    bothSides("wing-fore-right", {
      turn: [0, 0.45 * beat * strong, (1.42 + 0.14 * beat) * strong],
    }),
    bothSides("wing-hind-right", { turn: [0, -0.5 * late * strong, (0.3 + 0.2 * late) * strong] }),
    bothSides("thigh-right", { turn: [0, 0, -0.18] }),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 3) * 0.08] }),
  );
}

/** On the floor: the wings lie on its back, and its thighs stand off at the sides. */
function sitting(time: number): Pose {
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, 0, -0.2] }),
    bothSides("wing-hind-right", { turn: [0, 0, -1.12], grow: [0.35, 0.9, 1] }),
    bothSides("thigh-right", { turn: [0, 0, 0.5] }),
    bothSides("shin-right", { turn: [0, 0, -0.45] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 1.7) * 0.25] },
      { turn: [0, 0, wave(time, 2.1, 0.4) * 0.25] },
    ),
  );
}

/** It chews: its head nods fast in short bites, and its body rocks. */
function chewing(time: number): Pose {
  const bite = Math.abs(wave(time, 3.2));
  return {
    head: { move: [wave(time, 1.6) * 0.5, bite * 1.4, 0], grow: [1 + bite * 0.08, 1, 1] },
    torso: { turn: [0, 0, wave(time, 1.6) * 0.05], grow: [1 + bite * 0.03, 1, 1] },
  };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "chew":
      return { parts: addPoses(sitting(time), chewing(time)), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(flying(time), { torso: { turn: [0, 0, 0.4 * dent] } }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It tumbles out of the river: it rolls over, its wings fold, and it gets small.
      const small = keys(
        [
          [0, 1],
          [0.08, 1.18],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(flying(time, 1 - 0.7 * ease(t / 0.3)), {
          torso: { turn: [0, t * 11, t * 7], grow: small },
        }),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: flying(time), flash: 0 };
  }
}

export const locust: Figure = {
  name: "locust",
  label: "Wanderheuschrecke",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "chew", label: "Kauen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
