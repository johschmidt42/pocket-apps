import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The click beetle ("Schnellkäfer", Elateridae) from above: +y is its head. Its marks: a long, narrow, flat body in dark
// bronze, a large neck shield with sharp corners at the back and two false eyes on it (as on Alaus oculatus), grooves along
// its wing covers, saw feelers, and short legs. Under its chest, the peg that snaps into its groove: it shows when it lies on
// its back. Between the neck shield and the wing covers is its hinge: there, it bends.

export const CLICK_BEETLE_COLORS = {
  cover: "#7d562a",
  ridge: "#e0b465",
  edge: "#3d2817",
  feeler: "#a87844",
  shield: "#8b5f31",
  head: "#5e4028",
  ring: "#ecd9a8",
  pupil: "#1f1510",
  eye: "#c2521f",
  leg: "#7a4e2a",
  belly: "#d99c5e",
  bellyDark: "#8f5c33",
  peg: "#ffe0a4",
  hinge: "#f2a07a",
  wing: "#e9d2a4",
};
const C = CLICK_BEETLE_COLORS;

/** A short leg of two parts at the belly. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.9, length: 7 },
    shapeAt: [0, 4, 0],
    color: C.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 8, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.3, length: 7 },
        shapeAt: [0, 3.8, 0],
        color: C.leg,
      },
    ],
  };
}

/** A wing cover: long, with two bright ridges. Its joint is at its front corner. */
const wingCover: Part = {
  name: "cover-right",
  at: [2, 3, 3],
  shape: { kind: "half", size: [13, 33, 7.4] },
  shapeAt: [-2, -22.5, 0],
  color: C.cover,
  shine: 0.75,
  parts: [3.4, 7.4].map((x, index): Part => ({
    name: `ridge-${String(index)}-right`,
    at: [x - 2, -17 + index * 1.5, 6.7 - index * 1.1],
    turn: [0, 0.25 + index * 0.3, 0.05 + index * 0.05],
    shape: { kind: "sphere", size: [0.75, 21 - index * 4, 0.9] },
    color: C.ridge,
    outline: false,
  })),
};

/** The neck shield with the head: the front half of the hinge. */
const front: Part = {
  name: "front",
  at: [0, 4, 0],
  parts: [
    {
      name: "shield",
      at: [0, 9.5, 2.4],
      shape: { kind: "sphere", size: [13, 12.8, 7.6] },
      color: C.shield,
      shine: 0.7,
      parts: [
        ...pair({
          // A false eye: a pale ring with a black middle.
          name: "false-eye-right",
          at: [5.6, 2.2, 6.3],
          turn: [-0.12, 0.5, -0.25],
          shape: { kind: "sphere", size: [3.7, 4.7, 0.9] },
          color: C.ring,
          outline: false,
          parts: [
            {
              name: "false-pupil-right",
              at: [0.1, 0, 0.5],
              shape: { kind: "sphere", size: [2.6, 3.5, 0.8] },
              color: C.pupil,
              shine: 0.9,
              outline: false,
              parts: [
                {
                  name: "false-glint-right",
                  at: [-0.6, 1.2, 0.7],
                  shape: { kind: "sphere", size: [0.7, 0.9, 0.3] },
                  color: C.ring,
                  outline: false,
                },
              ],
            },
          ],
        }),
      ],
    },
    // The sharp corners at the back of the neck shield.
    ...pair({
      name: "corner-right",
      at: [12, -0.5, 1.8],
      turn: [0, 0, -2.85],
      shape: { kind: "cone", radius: 3.6, length: 15 },
      color: C.shield,
      outline: false,
    }),
    {
      name: "head",
      at: [0, 21.5, 1],
      shape: { kind: "sphere", size: [7.2, 5.2, 5] },
      color: C.head,
      parts: [
        ...pair({
          name: "eye-right",
          at: [6, 0.6, 1.4],
          shape: { kind: "sphere", size: [2.1, 2.4, 2.2] },
          color: C.eye,
          shine: 0.9,
        }),
        ...pair({
          name: "feeler-right",
          at: [3.6, 3.6, 0.6],
          turn: [0, 0, -0.75],
          shape: { kind: "capsule", radius: 0.8, length: 11 },
          shapeAt: [0, 5.5, 0],
          color: C.feeler,
          outline: false,
          parts: [3, 6, 9].map((y, index): Part => ({
            name: `tooth-${String(index)}-right`,
            at: [1.1, y, 0],
            turn: [0, 0, -0.7],
            shape: { kind: "sphere", size: [0.8, 1.7, 0.7] },
            color: C.feeler,
            outline: false,
          })),
        }),
      ],
    },
    {
      // Under the shield: the pale throat, and the peg in the middle.
      name: "throat",
      at: [0, 9, -1.6],
      shape: { kind: "sphere", size: [11, 11, 5.4] },
      color: C.bellyDark,
      parts: [
        {
          name: "peg",
          at: [0, -9.5, -3.6],
          turn: [0, 0, Math.PI],
          shape: { kind: "cone", radius: 2, length: 9 },
          color: C.peg,
          outline: false,
        },
      ],
    },
    ...pair(leg("front", [6, 4, -4], -1.05, 0.7)),
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        {
          // The soft skin of the hinge. It shows only when the beetle bends.
          name: "hinge",
          at: [0, 3, -0.6],
          shape: { kind: "sphere", size: [8.6, 6.5, 4.4] },
          color: C.hinge,
          outline: false,
        },
        front,
        {
          name: "back",
          at: [0, 2, 0],
          parts: [
            {
              name: "belly",
              at: [0, -17, -0.8],
              shape: { kind: "sphere", size: [12.4, 27, 5.6] },
              color: C.belly,
              parts: [
                // The rings of its belly, under it.
                ...[11, 2, -7, -15, -21].map((y, index): Part => ({
                  name: `ring-${String(index)}`,
                  at: [0, y, -5.5 * Math.sqrt(1 - (y / 27) ** 2)],
                  shape: { kind: "sphere", size: [8.6 * Math.sqrt(1 - (y / 27) ** 2), 0.9, 0.8] },
                  color: C.bellyDark,
                  outline: false,
                })),
              ],
            },
            ...pair({
              // The clear wing under the cover. It shows only when the covers are open.
              name: "wing-right",
              at: [7, -2, 1.6],
              turn: [0, 0, -2.95],
              shape: { kind: "sphere", size: [6.5, 21, 0.4] },
              shapeAt: [0, 18, 0],
              color: C.wing,
              surface: "wing",
            }),
            ...pair(wingCover),
            {
              // The dark seam and the small triangle between the covers.
              name: "seam",
              at: [0, -16, 9.7],
              shape: { kind: "sphere", size: [0.6, 23, 0.6] },
              color: C.edge,
              outline: false,
            },
            ...pair(leg("mid", [7, -5, -4], -1.6, -0.5)),
            ...pair(leg("rear", [7, -14, -4], -2.2, -0.4)),
          ],
        },
      ],
    },
  ],
};

/** The clear wings under the closed covers: narrow and out of sight. `folded` from 0 (spread) to 1. */
function foldedWings(folded: number): Pose {
  return bothSides("wing-right", {
    turn: [0, 0, -0.16 * folded],
    move: [-4 * folded, 0, 0],
    grow: [1 - 0.6 * folded, 1 - 0.15 * folded, 1],
  });
}

/** It holds itself in the air: the covers stand off a little, the clear wings whirr under them. `open` from 0 to 1. */
function whirring(time: number, open: number): Pose {
  const beat = wave(time, 13);
  return addPoses(
    { torso: { move: [0, wave(time, 1.1) * 1.2, 0], turn: [0, wave(time, 0.7) * 0.08, 0] } },
    bothSides("cover-right", { turn: [0, -0.2 * open, 0.3 * open] }),
    foldedWings(1 - open),
    bothSides("wing-right", { turn: [0, 0.35 * beat * open, (1.1 + 0.25 * beat) * open] }),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 1.9) * 0.1] }),
  );
}

/** Its legs in the air: each one kicks in its own time. */
function kicking(time: number, strong: number): Pose {
  const kick = (each: number, phase: number) => wave(time, each, phase) * 0.55 * strong;
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, kick(2.7, 0)] }, { turn: [0, 0, kick(2.4, 0.4)] }),
    bothSides(
      "shin-front-right",
      { turn: [0, 0, kick(3.1, 0.2)] },
      { turn: [0, 0, kick(2.9, 0.7)] },
    ),
    bothSides("leg-mid-right", { turn: [0, 0, kick(2.3, 0.6)] }, { turn: [0, 0, kick(2.8, 0.1)] }),
    bothSides("shin-mid-right", { turn: [0, 0, kick(3.3, 0.5)] }, { turn: [0, 0, kick(2.6, 0.9)] }),
    bothSides("leg-rear-right", { turn: [0, 0, kick(2.5, 0.3)] }, { turn: [0, 0, kick(2.2, 0.8)] }),
    bothSides(
      "shin-rear-right",
      { turn: [0, 0, kick(2.9, 0.1)] },
      { turn: [0, 0, kick(3.2, 0.6)] },
    ),
  );
}

/** On its back: turned over, it rocks on its round back. */
function onBack(time: number, strong: number): Pose {
  return addPoses(
    foldedWings(1),
    { torso: { turn: [0, Math.PI + wave(time, 1.35) * 0.16 * strong, wave(time, 0.9) * 0.05] } },
    kicking(time, strong),
  );
}

/** It bends in its hinge as a bow, tighter and tighter, and it trembles. `deep` from 0 to 1. */
function bending(time: number, deep: number): Pose {
  return addPoses(
    {
      torso: { move: [wave(time, 21) * 0.9 * deep, 0, 0], grow: [1 + 0.08 * deep, 1, 1] },
      // The middle comes up, the head and the tail stay on the floor, and the peg slides out of its groove.
      front: { turn: [0.55 * deep, 0, 0], move: [0, 5 * deep, 0] },
      back: { turn: [-0.42 * deep, 0, 0], move: [0, -4 * deep, 0] },
      hinge: { move: [0, 0, -2 * deep], grow: 1 + 0.12 * deep },
      peg: { grow: [1.3, 1 + 0.6 * deep, 1.3] },
    },
    // It pulls its legs in.
    bothSides("leg-front-right", { turn: [0, 0, 0.7 * deep] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.8 * deep] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.5 * deep] }),
    bothSides("feeler-right", { turn: [0, 0, -0.5 * deep] }),
  );
}

/** The length of a flip in the gallery, and how deep it bends there. */
const SHOW_SECONDS = 0.72;
const BEND_SECONDS = 0.8;

/** A hit on its soft side flashes it, and the hits on its shield shake it more and more. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const hurt = input.hurt ?? 0;
  const shaken = input.shaken ?? 0;
  const shake = wave(input.time, 17) * shaken ** 2;
  return {
    parts: addPoses(parts, {
      torso: { move: [shake * 3, 0, 0], turn: [0, 0, shake * 0.12], grow: 1 + 0.05 * hurt },
    }),
    flash: Math.max(flash, hurt * 0.7),
  };
}

function motionPose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const part = input.toss ?? Math.min(t / SHOW_SECONDS, 1);
  switch (input.motion) {
    case "aim": {
      // It closes its covers with a snap and pulls its legs in: from now on, it is only a shield.
      const shut = ease(t / 0.25);
      return {
        parts: addPoses(whirring(time, 1 - shut), {
          torso: {
            turn: [0, 0, wave(time, 15) * 0.035 * shut],
            grow: [1 + 0.07 * shut, 1 - 0.05 * shut, 1],
          },
        }),
        flash: 0,
      };
    }
    case "dive":
      return {
        parts: addPoses(
          { torso: { grow: [0.93, 1.1, 1], turn: [0, wave(time, 5) * 0.12, 0] } },
          foldedWings(1),
          bothSides("feeler-right", { turn: [0, 0, -1.9] }),
          bothSides("leg-front-right", { turn: [0, 0, -1.4] }),
        ),
        flash: 0,
      };
    case "tumble":
      // Off the floor, over its head, and it comes down on its back.
      return {
        parts: addPoses(kicking(time, 0.6), foldedWings(1), {
          torso: { turn: [-2 * Math.PI * ease(part), Math.PI * ease(part), 0] },
        }),
        flash: 0,
      };
    case "lie": {
      // The landing squashes it a little, then it kicks.
      const squash = keys(
        [
          [0, 0.16],
          [0.08, 0.2],
          [0.26, 0],
        ],
        t,
      );
      return {
        parts: addPoses(onBack(time, 1), { torso: { grow: [1 + squash, 1 + squash * 0.5, 1] } }),
        flash: 0,
      };
    }
    case "bend": {
      const deep = ease(t / BEND_SECONDS);
      return { parts: addPoses(onBack(time, 1 - deep), bending(time, deep)), flash: 0 };
    }
    case "flip": {
      // The bow snaps straight and past it, and the beetle turns over twice.
      const snap = 1 - ease(part / 0.25);
      return {
        parts: addPoses(whirring(time, ease((part - 0.75) / 0.25)), {
          torso: { turn: [4 * Math.PI * ease(part), Math.PI * (1 - ease(part)), 0] },
          front: { turn: [-0.35 * snap, 0, 0] },
          back: { turn: [0.3 * snap, 0, 0] },
        }),
        flash: snap * 0.35,
      };
    }
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(whirring(time, 1), {
          torso: { grow: [1 + 0.08 * dent, 1 - 0.06 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      // It lies on its back, its legs fold, and it is gone.
      const small = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.5, 1],
          [0.8, 0],
        ],
        t,
      );
      const fold = ease(t / 0.4);
      return {
        parts: addPoses(
          onBack(time, 1 - fold),
          bothSides("leg-front-right", { turn: [0, 0, 1.1 * fold] }),
          bothSides("leg-rear-right", { turn: [0, 0, -0.7 * fold] }),
          { torso: { turn: [0, 0, 0.7 * fold], grow: small } },
        ),
        flash: 1 - ease(t / 0.14),
      };
    }
    default:
      return { parts: whirring(time, 1), flash: 0 };
  }
}

export const clickbeetle: Figure = {
  name: "clickbeetle",
  label: "Schnellkäfer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "dive", label: "Sturzflug", seconds: null },
    { name: "tumble", label: "Überschlag", seconds: 0.72 },
    { name: "lie", label: "Auf dem Rücken", seconds: null },
    { name: "bend", label: "Biegen", seconds: null },
    { name: "flip", label: "Schnellen", seconds: 0.72 },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.8 },
  ],
  pose,
};
