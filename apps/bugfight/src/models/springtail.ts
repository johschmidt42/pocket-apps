import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The springtail ("Springschwanz", a round one as Dicyrtomina) from above: +y is its head. Its marks: a body as a ball with
// light spots, a small head with two large dark eyes, feelers with an elbow, six short legs, and the fork under its tail: two
// long tines that snap out behind it when it flips. The view dyes it in four colors (`dye` in `render/enemy-looks.ts`). Up to
// 60 of them are in the field: thus it has few parts.

export const SPRINGTAIL_COLORS = {
  body: "#d99a3e",
  light: "#f3d79a",
  dark: "#8a5422",
  head: "#c98534",
  eye: "#2a1514",
  glint: "#fff1dc",
  feeler: "#a8662c",
  leg: "#a8662c",
  fork: "#f0c884",
};
const C = SPRINGTAIL_COLORS;

/** The four colors of a crowd: amber, moss, plum and rust. No pink (the shots) and no cream white (the stones). */
export const SPRINGTAIL_DYES = ["#e6a02e", "#9dbb3a", "#a77bc4", "#d5683a"] as const;

/** A short leg to the side. */
const leg = (name: string, y: number, turn: number): Part => ({
  name: `leg-${name}-right`,
  at: [7, y, -3],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.4, length: 8 },
  shapeAt: [0, 5, 0],
  color: C.leg,
  outline: false,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        {
          // The fork: folded under the belly. It shows only in a flip.
          name: "fork",
          at: [0, -9, -3],
          turn: [0, 0, Math.PI],
          parts: pair({
            name: "tine-right",
            at: [2, 0, 0],
            turn: [0, 0, -0.16],
            shape: { kind: "capsule", radius: 1.5, length: 15 },
            shapeAt: [0, 8.5, 0],
            color: C.fork,
          }),
        },
        ...pair(leg("front", 5, -1.15)),
        ...pair(leg("mid", 0, -1.65)),
        ...pair(leg("rear", -5, -2.15)),
        {
          name: "ball",
          at: [0, -3, 1],
          shape: { kind: "sphere", size: [13, 13.6, 11] },
          color: C.body,
          shine: 0.75,
          parts: [
            // The pattern of its back: dark arrows along the middle, and a row of light spots at each side.
            ...[5.4, -0.6, -6.6].flatMap((y, index) =>
              pair({
                name: `arrow-${String(index)}-right`,
                at: [2.5 - index * 0.2, y, 9.9 - Math.abs(y) * 0.19],
                turn: [y * -0.05, 0.22, -0.85],
                shape: { kind: "sphere", size: [1.25, 3.7 - index * 0.4, 1] },
                color: C.dark,
                outline: false,
                shines: true,
              }),
            ),
            ...[
              [6.6, 5.6, 7],
              [9.2, -0.4, 6.8],
              [7, -6.4, 6.9],
            ].flatMap(([x = 0, y = 0, z = 0], index) =>
              pair({
                name: `spot-${String(index)}-right`,
                at: [x, y, z],
                turn: [y * -0.06, x * 0.08, 0],
                shape: { kind: "sphere", size: [2, 2.3, 0.9] },
                color: C.light,
                outline: false,
                shines: true,
              }),
            ),
          ],
        },
        {
          name: "head",
          at: [0, 12.4, 1],
          shape: { kind: "sphere", size: [7.4, 6, 6.2] },
          color: C.head,
          parts: [
            ...pair({
              name: "eye-right",
              at: [4.4, 1.6, 3.2],
              shape: { kind: "sphere", size: [2.9, 3.1, 2.6] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              outline: false,
              parts: [
                {
                  name: "glint-right",
                  at: [-0.7, 1.1, 2.2],
                  shape: { kind: "sphere", size: [1, 1, 0.5] },
                  color: C.glint,
                  surface: "flat",
                  outline: false,
                  shines: true,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [2.6, 4.4, 1],
              turn: [0, 0, -0.55],
              shape: { kind: "capsule", radius: 1, length: 7 },
              shapeAt: [0, 3.6, 0],
              color: C.feeler,
              outline: false,
              parts: [
                {
                  // The elbow of its feeler.
                  name: "feeler-tip-right",
                  at: [0, 7.4, 0],
                  turn: [0, 0, -0.95],
                  shape: { kind: "capsule", radius: 0.9, length: 7 },
                  shapeAt: [0, 3.6, 0],
                  color: C.feeler,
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

/** The fork under the belly: out of sight. */
const FOLDED: Pose = { fork: { grow: [0.6, 0.25, 0.6] } };

/** It toddles on its short legs, the ball wobbles, and the feelers tap. */
function walking(time: number, fast = 1): Pose {
  const step = wave(time, 4.5 * fast);
  return addPoses(
    FOLDED,
    {
      torso: { turn: [0, step * 0.12, wave(time, 2.2 * fast) * 0.07] },
      ball: { grow: [1 + step * 0.03, 1 - step * 0.03, 1] },
    },
    bothSides("leg-front-right", { turn: [0, 0, step * 0.4] }, { turn: [0, 0, -step * 0.4] }),
    bothSides("leg-mid-right", { turn: [0, 0, -step * 0.4] }, { turn: [0, 0, step * 0.4] }),
    bothSides("leg-rear-right", { turn: [0, 0, step * 0.4] }, { turn: [0, 0, -step * 0.4] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 2.6) * 0.22] },
      { turn: [0, 0, wave(time, 3.1, 0.3) * 0.22] },
    ),
  );
}

/** Its fork is under tension: flat on the floor, it trembles. `deep` from 0 to 1. */
function crouching(time: number, deep: number): Pose {
  return addPoses(
    { torso: { move: [wave(time, 24) * 1.1 * deep, 0, 0], grow: 1 } },
    { torso: { grow: [1 + 0.18 * deep, 1 - 0.14 * deep, 1] }, fork: { grow: [0.8, 0.3, 0.8] } },
    bothSides("eye-right", { grow: 1 + 0.4 * deep }),
    bothSides("feeler-right", { turn: [0, 0, -0.7 * deep] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.3 * deep] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.3 * deep] }),
  );
}

/** In the air: the fork is out, and it turns over its head, again and again. `part`: the part of its hop. */
function flipping(part: number): Pose {
  const snap = 1 - ease(part / 0.3);
  return addPoses(
    {
      torso: { turn: [-4 * Math.PI * part, 0, 0], grow: [1 - 0.12 * snap, 1 + 0.25 * snap, 1] },
      fork: { grow: 1.1 },
    },
    bothSides("tine-right", { turn: [0, 0, -0.35 * snap] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.5] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.5] }),
    bothSides("eye-right", { grow: 1.25 }),
  );
}

/** On its back: the legs kick, and the ball rocks. */
function lying(time: number): Pose {
  const kick = (each: number, phase: number) => wave(time, each, phase) * 0.6;
  return addPoses(
    {
      torso: { turn: [0, Math.PI + wave(time, 2) * 0.3, wave(time, 1.1) * 0.3] },
      fork: { grow: [0.8, 0.6, 0.8] },
    },
    bothSides("leg-front-right", { turn: [0, 0, kick(4, 0)] }, { turn: [0, 0, kick(3.6, 0.3)] }),
    bothSides("leg-mid-right", { turn: [0, 0, kick(3.4, 0.5)] }, { turn: [0, 0, kick(4.2, 0.1)] }),
    bothSides("leg-rear-right", { turn: [0, 0, kick(3.8, 0.7)] }, { turn: [0, 0, kick(3.3, 0.6)] }),
  );
}

/** The length of a hop in the gallery. */
const SHOW_SECONDS = 0.66;

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "crouch":
      return {
        parts: addPoses(FOLDED, crouching(time, ease(t / 0.16))),
        flash: 0.16 * Math.max(wave(t, 6), 0),
      };
    case "flip":
      return { parts: flipping(input.toss ?? (t / SHOW_SECONDS) % 1), flash: 0 };
    case "dizzy":
      return { parts: lying(time), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(walking(time), { torso: { grow: [1 + 0.2 * dent, 1 - 0.2 * dent, 1] } }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It puffs up as popcorn and is gone.
      const size = keys(
        [
          [0, 1],
          [0.08, 1.45],
          [0.22, 1.1],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(flipping(t * 1.4), { torso: { grow: Math.max(size, 0.001) } }),
        flash: 1 - ease(t / 0.14),
      };
    }
    default:
      return { parts: walking(time), flash: 0 };
  }
}

export const springtail: Figure = {
  name: "springtail",
  label: "Springschwanz",
  spec: { root, shine: 0.45 },
  motions: [
    { name: "walk", label: "Trippeln", seconds: null },
    { name: "crouch", label: "Spannen", seconds: null },
    { name: "flip", label: "Schnellen", seconds: null },
    { name: "dizzy", label: "Auf dem Rücken", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
