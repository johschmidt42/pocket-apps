import { WASP_QUEEN } from "../content/waspqueen.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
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
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  clamp,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The wasp queen ("Die Wespenkönigin", Polistes: a paper wasp), the boss of chapter 3. The player sees her from above.
// She is a fencer, not a mother: a slim black breast with yellow signs, a waist as thin as a thread, a long pointed back
// part with black bands, four long narrow wings, long legs, and feelers with orange ends, as real paper wasps have. She
// wears a crown of points that she chewed out of white paper. Her sting is a rapier: a long steel blade with a guard.
//
// Her head is at -y: at rest she faces Seven, down the screen. The joint of the back part is her waist: en garde, it
// swings under her body to the front, so that the blade points at Seven past her head, as a real wasp stings. `wear`:
// 1 = her crown is broken (phase 3), 2 = her wings are torn too (phase 4), 3 = her crown is gone (phase 5). For her death
// she has a skin of gray paper: her body becomes paper and tears.

const BLACK = "#221a22";
const BLACK_LIGHT = "#4b3b48";
const YELLOW = "#f7b516";
const YELLOW_LIGHT = "#ffe07a";
const ORANGE = "#ee7a1c";
const WING = "#d9a868";
const VEIN = "#4a2a14";
const STEEL = "#d9e2ee";
const STEEL_LIGHT = "#ffffff";
const GUARD = "#3a3140";
const CROWN = "#f3ead6";
const CROWN_SHADE = "#b3a68c";
const MOUTH = "#8c3a24";
const THROAT = "#2a0707";
const SWEAT = "#cdeeff";
const PAPER = "#aaa294";
const PAPER_DARK = "#6f685d";

/** The figure is this much larger than its parts. */
const SIZE = 2.75;
/** The size of her face. */
const FACE = 0.6;

/** A long, thin leg with a yellow knee and an orange foot. The angles are for the right side. */
function leg(name: string, at: Vec3, turn: number, knee: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.25, length: 13 * long },
    shapeAt: [0, 6.5 * long, 0],
    color: BLACK,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 14 * long, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 1, length: 13 * long },
        shapeAt: [0, 7 * long, 0],
        color: YELLOW,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, 14.5 * long, 0],
            turn: [0, 0, knee * 0.5],
            shape: { kind: "capsule", radius: 0.7, length: 6 * long },
            shapeAt: [0, 3 * long, 0],
            color: ORANGE,
          },
        ],
      },
    ],
  };
}

/** A long, narrow wing with its veins. Its tip is a part of its own: it can tear off. It points to +y. */
function wing(name: string, at: Vec3, length: number, width: number): Part {
  const blade = (part: string, y: number, size: Vec3): Part => ({
    name: `${part}-${name}-right`,
    at: [0, y, 0],
    shape: { kind: "sphere", size },
    color: WING,
    surface: "wing",
  });
  const vein = (
    part: string,
    x: number,
    y: number,
    turn: number,
    long: number,
    radius: number,
  ) => ({
    name: `vein-${part}-${name}-right`,
    at: [x, y, 0.5] satisfies Vec3,
    turn: [0, 0, turn] satisfies Vec3,
    shape: { kind: "capsule", radius, length: long } satisfies Part["shape"],
    color: VEIN,
    outline: false,
  });
  return {
    name: `wing-${name}-right`,
    at,
    turn: [0, 0, -1.2],
    parts: [
      blade("blade", length * 0.36, [width * 0.86, length * 0.37, 0.5]),
      vein("a", width * 0.62, length * 0.36, 0.06, length * 0.62, 0.85),
      vein("b", width * 0.05, length * 0.36, 0.02, length * 0.55, 0.45),
      vein("c", -width * 0.4, length * 0.34, -0.1, length * 0.42, 0.4),
      {
        ...blade("tip", length * 0.72, [width, length * 0.3, 0.5]),
        parts: [
          vein("d", width * 0.55, 0, 0.16, length * 0.4, 0.75),
          vein("e", 0, length * 0.02, -0.12, length * 0.36, 0.4),
        ],
      },
    ],
  };
}

/** The back part from the waist: a spindle. Its middle is this far behind the waist, with this size. */
const SPINDLE: Vec3 = [9.6, 15.5, 8.4];
const SPINDLE_MIDDLE = 18.5;

/** A black band around the back part at `y`, with a black point to its tail, the sign of a wasp. */
function band(number: number, y: number, thick: number): Part[] {
  const along = (y - SPINDLE_MIDDLE) / SPINDLE[1];
  const part = Math.sqrt(Math.max(1 - along * along, 0.04));
  return [
    {
      name: `band-${String(number)}`,
      at: [0, y, 0],
      shape: { kind: "sphere", size: [SPINDLE[0] * part + 0.35, thick, SPINDLE[2] * part + 0.35] },
      color: BLACK,
      outline: false,
    },
    {
      name: `band-point-${String(number)}`,
      at: [0, y + thick * 0.9, SPINDLE[2] * part - 0.7],
      shape: { kind: "sphere", size: [2, 3, 1] },
      color: BLACK,
      outline: false,
    },
  ];
}

/** The sting: a rapier with a round guard. It points to +y, away from the waist. */
const STING: Part = {
  name: "sting",
  at: [0, 35.5, 0],
  parts: [
    {
      name: "sting-guard",
      shape: { kind: "sphere", size: [5.4, 2, 5.4] },
      color: GUARD,
      shine: 1,
    },
    {
      name: "blade",
      at: [0, 1, 0],
      shape: { kind: "capsule", radius: 1.25, length: 30 },
      shapeAt: [0, 16, 0],
      color: STEEL,
      shine: 1,
      parts: [
        {
          name: "blade-light",
          at: [0.35, 16, 1],
          shape: { kind: "capsule", radius: 0.4, length: 29 },
          color: STEEL_LIGHT,
          surface: "flat",
          outline: false,
        },
        {
          name: "blade-tip",
          at: [0, 31.5, 0],
          shape: { kind: "cone", radius: 1.3, length: 9 },
          shapeAt: [0, 4, 0],
          color: STEEL_LIGHT,
          surface: "flat",
        },
      ],
    },
  ],
};

const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 18, 0],
  parts: [
    {
      name: "spindle",
      at: [0, SPINDLE_MIDDLE, 0],
      shape: { kind: "sphere", size: SPINDLE },
      color: YELLOW,
      shine: 0.5,
    },
    // The first ring behind the waist is slim and black: the back part starts as a bell.
    {
      name: "bell",
      at: [0, 3.6, 0],
      shape: { kind: "sphere", size: [4.4, 4.6, 4.4] },
      color: BLACK,
      shine: 0.6,
    },
    ...band(1, 7.6, 2.4),
    ...band(2, 14, 2.1),
    ...band(3, 20.4, 2),
    ...band(4, 26.4, 1.8),
    {
      name: "tail",
      at: [0, 31, 0],
      shape: { kind: "cone", radius: 4.2, length: 7 },
      shapeAt: [0, 2, 0],
      color: BLACK,
      shine: 0.6,
    },
    STING,
  ],
};

/** The points of her paper crown, from her right to her left: their turn and their length. */
const POINTS = [-1.02, -0.5, 0, 0.5, 1.02].map((turn, index) => ({
  name: `crown-point-${String(index)}`,
  turn,
  length: [8, 10.5, 13.5, 10.5, 8][index] ?? 8,
}));

const CROWN_PART: Part = {
  name: "crown",
  at: [0, 2.6, 6.5],
  parts: [
    ...POINTS.map(({ name, turn, length }): Part => ({
      name,
      at: [-Math.sin(turn) * 6.6, Math.cos(turn) * 2.6, 0],
      turn: [0, 0, turn * 0.85],
      shape: { kind: "cone", radius: 2.7, length },
      shapeAt: [0, length / 2, 0],
      color: CROWN,
      shine: 0,
      parts: [
        {
          name: `${name}-fold`,
          at: [0.5, length * 0.36, 1.5],
          shape: { kind: "capsule", radius: 0.35, length: length * 0.4 },
          color: CROWN_SHADE,
          outline: false,
        },
      ],
    })),
    // The band of the crown: chewed paper in two grays.
    {
      name: "crown-band",
      at: [0, 0.6, 0.4],
      shape: { kind: "sphere", size: [9, 2.5, 3.2] },
      color: CROWN,
      shine: 0,
      parts: [-4.6, 0, 4.6].map((x, index): Part => ({
        name: `crown-stripe-${String(index)}`,
        at: [x, 0, 2.9 - Math.abs(x) * 0.1],
        shape: { kind: "sphere", size: [1.1, 1.5, 0.6] },
        color: CROWN_SHADE,
        outline: false,
      })),
    },
  ],
};

const FEELER: Part = {
  name: "feeler-right",
  at: [3.6, -7, 4],
  turn: [0, 0, -2.62],
  shape: { kind: "capsule", radius: 0.85, length: 9 },
  shapeAt: [0, 4.5, 0],
  color: BLACK,
  parts: [
    {
      name: "feeler-mid-right",
      at: [0, 9.4, 0],
      turn: [0, 0, 0.85],
      shape: { kind: "capsule", radius: 0.9, length: 10 },
      shapeAt: [0, 5, 0],
      color: BLACK_LIGHT,
      parts: [
        {
          name: "feeler-end-right",
          at: [0, 10.4, 0],
          turn: [0, 0, 0.7],
          shape: { kind: "capsule", radius: 1, length: 9 },
          shapeAt: [0, 4.4, 0],
          color: ORANGE,
        },
      ],
    },
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -14.5, 3],
  parts: [
    {
      name: "skull",
      shape: { kind: "sphere", size: [13, 8.4, 7.4] },
      color: BLACK,
      shine: 0.5,
    },
    // Her yellow face, pointed as a mask.
    {
      name: "mask",
      at: [0, -4.4, 1.6],
      shape: { kind: "sphere", size: [6.6, 6, 6] },
      color: YELLOW,
      shine: 0.4,
    },
    ...pair({
      name: "cheek-right",
      at: [10.4, 0.6, 3.6],
      shape: { kind: "sphere", size: [2, 3.6, 2] },
      color: YELLOW,
      outline: false,
    }),
    ...pair(bossEye([5.9, -1.6, 6.2], BLACK, FACE)),
    ...pair({
      name: "brow-right",
      at: [6.3, 4.4, 11.6],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.35, length: 7.4 },
      color: YELLOW_LIGHT,
      outline: false,
    }),
    ...pair({
      name: "jaw-right",
      at: [2.8, -9, 1.6],
      turn: [0, 0, 2.8],
      shape: { kind: "cone", radius: 1.7, length: 6.4 },
      shapeAt: [0, 2.4, 0],
      color: ORANGE,
      shine: 0.8,
    }),
    {
      name: "mouth",
      at: [0, -8.2, 4.4],
      shape: { kind: "sphere", size: [3.6, 2.4, 3] },
      color: MOUTH,
      parts: [
        {
          name: "mouth-inside",
          at: [0, -0.3, 1.4],
          shape: { kind: "sphere", size: [2.5, 1.6, 2] },
          color: THROAT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    ...pair(FEELER),
    CROWN_PART,
    ...pair({
      name: "sweat-right",
      at: [15, 3, 9],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [1.5, 2.6, 1.2] },
      color: SWEAT,
      surface: "flat",
    }),
  ],
};

/** The breast: slim and black, with the yellow signs of a paper wasp and two epaulettes over the wings. */
const BREAST: Part = {
  name: "breast",
  at: [0, 1, 2],
  shape: { kind: "sphere", size: [10.4, 12.4, 8.8] },
  color: BLACK,
  shine: 0.5,
  parts: [
    ...pair({
      name: "collar-right",
      at: [4.9, -7.6, 5.6],
      turn: [0, 0, 1.02],
      shape: { kind: "capsule", radius: 1.15, length: 6.4 },
      color: YELLOW,
      outline: false,
    }),
    ...pair({
      name: "epaulette-right",
      at: [8.6, -3.4, 4.4],
      turn: [0, 0, 0.35],
      shape: { kind: "sphere", size: [2.6, 4, 2.4] },
      color: YELLOW,
    }),
    ...pair({
      name: "sign-right",
      at: [3.4, 1, 7.6],
      turn: [0, 0, -0.16],
      shape: { kind: "capsule", radius: 0.85, length: 6 },
      color: YELLOW,
      outline: false,
    }),
    ...pair({
      name: "sign-low-right",
      at: [2.9, 8, 5.8],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [1.7, 2.3, 1] },
      color: YELLOW,
      outline: false,
    }),
  ],
};

/** A piece of the gray paper skin of her death. */
function paper(name: string, at: Vec3, size: Vec3): Part {
  return {
    name: `paper-${name}`,
    at,
    shape: { kind: "sphere", size },
    color: PAPER,
    shine: 0,
    parts: [-0.45, 0, 0.45].map((along, index): Part => ({
      name: `paper-${name}-line-${String(index)}`,
      at: [0, along * size[1], 0.4],
      shape: {
        kind: "sphere",
        size: [size[0] * Math.sqrt(1 - along * along), size[1] * 0.08, size[2]],
      },
      color: PAPER_DARK,
      outline: false,
    })),
  };
}
const PAPER_PIECES = ["head", "breast", "tail", "wing-a", "wing-b"] as const;

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("rear", [5, 6, -3], -1.1, 0.75, 1.25)),
        ...pair(leg("mid", [6.6, 0, -3], -1.65, -0.35, 1.05)),
        ...pair(leg("front", [5.6, -6, -2], -2.2, -0.6, 0.85)),
        {
          name: "waist",
          at: [0, 15, 0],
          shape: { kind: "capsule", radius: 1.5, length: 6 },
          color: BLACK,
        },
        ABDOMEN,
        ...pair(wing("hind", [7, 3, 7], 33, 6)),
        ...pair(wing("fore", [7.6, -3, 8.4], 52, 7.6)),
        BREAST,
        HEAD,
        paper("head", [0, -15, 6], [14.5, 10, 9]),
        paper("breast", [0, 1, 4], [12, 14, 10]),
        paper("tail", [0, 34, 2], [11, 18, 10]),
        paper("wing-a", [30, 8, 8], [22, 6, 2]),
        paper("wing-b", [-30, 8, 8], [22, 6, 2]),
      ],
    },
  ],
};

/** How her back part swings: 0 = it trails behind her, 1 = it points straight to the front, under her body. */
type Blade = {
  /** The swing at the waist to her left side (0 to 1 is half a turn). */
  swing: number;
  /** How the blade turns at the tail, in radians: it corrects the direction of the swing. */
  wrist: number;
};

/** The pose of the back part and the blade. Under the body it lies lower, and it looks a little shorter. */
function blade({ swing, wrist }: Blade): Pose {
  const under = ease(clamp(swing * 1.3, 0, 1));
  return {
    abdomen: {
      turn: [0, 0, swing * Math.PI],
      move: [0, -3 * under, -9 * under],
      grow: [1, 1 - 0.08 * under, 1],
    },
    sting: { turn: [0, 0, wrist] },
  };
}

/** En garde: the blade runs past her left cheek, straight to the front. */
const EN_GARDE: Blade = { swing: 0.865, wrist: 0.42 };
/** She trails it elegantly behind her, a little to the side. */
const TRAIL: Blade = { swing: 0.03, wrist: 0 };
const FRONT: Blade = { swing: 1, wrist: 0 };
/** The cross of her parry: the blade runs across in front of her face. */
const CROSS: Blade = { swing: 0.79, wrist: 1.12 };
/** The blade is high at her side, as a baton. */
const BATON: Blade = { swing: 0.6, wrist: 0.5 };

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const mixBlade = (from: Blade, to: Blade, part: number): Blade => ({
  swing: mix(from.swing, to.swing, part),
  wrist: mix(from.wrist, to.wrist, part),
});

/** Her wings: `spread` turns them to the front (0 = to the side and back), `beat` is how far they beat. */
function wings(input: FigureInput, spread: number, beat: number): Pose {
  const buzz = wave(input.time, 15) * 0.2 * beat;
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, 0, -0.16 - spread + buzz] }),
    bothSides("wing-hind-right", { turn: [0, 0, 0.12 - spread * 0.7 + buzz * 0.8] }),
  );
}

/** She floats on her toes: her body sways, her feelers feel the air, her legs hang. All motions lie on top of it. */
function alive(input: FigureInput, beat = 1): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    wings(input, 0, beat),
    {
      body: { move: [0, wave(time, 1.1) * 1.1, 0], turn: [0, 0, input.lean[0] * -0.16] },
      head: { turn: [0, 0, wave(time, 0.5, 0.2) * 0.05] },
      breast: { grow: 1 + 0.01 * wave(time, 1.1, 0.3) },
    },
    bothSides("feeler-right", swing(0.9, 0, 0.12), swing(0.9, 0.3, 0.12)),
    bothSides("feeler-end-right", swing(1.3, 0.1, 0.22), swing(1.3, 0.5, 0.22)),
    bothSides("leg-rear-right", swing(0.7, 0.1, 0.07), swing(0.7, 0.4, 0.07)),
    bothSides("leg-mid-right", swing(0.7, 0.3, 0.06), swing(0.7, 0.7, 0.06)),
    bothSides("shin-front-right", swing(0.9, 0.5, 0.1), swing(0.9, 0.9, 0.1)),
  );
}

/** At rest: proud, the blade trails behind her and swings a little. */
function hover(input: FigureInput): Pose {
  const sway = wave(input.time, 0.55) * 0.05;
  return addPoses(
    alive(input),
    face(input, restMood(input), FACE),
    blade({ swing: TRAIL.swing + sway, wrist: -sway * 2 }),
  );
}

/** Her cell: she is folded up. Then she climbs out, stretches and unfolds her wings. */
function climb(input: FigureInput): Pose {
  const out = ease(clamp(input.motionTime / (WASP_QUEEN.entrance.riseSeconds * 0.9), 0, 1));
  const folded = 1 - out;
  const pop = keys(
    [
      [0, 0.8],
      [0.25, 1.12],
      [0.6, 1],
    ],
    input.motionTime,
  );
  return addPoses(
    alive(input, out),
    face(input, mixMood(PROUD, ANGRY, folded), FACE),
    blade({ swing: TRAIL.swing + folded * 0.2, wrist: 0 }),
    wings(input, -0.95 * folded, 0),
    bothSides("wing-fore-right", { grow: [0.5 + 0.5 * out, 0.6 + 0.4 * out, 1] }),
    bothSides("wing-hind-right", { grow: [0.5 + 0.5 * out, 0.6 + 0.4 * out, 1] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.5 * wave(input.motionTime, 3) * folded] }),
    { body: { grow: pop } },
  );
}

/** Her salute: she brings the blade up before her face, holds it, and whips it out to the side. */
function salute(input: FigureInput): Pose {
  const time = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.3, 1],
    ],
    time,
  );
  const out = keys(
    [
      [0.62, 0],
      [0.76, 1.16],
      [0.9, 1],
      [1.15, 0.9],
    ],
    time,
  );
  const held = mixBlade(TRAIL, FRONT, up);
  const bow = keys(
    [
      [0.2, 0],
      [0.5, 1],
      [0.7, 0],
    ],
    time,
  );
  return addPoses(
    alive(input),
    face(input, PROUD, FACE),
    blade(mixBlade(held, { swing: 0.42, wrist: -0.3 }, out)),
    wings(input, 0.45 * up * (1 - out) + 0.2 * out, 0),
    {
      head: { move: [0, -2 * bow, 0], grow: [1, 1 - 0.08 * bow, 1] },
      body: { move: [0, 3 * bow, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.4 * up] }),
    bothSides("lid-right", { move: [0, -5 * bow * FACE, 0] }),
  );
}

/** Her cry: she rears up, her wings and her blade spread wide, her jaws open. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.22, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 17) * up;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), FURIOUS, up), FACE),
    blade(mixBlade(TRAIL, { swing: 0.34, wrist: -0.35 }, up)),
    wings(input, 0.5 * up, up),
    {
      body: { move: [shake * 1.1, 2 * up, 4 * up], grow: 1 + 0.1 * up },
      head: { grow: 1 + 0.12 * up },
      mouth: { grow: [1 + 0.5 * up, 0.2 + 1.8 * up, 1] },
      crown: { grow: 1 + 0.12 * up },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.7 * up], move: [1.4 * up, 0, 0] }),
    bothSides("feeler-right", { turn: [0, 0, 0.6 * up + 0.08 * shake] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.7 * up] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.25 * up] }),
  );
}

/** En garde: she crouches back, the blade at Seven, trembling before the lunge. She moves beside her blade. */
function guard(input: FigureInput): Pose {
  const set = ease(clamp(input.motionTime / 0.2, 0, 1));
  const back = ease(clamp(input.motionTime / 0.75, 0, 1));
  const shake = wave(input.time, 21) * 0.5 * back;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, set), FACE),
    blade(mixBlade(TRAIL, EN_GARDE, set)),
    wings(input, -0.25 * back, 1),
    {
      body: {
        move: [6 * set + shake, 7 * back, 0],
        turn: [0, 0, -0.1 * set],
        grow: [1 + 0.05 * back, 1 - 0.06 * back, 1],
      },
    },
    {
      "leg-front-left": { turn: [0, 0, -0.5 * set] },
      "leg-front-right": { turn: [0, 0, 0.9 * set] },
    },
    bothSides("leg-rear-right", { turn: [0, 0, 0.35 * back] }),
  );
}

/** The lunge: she is one long line from her rear legs to the tip of her blade. */
function lunge(input: FigureInput): Pose {
  return addPoses(
    alive(input, 0.3),
    face(input, FURIOUS, FACE),
    blade({ swing: 0.9, wrist: 0.31 }),
    wings(input, -0.62, 0),
    {
      body: { move: [6, -4, 0], turn: [0, 0, -0.06], grow: [0.84, 1.24, 1] },
      sting: { grow: [1, 1.16, 1] },
      head: { move: [0, -2, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 1.6] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.9] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.75] }),
    bothSides("feeler-right", { turn: [0, 0, 1.1] }),
  );
}

/** After a lunge: she brakes, squashed, and the blade quivers. */
function brake(input: FigureInput): Pose {
  const part = ease(clamp(input.motionTime / 0.3, 0, 1));
  const ring = wave(input.motionTime, 14) * (1 - part) * 0.12;
  return addPoses(
    alive(input),
    face(input, ANGRY, FACE),
    blade({ swing: EN_GARDE.swing, wrist: EN_GARDE.wrist + ring }),
    wings(input, 0.5 * (1 - part), 1),
    {
      body: {
        move: [6, 0, 0],
        grow: [1 + 0.16 * (1 - part), 1 - 0.16 * (1 - part), 1],
      },
    },
  );
}

/** Out of breath: her wings hang, her back part drags, she pants with half-closed eyes, and sweat drips. */
function pant(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const down = ease(clamp(motionTime / 0.3, 0, 1));
  const breath = wave(time, 1.9);
  const drip = (time * 1.4) % 1;
  return addPoses(
    alive(input, 1 - 0.7 * down),
    face(input, mixMood(restMood(input), DAZED, down), FACE),
    bothSides("lid-right", { move: [0, (-3.4 - 0.5 * breath) * FACE * down, 0] }),
    blade({ swing: TRAIL.swing - 0.1 * down + 0.015 * breath, wrist: -0.5 * down }),
    wings(input, -0.42 * down, 0),
    {
      body: {
        move: [0, 2 * down, -2 * down],
        grow: [1 + 0.05 * breath * down, 1 - 0.035 * breath * down, 1],
      },
      spindle: { grow: [1 + 0.08 * breath * down, 1 - 0.05 * breath * down, 1] },
      head: {
        move: [0, (-1.8 - 0.9 * breath) * down, 0],
        turn: [0, 0, 0.12 * wave(time, 0.4) * down],
      },
      mouth: { grow: [1.1, 0.6 + (0.9 + 0.5 * breath) * down, 1] },
      crown: { turn: [0, 0, 0.16 * down] },
      "sweat-right": { move: [4 * drip, 9 * drip, 0], grow: Math.sin(drip * Math.PI) },
      "sweat-left": {
        move: [-4 * ((drip + 0.5) % 1), 9 * ((drip + 0.5) % 1), 0],
        grow: Math.sin(((drip + 0.5) % 1) * Math.PI),
      },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.7 * down] }),
    bothSides("feeler-mid-right", { turn: [0, 0, 0.5 * down] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.35 * down] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.2 * down] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.35 * down] }),
  );
}

/** She curls her back part under her, straight to the front: a fan of stings comes. It swells. */
function curl(input: FigureInput): Pose {
  const part = ease(clamp(input.motionTime / 0.5, 0, 1));
  const tremble = wave(input.time, 24) * part * 0.5;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, part), FACE),
    blade(mixBlade(TRAIL, FRONT, part)),
    wings(input, 0.2 * part, 1),
    {
      body: { move: [tremble, 5 * part, 5 * part], grow: 1 + 0.04 * part },
      spindle: { grow: 1 + 0.12 * part },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.6 * part] }),
  );
}

/** She shot: her back part kicks back. */
function shoot(input: FigureInput): Pose {
  const kick = 1 - ease(clamp(input.motionTime / 0.3, 0, 1));
  return addPoses(
    alive(input),
    face(input, ANGRY, FACE),
    blade(FRONT),
    wings(input, 0.35 * kick + 0.2, 1),
    {
      body: { move: [0, 5 + 5 * kick, 5], grow: [1 + 0.08 * kick, 1 - 0.1 * kick, 1] },
      sting: { move: [0, -6 * kick, 0] },
    },
  );
}

/** Her parry: the blade runs across before her face, the long wings cross in front of it. She waits, and smiles. */
function parry(input: FigureInput, set: number): Pose {
  return addPoses(
    alive(input, 1 - set),
    face(input, mixMood(restMood(input), PROUD, set), FACE),
    blade(mixBlade(TRAIL, CROSS, set)),
    {
      body: { move: [0, 5 * set, 0], grow: [1 + 0.04 * set, 1 - 0.05 * set, 1] },
      head: { move: [0, 2.4 * set, 0] },
      "leg-front-right": { turn: [0, 0, 0.5 * set] },
      "leg-front-left": { turn: [0, 0, -0.5 * set] },
    },
    // The two long wings swing forward and cross.
    bothSides("wing-fore-right", {
      turn: [0, 0, -2.28 * set],
      move: [3.5 * set, -3 * set, 3 * set],
    }),
    bothSides("wing-hind-right", { turn: [0, 0, -0.5 * set] }),
  );
}

/** She conducts the cells: the blade is her baton. */
function conduct(input: FigureInput): Pose {
  const set = ease(clamp(input.motionTime / 0.25, 0, 1));
  const beat = wave(input.motionTime, 1.8, 0.75) * set;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), PROUD, 0.5), FACE),
    blade(
      mixBlade(TRAIL, { swing: BATON.swing + 0.07 * beat, wrist: BATON.wrist + 0.3 * beat }, set),
    ),
    wings(input, 0.4 * set, 1),
    { body: { move: [0, 2 * beat, 2 * set], turn: [0, 0, 0.1 * set] } },
    { "leg-front-right": { turn: [0, 0, (0.8 + 0.3 * beat) * set] } },
    { "leg-front-left": { turn: [0, 0, (-0.8 + 0.3 * beat) * set] } },
  );
}

/** She builds: her jaws chew, her front legs press the paper into its place. */
function buildPaper(input: FigureInput): Pose {
  const chew = wave(input.time, 6.5);
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, 0.4), FACE),
    blade({ swing: TRAIL.swing + 0.05 * wave(input.time, 2), wrist: 0 }),
    wings(input, 0.15, 1.4),
    { head: { move: [0, -2 - 1.4 * chew, 0] }, mouth: { grow: 1 } },
    bothSides("jaw-right", { turn: [0, 0, -0.35 - 0.3 * chew] }),
    bothSides(
      "leg-front-right",
      { turn: [0, 0, 0.45 + 0.35 * chew] },
      { turn: [0, 0, 0.45 - 0.35 * chew] },
    ),
  );
}

/** She commands her guard: she points with the blade, and it holds still. */
function command(input: FigureInput): Pose {
  const out = keys(
    [
      [0, 0],
      [0.16, 0.5],
      [0.34, 1.08],
      [0.5, 1],
    ],
    input.motionTime,
  );
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), FURIOUS, 0.5 * out), FACE),
    blade(
      mixBlade(mixBlade(TRAIL, BATON, clamp(out * 2, 0, 1)), EN_GARDE, clamp(out * 2 - 1, 0, 1.1)),
    ),
    wings(input, 0.3 * out, 1),
    { body: { move: [-5 * out, -3 * out, 3 * out] }, mouth: { grow: [1, 1.2 * out, 1] } },
    { "leg-front-left": { turn: [0, 0, -0.9 * out] } },
  );
}

/**
 * Her death: she salutes for the last time. Then she becomes gray paper, from her head to her tail, stands still, and
 * the paper tears: the blast takes the pieces.
 */
function death(input: FigureInput): FigurePose {
  const time = input.motionTime;
  const length = BOSS_DEATH.blastSeconds;
  if (time >= length) return { parts: addPoses(hover(input), { figure: { grow: 0 } }), flash: 1 };
  const still = { ...input, motionTime: Math.min(time * 0.9, 0.6) };
  const turns = (start: number) => ease(clamp((time - start) / 0.22, 0, 1));
  const tear = ease(clamp((time - 1.4) / (length - 1.4), 0, 1));
  const flutter = wave(time, 9) * tear;
  const piece = (name: (typeof PAPER_PIECES)[number], start: number, move: Vec3, turn: number) => ({
    [`paper-${name}`]: {
      grow: turns(start) * (1 - 0.25 * tear),
      move: [move[0] * tear, move[1] * tear, move[2] * tear] satisfies Vec3,
      turn: [0, 0.5 * flutter, turn * tear + 0.1 * flutter] satisfies Vec3,
    },
  });
  const gone = 1 - turns(1.18);
  return {
    parts: addPoses(
      salute(still),
      bothSides("lid-right", { move: [0, -7 * FACE * turns(0.5), 0] }),
      piece("head", 0.66, [-3, -14, 4], -0.5),
      piece("breast", 0.82, [9, -2, 0], 0.4),
      piece("tail", 0.98, [-9, 14, 0], -0.6),
      piece("wing-a", 0.9, [16, 9, 6], 0.7),
      piece("wing-b", 0.9, [-16, 5, 6], -0.6),
      {
        head: { grow: gone },
        breast: { grow: gone },
        abdomen: { grow: gone },
        waist: { grow: gone },
      },
      bothSides("wing-fore-right", { grow: gone }),
      bothSides("wing-hind-right", { grow: gone }),
      ...["rear", "mid", "front"].map((name) => bothSides(`leg-${name}-right`, { grow: 1 - tear })),
    ),
    flash: 0.5 * tear * tear,
  };
}

/** The pose of each motion, without the size and the wear. */
function motionPose(input: FigureInput): FigurePose {
  const { motion, motionTime } = input;
  const live = (parts: Pose): FigurePose => ({ parts, flash: 0 });
  switch (motion) {
    case "climb":
      return live(climb(input));
    case "salute":
      return live(salute(input));
    case "roar":
      return live(roar(input, WASP_QUEEN.roarSeconds));
    case "guard":
      return live(guard(input));
    case "lunge":
      return live(lunge(input));
    case "brake":
      return live(brake(input));
    case "pant":
      return live(pant(input));
    case "curl":
      return live(curl(input));
    case "shoot":
      return live(shoot(input));
    case "raise":
      return live(parry(input, ease(clamp(motionTime / WASP_QUEEN.parry.raiseSeconds, 0, 1))));
    case "parry":
      return live(parry(input, 1));
    case "conduct":
      return live(conduct(input));
    case "build":
      return live(buildPaper(input));
    case "command":
      return live(command(input));
    case "death":
      return death(input);
    default:
      return live(hover(input));
  }
}

/** The parts that only show in some motions: at other times they have no size. */
const ONLY_IN: Record<string, readonly string[]> = {
  mouth: ["roar", "pant", "build", "command"],
  "sweat-right": ["pant"],
  "sweat-left": ["pant"],
};

/** What does not show now: the mouth, the sweat, the paper of her death, and what she lost in the fight (`wear`). */
function gone(input: FigureInput): Pose {
  const wear = input.wear ?? 0;
  const none: PartPose = { grow: 0 };
  return addPoses(
    Object.fromEntries(
      Object.entries(ONLY_IN).flatMap(([name, motions]) =>
        motions.includes(input.motion) ? [] : [[name, none]],
      ),
    ),
    input.motion === "death"
      ? {}
      : Object.fromEntries(PAPER_PIECES.map((name) => [`paper-${name}`, none])),
    wear >= 1
      ? {
          "crown-point-3": none,
          "crown-point-4": { turn: [0, 0, 0.9], grow: [1, 0.6, 1] },
          "crown-point-1": { grow: [1, 0.62, 1] },
          crown: { turn: [0, 0, -0.1] },
        }
      : {},
    wear >= 2
      ? {
          "tip-fore-left": none,
          "tip-hind-right": none,
          "tip-fore-right": { grow: [0.6, 0.62, 1], move: [1.6, -5, 0] },
        }
      : {},
    wear >= 3 ? { crown: none } : {},
  );
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.6 * hurt, 0], turn: [0, 0, 0.06 * hurt] } },
    bothSides("lid-right", { move: [0, -6 * FACE * hurt, 0] }),
  );
}

/** The part of the flash of a hit that she shows. */
const DIM = 0.7;

/** The pose with its size. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(parts, gone(input), flinch(input.hurt ?? 0), { figure: { grow: SIZE } }),
    flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
  };
}

export const waspQueen: Figure = {
  name: "waspqueen",
  label: "Wespenkönigin",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "climb", label: "Aus der Zelle klettern", seconds: WASP_QUEEN.entrance.riseSeconds },
    { name: "salute", label: "Salut", seconds: WASP_QUEEN.saluteSeconds },
    { name: "roar", label: "Schrei", seconds: WASP_QUEEN.roarSeconds },
    { name: "guard", label: "En garde", seconds: WASP_QUEEN.phases[1].aimSeconds },
    { name: "lunge", label: "Ausfall", seconds: null },
    { name: "brake", label: "Bremsen", seconds: 0.4 },
    { name: "pant", label: "Außer Atem", seconds: null },
    { name: "curl", label: "Stachel einrollen", seconds: WASP_QUEEN.volley.windSeconds },
    { name: "shoot", label: "Stacheln schießen", seconds: 0.4 },
    { name: "raise", label: "Parade heben", seconds: WASP_QUEEN.parry.raiseSeconds },
    { name: "parry", label: "Parade", seconds: null },
    { name: "conduct", label: "Dirigieren", seconds: null },
    { name: "build", label: "Papier bauen", seconds: null },
    { name: "command", label: "Befehlen", seconds: 1.5 },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
