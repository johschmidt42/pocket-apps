import { BEETLE } from "../content/enemies.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The rhinoceros beetle, the fifth enemy: big and heavy, with golden brown wing covers, a glossy black neck
// shield and head, and a long black horn. The player sees it from above, as the mosquito: +y is forward (its
// head and its horn), +z is up to the camera. The view turns the whole figure. Thus no pose moves the top part
// "body".
// The horn is the sign of the beetle (the user asked to see it better). It grows from the neck shield, as with
// real rhinoceros beetles, and reaches far forward, with a fork at its tip and a light shine line on top.
// Its armor is three plates: the two wing covers ("cover-right", "cover-left") and the neck shield ("shield").
// They break off one after the other: first the left cover, then the right cover, then the shield. The horn is
// not a part of the shield: it stays. Under the covers is the soft, light back, and the thin wings with which it
// flies.

/** The colors of the beetle. The rose chafer changes them. */
export const SHELL = "#b8741f";
export const SHELL_SHINE = "#f0b860";
export const BLACK = "#1d1512";
export const HORN_SHINE = "#9c8f86";
const SOFT = "#e8b99a";
const SOFT_RING = "#c98f70";
const LEG = BLACK;
export const WING = "#e9ddc6";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const RAGE = "#ff2a14";
const RAGE_DARK = "#c0180c";
const RAGE_BACK = "#ff4a2a";

/** A thick leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.5, length: 9 },
    shapeAt: [0, 5, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 10, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.2, length: 10 },
        shapeAt: [0, 5.5, 0],
        color: LEG,
      },
    ],
  };
}

/** A dark ring on the soft back. */
function ring(number: number, y: number, width: number): Part {
  return {
    name: `soft-ring-${String(number)}`,
    at: [0, y, 0.4],
    shape: { kind: "sphere", size: [width, 1.3, 4.6] },
    color: SOFT_RING,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [7, 8, -2], -0.5, 0.45)),
        ...pair(leg("mid", [8.5, 1, -2], -1.6, -0.35)),
        ...pair(leg("rear", [8, -7, -2], -2.4, -0.3)),
        ...pair({
          // The thin wing under the cover. It shows when the beetle flies, and fully when the cover is gone.
          name: "wing-right",
          at: [4, 4, 2],
          turn: [0, 0, -2.3],
          shape: { kind: "sphere", size: [7, 20, 0.5] },
          shapeAt: [0, 19, 0],
          color: WING,
          surface: "wing",
        }),
        {
          // The soft back under the covers.
          name: "soft-back",
          at: [0, -6, 0],
          shape: { kind: "sphere", size: [11, 15, 5.5] },
          color: SOFT,
          parts: [
            ring(1, 4, 11.2),
            ring(2, -2, 11),
            ring(3, -8, 9.4),
            ring(4, -13, 6.6),
            {
              // The soft back glows red-hot with rage when the beetle has lost its armor. Else it has no size.
              // From above, it is the biggest part of a beetle without armor: the player sees the rage at once.
              name: "rage-back",
              shape: { kind: "sphere", size: [11.3, 15.3, 5.8] },
              color: RAGE_BACK,
            },
          ],
        },
        ...pair({
          // A wing cover: a plate of the armor.
          name: "cover-right",
          at: [0.2, 4, 4],
          shape: { kind: "sphere", size: [6.6, 17, 5.5] },
          shapeAt: [6, -11, 0],
          color: SHELL,
          parts: [
            {
              // A glossy light line along the cover.
              name: "shine-right",
              at: [5, -7, 4.8],
              turn: [0, 0, 0.05],
              shape: { kind: "capsule", radius: 0.8, length: 12 },
              color: SHELL_SHINE,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        {
          // The neck shield: the third plate of the armor. It is big, black and glossy.
          name: "shield",
          at: [0, 9, 3.5],
          shape: { kind: "sphere", size: [13, 10, 7] },
          color: BLACK,
          parts: [
            {
              // A light shine on the shield.
              name: "shield-shine",
              at: [-4, 2, 6.2],
              shape: { kind: "sphere", size: [2.6, 3.4, 0.6] },
              color: HORN_SHINE,
              surface: "flat",
              outline: false,
            },
          ],
        },
        {
          // The great horn. It grows from the front of the neck shield and reaches far over the head.
          name: "horn",
          at: [0, 13, 7],
          turn: [0.1, 0, 0],
          shape: { kind: "capsule", radius: 2.8, length: 26 },
          shapeAt: [0, 13, 0],
          color: BLACK,
          parts: [
            {
              // A light shine line along the top of the horn.
              name: "horn-shine",
              at: [-0.9, 12, 2.4],
              shape: { kind: "capsule", radius: 0.55, length: 18 },
              color: HORN_SHINE,
              surface: "flat",
              outline: false,
            },
            ...pair({
              // The fork at the tip of the horn.
              name: "horn-fork-right",
              at: [0.8, 25, 0],
              turn: [0.15, 0, -0.6],
              shape: { kind: "cone", radius: 2.2, length: 12 },
              shapeAt: [0, 6, 0],
              color: BLACK,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 17, 1.5],
          shape: { kind: "sphere", size: [6.5, 5.5, 4.5] },
          color: BLACK,
          parts: [
            {
              // The head glows red with rage when the beetle has lost its armor. Else it has no size.
              name: "rage-head",
              at: [0, 0, 1.2],
              shape: { kind: "sphere", size: [6.6, 5.6, 3.6] },
              color: RAGE_DARK,
              surface: "flat",
              outline: false,
            },
            ...pair({
              name: "eye-right",
              at: [4.6, 1.5, 2],
              shape: { kind: "sphere", size: [2.4, 2.6, 2] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.2, 0.8, 1.4],
                  shape: { kind: "sphere", size: [1.2, 1.3, 0.7] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
                {
                  // The eye glows red with rage when the beetle has lost its armor. Else it has no size.
                  name: "rage-right",
                  at: [0, 0, 1.2],
                  shape: { kind: "sphere", size: [2.6, 2.8, 1.4] },
                  color: RAGE,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [3.6, 4, 3.6],
              turn: [0, 0, -1.2],
              shape: { kind: "capsule", radius: 0.8, length: 3.6 },
              color: PUPIL,
              outline: false,
            }),
            {
              // A short second horn on the head, under the great horn. It bends up at its tip.
              name: "head-horn",
              at: [0, 4, 0.5],
              turn: [0.35, 0, 0],
              shape: { kind: "cone", radius: 2, length: 11 },
              shapeAt: [0, 5.5, 0],
              color: BLACK,
            },
          ],
        },
      ],
    },
  ],
};

/** The plates of the armor, in the order in which they break off. Their number is `BEETLE.plates`. */
const PLATES = ["cover-left", "cover-right", "shield"];

/** The plates that are gone: they have no size. */
function lostPlates(input: FigureInput): Pose {
  const lost = BEETLE.plates - (input.plates ?? BEETLE.plates);
  const pose: Pose = {};
  for (const name of PLATES.slice(0, lost)) pose[name] = { grow: 0 };
  return pose;
}

/**
 * The motion in the air: the covers lift only a little, so that they still close over the soft back. The thin
 * wings beat, the legs hang.
 */
function hover(input: FigureInput, buzz: number): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The beetle closes its eyes for a moment, about each 4.4 seconds.
  const blink = (time + 0.4) % 4.4 < 0.12 ? 0.15 : 1;
  return addPoses(
    { torso: { move: [0, wave(time, 0.9) * 1.5, 0], turn: [0, 0, wave(time, 0.5) * 0.04] } },
    bothSides("cover-right", { turn: [0, -0.12, 0.04] }),
    bothSides("wing-right", {
      turn: [0, wave(time, buzz) * 0.5, wave(time, buzz, 0.25) * 0.12],
    }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("leg-front-right", swing(0.8, 0, 0.08), swing(0.8, 0.5, 0.08)),
    bothSides("leg-rear-right", swing(0.8, 0.5, 0.08), swing(0.8, 1, 0.08)),
  );
}

/** It lowers its horn and pulls in its legs. `amount` goes from 0 (at rest) to 1 (ready). */
function lower(amount: number): Pose {
  return addPoses(
    { head: { turn: [-0.35 * amount, 0, 0] }, torso: { grow: [1 + 0.05 * amount, 1, 1] } },
    bothSides("eye-right", { grow: [1, 1 - 0.35 * amount, 1] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.4 * amount] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.3 * amount] }),
  );
}

/**
 * Without its armor, the beetle is angry: its eyes glow red and pulse, its brows are steep, and its body trembles
 * with rage. The view adds puffs of steam from its head. The user did not see the first, small signs.
 */
function angryFace(input: FigureInput): Pose {
  const pulse = 1 + 0.15 * wave(input.time, 3);
  return addPoses(
    {
      torso: {
        move: [wave(input.time, 17) * 1.4, 0, 0],
        turn: [0, 0, wave(input.time, 11) * 0.05],
      },
    },
    bothSides("brow-right", { turn: [0, 0, -0.5], move: [0, -0.8, 0], grow: [1.4, 1.2, 1] }),
    bothSides("eye-right", { grow: [1.15, 0.75, 1] }),
    bothSides("rage-right", { grow: pulse }),
    { "rage-head": { grow: [pulse, pulse, 1] } },
    // The red back throbs: it beats three times per second, as a heart in rage.
    { "rage-back": { grow: 1 + 0.04 * wave(input.time, 3) } },
  );
}

/** A calm beetle: its eyes do not glow. */
const CALM: Pose = addPoses(bothSides("rage-right", { grow: 0 }), {
  "rage-head": { grow: 0 },
  "rage-back": { grow: 0 },
});

/** The beetle is this much bigger than its parts: it is the biggest and heaviest enemy. */
const SIZE = 1.5;

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const angry = (input.plates ?? BEETLE.plates) === 0 ? angryFace(input) : CALM;
  const pose = (parts: Pose, flash: number): FigurePose => ({
    parts: addPoses(parts, lostPlates(input), angry, { torso: { grow: SIZE } }),
    flash,
  });
  switch (input.motion) {
    case "warn": {
      // It blinks: a white flash six times per second, and it shakes with rage.
      const on = wave(t, 6, 0.25) > 0 ? 1 : 0;
      return pose(
        addPoses(hover(input, 30), lower(ease(t / 0.3)), {
          torso: { move: [wave(input.time, 21) * 0.8, 0, 0] },
        }),
        0.8 * on,
      );
    }
    case "ram":
      // Horn first: the body stretches, and the wings beat fast.
      return pose(addPoses(hover(input, 40), lower(1), { torso: { grow: [0.94, 1.1, 1] } }), 0);
    case "stuck": {
      // It is dizzy: its head wobbles, and it turns a little on the spot.
      const wobble = wave(t, 2.2) * (1 - ease(t / 0.9));
      return pose(
        addPoses(hover(input, 16), {
          torso: { turn: [0, 0, wobble * 0.25] },
          head: { turn: [0, 0, -wobble * 0.3] },
        }),
        0,
      );
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return pose(
        addPoses(hover(input, 30), { torso: { grow: [1 + 0.12 * squash, 1 - 0.1 * squash, 1] } }),
        squash,
      );
    }
    case "death": {
      // The beetle spins, gets big for a moment and is gone.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.3],
          [0.5, 0],
        ],
        t,
      );
      return pose(
        addPoses(hover(input, 30), { torso: { turn: [0, 0, t * 12], grow: size } }),
        1 - ease(t / 0.2),
      );
    }
    default:
      return pose(hover(input, 30), 0);
  }
}

export const beetle: Figure = {
  name: "beetle",
  label: "Nashornkäfer",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "warn", label: "Blinken", seconds: null },
    { name: "ram", label: "Rammen", seconds: null },
    { name: "stuck", label: "Benommen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
