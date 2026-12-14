import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The water scorpion ("Wasserskorpion") from above: +y is its head, +z is up to the camera. Its back is a dead leaf: flat,
// dull brown, with a middle rib, side veins and spots of rot. Four things give it away: two front legs that shut as pocket
// knives, four thin legs, a long breathing tube at its tail, and its eyes. Its back part is red under the wings: it shows
// this red when it is awake. The view turns the whole figure: thus no pose moves the top part "body".

const LEAF = "#7d6138";
const LEAF_LIT = "#967748";
const LEAF_DARK = "#513c22";
const ROT = "#3f3122";
const VEIN = "#b39460";
const LEG = "#6b5230";
const KNIFE = "#8a6c3e";
const RED = "#b5482a";
const RED_DARK = "#7c2c1c";
const EYE = "#ffd95e";
const EYE_SHUT = "#3a2c1a";
const PUPIL = "#1c120a";

/** A small detail that lies on a surface. */
function detail(name: string, at: Vec3, size: Vec3, color: string): Part {
  return { name, at, shape: { kind: "sphere", size }, color, outline: false, shine: 0 };
}

/** A line on the back: a vein of the leaf. */
function vein(name: string, at: Vec3, turn: number, length: number, radius = 0.75): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius, length },
    color: VEIN,
    outline: false,
    shine: 0,
  };
}

/** A thin leg for swimming and holding on. */
function thinLeg(name: string, at: Vec3, upper: number, lower: number, length: number): Part {
  return {
    name: `${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.7, length },
    shapeAt: [0, length / 2, 0],
    color: LEG,
    parts: [
      {
        name: `${name}-foot-right`,
        at: [0, length + 1, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.3, length: length * 0.8 },
        shapeAt: [0, length * 0.42, 0],
        color: LEG,
      },
    ],
  };
}

/** The front leg: a thick arm, and a claw that shuts against it as the blade of a pocket knife. */
const claw: Part = {
  name: "arm-right",
  at: [8.5, 25, 1],
  turn: [0, 0, -0.75],
  shape: { kind: "sphere", size: [5.2, 14, 4.4] },
  shapeAt: [0, 12, 0],
  color: KNIFE,
  parts: [
    detail("arm-lit-right", [1.2, 12, 3.6], [1.8, 9, 1.2], LEAF_LIT),
    detail("arm-tooth-right", [-4.2, 8, 1], [1.8, 2.2, 1.8], LEAF_DARK),
    {
      name: "blade-right",
      at: [0, 24, 1],
      turn: [0, 0, 1.75],
      shape: { kind: "capsule", radius: 2.5, length: 13 },
      shapeAt: [0, 8.5, 0],
      color: LEAF_DARK,
      parts: [
        {
          name: "blade-tip-right",
          at: [0, 16, 0],
          turn: [0, 0, 0.5],
          shape: { kind: "capsule", radius: 1.5, length: 8 },
          shapeAt: [0, 4.5, 0],
          color: LEAF_DARK,
        },
      ],
    },
  ],
};

/** The breathing tube: two parts, so that it can bend and stand up out of the water. */
const tube: Part = {
  name: "tube",
  at: [0, -27, 1],
  shape: { kind: "capsule", radius: 1.9, length: 17 },
  shapeAt: [0, -9, 0],
  color: LEAF_DARK,
  parts: [
    {
      name: "tube-end",
      at: [0, -18, 0],
      shape: { kind: "capsule", radius: 1.5, length: 16 },
      shapeAt: [0, -8.5, 0],
      color: LEAF_DARK,
      parts: [detail("tube-mouth", [0, -17.5, 1], [2.6, 2.6, 2.2], VEIN)],
    },
  ],
};

/** A wing: one half of the leaf. The two lie shut on the back; awake, they open a little and show the red under them. */
const wing: Part = {
  name: "wing-right",
  at: [0.5, 15, 2.4],
  shape: { kind: "half", size: [17, 30, 5.4] },
  shapeAt: [-0.5, -18, 0],
  color: LEAF,
  shine: 0.1,
  parts: [
    detail("wing-lit-right", [7.5, -12, 3.8], [5, 9.5, 1.6], LEAF_LIT),
    vein("vein-1-right", [6.5, -6, 5.2], -1.0, 12),
    vein("vein-2-right", [7, -15, 5.6], -0.95, 13.5),
    vein("vein-3-right", [6, -25, 5.2], -0.85, 12),
    vein("vein-4-right", [4, -34, 4.4], -0.7, 8),
    detail("rot-right", [10.5, -21, 4.2], [3.4, 4.2, 1.2], ROT),
  ],
};

const torso: Part = {
  name: "torso",
  parts: [
    ...pair(thinLeg("mid", [11, 8, -4], -1.25, -0.55, 18)),
    ...pair(thinLeg("hind", [12, -4, -4], -1.95, -0.45, 20)),
    ...pair(claw),
    tube,
    {
      // The back part of the body: red on its upper side.
      name: "belly",
      at: [0, -4, -1],
      shape: { kind: "sphere", size: [16.5, 27.5, 4.6] },
      color: RED,
      parts: [9, 0, -9, -17].map((y, index): Part => ({
        name: `belly-line-${String(index + 1)}`,
        at: [0, y, 4.1 - Math.abs(y) * 0.05],
        shape: { kind: "capsule", radius: 1.1, length: 25 - Math.abs(y) * 0.7 },
        shapeTurn: [0, 0, Math.PI / 2],
        color: RED_DARK,
        outline: false,
      })),
    },
    ...pair(wing),
    {
      // The middle rib of the leaf.
      ...vein("rib", [0, -4, 8.2], 0, 42, 1.15),
    },
    {
      name: "shield",
      at: [0, 18.5, 2],
      shape: { kind: "sphere", size: [13, 8.4, 6] },
      color: LEAF,
      shine: 0.1,
      parts: [
        detail("shield-lit", [-3.6, 1, 5], [4.4, 3.4, 1.4], LEAF_LIT),
        detail("shield-spot", [4.4, -1.6, 5], [2.6, 2, 1.2], ROT),
      ],
    },
    {
      name: "head",
      at: [0, 27.5, 2.2],
      shape: { kind: "sphere", size: [8.4, 6.6, 5.6] },
      color: LEAF,
      shine: 0.1,
      parts: [
        {
          name: "beak",
          at: [0, 6, 0],
          shape: { kind: "capsule", radius: 1.7, length: 3.6 },
          shapeAt: [0, 1.6, 0],
          color: LEAF_DARK,
        },
        ...pair({
          // The eye asleep: a dark slit, as a knot in the leaf.
          name: "lid-right",
          at: [6.4, 1.2, 3.4],
          turn: [0, 0, 0.5],
          shape: { kind: "sphere", size: [2.2, 3.6, 2] },
          color: EYE_SHUT,
          outline: false,
        }),
        ...pair({
          // The eye awake: it glows.
          name: "eye-right",
          at: [6.4, 1.6, 4],
          shape: { kind: "sphere", size: [5, 5.2, 3.2] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.5, 1.2, 2.8],
              turn: [0, 0, 0.35],
              shape: { kind: "sphere", size: [1.5, 3, 0.9] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
            {
              // An angry brow over it.
              name: "brow-right",
              at: [0.3, -2.9, 2.6],
              turn: [0, 0, 1.15],
              shape: { kind: "capsule", radius: 1.6, length: 7 },
              color: LEAF_DARK,
              outline: false,
            },
          ],
        }),
      ],
    },
  ],
};

const root: Part = { name: "body", parts: [torso] };

export const WATERSCORPION_DEATH_SECONDS = 0.9;

/** Awake (1): glowing eyes, and the red under its open wings. Asleep (0): a dead leaf. */
function awake(part: number): Pose {
  return addPoses(
    bothSides("eye-right", { grow: part }),
    bothSides("lid-right", { grow: 1 - part }),
    bothSides("wing-right", { turn: [0, 0.12 * part, 0.2 * part] }),
    { rib: { grow: 1 - part } },
  );
}

/** Asleep, its thin legs lie near to its body: only their ends look out from under the leaf. */
const LEGS_IN = addPoses(
  bothSides("mid-right", { turn: [0, 0, -0.95], grow: 0.8 }),
  bothSides("hind-right", { turn: [0, 0, -0.7], grow: 0.75 }),
);

/** A leaf that looks: only its right eye is open. */
const ONE_EYE: Pose = { "eye-left": { grow: 0 }, "lid-right": { grow: 0 } };

/** The tube lies on the water behind it, or stands up to the camera (1) and sways. */
function tubeUp(part: number, time: number): Pose {
  return {
    tube: { turn: [0.75 * part, 0, wave(time, 0.35) * 0.12] },
    "tube-end": { turn: [0.55 * part, 0, wave(time, 0.35, -0.15) * 0.2] },
  };
}

/** The strokes of the four thin legs in a jerk: all beat back together. `part`: from 0 (the beat) to 1. */
function legBeat(part: number): Pose {
  const front = keys(
    [
      [0, 1],
      [0.22, -0.2],
      [1, 1],
    ],
    part,
  );
  return addPoses(
    bothSides("mid-right", { turn: [0, 0, -0.75 + 0.95 * front] }),
    bothSides("hind-right", { turn: [0, 0, -0.55 + 0.75 * front] }),
    bothSides("mid-foot-right", { turn: [0, 0, -0.35 + 0.35 * front] }),
    bothSides("hind-foot-right", { turn: [0, 0, -0.35 + 0.35 * front] }),
  );
}

/** The front legs lie in front of it, half shut: the pincers that give it away. */
const KNIVES_SHUT = bothSides("blade-right", { turn: [0, 0, 0.45] });

function motionOf({ time, motion, motionTime: t }: FigureInput): FigurePose {
  switch (motion) {
    case "twitch": {
      // A stone passed near: it starts, one eye opens for a moment.
      const start = 1 - ease(t / 0.35);
      const shake = wave(t, 13) * 0.13 * start;
      return {
        parts: addPoses(
          start > 0.3 ? ONE_EYE : awake(0),
          tubeUp(1, time),
          KNIVES_SHUT,
          bothSides("arm-right", { turn: [0, 0, 0.35 * start] }),
          bothSides("mid-right", { turn: [0, 0, 0.3 * start] }),
          bothSides("hind-right", { turn: [0, 0, -0.3 * start] }),
          { torso: { turn: [0, 0, shake], grow: 1 + 0.07 * start } },
        ),
        flash: 0,
      };
    }
    case "lift": {
      // The warning: the front legs rise and open wide, it draws back, its eyes light up.
      const up = ease(t / 0.22);
      const shiver = wave(time, 15) * 0.045 * ease((t - 0.2) / 0.3);
      return {
        parts: addPoses(
          awake(ease(t / 0.12)),
          tubeUp(0.5, time),
          bothSides("arm-right", {
            turn: [0.35 * up, 0, -0.28 * up + shiver],
            grow: 1 + 0.28 * up,
          }),
          bothSides("blade-right", { turn: [0, 0, 0.45 - 1.55 * up - shiver] }),
          bothSides("mid-right", { turn: [0, 0, 0.35 * up] }),
          bothSides("hind-right", { turn: [0, 0, -0.2 * up] }),
          bothSides("eye-right", { grow: 1 + 0.35 * up + wave(time, 5) * 0.08 * up }),
          { torso: { move: [0, -10 * up, 0], grow: [1 + 0.07 * up, 1 - 0.08 * up, 1] } },
        ),
        flash: 0,
      };
    }
    case "strike": {
      // The legs shoot out, much longer than they are, and snap shut at the end.
      const out = keys(
        [
          [0, 0.1],
          [0.08, 1],
          [0.2, 0.85],
        ],
        t,
      );
      const shut = ease((t - 0.08) / 0.08);
      return {
        parts: addPoses(
          awake(1),
          tubeUp(0, time),
          bothSides("arm-right", {
            turn: [0, 0, 0.1 + 0.42 * out],
            grow: [1.1, 1 + 1.15 * out, 1.1],
          }),
          bothSides("blade-right", { turn: [0, 0, -1.7 + 1.1 * shut], grow: [1.3, 1.1, 1.3] }),
          bothSides("eye-right", { grow: 1.3 }),
          bothSides("mid-right", { turn: [0, 0, -0.8 * out] }),
          bothSides("hind-right", { turn: [0, 0, -0.6 * out] }),
          { torso: { move: [0, 34 * out, 0], grow: [1 - 0.12 * out, 1 + 0.2 * out, 1] } },
        ),
        flash: 0,
      };
    }
    case "retract": {
      // It missed: the legs come back slowly, one after the other.
      const back = ease(t / 0.5);
      return {
        parts: addPoses(
          awake(1),
          tubeUp(0.4 * back, time),
          {
            "arm-right": { turn: [0, 0, 0.5 * (1 - back)], grow: [1, 2 - back, 1] },
            "arm-left": {
              turn: [0, 0, -0.5 * (1 - ease(t / 0.6))],
              grow: [1, 2 - ease(t / 0.6), 1],
            },
          },
          bothSides("blade-right", { turn: [0, 0, -0.6 + 0.6 * back] }),
          bothSides("eye-right", { grow: 1.15 }),
          { torso: { move: [0, 30 * (1 - back), 0] } },
        ),
        flash: 0,
      };
    }
    case "swim": {
      // Jerks: a beat of the four legs, then it glides. The beat of the sim is as long (`WATER_SCORPION.jerkSeconds`).
      const part = (t % 0.5) / 0.5;
      const push = 1 - ease(part / 0.5);
      return {
        parts: addPoses(
          awake(1),
          tubeUp(0.15, time),
          KNIVES_SHUT,
          legBeat(part),
          bothSides("arm-right", { turn: [0, 0, 0.25 * push] }),
          { torso: { grow: [1 - 0.09 * push, 1 + 0.12 * push, 1] } },
        ),
        flash: 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(
          awake(1),
          tubeUp(0.2, time),
          KNIVES_SHUT,
          bothSides("arm-right", { turn: [0, 0, -0.4 * squash] }),
          bothSides("eye-right", { grow: 1 + 0.3 * squash }),
          {
            torso: {
              turn: [0, 0, 0.18 * squash],
              grow: [1 + 0.12 * squash, 1 - 0.12 * squash, 1],
            },
          },
        ),
        flash: squash * 0.8,
      };
    }
    case "death": {
      // Its legs curl in, and it goes down as the leaf that it played: it rocks from side to side and gets smaller.
      const curl = ease(t / 0.3);
      const down = ease((t - 0.25) / 0.65);
      return {
        parts: addPoses(
          awake(1 - curl),
          bothSides("arm-right", { turn: [0, 0, 0.9 * curl] }),
          bothSides("blade-right", { turn: [0, 0, 0.8 * curl] }),
          bothSides("mid-right", { turn: [0, 0, 1.1 * curl], grow: 1 - 0.3 * curl }),
          bothSides("hind-right", { turn: [0, 0, -0.9 * curl], grow: 1 - 0.3 * curl }),
          bothSides("wing-right", { turn: [0, 0, 0.5 * curl] }),
          {
            tube: { turn: [0, 0, 1.2 * curl] },
            torso: {
              turn: [0, wave(t, 1.7) * 0.9 * curl, 1.1 * down],
              grow: 1 + 0.14 * Math.sin(Math.PI * Math.min(t / 0.25, 1)) - down,
            },
          },
        ),
        flash: 1 - ease(t / 0.16),
      };
    }
    default:
      // "sleep": a dead leaf on the water. Only the tube stands up and sways a little.
      return {
        parts: addPoses(awake(0), tubeUp(1, time), KNIVES_SHUT, LEGS_IN, {
          torso: { turn: [wave(time, 0.23) * 0.05, wave(time, 0.31) * 0.08, 0] },
        }),
        flash: 0,
      };
  }
}

/** The figure is a little larger than its hit area: it is as large as the leaves around it. */
const SIZE = 1.1;

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionOf(input);
  return { parts: addPoses(parts, { torso: { grow: SIZE } }), flash };
}

export const waterscorpion: Figure = {
  name: "waterscorpion",
  label: "Wasserskorpion",
  spec: { root, shine: 0.05 },
  motions: [
    { name: "sleep", label: "Schlafen", seconds: null },
    { name: "twitch", label: "Zucken", seconds: 0.35 },
    { name: "lift", label: "Beine heben", seconds: 0.55 },
    { name: "strike", label: "Zuschlagen", seconds: 0.2 },
    { name: "retract", label: "Beine einklappen", seconds: 0.6 },
    { name: "swim", label: "Schwimmen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: WATERSCORPION_DEATH_SECONDS },
  ],
  pose,
};
