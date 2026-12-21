import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The froghopper ("Schaumzikade", Philaenus spumarius) from above: +y is its head. Its marks: a stout body in the form of a
// drop, a wide, blunt head with the eyes at its outer corners, a wide neck shield, leathery wing covers in a roof over its
// back (brown, with two cream bands), and thick hind legs with spines, folded at its sides: the legs of the best jumper of
// all insects. It looks a little like a small frog: thus its name.

export const FROGHOPPER_COLORS = {
  wing: "#8b5a33",
  wingDark: "#5f3a20",
  band: "#e8d3a6",
  shield: "#9c6a3d",
  head: "#c99b63",
  face: "#ead6a9",
  eye: "#4a2318",
  leg: "#a87848",
  spine: "#3e2716",
  foam: "#f1efe6",
};
const C = FROGHOPPER_COLORS;

/** A short leg of two parts. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.5, length: long },
    shapeAt: [0, long / 2, 0],
    color: C.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.1, length: long },
        shapeAt: [0, long / 2, 0],
        color: C.leg,
      },
    ],
  };
}

/** The hind leg: a thick thigh along the side, and a long shin with two rings of spines. */
const hindLeg: Part = {
  name: "leg-hind-right",
  at: [8, -2, -0.5],
  turn: [0, 0, -2.75],
  shape: { kind: "sphere", size: [2.8, 8, 2.6] },
  shapeAt: [0, 7, 0],
  color: C.leg,
  parts: [
    {
      name: "shin-hind-right",
      at: [0, 14, 0],
      turn: [0, 0, 2.6],
      shape: { kind: "capsule", radius: 1.2, length: 17 },
      shapeAt: [0, 8.5, 0],
      color: C.leg,
      parts: [9, 16].map((y, index): Part => ({
        name: `spine-${String(index)}-right`,
        at: [1, y, 0],
        turn: [0, 0, -1.3],
        shape: { kind: "capsule", radius: 0.55, length: 3.2 },
        shapeAt: [0, 1.6, 0],
        color: C.spine,
        outline: false,
      })),
    },
  ],
};

/** A wing cover: leathery and high, with two cream bands and a dark tip. */
const wingCover: Part = {
  name: "wing-right",
  at: [4, 2, 3.2],
  turn: [0, 0, 0.1],
  shape: { kind: "sphere", size: [7.6, 18, 5.4] },
  shapeAt: [0, -10, 0],
  color: C.wing,
  shine: 0.3,
  parts: [
    ...[
      [-5, 6.2, 0.45],
      [-14, 5.4, 0.35],
    ].map(([y = 0, width = 0, tilt = 0], index): Part => ({
      name: `band-${String(index)}-right`,
      at: [0.4, y, 4.6 - index * 0.8],
      turn: [0, 0, tilt],
      shape: { kind: "sphere", size: [width, 2, 1.4] },
      color: C.band,
      outline: false,
    })),
    {
      name: "tip-right",
      at: [0, -23, 1.8],
      shape: { kind: "sphere", size: [5, 4, 2.6] },
      color: C.wingDark,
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
        ...pair(leg("front", [7, 13, -2], -0.6, 0.9, 5.5)),
        ...pair(leg("mid", [8, 7, -2], -1.4, -0.6, 6)),
        ...pair(hindLeg),
        {
          name: "belly",
          at: [0, -6, -1],
          shape: { kind: "sphere", size: [8.6, 15, 5.5] },
          color: C.wingDark,
        },
        ...pair(wingCover),
        {
          // The small triangle between the wing covers.
          name: "shield-tip",
          at: [0, 4.5, 6.2],
          shape: { kind: "sphere", size: [3.2, 3.4, 1.8] },
          color: C.wingDark,
          outline: false,
        },
        {
          name: "shield",
          at: [0, 10, 3.2],
          shape: { kind: "sphere", size: [12.4, 6.6, 6.6] },
          color: C.shield,
          shine: 0.35,
          parts: [
            ...pair({
              name: "shield-spot-right",
              at: [5.5, 0.6, 5],
              turn: [0, 0, 0.4],
              shape: { kind: "sphere", size: [2.4, 1.6, 1.2] },
              color: C.band,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 16.5, 2.4],
          shape: { kind: "sphere", size: [11.6, 5, 5.2] },
          color: C.head,
          parts: [
            {
              // The pale face at its front edge.
              name: "face",
              at: [0, 2.6, 1.4],
              shape: { kind: "sphere", size: [6.6, 2.6, 3.4] },
              color: C.face,
              outline: false,
            },
            ...pair({
              name: "eye-right",
              at: [9.8, 0.4, 1.6],
              shape: { kind: "sphere", size: [2.8, 3.2, 3] },
              color: C.eye,
              shine: 0.85,
              parts: [
                {
                  name: "glint-right",
                  at: [0.2, 1.2, 2.6],
                  shape: { kind: "sphere", size: [0.9, 1, 0.5] },
                  color: "#fff4e0",
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [6, 3.6, 1.6],
              turn: [0, 0, -0.8],
              shape: { kind: "capsule", radius: 0.45, length: 3.6 },
              shapeAt: [0, 1.8, 0],
              color: C.spine,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** It sits: it breathes, and its feelers twitch. */
function sitting(time: number): Pose {
  return addPoses(
    { torso: { grow: [1, 1, 1 + wave(time, 0.9) * 0.025] } },
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 2.6) * 0.25] },
      { turn: [0, 0, wave(time, 2.2, 0.3) * 0.25] },
    ),
  );
}

/** It crouches for its leap: flat and wide, the hind legs pulled in tight, and it trembles. `deep` from 0 to 1. */
function crouching(time: number, deep: number): Pose {
  return addPoses(
    {
      torso: {
        grow: [1 + 0.1 * deep, 1 - 0.1 * deep, 1 - 0.22 * deep],
        turn: [0, 0, wave(time, 18) * 0.03 * deep],
      },
    },
    bothSides("leg-hind-right", { turn: [0, 0, 0.18 * deep] }),
    bothSides("shin-hind-right", { turn: [0, 0, 0.2 * deep] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.25 * deep] }),
  );
}

/** In the air: long and straight, the hind legs stretched out behind it, the front legs to the front. */
function leaping(): Pose {
  return addPoses(
    { torso: { grow: [0.92, 1.14, 1.05] } },
    bothSides("leg-hind-right", { turn: [0, 0, 0.32] }),
    bothSides("shin-hind-right", { turn: [0, 0, -2.3] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.45] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.4] }),
    bothSides("wing-right", { turn: [0, 0, 0.12], move: [0.6, 0, 0.6] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "crouch":
      return { parts: addPoses(sitting(time), crouching(time, ease(t / 0.2))), flash: 0 };
    case "leap":
      return { parts: leaping(), flash: 0 };
    case "land": {
      // The landing squashes it, and it springs back.
      const squash = keys(
        [
          [0, 0],
          [0.06, 1],
          [0.22, 0],
        ],
        t,
      );
      return { parts: addPoses(sitting(time), crouching(time, squash)), flash: 0 };
    }
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(sitting(time), { torso: { grow: [1 + 0.14 * dent, 1 - 0.12 * dent, 1] } }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It flips on its back, kicks with its hind legs, and is gone.
      const flip = ease(t / 0.22);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.45, 1],
          [0.75, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          { torso: { turn: [0, Math.PI * flip, 0.5 * flip], grow: small } },
          bothSides("leg-hind-right", { turn: [0, 0, wave(t, 7) * 0.45] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.6 * flip] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: sitting(time), flash: 0 };
  }
}

export const froghopper: Figure = {
  name: "froghopper",
  label: "Schaumzikade",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "crouch", label: "Ducken", seconds: null },
    { name: "leap", label: "Springen", seconds: null },
    { name: "land", label: "Landen", seconds: 0.22 },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.75 },
  ],
  pose,
};
