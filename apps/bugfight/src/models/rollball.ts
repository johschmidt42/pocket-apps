import { ROLL_BALL } from "../content/rollers.ts";
import type { Figure, FigureInput, FigurePose, Part, PictureName } from "./model.ts";
import { addPoses, wave, type Pose, type Vec3 } from "./pose.ts";

// A ball of earth and old leaves that the ball rollers roll through the litter: lumps of earth with a painted skin
// (`render/roll-ball-painter.ts`), and things that stick out of it: leaves, twigs and a snail shell. It really rolls
// (input `roll`): the skin and the things turn with its way. It has no face: it is a thing, not an enemy. Around its dark
// outline lies a thin pale rim: the player sees it well on the dark floor. The figure is a ball of the middle size; the
// view draws the others smaller or larger. +z is to the camera.

const RADIUS = ROLL_BALL.radius;

/** The skins: each ball shows one of them (input `earth`). */
export const ROLL_PICTURES = [
  "roll-ball-1",
  "roll-ball-2",
  "roll-ball-3",
] as const satisfies readonly PictureName[];

const RIM = "#e6dcd0";
const TWIG = "#5d4536";
const SHELL = "#e3cdb2";
const SHELL_BAND = "#8d5f45";

/** A part on the ball: two frames turn its own +z out of the ball. `around` and `up` are angles. */
function onBall(name: string, around: number, up: number, part: Omit<Part, "name">): Part {
  return {
    name: `${name}-around`,
    turn: [0, around, 0],
    parts: [{ name: `${name}-up`, turn: [-up, 0, 0], parts: [{ name, ...part }] }],
  };
}

/** A leaf that stuck to the ball: it lies on it, and its tip stands off a little. */
function leafOn(name: string, around: number, up: number, spin: number, color: string): Part {
  return onBall(name, around, up, {
    at: [0, 0, RADIUS - 1],
    turn: [0, 0, spin],
    shape: { kind: "leaf", length: 38, width: 10, fold: 1.5, curl: 1.6, bites: [] },
    shapeAt: [-17, 0, 0],
    color,
  });
}

/** A twig that sticks out of the ball, with a fork. */
function twigOn(name: string, around: number, up: number, lean: number): Part {
  return onBall(name, around, up, {
    at: [0, 0, RADIUS - 7],
    turn: [Math.PI / 2 + lean, 0, 0.4],
    shape: { kind: "capsule", radius: 1.9, length: 19 },
    shapeAt: [0, 7, 0],
    color: TWIG,
    parts: [
      {
        name: `${name}-fork`,
        at: [0, 9, 0],
        turn: [0, 0, -0.9],
        shape: { kind: "capsule", radius: 1.3, length: 8 },
        shapeAt: [0, 4, 0],
        color: TWIG,
      },
    ],
  });
}

/** The snail shell that stuck in the earth: whorls that get smaller to its tip. */
const shell: Part = onBall("shell", 1.1, 0.35, {
  at: [0, 0, RADIUS - 2],
  shape: { kind: "sphere", size: [12.5, 11.5, 8] },
  color: SHELL,
  shine: 0.5,
  parts: [
    {
      name: "whorl-1",
      at: [0.8, 0.6, 4.2],
      shape: { kind: "torus", radius: 6.6, tube: 2.6 },
      color: SHELL_BAND,
      outline: false,
    },
    {
      name: "whorl-2",
      at: [1.2, 1, 6.6],
      shape: { kind: "sphere", size: [5.6, 5.4, 4] },
      color: SHELL,
      outline: false,
    },
    {
      name: "whorl-3",
      at: [1.4, 1.2, 9.6],
      shape: { kind: "sphere", size: [2.3, 2.3, 1.8] },
      color: SHELL_BAND,
      outline: false,
    },
  ],
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "rim",
      at: [0, 0, -RADIUS * 0.9],
      shape: { kind: "sphere", size: [RADIUS + 4.2, RADIUS + 4.2, 0.5] },
      color: RIM,
      surface: "flat",
      outline: false,
    },
    {
      name: "ball",
      parts: [
        ...ROLL_PICTURES.map((picture): Part => ({
          name: picture,
          shape: { kind: "globe", picture, radius: RADIUS },
          surface: "soft",
          shine: 0,
        })),
        leafOn("leaf-1", 0.3, 0.5, 0.6, "#b0572f"),
        leafOn("leaf-2", 2.3, -0.4, 2.1, "#c99b74"),
        leafOn("leaf-3", 3.9, 0.7, -0.8, "#7d7b45"),
        leafOn("leaf-4", 5.2, -0.75, 1.2, "#a2683f"),
        leafOn("leaf-5", 4.6, 0.1, 2.8, "#84606e"),
        twigOn("twig-1", 2.9, 0.55, 0.35),
        twigOn("twig-2", 5.7, 0.15, -0.3),
        shell,
      ],
    },
  ],
};

/** Only the skin of the ball shows: the others are of the size 0. Only some balls have a snail shell. */
function skinOf(earth: number): Pose {
  return {
    ...Object.fromEntries(
      ROLL_PICTURES.map((picture, index) => [picture, { grow: index === earth ? 1 : 0 }]),
    ),
    shell: { grow: earth === 2 ? 0 : 1 },
  };
}

function pose(input: FigureInput): FigurePose {
  // Without the sim (in the gallery), it rolls by itself.
  const turn: Vec3 = input.roll ?? [input.time * 1.4, 0.4, 0];
  // Each stone dents it a little, and it gets lighter for a moment.
  const bump = input.hurt ?? 0;
  const dent = bump * (0.75 + 0.25 * wave(input.time, 9));
  return {
    parts: addPoses(skinOf(input.earth ?? 0), {
      ball: { turn },
      body: { grow: [1 + 0.045 * dent, 1 - 0.055 * dent, 1] },
    }),
    flash: bump * 0.045,
  };
}

export const rollBall: Figure = {
  name: "rollball",
  label: "Erdkugel",
  spec: { root, shine: 0 },
  motions: [{ name: "roll", label: "Rollen", seconds: null }],
  pose,
};
