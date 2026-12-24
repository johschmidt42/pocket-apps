import { THORN_KING as BOSS, type ThornLook } from "../content/thornking.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  PROUD,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Thorn King ("Der Stachelkönig"), the boss at the end of chapter 9: a giant hedgehog. The player sees him from above: a
// dome of about 1,500 spines that lie flat or stand up with his mood (the part "spines", one draw call), coarse fur under its
// edge, four short legs with claws, and in front his long snout with a wet black nose. He is not cute: small red eyes under
// heavy brows, old scars, yellow teeth, broken spines. The largest spines stand around his forehead: his crown. An apple and
// some leaves stick on his back. As a ball he is only spines. On his back he shows his belly. The heap of leaves over him is
// also a part of him ("heap").
//
// His head is at -y: at rest he faces Seven, down the screen. The input `thorns` gives his shape now (`ThornLook`). Without
// it (in the gallery), each motion has a shape of its own.

/** The figure is this much larger than its parts: the field units of `THORN_KING` are this many units of the figure. */
export const THORN_SIZE = 2.9;

const FUR_DARK = "#2b1f18";
const FUR = "#4a3627";
const SKIN = "#2f2420";
const CLAW = "#6b5a40";
const TOOTH = "#a5853f";
const NOSE = "#120e10";
const MOUTH = "#3a0d0c";
const LID = "#3a2a20";
const EYE_SCALE = 0.68;

/** The joint of his neck, and the middle of his face in front of it. */
const NECK: Vec3 = [0, -26, 33];
const FACE_Y = -17;

/** A foot: his right one. Short, dark skin, with four claws. `turn`: the way of its toes (0: to his tail). */
function foot(name: "front" | "hind", at: Vec3, turn: number): Part {
  const long = name === "front" ? 1.12 : 1;
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 5.4, length: 12 },
    shapeAt: [0, 4, 0],
    color: FUR,
    surface: "soft",
    shine: 0,
    parts: [
      {
        name: `paw-${name}-right`,
        at: [0, 13.5, 0.6],
        shape: { kind: "sphere", size: [6, 5.4 * long, 3.4] },
        color: SKIN,
        surface: "soft",
        shine: 0.05,
        parts: [-0.62, -0.2, 0.2, 0.62].map((angle, index): Part => ({
          name: `claw-${name}-${String(index)}-right`,
          at: [Math.sin(angle) * -4.6, 3.4 + Math.cos(angle), 1],
          turn: [0, 0, angle],
          shape: { kind: "cone", radius: 1.35, length: 8 * long },
          shapeAt: [0, 4 * long, 0],
          color: CLAW,
          shine: 0.15,
        })),
      },
    ],
  };
}

/** A foot in the air while he lies on his back: a dark pad with the toes around it. It kicks. */
function pad(name: "front" | "hind", at: Vec3): Part {
  return {
    name: `kick-${name}-right`,
    at,
    shape: { kind: "capsule", radius: 4.6, length: 8 },
    shapeAt: [0, 3, 0],
    color: FUR,
    surface: "soft",
    shine: 0,
    parts: [
      {
        name: `pad-${name}-right`,
        at: [0, 9.5, 2.4],
        shape: { kind: "sphere", size: [5.8, 6.2, 3] },
        color: SKIN,
        surface: "soft",
        shine: 0.05,
        parts: [
          {
            name: `sole-${name}-right`,
            at: [0, -0.8, 2.4],
            shape: { kind: "sphere", size: [2.9, 2.5, 0.9] },
            color: "#6b4a42",
            surface: "soft",
            outline: false,
          },
          ...[-0.7, -0.23, 0.23, 0.7].map((angle, index): Part => ({
            name: `kickclaw-${name}-${String(index)}-right`,
            at: [Math.sin(angle) * -4.8, 4.6 * Math.cos(angle), 0.4],
            turn: [0, 0, angle],
            shape: { kind: "cone", radius: 1.2, length: 6 },
            shapeAt: [0, 3, 0],
            color: CLAW,
            shine: 0.15,
          })),
        ],
      },
    ],
  };
}

/** A tooth of his mouth: yellow, and it points to the front. */
function tooth(name: string, x: number, y: number, long: number, turn = 0): Part {
  return {
    name,
    at: [x, y, 1],
    turn: [0, 0, Math.PI + turn],
    shape: { kind: "cone", radius: 1.35 + long * 0.05, length: long },
    shapeAt: [0, long / 2, 0],
    color: TOOTH,
    surface: "soft",
    shine: 0.35,
  };
}

const HEAD: Part = {
  name: "head",
  at: NECK,
  parts: [
    ...pair({
      name: "ear-right",
      at: [16.5, -2, 0.5],
      turn: [0, 0, -0.5],
      shape: { kind: "sphere", size: [6, 5.4, 2.6] },
      color: FUR_DARK,
      surface: "soft",
      shine: 0,
      parts: [
        {
          name: "ear-hollow-right",
          at: [0.4, -1, 1.9],
          shape: { kind: "sphere", size: [3.6, 3.2, 1.1] },
          color: "#140c0a",
          surface: "soft",
          outline: false,
          shine: 0,
        },
      ],
    }),
    // His mouth is under his snout: it opens to the front in a cry.
    {
      name: "mouth",
      at: [0, -34, -2.6],
      shape: { kind: "sphere", size: [8.2, 11, 2.4] },
      color: MOUTH,
      surface: "soft",
      shine: 0.4,
      parts: [
        {
          name: "tongue",
          at: [0, -2, 1.4],
          shape: { kind: "sphere", size: [3.8, 6.6, 1.4] },
          color: "#7a3230",
          surface: "soft",
          shine: 0.5,
          outline: false,
        },
        ...pair(tooth("tusk-right", 5.8, -7.6, 8, 0.24)),
        ...pair(tooth("fang-right", 3.1, -9.8, 5.2, 0.1)),
      ],
    },
    {
      name: "snout",
      parts: [
        {
          name: "face",
          at: [0, FACE_Y, 0],
          shape: { kind: "picture", picture: "thorn-face", width: 46, height: 66 },
        },
        // His upper teeth stick out at the sides of his snout, also with his mouth shut.
        ...pair(tooth("snaggle-right", 5.6, -36.5, 6.4, 0.5)),
        ...pair({
          name: "whisker-right",
          at: [5, -39, 1],
          turn: [0, 0, -1.9],
          shape: { kind: "capsule", radius: 0.32, length: 15 },
          shapeAt: [0, 8, 0],
          color: "#120d0b",
          outline: false,
          parts: [
            {
              name: "whisker-two-right",
              at: [0.4, 0.4, 0],
              turn: [0, 0, 0.42],
              shape: { kind: "capsule", radius: 0.3, length: 13 },
              shapeAt: [0, 7, 0],
              color: "#120d0b",
              outline: false,
            },
          ],
        }),
        ...pair(bossEye([9, -15.2, 2.4], LID, EYE_SCALE)),
        ...pair({
          name: "brow-right",
          at: [9.4, -8.6, 9],
          turn: [0, 0, -1.2],
          shape: { kind: "capsule", radius: 2.4, length: 9.5 },
          color: "#1c130e",
          surface: "soft",
          shine: 0,
          parts: [-1, 0, 1].map((tuft): Part => ({
            name: `tuft-${String(tuft)}-right`,
            at: [1.6, tuft * 3.4, 0.4],
            turn: [0, 0, -0.9 + tuft * 0.2],
            shape: { kind: "cone", radius: 1.4, length: 6 },
            shapeAt: [0, 2.6, 0],
            color: "#1c130e",
            outline: false,
          })),
        }),
        {
          name: "nose",
          at: [0, -45.5, 4],
          shape: { kind: "sphere", size: [5.4, 4.5, 3.8] },
          color: NOSE,
          surface: "soft",
          shine: 1,
          parts: [
            ...pair({
              name: "nostril-right",
              at: [2.5, -2.4, 2.7],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [1.1, 1.5, 0.5] },
              color: "#000000",
              surface: "flat",
              outline: false,
            }),
            {
              name: "wet",
              at: [-1.7, 1.5, 3.4],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [1.5, 0.75, 0.4] },
              color: "#9fa3ac",
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** What sticks on his back: its seat on his dome (to his left, to his tail, up), and its seat on his ball. */
const STUCK = {
  apple: { at: [14, 17, 42], ball: [0.42, 0.36, 0.83], size: 25, picture: "thorn-apple" },
  "leaf-one": { at: [-20, 9, 40], ball: [-0.6, 0.5, 0.62], size: 34, picture: "thorn-leaf-red" },
  "leaf-two": {
    at: [-4, 33, 36],
    ball: [0.2, -0.75, -0.63],
    size: 32,
    picture: "thorn-leaf-brown",
  },
} as const;
const STUCK_NAMES = ["apple", "leaf-one", "leaf-two"] as const;

/** One eye in the dark between the leaves of the heap: the first thing that the player sees of him. */
const PEEP: Part = {
  name: "peep",
  at: [7, -30, 42.5],
  shape: { kind: "sphere", size: [13, 9, 0.6] },
  color: "#090504",
  surface: "flat",
  outline: false,
  parts: [
    {
      name: "peep-eye",
      at: [0, -0.4, 1],
      shape: { kind: "sphere", size: [8, 5, 0.6] },
      color: "#a07c40",
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "peep-iris",
          at: [0, 0, 0.8],
          shape: { kind: "sphere", size: [4.3, 4.3, 0.5] },
          color: "#c8261a",
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "peep-pupil",
              at: [0, 0, 0.7],
              shape: { kind: "sphere", size: [1.7, 2.6, 0.5] },
              color: "#100406",
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        {
          name: "under",
          parts: [
            ...pair(foot("front", [27, -31, 0], -2.55)),
            ...pair(foot("hind", [31, 33, 0], -0.75)),
            {
              name: "skirt",
              at: [0, 0, 2.5],
              shape: { kind: "picture", picture: "thorn-skirt", width: 104, height: 122 },
            },
            {
              name: "tail",
              at: [0, 47, 2.6],
              shape: { kind: "cone", radius: 3.6, length: 13 },
              color: FUR_DARK,
              surface: "soft",
              shine: 0,
            },
          ],
        },
        // The dark body under his spines: he is never see-through.
        {
          name: "core",
          shape: { kind: "sphere", size: [40, 48, 25] },
          color: "#1d1410",
          surface: "soft",
          shine: 0,
          outline: false,
        },
        {
          name: "ballcore",
          at: [0, 0, 15],
          shape: { kind: "sphere", size: [23, 23, 21] },
          color: "#1d1410",
          surface: "soft",
          shine: 0,
          outline: false,
        },
        { name: "spines", shape: { kind: "thorns", part: "spines" } },
        ...STUCK_NAMES.map((name): Part => ({
          name,
          shape: {
            kind: "picture",
            picture: STUCK[name].picture,
            width: STUCK[name].size,
            height: STUCK[name].size,
          },
        })),
        HEAD,
        {
          name: "belly",
          at: [0, 3, 62],
          parts: [
            {
              name: "belly-picture",
              shape: { kind: "picture", picture: "thorn-belly", width: 78, height: 104 },
            },
            ...pair(pad("front", [20, -24, 4])),
            ...pair(pad("hind", [18, 28, 4])),
          ],
        },
      ],
    },
    { name: "heap", shape: { kind: "thorns", part: "heap" } },
    PEEP,
  ],
};

// The poses.

const NONE = { grow: 0 };
const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** His red eyes: they are red in each mood, more in his rage. */
const red = (mood: Mood, rage = 0.86): Mood => ({ ...mood, rage: Math.max(mood.rage, rage) });

/** The turn of his feet away from their rest: more is to the front. The left ones can be different: a step. */
function feet(name: "front" | "hind", right: number, left = right): Pose {
  return bothSides(
    `leg-${name}-right`,
    { turn: [0, 0, -right], move: [0, -6 * right, 0] },
    { turn: [0, 0, -left], move: [0, -6 * left, 0] },
  );
}

/** His mouth, from 0 (shut) to 1 (wide open). His head goes up: his snout gets shorter. */
function mouth(open: number): Pose {
  return {
    mouth: { move: [0, -9.5 * open, 0], grow: [0.62 + 0.62 * open, 0.35 + 0.85 * open, 1] },
    snout: { grow: [1 + 0.05 * open, 1 - 0.14 * open, 1] },
  };
}

/** His nose sniffs: it goes to the sides, up and down, `fast` times in a second. */
function sniffs(input: FigureInput, fast: number, amount: number): Pose {
  const { time } = input;
  const puff = Math.max(wave(time, fast), 0) * amount;
  return {
    nose: {
      move: [1.5 * wave(time, fast * 0.31) * amount, 1.4 * wave(time, fast) * amount, 0],
      grow: [1 + 0.14 * puff, 1 - 0.08 * puff, 1],
    },
    snout: { turn: [0, 0, 0.05 * wave(time, fast * 0.31) * amount] },
  };
}

/** He is alive: his fat body breathes, his nose always works a little. */
function alive(input: FigureInput, amount = 1): Pose {
  const breath = wave(input.time, input.angry === true ? 0.62 : 0.4) * amount;
  return addPoses(sniffs(input, 2.1, 0.5 * amount), {
    body: { grow: [1 + 0.022 * breath, 1 + 0.012 * breath, 1] },
    head: { move: [0, -0.8 * breath, 0] },
  });
}

/** The steps of his four feet. */
function steps(input: FigureInput, perSecond: number, wide: number): Pose {
  const step = (phase: number) => wave(input.time, perSecond, phase) * wide;
  return addPoses(feet("front", step(0), step(0.5)), feet("hind", step(0.5), step(0)), {
    body: { turn: [0, 0, 0.035 * wave(input.time, perSecond)] },
  });
}

/** The shape of a motion in the gallery: in the game, the sim gives it. */
const STAND: ThornLook = {
  ...{ head: 0, snout: 1, quills: 0.05, waves: [], curl: 0, roll: 0 },
  ...{ belly: 0, dug: 0, glow: 0, tickle: 0, cover: 0 },
};
const BALL: ThornLook = { ...STAND, snout: 0, quills: 1, curl: 1 };

function shapeOf({ motion, motionTime, time }: FigureInput): ThornLook {
  switch (motion) {
    case "doze":
    case "notice":
      return { ...STAND, snout: 0, cover: 1 };
    case "roar":
    case "rage":
      return { ...STAND, quills: ease(motionTime / 0.3), glow: motion === "rage" ? 1 : 0 };
    case "sniff":
      return { ...STAND, tickle: Math.min(motionTime / 2, 1) };
    case "shiver":
      return { ...STAND, quills: 0.34 };
    case "ripple": {
      const part = (motionTime / BOSS.phases[2].crestSeconds) % 1.4;
      const way = BOSS.crest.way;
      return { ...STAND, waves: part > 1 ? [] : [{ at: way * (2 * part - 1), turn: 0 }] };
    }
    case "curl":
      return { ...BALL, curl: ease(motionTime / 0.4), snout: 1 - ease(motionTime / 0.25) };
    case "roll":
      return { ...BALL, roll: time * 9 };
    case "tumble":
    case "flipped":
      return { ...STAND, quills: 0.28, belly: 1 };
    case "hunt":
      return { ...STAND, snout: 0, quills: 1, dug: 1, cover: 1 };
    case "breach":
      return { ...STAND, snout: 0, quills: 1, dug: 0.4, cover: 1 };
    case "death":
      return { ...STAND, glow: 1 - ease(motionTime / 1.2) };
    case "sleep":
      return { ...STAND, cover: ease((motionTime - 0.5) / 2.6), quills: 0 };
    default:
      return STAND;
  }
}

/** How much his spines and his leaves tremble in a motion. */
function shiverOf({ motion, motionTime }: FigureInput): number {
  switch (motion) {
    case "shiver":
      return 0.8;
    case "breach":
      return 0.75;
    case "roar":
    case "rage":
      return 0.55 * (1 - ease((motionTime - 1.2) / 0.5));
    case "notice":
      return 0.35 * (1 - ease((motionTime - 0.4) / 0.3));
    case "curl":
      return 0.3;
    case "sniff":
      return 0.06;
    default:
      return 0;
  }
}

/** The parts that follow from his shape: his head in or out, his ball, his belly, his depth, and what sticks on him. */
function shapePose(look: ThornLook): Pose {
  const { snout, curl, roll, belly, dug } = look;
  const open = 1 - curl;
  const away = Math.min(curl * 1.6, 1);
  const pose: Pose = {
    // Shut, his head is under his spines and his leaves.
    head: {
      turn: [0, 0, look.head],
      move: [0, 22 * (1 - snout), -30 * (1 - snout) ** 0.6],
      grow: snout < 0.04 || curl > 0.75 ? 0 : mix(0.62, 1, snout),
    },
    under: {
      grow:
        dug > 0.8 || away >= 1 || belly > 0.5 || look.cover > 0.9
          ? 0
          : (1 - 0.35 * away) * (1 - 0.3 * dug),
    },
    core: {
      grow: open < 0.35 || dug > 0.6 ? 0 : [mix(0.55, 1, open), mix(0.5, 1, open), 1 - 0.4 * dug],
    },
    ballcore: { grow: curl < 0.2 ? 0 : curl },
    belly: belly < 0.05 ? NONE : { grow: [ease(belly), 0.7 + 0.3 * ease(belly), 1] },
  };
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  for (const name of STUCK_NAMES) {
    const { at, ball } = STUCK[name];
    const y = ball[1] * c - ball[2] * s;
    const z = ball[1] * s + ball[2] * c;
    const far = 33;
    const place: Vec3 = [
      mix(at[0], ball[0] * far, curl),
      mix(at[1], y * far, curl),
      mix(at[2], 15 + z * far, curl),
    ];
    // At the side of his ball, the player sees it from its edge.
    const flat = mix(1, 0.35 + 0.65 * Math.max(z, 0), curl);
    const hidden = belly > 0.5 || dug > 0.3 || look.cover > 0.7 || (curl > 0.5 && z < -0.1);
    pose[name] = { move: place, turn: [0, 0, ball[0] * 2], grow: hidden ? 0 : [1, flat, 1] };
  }
  return pose;
}

/** The eye in the dark: it opens slowly, looks for Seven, and gets narrow. */
function peep(input: FigureInput): Pose {
  const { motionTime: time, look } = input;
  const open = keys(
    [
      [0.3, 0],
      [0.55, 0.45],
      [0.75, 0.3],
      [0.95, 1],
      [1.25, 1],
      [1.45, 0.55],
    ],
    time,
  );
  const dark = ease((time - 0.12) / 0.3);
  return {
    peep: dark <= 0 ? NONE : { grow: [dark, dark, 1] },
    "peep-eye": open <= 0.02 ? NONE : { grow: [1, open, 1] },
    "peep-iris": {
      move: [
        look[0] * 2.6 + 2 * wave(time, 0.9) * (1 - ease((time - 0.9) / 0.2)),
        look[1] * 1.2,
        0,
      ],
      grow: [1, 1 / Math.max(open, 0.3), 1],
    },
    heap: { grow: [1 + 0.05 * dark, 1 + 0.05 * dark, 1.1] },
  };
}

function roar(input: FigureInput, seconds: number): Pose {
  const { time, motionTime } = input;
  const open =
    keys(
      [
        [0, 0],
        [0.22, 0.1],
        [0.36, 1],
        [seconds - 0.45, 1],
        [seconds, 0],
      ],
      motionTime,
    ) *
    (1 + 0.06 * wave(time, 17));
  const back = ease(motionTime / 0.2) * (1 - ease((motionTime - 0.25) / 0.12));
  return addPoses(
    face(input, red(mixMood(restMood(input), FURIOUS, Math.min(open, 1))), EYE_SCALE),
    mouth(open),
    feet("front", 0.5 * open - 0.4 * back),
    feet("hind", -0.35 * open),
    {
      head: { move: [1.2 * wave(time, 21) * open, 7 * back - 3 * open, 0], grow: 1 + 0.13 * open },
      body: { grow: [1 + 0.07 * open, 1 + 0.03 * open - 0.05 * back, 1] },
    },
  );
}

/** He sneezed into his own leaves, or something hit him: his eyes go round, his head sways, his tongue hangs out. */
function dazed(input: FigureInput): Pose {
  const sway = wave(input.time, 0.8);
  return addPoses(
    face({ ...input, mad: 0 }, red(DAZED, 0.5), EYE_SCALE),
    mouth(0.55 + 0.08 * wave(input.time, 2.2)),
    feet("front", -0.5),
    feet("hind", 0.45),
    {
      head: { turn: [0, 0, 0.24 * sway], move: [2.6 * sway, 1, 0] },
      body: { turn: [0, 0, -0.05 * sway], grow: [1.05, 0.96, 1] },
    },
  );
}

/** He is out of breath: his mouth is open, his body goes up and down fast. */
function pant(input: FigureInput): Pose {
  const puff = wave(input.time, 2.7);
  return addPoses(
    face(input, red(mixMood(ANGRY, DAZED, 0.7), 0.7), EYE_SCALE),
    mouth(0.62 + 0.25 * puff),
    feet("front", 0.45),
    feet("hind", -0.4),
    {
      body: { grow: [1.03 + 0.05 * puff, 0.98 - 0.02 * puff, 1] },
      head: { move: [0, -2 + 2.2 * puff, 0] },
    },
  );
}

/** He lies on his back: his four feet kick in the air, his face looks up to Seven. */
function flipped(input: FigureInput, wild: number): Pose {
  const { time } = input;
  const kick = (phase: number) => 0.55 * wave(time, 1.9 + wild, phase);
  return addPoses(
    face({ ...input, mad: 0 }, red(mixMood(SURPRISED, DAZED, 0.35), 0.5), EYE_SCALE),
    mouth(0.5 + 0.3 * wave(time, 3.1)),
    bothSides(
      "kick-front-right",
      { turn: [0, 0, -2.3 + kick(0)], grow: [1, 1 + 0.16 * wave(time, 3.3), 1] },
      { turn: [0, 0, -2.3 + kick(0.4)] },
    ),
    bothSides(
      "kick-hind-right",
      { turn: [0, 0, -0.75 + kick(0.25)], grow: [1, 1 + 0.16 * wave(time, 2.9), 1] },
      { turn: [0, 0, -0.75 + kick(0.7)] },
    ),
    {
      body: { turn: [0, 0, 0.1 * wave(time, 0.95)] },
      "belly-picture": { grow: [1 + 0.03 * wave(time, 1.6), 1 - 0.02 * wave(time, 1.6), 1] },
      head: { turn: [0, 0, 0.16 * wave(time, 1.3)] },
    },
  );
}

/** The pose of each motion, without his size and his shape. */
function motionPose(input: FigureInput, look: ThornLook): Pose {
  const { time, motionTime } = input;
  const calm = (mood: Mood) => face(input, red(mood), EYE_SCALE);
  switch (input.motion) {
    case "doze": {
      // He snores: the heap goes up slowly and falls.
      const breath = wave(time, 1 / BOSS.entrance.snoreEvery);
      return { heap: { grow: [1 + 0.03 * breath, 1 + 0.025 * breath, 1] } };
    }
    case "notice":
      return peep(input);
    case "roar":
      return roar(input, BOSS.roarSeconds);
    case "rage":
      return roar(input, BOSS.rageSeconds);
    case "crawl":
      return addPoses(alive(input, 0.7), calm(restMood(input)), mouth(0), steps(input, 2.6, 0.55));
    case "sniff": {
      // The nearer the sneeze, the faster his nose, and the farther his head goes back.
      const near = Math.max(look.tickle, ease(motionTime / 2) * 0.6);
      return addPoses(
        calm(mixMood(PROUD, SURPRISED, 0.75 * look.tickle)),
        mouth(0.25 * near),
        sniffs(input, 4 + 5 * near, 1 + 0.6 * near),
        feet("front", 0.2),
        {
          head: { move: [0.9 * wave(time, 19) * look.tickle, 4.5 * near, 0] },
          nose: { grow: 1.08 + 0.3 * look.tickle },
        },
      );
    }
    case "sneeze": {
      // One jerk to the front for each fan of leaves.
      const beat = (motionTime % BOSS.sniff.everySeconds) / BOSS.sniff.everySeconds;
      const jerk = Math.max(1 - beat * 1.6, 0) ** 2;
      return addPoses(
        calm({ ...ANGRY, lid: -4.5 }),
        mouth(0.35 + 0.75 * jerk),
        feet("front", 0.5),
        feet("hind", -0.4),
        {
          head: { move: [0, -7 * jerk + 2, 0], grow: 1 + 0.12 * jerk },
          body: { move: [0, 3.5 * jerk, 0], grow: [1 + 0.06 * jerk, 1 - 0.05 * jerk, 1] },
        },
      );
    }
    case "dazed":
      return dazed(input);
    case "heave": {
      // His back bucks: each buck throws a husk up.
      const lift = ease(motionTime / BOSS.heave.liftSeconds);
      const buck = Math.max(wave(motionTime, 1 / (2 * BOSS.heave.everySeconds)), 0) * lift;
      return addPoses(
        calm(mixMood(restMood(input), FURIOUS, lift)),
        mouth(0.3 * lift),
        feet("front", -0.4 * lift),
        feet("hind", 0.5 * lift),
        {
          body: { grow: [1 - 0.05 * lift + 0.07 * buck, 1 - 0.09 * lift + 0.05 * buck, 1] },
          heap: { grow: [1 + 0.06 * buck, 1 + 0.06 * buck, 1 + 0.12 * buck] },
          head: { move: [0, 5 * lift - 3 * buck, 0] },
        },
      );
    }
    case "shiver":
    case "ripple":
      return addPoses(
        alive(input, 0.4),
        calm(mixMood(restMood(input), FURIOUS, 0.8)),
        mouth(0.18),
        feet("front", 0.35),
        feet("hind", -0.35),
        { head: { move: [0.5 * wave(time, 16), 3, 0] } },
      );
    case "curl":
      return addPoses(calm(FURIOUS), mouth(0), {
        body: { grow: 1 - 0.08 * wave(motionTime, 0.8), move: [0.8 * wave(time, 23), 0, 0] },
      });
    case "roll":
      return {};
    case "bounce": {
      // The edge presses him flat for a moment.
      const flat = Math.max(1 - motionTime / 0.16, 0);
      return { body: { grow: [1 + 0.16 * flat, 1 - 0.2 * flat, 1] } };
    }
    case "tumble": {
      // He turns over: the player sees his back, his side, his belly.
      const part = Math.min(motionTime / (BOSS.rake.swingSeconds + BOSS.rake.tumbleSeconds), 1);
      const high = Math.sin(Math.PI * part);
      return addPoses(flipped(input, 1.5), {
        body: { grow: 1 + 0.24 * high, turn: [0, 0, 2 * Math.PI * ease(part)] },
      });
    }
    case "flipped":
      return flipped(input, 0);
    case "uncurl":
      return addPoses(
        alive(input),
        calm(mixMood(DAZED, ANGRY, ease(motionTime / 1.2))),
        mouth(0.2),
        {
          head: { turn: [0, 0, 0.2 * wave(time, 1.1)] },
        },
      );
    case "sink":
      return addPoses(calm(FURIOUS), mouth(0), steps(input, 6, 0.8), {
        body: { turn: [0, 0, 0.05 * wave(time, 6)] },
      });
    case "hunt":
      return { body: { turn: [0, 0, 0.09 * wave(time, 2.4)] } };
    case "breach":
      return {
        heap: { move: [1.4 * wave(time, 19), 1.2 * wave(time, 23, 0.2), 0], grow: 1.05 },
      };
    case "scoop": {
      // One paw after the other digs and throws.
      const dig = wave(motionTime - 0.25, 1 / (2 * BOSS.fling.everySeconds));
      return addPoses(
        calm(mixMood(restMood(input), FURIOUS, 0.7)),
        mouth(0.35),
        feet("front", 0.75 * dig, -0.75 * dig),
        feet("hind", -0.35),
        { body: { turn: [0, 0, 0.1 * dig] }, head: { turn: [0, 0, -0.12 * dig] } },
      );
    }
    case "pant":
      return pant(input);
    default:
      return addPoses(alive(input), calm(restMood(input)), mouth(0));
  }
}

/** His flinch after a hit (`hurt` from 1 to 0): his head jerks back, he squeezes his eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    {
      head: { move: [0, 2.6 * hurt, 0], turn: [0, 0, 0.05 * hurt] },
      body: { move: [0, 1.1 * hurt, 0] },
      "belly-picture": { grow: 1 - 0.04 * hurt },
    },
    bothSides("lid-right", { move: [0, -5 * EYE_SCALE * hurt, 0] }),
  );
}

/** His death: one last cry with all spines up. Then his feet give way, and his spines fall in a wave from his head to his tail. */
function death(input: FigureInput): { parts: Pose; look: ThornLook } {
  const { time, motionTime } = input;
  const cry = ease(motionTime / 0.16) * (1 - ease((motionTime - 0.5) / 0.3));
  const down = ease((motionTime - 0.55) / 0.35);
  const parts = addPoses(
    face({ ...input, mad: 0 }, red(mixMood(FURIOUS, DAZED, down), 0.6), EYE_SCALE),
    mouth(Math.max(cry, 0.35 * down)),
    feet("front", 0.4 * cry - 0.8 * down),
    feet("hind", 0.8 * down),
    {
      head: { turn: [0, 0, 0.42 * down], move: [2 * down, 3 * down, 0] },
      body: {
        turn: [0, 0, 0.2 * down + 0.02 * wave(time, 9) * cry],
        grow: [1 + 0.07 * down, 1 - 0.05 * down, 1],
      },
    },
  );
  const fall = Math.max((motionTime - 0.6) / 1, 0);
  const look: ThornLook = {
    ...shapeOf(input),
    head: 0,
    // Before the wave they stand up. The wave goes over his back, and behind it they lie flat for good.
    quills: ease(motionTime / 0.12) * (1 - ease(fall * 2.2)),
    waves: fall > 0 && fall < 1 ? [{ at: -1.3 + 2.7 * fall, turn: Math.PI }] : [],
  };
  return { parts, look };
}

/** The deep sleep of the winter, after his end: his eyes are shut, he breathes slowly. */
function sleep(input: FigureInput): Pose {
  const breath = wave(input.time, 0.26);
  return addPoses(
    face({ ...input, mad: 0, time: 0 }, { ...DAZED, lid: -9, slant: 0, rage: 0 }, EYE_SCALE),
    mouth(0),
    feet("front", -0.8),
    feet("hind", 0.8),
    {
      head: { turn: [0, 0, 0.42], move: [2, 5, 0] },
      body: { turn: [0, 0, 0.2], grow: [1.05 + 0.02 * breath, 0.95 + 0.015 * breath, 1] },
      heap: { grow: [1 + 0.02 * breath, 1 + 0.015 * breath, 1] },
    },
  );
}

/** The part of the flash of a hit that he shows. */
const DIM = 0.4;

function pose(input: FigureInput): FigurePose {
  const dies = input.motion === "death";
  const end = dies ? death(input) : null;
  const look = end?.look ?? input.thorns ?? shapeOf(input);
  const moves = end?.parts ?? (input.motion === "sleep" ? sleep(input) : motionPose(input, look));
  const parts = addPoses(
    moves,
    shapePose(look),
    flinch(input.hurt ?? 0),
    input.motion === "notice" ? {} : { peep: NONE },
    look.cover <= 0.01 ? { heap: NONE } : {},
  );
  const shown = dies ? bossDeath(input, parts) : { parts, flash: 0 };
  return {
    parts: addPoses(
      shown.parts,
      shown.parts.figure?.grow === 0 ? {} : { figure: { grow: THORN_SIZE } },
    ),
    flash: bossFlash(shown.flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
    thorns: {
      time: input.time,
      quills: look.quills,
      waves: look.waves,
      curl: look.curl,
      roll: look.roll,
      shiver: shiverOf(input),
      glow: look.glow * (0.78 + 0.22 * wave(input.time, 1.1)),
      cover: look.cover,
      dug: look.dug,
    },
  };
}

export const thornKing: Figure = {
  name: "thornking",
  label: "Stachelkönig",
  spec: { root },
  motions: [
    { name: "guard", label: "Lauern", seconds: null },
    { name: "doze", label: "Schnarchen im Laub", seconds: null },
    { name: "notice", label: "Ein Auge", seconds: BOSS.entrance.noticeSeconds },
    { name: "roar", label: "Schrei", seconds: BOSS.roarSeconds },
    { name: "rage", label: "Wut", seconds: BOSS.rageSeconds },
    { name: "crawl", label: "Laufen", seconds: null },
    { name: "sniff", label: "Schnüffeln", seconds: null },
    { name: "sneeze", label: "Niesen", seconds: null },
    { name: "dazed", label: "Benommen", seconds: BOSS.sniff.dazedSeconds },
    { name: "heave", label: "Kastanien werfen", seconds: null },
    { name: "shiver", label: "Stacheln zittern", seconds: null },
    { name: "ripple", label: "Stachelwelle", seconds: null },
    { name: "curl", label: "Einrollen", seconds: null },
    { name: "roll", label: "Kugel", seconds: null },
    { name: "bounce", label: "Abprallen", seconds: null },
    {
      name: "tumble",
      label: "Überschlag",
      seconds: BOSS.rake.swingSeconds + BOSS.rake.tumbleSeconds,
    },
    { name: "flipped", label: "Auf dem Rücken", seconds: BOSS.rake.lieSeconds },
    { name: "uncurl", label: "Ausrollen", seconds: BOSS.ball.uncurlSeconds },
    { name: "sink", label: "Eingraben", seconds: BOSS.hunt.sinkSeconds },
    { name: "hunt", label: "Jagd im Laub", seconds: null },
    { name: "breach", label: "Beben", seconds: null },
    { name: "scoop", label: "Laub schleudern", seconds: null },
    { name: "pant", label: "Keuchen", seconds: BOSS.pantSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
    { name: "sleep", label: "Winterschlaf", seconds: null },
  ],
  pose,
};
