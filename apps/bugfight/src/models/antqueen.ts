import { ANT_QUEEN } from "../content/enemies.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import { ANGRY, bossEye, bossFlash, DAZED, face, FURIOUS, mixMood, restMood } from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The queen of the ants: the boss of chapter 1 (the ant nest, CAMPAIGN.md). She cannot fly: four carrier ants carry her
// in the cap of an acorn, as in a litter (who does not fly needs a carrier). The carriers are enemies of their own
// (`models/bearer.ts`): this figure has only her and her cap. She stands upright and shows her face to the player, as
// the other enemies do: +y is up, +z is to the camera. Her look follows a real queen: a huge, swollen back part (the gaster) with dark plates and pale stretched
// skin between them, as a queen that lays eggs has; short stumps of her wings, which she broke off after her flight;
// and three small simple eyes on her brow (the ocelli), which only queens and males have: they shine like the gems of
// a crown. She has big toothed jaws, long bent feelers and the face of the bosses (`boss-face.ts`). All her round
// parts have the surface "soft".

const CHITIN = "#8a2c1c";
const CHITIN_DARK = "#5e1c12";
const PLATE = "#5a1a10";
const SKIN = "#dcbf8e";
const LEG = "#3a1a12";
const BROW = "#1d1a14";
const JAW = "#4a1e12";
const TOOTH = "#f0e6c8";
const GEM = "#ffc23a";
const GEM_SHINE = "#fff4c8";
/** In her anger (phase 2 and 3), her skin glows red-orange between the plates, and her gems glow red. */
const SKIN_HOT = "#e2582c";
const GEM_HOT = "#ff2a14";
const STUMP = "#e4dbd0";
const MOUTH = "#2a0c0c";
const CAP_BROWN = "#7d5c34";
const CAP_SCALE = "#94703f";
const CAP_SCALE_LIGHT = "#b08a52";
const CAP_RIM = "#a9864f";
const CAP_WALL = "#5e4325";
const HONEY = "#f0a92c";
const MANTLE = "#5b2a86";
const MANTLE_DARK = "#3d1a5c";
const ERMINE = "#f6f1e6";
const ERMINE_SPOT = "#1a1416";
const HONEY_DEEP = "#c27416";
const HONEY_SHINE = "#fff3c8";
const CUSHION = "#a3203a";
const CUSHION_DARK = "#6e1226";
const GOLD = "#f0b43a";

/**
 * She lies at ease in her cap, as a king on his throne (the user's wish): deep in the bowl, her thorax leaned back and a
 * little to the side, a cushion behind her back. Her front legs rest on her belly, her middle legs on the rim.
 */
const LOUNGE: {
  thoraxAt: Vec3;
  thoraxTurn: Vec3;
  headTurn: Vec3;
  gasterTurn: Vec3;
  /** The angles of each pair of legs: its thigh, its shin and its foot (see `leg()`). */
  front: Vec3;
  /** The shins of the front legs turn back by this angle: behind her head. */
  frontBack: number;
  mid: Vec3;
  rear: Vec3;
} = {
  thoraxAt: [8, 2, -2],
  thoraxTurn: [-0.1, 0, 0.5],
  headTurn: [0.1, 0, -0.32],
  gasterTurn: [0.15, 0, -0.45],
  front: [-1.9, 1.5, 0.6],
  frontBack: 0,
  mid: [-1.5, -0.6, -0.6],
  rear: [-2.3, -0.6, -0.5],
};

/** She is built at the size of the other ants and then grows by this factor: a boss is big. */
const SIZE = 2;

/**
 * A leg of three parts: the thigh, the shin and the foot. The angles are for the right side. `back` turns the shin back,
 * away from the camera (the front legs behind her head).
 */
function leg(name: string, at: Vec3, [upper, lower, foot]: Vec3, back = 0): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.4, length: 14 },
    shapeAt: [0, 8, 0],
    color: LEG,
    surface: "soft",
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 16, 0],
        turn: [back, 0, lower],
        shape: { kind: "capsule", radius: 2, length: 15 },
        shapeAt: [0, 8.5, 0],
        color: LEG,
        surface: "soft",
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, 17, 0],
            turn: [0, 0, foot],
            shape: { kind: "capsule", radius: 1.4, length: 7 },
            shapeAt: [0, 4, 0],
            color: LEG,
            surface: "soft",
          },
        ],
      },
    ],
  };
}

/** The size of the gaster: its half width, half height and half depth, and its middle under its joint. */
const GASTER = { wide: 25, high: 29, deep: 23, middle: -18 };

/**
 * A plate of the gaster: a broad dark band of chitin that stands a little out of the pale skin, at this height under
 * the joint of the gaster. Its width follows the round gaster at its height.
 */
function plate(index: number, y: number): Part {
  const part = (y - GASTER.middle) / GASTER.high;
  const round = Math.sqrt(Math.max(1 - part * part, 0));
  return {
    name: `plate-${String(index + 1)}`,
    at: [0, y, 0],
    shape: {
      kind: "sphere",
      size: [GASTER.wide * round + 1.2, 8.5, GASTER.deep * round + 1.2],
    },
    color: PLATE,
    surface: "soft",
  };
}

/** The huge back part: dark plates with the pale stretched skin between them, and a dark tip at the bottom. */
const gaster: Part = {
  name: "gaster",
  at: [0, -9, -3],
  // The thorax leans back: the gaster turns forward again, so that it lies deep in the bowl.
  turn: LOUNGE.gasterTurn,
  shape: { kind: "sphere", size: [GASTER.wide, GASTER.high, GASTER.deep] },
  shapeAt: [0, GASTER.middle, 0],
  color: SKIN,
  surface: "soft",
  parts: [
    {
      // Her skin in her anger: a layer a little over the pale skin and under the plates. It shows in phase 2 and 3.
      name: "gaster-hot",
      at: [0, GASTER.middle, 0],
      shape: { kind: "sphere", size: [GASTER.wide + 0.4, GASTER.high + 0.4, GASTER.deep + 0.4] },
      color: SKIN_HOT,
      surface: "soft",
    },
    plate(0, 1),
    plate(1, -11),
    plate(2, -23),
    plate(3, -35),
    {
      name: "gaster-tip",
      at: [0, -48, 1],
      shape: { kind: "sphere", size: [7, 5, 7] },
      color: CHITIN_DARK,
      surface: "soft",
    },
  ],
};

/** The jaws: big dark sickles with light teeth on their inner side. They open wide in her anger. */
const jaw: Part = {
  name: "jaw-right",
  at: [7.5, -10, 11.5],
  turn: [0, 0, 2.15],
  shape: { kind: "cone", radius: 3.2, length: 13 },
  shapeAt: [0, 6.5, 0],
  color: JAW,
  surface: "soft",
  parts: [0.3, 0.55, 0.8].map((along, index): Part => ({
    name: `queen-tooth-${String(index + 1)}-right`,
    at: [-2 * (1 - along), 13 * along, 0],
    turn: [0, 0, 1.3],
    shape: { kind: "cone", radius: 1, length: 3 },
    shapeAt: [0, 1.4, 0],
    color: TOOTH,
    outline: false,
  })),
};

/** A feeler with an elbow: a long first part up and out, then a part that bends down, with a club at its end. */
const feeler: Part = {
  name: "feeler-right",
  at: [6.5, 11, 9],
  turn: [-0.25, 0, -0.35],
  shape: { kind: "capsule", radius: 1.3, length: 18 },
  shapeAt: [0, 9.5, 0],
  color: LEG,
  surface: "soft",
  parts: [
    {
      name: "feeler-end-right",
      at: [0, 19, 0],
      turn: [0.4, 0, -1.3],
      shape: { kind: "capsule", radius: 1.2, length: 17 },
      shapeAt: [0, 9, 0],
      color: LEG,
      surface: "soft",
      parts: [
        {
          name: "feeler-club-right",
          at: [0, 18, 0],
          shape: { kind: "sphere", size: [2.2, 3.4, 2.2] },
          color: LEG,
          surface: "soft",
        },
      ],
    },
  ],
};

/** A small simple eye on her brow: an amber gem with a light spot. Three of them sit as the gems of a crown. */
function gem(name: string, at: Vec3, size: number): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [size, size, size * 0.7] },
    color: GEM,
    surface: "flat",
    parts: [
      {
        name: `${name}-shine`,
        at: [-size * 0.3, size * 0.3, size * 0.55],
        shape: { kind: "sphere", size: [size * 0.35, size * 0.35, size * 0.2] },
        color: GEM_SHINE,
        surface: "flat",
        outline: false,
      },
      {
        // The gem in her anger: a red layer over it. It shows in phase 2 and 3.
        name: `${name}-hot`,
        shape: { kind: "sphere", size: [size + 0.3, size + 0.3, size * 0.7 + 0.3] },
        color: GEM_HOT,
        surface: "flat",
        outline: false,
      },
    ],
  };
}

const head: Part = {
  name: "head",
  at: [0, 17, 1],
  // She leans back, but her head looks at the player, a little to the side: at ease.
  turn: LOUNGE.headTurn,
  shape: { kind: "sphere", size: [19, 17, 16] },
  shapeAt: [0, 4, 0],
  color: CHITIN,
  surface: "soft",
  parts: [
    // Two round lobes at the top of the head: the head of an ant is wide at the top, as a heart.
    ...pair({
      name: "lobe-right",
      at: [7.5, 12, -2],
      shape: { kind: "sphere", size: [10, 9, 11] },
      color: CHITIN,
      surface: "soft",
    }),
    ...pair(bossEye([8.2, 6, 13.5], CHITIN, 0.85)),
    ...pair({
      name: "brow-right",
      at: [8.5, 14.5, 15],
      turn: [0, 0, -1.7],
      shape: { kind: "capsule", radius: 1.9, length: 8.5 },
      color: BROW,
      outline: false,
    }),
    gem("gem-middle", [0, 18, 12.5], 3.6),
    gem("gem-right", [4.4, 16.3, 13.3], 2.6),
    gem("gem-left", [-4.4, 16.3, 13.3], 2.6),
    {
      name: "mouth",
      at: [0, -4.5, 15],
      shape: { kind: "sphere", size: [4.5, 2, 2] },
      color: MOUTH,
      outline: false,
    },
    ...pair(jaw),
    ...pair(feeler),
  ],
};

/**
 * Her royal mantle (the user's wish): purple velvet that falls from her shoulders behind her over the cushion, and a
 * stand-up collar of white ermine with black tail tips: an arch behind her neck and her head, from shoulder to
 * shoulder, with a golden clasp at each end. Her chest stays free: her legs and her jaws do not cut through it.
 */
const mantle: Part = {
  name: "mantle",
  at: [0, 6, -10],
  turn: [0.2, 0, 0],
  shape: { kind: "sphere", size: [31, 30, 5] },
  shapeAt: [0, -15, -2],
  color: MANTLE,
  surface: "soft",
  parts: [
    {
      name: "mantle-fold",
      at: [0, -15, -2.5],
      shape: { kind: "sphere", size: [22, 25, 4] },
      color: MANTLE_DARK,
      surface: "soft",
      outline: false,
    },
  ],
};

/** The ermine collar stands as an arch behind her neck and her head, from shoulder to shoulder: its radius. */
const COLLAR_RADIUS = 20;

/** The arch reaches this angle (from its top) to each side: its ends lie on her shoulders. Her chest stays free. */
const COLLAR_REACH = 2.05;

/** The number of tufts of fur in the outer row of the collar; the inner row has one less, between them. */
const TUFTS = 13;

/** One tuft of white ermine fur at an angle on the arch (from its top), in its row. */
function tuft(index: number, angle: number, row: "outer" | "inner"): Part {
  // Each tuft has its own size: the fur looks fluffy, not as a ring.
  const size = (row === "outer" ? 6 : 4.8) * (1 + 0.15 * Math.sin(index * 2.3));
  const radius = row === "outer" ? COLLAR_RADIUS : COLLAR_RADIUS - 4;
  return {
    name: `ermine-${row}-${String(index + 1)}`,
    at: [Math.sin(angle) * radius, Math.cos(angle) * radius, row === "outer" ? 0 : 2.5],
    shape: { kind: "sphere", size: [size, size * 1.1, size * 0.9] },
    color: ERMINE,
    surface: "soft",
    // A black tail tip on each third tuft of the outer row, as on real ermine.
    parts:
      row === "outer" && index % 3 === 1
        ? [
            {
              name: `ermine-tip-${String(index + 1)}`,
              at: [0, -size * 0.35, size * 0.75],
              shape: { kind: "sphere", size: [1.3, 2.4, 1.1] },
              color: ERMINE_SPOT,
              surface: "flat",
              outline: false,
            },
          ]
        : [],
  };
}

/** The angle on the arch of a tuft: from one shoulder over the top to the other. */
function tuftAngle(step: number, count: number): number {
  return -COLLAR_REACH + (step / (count - 1)) * 2 * COLLAR_REACH;
}

/** A golden clasp at one end of the arch, on her shoulder. */
const clasp: Part = {
  name: "clasp-right",
  at: [Math.sin(COLLAR_REACH) * COLLAR_RADIUS, Math.cos(COLLAR_REACH) * COLLAR_RADIUS - 2, 4],
  shape: { kind: "sphere", size: [3.4, 3.4, 2.6] },
  color: GOLD,
  surface: "soft",
};

const collar: Part = {
  name: "collar",
  // Behind her neck, leaned back a little: its top stands behind her head.
  at: [0, 12, -8],
  turn: [-0.35, 0, 0],
  parts: [
    ...Array.from({ length: TUFTS }, (_, step) => tuft(step, tuftAngle(step, TUFTS), "outer")),
    ...Array.from({ length: TUFTS - 1 }, (_, step) =>
      tuft(step, tuftAngle(step + 0.5, TUFTS), "inner"),
    ),
    ...pair(clasp),
  ],
};

const thorax: Part = {
  name: "thorax",
  at: LOUNGE.thoraxAt,
  turn: LOUNGE.thoraxTurn,
  shape: { kind: "sphere", size: [15, 13, 13] },
  color: CHITIN,
  surface: "soft",
  parts: [
    // The stumps of her wings: she broke her wings off after her flight.
    ...pair({
      name: "stump-right",
      at: [9, 5, -7],
      turn: [0, 0, -1.1],
      shape: { kind: "sphere", size: [3.2, 7, 1.2] },
      shapeAt: [0, 5, 0],
      color: STUMP,
      surface: "soft",
    }),
    ...pair({
      name: "stump-small-right",
      at: [8, 0, -7.5],
      turn: [0, 0, -1.6],
      shape: { kind: "sphere", size: [2.6, 5.5, 1.2] },
      shapeAt: [0, 4, 0],
      color: STUMP,
      surface: "soft",
    }),
    // The front legs come out under the head and fold behind it, as the arms of a king at ease. The middle legs lie
    // out on the rim of the cap, as arms on the arms of a throne. The rear legs are deep in the bowl.
    ...pair(leg("front", [8, 2, 6], LOUNGE.front, LOUNGE.frontBack)),
    ...pair(leg("mid", [11, -4, 2], LOUNGE.mid)),
    ...pair(leg("rear", [9, -9, 0], LOUNGE.rear)),
    mantle,
    collar,
    head,
    {
      // The waist: two small knots between the thorax and the gaster.
      name: "waist",
      at: [0, -15, -1],
      shape: { kind: "sphere", size: [5, 4, 5] },
      color: CHITIN_DARK,
      surface: "soft",
      parts: [gaster],
    },
  ],
};

/**
 * Her seat: the cap of an acorn, as a bowl under her (the user wanted something that fits her better than a leaf: the
 * big caterpillar has a leaf already). Its rim is at her feet. Rows of scales cover it, as on a real acorn cap, and a
 * short stalk is under it. Her carriers hold its rim. The sizes are in the units of the figure, before `SIZE`.
 */
const CAP = { wide: 62, high: 30, y: -42, slant: 0.35 };

/** One scale of the cap at an angle around it (`around`) and from its bottom to its rim (`up`, 0 to 1). */
function capScale(index: number, around: number, up: number): Part {
  const polar = up * (Math.PI / 2);
  const x = Math.sin(polar) * Math.cos(around) * CAP.wide;
  const y = -Math.cos(polar) * CAP.high;
  const z = Math.sin(polar) * Math.sin(around) * CAP.wide;
  // The scale lies on the round surface: it faces out from the middle of the cap.
  const out: Vec3 = [x / CAP.wide ** 2, y / CAP.high ** 2, z / CAP.wide ** 2];
  return {
    name: `cap-scale-${String(index + 1)}`,
    at: [x, y, z],
    face: out,
    shape: { kind: "sphere", size: [7.5, 5.5, 2.6] },
    color: index % 3 === 0 ? CAP_SCALE_LIGHT : CAP_SCALE,
    surface: "soft",
    flash: false,
  };
}

/** The rows of scales: more scales in the wider rows near the rim. Only the side to the camera and the sides. */
function capScales(): Part[] {
  const rows = [
    { up: 0.42, count: 7 },
    { up: 0.66, count: 9 },
    { up: 0.88, count: 11 },
  ];
  const scales: Part[] = [];
  rows.forEach((row, rowIndex) => {
    for (let step = 0; step < row.count; step++) {
      // From the left side over the front to the right side, the rows shifted by half a step.
      const shift = rowIndex % 2 === 0 ? 0 : 0.5;
      const around = Math.PI + ((step + shift) / (row.count - 1 + shift)) * -Math.PI;
      scales.push(capScale(scales.length, around, row.up));
    }
  });
  return scales;
}

/**
 * The honeydew in her cap (ants milk aphids for it: the treasure of the nest): a golden pool a little under the rim, with
 * a darker edge and a bright shine. Her back part lies in it, as in a bath. When the cap tilts, the pool stays nearly
 * level and sloshes back (`slosh()`).
 */
const honey: Part = {
  name: "honey",
  flash: false,
  at: [0, -6, 0],
  shape: { kind: "sphere", size: [CAP.wide - 7, 2.5, CAP.wide - 7] },
  color: HONEY,
  surface: "soft",
  // The pool is wide and flat: a glint of the light would cover all of it. The part "honey-shine" is its glint.
  shine: 0,
  parts: [
    {
      name: "honey-edge",
      flash: false,
      at: [0, 0.6, 0],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "torus", radius: CAP.wide - 8, tube: 1.8 },
      color: HONEY_DEEP,
      surface: "soft",
      outline: false,
    },
    {
      name: "honey-shine",
      flash: false,
      at: [-18, 2.4, -14],
      shape: { kind: "sphere", size: [13, 0.5, 4.5] },
      color: HONEY_SHINE,
      surface: "flat",
      outline: false,
    },
  ],
};

/** Her seat: the cap of an acorn, its rim, its scales and its stalk. */
const litter: Part = {
  name: "litter",
  flash: false,
  at: [0, CAP.y, 0],
  // A little to the camera: the player sees into the bowl a little.
  turn: [CAP.slant, 0, 0],
  // A half ball lies on the side of +x. The turn puts its dome down: a bowl.
  shape: { kind: "half", size: [CAP.high, CAP.wide, CAP.wide] },
  shapeTurn: [0, 0, -Math.PI / 2],
  color: CAP_BROWN,
  surface: "soft",
  parts: [
    {
      name: "cap-rim",
      flash: false,
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "torus", radius: CAP.wide, tube: 4.5 },
      color: CAP_RIM,
      surface: "soft",
    },
    {
      // The dark inner wall of the cap, over the honeydew: it gives the bowl its depth.
      name: "cap-inside",
      flash: false,
      at: [0, -2, 0],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "torus", radius: CAP.wide - 5, tube: 3.5 },
      color: CAP_WALL,
      surface: "soft",
      outline: false,
    },
    honey,
    {
      name: "cap-stalk",
      flash: false,
      at: [0, -CAP.high - 4, 0],
      shape: { kind: "capsule", radius: 5, length: 12 },
      color: CAP_SCALE,
      surface: "soft",
    },
    ...capScales(),
  ],
};

/** A cushion of red velvet behind her back, on the back rim of the cap, with a golden tassel at each end. */
const cushion: Part = {
  name: "cushion",
  flash: false,
  at: [-12, -8, -24],
  turn: [-0.25, 0, 0.3],
  shape: { kind: "sphere", size: [38, 15, 11] },
  color: CUSHION,
  surface: "soft",
  parts: [
    {
      name: "cushion-seam",
      flash: false,
      shape: { kind: "torus", radius: 30, tube: 1.2 },
      turn: [Math.PI / 2, 0, 0],
      color: CUSHION_DARK,
      outline: false,
    },
    ...pair({
      name: "tassel-right",
      flash: false,
      at: [37, 0, 0],
      shape: { kind: "sphere", size: [3.2, 3.2, 3.2] },
      color: GOLD,
      surface: "soft",
      parts: [
        {
          name: "tassel-fringe-right",
          flash: false,
          at: [1.5, -4, 0],
          turn: [0, 0, 0.3],
          shape: { kind: "cone", radius: 2.6, length: 6 },
          shapeAt: [0, -2, 0],
          shapeTurn: [Math.PI, 0, 0],
          color: GOLD,
          surface: "soft",
        },
      ],
    }),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      at: [0, -10, 0],
      parts: [litter, cushion, thorax],
    },
  ],
};

/**
 * Her legs at ease (the parts give her body its lean): she leans to her left side. Her left front leg props her head,
 * her right front leg rests on her belly. Each motion lies on top of it.
 */
const LOUNGE_LEGS: Pose = addPoses(
  bothSides("leg-front-right", { turn: [0, 0, -2.0] }, { turn: [0, 0, -0.3] }),
  bothSides("shin-front-right", { turn: [0, 0, 1.3] }, { turn: [0, 0, 1.0] }),
  bothSides("foot-front-right", { turn: [0, 0, 0.4] }, { turn: [0, 0, 0.5] }),
  // Her right middle leg hangs over the rim; her left one lies on the cushion.
  bothSides("leg-mid-right", { turn: [0, 0, -0.75] }, { turn: [0, 0, 0.2] }),
  bothSides("shin-mid-right", { turn: [0, 0, -0.5] }, { turn: [0, 0, 0] }),
);

/** She breathes: the gaster swells a little, the feelers sway, and the jaws move. */
function idle(input: FigureInput, mood = restMood(input)): Pose {
  // In her anger, her back part throbs as a heart, and her feelers and jaws move fast.
  const fury = input.angry === true ? 1 : 0;
  const breath = wave(input.time, 0.35 + 1.1 * fury);
  const swell = 0.02 + 0.035 * fury;
  const feel = 0.8 + 2.2 * fury;
  return addPoses(
    face(input, mood, 0.85),
    {
      mouth: { grow: 0 },
      gaster: { grow: [1 + swell * breath, 1 + swell * 1.2 * breath, 1 + swell * breath] },
      head: { turn: [0.06, 0, 0.03 * wave(input.time, 0.25 + 1.5 * fury)] },
    },
    bothSides(
      "feeler-right",
      { turn: [0, 0, (0.12 + 0.1 * fury) * wave(input.time, feel)] },
      { turn: [0, 0, (0.12 + 0.1 * fury) * wave(input.time, feel, 0.3)] },
    ),
    bothSides("feeler-end-right", { turn: [0, 0, 0.15 * wave(input.time, 1.3 + 2 * fury)] }),
    bothSides("jaw-right", {
      turn: [0, 0, (0.06 + 0.14 * fury) * wave(input.time, 1.1 + 4 * fury)],
    }),
  );
}

/**
 * The honeydew sloshes: when her carriers tilt her cap, its surface stays nearly level (it turns back against the
 * tilt), and it rocks a little after. At rest it rocks a little too, and its shine glides over it.
 */
function slosh(input: FigureInput): Pose {
  const tilt = input.tilt ?? 0;
  const rock = wave(input.time, 1.3) * (0.025 + 0.35 * Math.abs(tilt));
  return {
    honey: { turn: [wave(input.time, 0.9, 0.25) * 0.02, 0, -tilt * 0.85 + rock] },
    "honey-shine": { move: [wave(input.time, 0.5) * 6, 0, wave(input.time, 0.4, 0.3) * 3] },
  };
}

/** Her anger in phase 2 and 3 (`angry` in the input): her glowing skin and her red gems. */
function anger(input: FigureInput): Pose {
  const hot = input.angry === true ? 1 : 0;
  return {
    "gaster-hot": { grow: hot },
    "gem-middle-hot": { grow: hot },
    "gem-right-hot": { grow: hot },
    "gem-left-hot": { grow: hot },
  };
}

/** She rears up and cries out: her face furious, her jaws wide apart, her feelers back, her front legs high. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.25, 1],
      [seconds - 0.25, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 19) * up;
  return addPoses(
    face(input, mixMood(restMood(input), FURIOUS, up), 0.85),
    {
      body: { move: [shake * 2, 4 * up, 0] },
      thorax: { turn: [-0.12 * up, 0, 0] },
      head: { turn: [-0.3 * up, 0, shake * 0.04], grow: 1 + 0.08 * up },
      mouth: { grow: [1 + 0.4 * up, 1 + 2.5 * up, 1] },
      gaster: { turn: [0.15 * up, 0, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.75 * up] }),
    bothSides("feeler-right", { turn: [0.5 * up, 0, -0.35 * up] }),
    bothSides("leg-front-right", { turn: [0, 0, 1.1 * up] }),
    bothSides("shin-front-right", { turn: [0, 0, -0.6 * up] }),
  );
}

/** She commands her workers: one front leg points at Seven, her feelers point forward, she is angry. */
function command(input: FigureInput): Pose {
  const point = ease(Math.min(input.motionTime / 0.35, 1));
  return addPoses(idle(input, mixMood(restMood(input), ANGRY, point)), {
    "leg-front-right": { turn: [0.9 * point, 0, 0.6 * point] },
    "shin-front-right": { turn: [0, 0, -1.2 * point] },
    "feeler-right": { turn: [0.6 * point, 0, 0.2 * point] },
    "feeler-left": { turn: [0.6 * point, 0, -0.2 * point] },
    head: { turn: [0.1 * point, 0.15 * point, 0] },
  });
}

/** She sprays acid: her gaster bends forward under her body, its tip at Seven. */
function spray(input: FigureInput): Pose {
  const bend = ease(Math.min(input.motionTime / 0.4, 1));
  const pump = wave(input.time, 6) * bend;
  return addPoses(idle(input, mixMood(restMood(input), ANGRY, bend)), {
    gaster: { turn: [1.1 * bend, 0, 0], grow: 1 + 0.03 * pump },
    thorax: { turn: [0.15 * bend, 0, 0] },
    head: { turn: [-0.15 * bend, 0, 0] },
  });
}

/** Her back part swells for her ring of acid: it grows and throbs faster and faster, her skin stretched. */
function swell(input: FigureInput): Pose {
  const up = ease(Math.min(input.motionTime / ANT_QUEEN.swellSeconds, 1));
  const throb = wave(input.time, 4 + 8 * up) * up;
  return addPoses(
    idle(input, mixMood(restMood(input), ANGRY, up)),
    {
      gaster: {
        grow: [1 + 0.26 * up + 0.04 * throb, 1 + 0.2 * up + 0.03 * throb, 1 + 0.26 * up],
        turn: [-0.1 * up, 0, 0],
      },
      thorax: { turn: [-0.1 * up, 0, 0] },
      head: { turn: [-0.12 * up, 0, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.3 * up] }),
  );
}

/** Her back part bursts out the ring: it snaps from big to small and back, her jaws wide. */
function burst(input: FigureInput): Pose {
  const size = keys(
    [
      [0, 1.26],
      [0.08, 0.9],
      [0.3, 1],
    ],
    input.motionTime,
  );
  const open = keys(
    [
      [0, 0.3],
      [0.08, 0.8],
      [0.5, 0.2],
    ],
    input.motionTime,
  );
  return addPoses(
    idle(input, mixMood(restMood(input), FURIOUS, open)),
    { gaster: { grow: size }, mouth: { grow: [1 + 0.3 * open, 1 + 1.6 * open, 1] } },
    bothSides("jaw-right", { turn: [0, 0, 0.7 * open] }),
  );
}

/**
 * She sprays her whirl: her back part bent down under her body, it pumps fast, and her body rocks from side to side
 * with the turn of her jets. Her face is furious, her jaws wide apart.
 */
function whirl(input: FigureInput): Pose {
  const bend = ease(Math.min(input.motionTime / 0.25, 1));
  const pump = wave(input.time, 9) * bend;
  const rock = wave(input.time, 1.6) * bend;
  return addPoses(
    face(input, FURIOUS, 0.85),
    {
      body: { turn: [0, 0, 0.12 * rock] },
      gaster: { turn: [1.2 * bend, 0, 0.25 * rock], grow: 1 + 0.08 * bend + 0.04 * pump },
      thorax: { turn: [0.15 * bend, 0, 0] },
      head: { turn: [-0.2 * bend, 0, -0.08 * rock] },
      mouth: { grow: [1 + 0.3 * bend, 1 + 1.4 * bend, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.7 * bend] }),
    bothSides("feeler-right", { turn: [-0.4 * bend, 0, -0.3 * bend] }),
  );
}

/** She aims at Seven before her ram: she leans back and shakes with anger, her jaws open, her feelers forward. */
function aim(input: FigureInput): Pose {
  const up = ease(Math.min(input.motionTime / 0.3, 1));
  const shake = wave(input.time, 21) * up;
  return addPoses(
    face(input, mixMood(restMood(input), FURIOUS, up), 0.85),
    {
      body: { move: [shake * 3, 0, 0] },
      thorax: { turn: [-0.18 * up, 0, 0] },
      head: { turn: [-0.15 * up, 0, shake * 0.05] },
      gaster: { turn: [0.2 * up, 0, 0] },
      mouth: { grow: [1, 1 + 0.8 * up, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.6 * up] }),
    bothSides("feeler-right", { turn: [0.7 * up, 0, 0.2 * up] }),
  );
}

/** She rams: she leans far forward, her jaws wide apart, her feelers and her middle legs back. */
function ram(input: FigureInput): Pose {
  const on = ease(Math.min(input.motionTime / 0.15, 1));
  return addPoses(
    face(input, FURIOUS, 0.85),
    {
      thorax: { turn: [0.35 * on, 0, 0] },
      head: { turn: [0.25 * on, 0, 0], grow: 1 + 0.06 * on },
      gaster: { turn: [-0.25 * on, 0, 0] },
      mouth: { grow: [1.3, 1 + 2 * on, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.8 * on] }),
    bothSides("feeler-right", { turn: [-0.6 * on, 0, -0.3 * on] }),
    bothSides("leg-mid-right", { turn: [-0.4 * on, 0, 0] }),
  );
}

/** All her carriers are dead: she falls in her tilted cap, dizzy, her eyes half shut, her feelers down. */
function fallen(input: FigureInput): Pose {
  const fall = ease(Math.min(input.motionTime / 0.3, 1));
  const wobble = wave(input.time, 0.7) * fall;
  return addPoses(
    face(input, DAZED, 0.85),
    {
      body: { turn: [0, 0, 0.12 * fall + 0.06 * wobble] },
      head: { turn: [0.25 * fall, 0, 0.18 * wobble] },
      gaster: { turn: [-0.1 * fall, 0, 0] },
      mouth: { grow: [1, 1 + 0.5 * fall, 1] },
    },
    bothSides("lid-right", { move: [0, -4 * fall, 0] }),
    bothSides("feeler-right", { turn: [-0.5 * fall, 0, -0.4 * fall] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.5 * fall] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "roar":
      return { parts: roar(input, ANT_QUEEN.roarSeconds), flash: 0 };
    case "command":
      return { parts: command(input), flash: 0 };
    case "spray":
      return { parts: spray(input), flash: 0 };
    case "swell":
      return { parts: swell(input), flash: 0 };
    case "burst":
      return { parts: burst(input), flash: 0 };
    case "whirl":
      return { parts: whirl(input), flash: 0 };
    case "aim":
      return { parts: aim(input), flash: 0 };
    case "ram":
      return { parts: ram(input), flash: 0 };
    case "stuck":
      return { parts: fallen(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut, her brows go down. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { turn: [-0.2 * hurt, 0, 0.08 * hurt] }, thorax: { turn: [-0.06 * hurt, 0, 0] } },
    bothSides("lid-right", { move: [0, -6 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -2 * hurt, 0] }),
  );
}

/** The pose with her size and her carriers. A hit flashes her white and makes her flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const hurt = input.hurt ?? 0;
  return {
    parts: addPoses(LOUNGE_LEGS, parts, slosh(input), anger(input), flinch(hurt), {
      figure: { grow: SIZE, turn: [0, 0, input.tilt ?? 0] },
    }),
    flash: bossFlash(flash, input),
  };
}

export const antQueen: Figure = {
  name: "antqueen",
  label: "Ameisenkönigin",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "roar", label: "Schrei", seconds: ANT_QUEEN.roarSeconds },
    { name: "command", label: "Befehlen", seconds: ANT_QUEEN.commandSeconds },
    { name: "spray", label: "Säure", seconds: null },
    { name: "swell", label: "Anschwellen", seconds: ANT_QUEEN.swellSeconds },
    { name: "burst", label: "Säurering", seconds: 0.6 },
    { name: "whirl", label: "Säurewirbel", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "ram", label: "Rammen", seconds: null },
    { name: "stuck", label: "Benommen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
