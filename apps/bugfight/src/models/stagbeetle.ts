import { STAG_BEETLE } from "../content/stagbeetle.ts";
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
} from "./boss-face.ts";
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

// The stag beetle ("Der Hirschkäfer", Lucanus cervus), the boss of chapter 2. The player sees him from above, as he
// walks on the stump: his huge red-brown antlers (they are his jaws), his wide black head, his black neck shield and his
// chestnut wing covers. The antlers have the shape of the real ones: they bend out and in again, with a big tooth on the
// inner side, some small teeth, and a fork at the tip. His head is at -y: at rest he faces Seven, down the screen, and
// his face (`boss-face.ts`) is the right way up. The view turns him (`seenFromAbove`).
// Under the wing covers is his soft, light back and his thin wings. In phase 2 he wears three plates of armor: one on
// each wing cover and one on the neck shield. In phase 5, the fork of his left antler is broken off. See `STAG_BEETLE`.

const ANTLER = "#a23a1c";
const ANTLER_BASE = "#6b2413";
const ANTLER_DARK = "#7a2711";
const ANTLER_LIGHT = "#e08a52";
const TOOTH = "#b34a24";
const BROKEN = "#f0cfa0";
const HEAD = "#2b1a17";
const SHIELD = "#211513";
const SHIELD_EDGE = "#4a2a20";
const COVER = "#8a3b18";
const COVER_EDGE = "#5a2410";
const COVER_LIGHT = "#c8713a";
const PLATE = "#4a3a44";
const PLATE_EDGE = "#a99aa6";
const SOFT = "#efc3a4";
const SOFT_RING = "#cf9070";
const WING = "#d9c29a";
const RIB = "#8a6238";
const LEG = "#1f1311";
const CLAW = "#5a3424";
const BROW = "#8f4020";
const MOUTH = "#8c3a24";
const THROAT = "#2a0707";
const TONGUE = "#f2913a";
const SAP = "#b4560f";
const SAP_LIGHT = "#f0a24a";
const BARK = "#6b5140";
const BARK_DARK = "#3c2a20";
const BARK_LIGHT = "#a98563";

/** The figure is this much larger than its parts. */
const SIZE = 3.2;

/** A point of an antler (from its joint) and how thick the antler is there. */
type AntlerPoint = { x: number; y: number; radius: number };

/** The bend of the right antler from its joint to its fork: out, forward and in again. */
const BEND: readonly AntlerPoint[] = [
  { x: -1, y: 1, radius: 6.6 },
  { x: 6.5, y: -5.5, radius: 5.9 },
  { x: 11.8, y: -13, radius: 5.2 },
  { x: 14, y: -21.5, radius: 4.7 },
  { x: 13.2, y: -30, radius: 4.3 },
  { x: 9.8, y: -37.5, radius: 3.9 },
  { x: 5, y: -43.5, radius: 3.5 },
];

/** The place on the bend at `part` (0 at the joint, 1 at the fork): a smooth curve through its points. */
function bendAt(part: number): AntlerPoint {
  const last = BEND.length - 1;
  const index = Math.min(Math.floor(part * last), last - 1);
  const t = part * last - index;
  const point = (offset: number) =>
    BEND[Math.min(Math.max(index + offset, 0), last)] ?? { x: 0, y: 0, radius: 1 };
  const [before, from, to, after] = [point(-1), point(0), point(1), point(2)];
  const curve = (key: keyof AntlerPoint) =>
    from[key] +
    0.5 *
      t *
      (to[key] -
        before[key] +
        t *
          (2 * before[key] -
            5 * from[key] +
            4 * to[key] -
            after[key] +
            t * (3 * (from[key] - to[key]) + after[key] - before[key])));
  return { x: curve("x"), y: curve("y"), radius: curve("radius") };
}

/** The steps of the thick strokes along an antler: many, so that no joint shows. */
const ANTLER_STEPS = 14;

/**
 * A stroke along the bend of the right antler from `from` to `to` (parts of the bend, 0 to 1). `size` is its thickness
 * as a part of the thickness there, `out` moves it to the outer edge, `up` to the camera.
 */
function alongBend(
  name: string,
  from: number,
  to: number,
  look: { size: number; out: number; up: number; color: string; outline: boolean },
): Part {
  const start = bendAt(from);
  const end = bendAt(to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const radius = (start.radius + end.radius) / 2;
  return {
    name,
    at: [
      (start.x + end.x) / 2 - (dy / length) * look.out * radius,
      (start.y + end.y) / 2 + (dx / length) * look.out * radius,
      look.up * radius,
    ],
    turn: [0, 0, Math.atan2(dy, dx) - Math.PI / 2],
    shape: { kind: "capsule", radius: radius * look.size, length },
    color: look.color,
    shine: 0,
    outline: look.outline,
  };
}

/** A tooth on the inner edge of an antler: `turn` is the direction of its tip. */
function tooth(name: string, at: Vec3, turn: number, radius: number, length: number): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "cone", radius, length },
    shapeAt: [0, length / 2, 0],
    color: TOOTH,
    shine: 0.6,
  };
}

/** A prong of the fork at the tip of an antler. */
function prong(name: string, turn: number, length: number): Part {
  return {
    name,
    turn: [0, 0, turn],
    shape: { kind: "cone", radius: 3.3, length },
    shapeAt: [0, length / 2, 0],
    color: ANTLER,
    shine: 0.2,
  };
}

/** The right antler. A positive turn around z opens it. The mirror picture is the left one. */
const ANTLER_RIGHT: Part = {
  name: "antler-right",
  at: [11, -15.5, 1],
  parts: [
    // The teeth on the inner edge: a small one at the base, the big one in the middle, two small ones to the fork.
    tooth("antler-low-right", [10, -12.5, 0], 1.95, 2.3, 8),
    tooth("antler-tooth-right", [12.8, -24.5, 0.5], 1.98, 4.2, 16),
    tooth("antler-small-right", [12, -32.5, 0], 2.2, 2.1, 8),
    tooth("antler-last-right", [8.8, -38.5, 0], 2.35, 1.7, 6.6),
    ...Array.from({ length: ANTLER_STEPS }, (_, index) =>
      alongBend(`antler-${String(index)}-right`, index / ANTLER_STEPS, (index + 1) / ANTLER_STEPS, {
        size: 1,
        out: 0,
        up: 0,
        color: index < 3 ? ANTLER_BASE : ANTLER,
        outline: true,
      }),
    ),
    // A light line along the outer edge and a dark groove along the inner one: the antler looks round and polished.
    ...[4, 5, 6, 7, 8, 9].map((index) =>
      alongBend(
        `antler-light-${String(index)}-right`,
        index / ANTLER_STEPS,
        (index + 1) / ANTLER_STEPS,
        { size: 0.2, out: 0.38, up: 0.86, color: ANTLER_LIGHT, outline: false },
      ),
    ),
    ...[3, 4, 5, 6, 7, 8, 9, 10].map((index) =>
      alongBend(
        `antler-groove-${String(index)}-right`,
        index / ANTLER_STEPS,
        (index + 1) / ANTLER_STEPS,
        { size: 0.16, out: -0.4, up: 0.86, color: ANTLER_DARK, outline: false },
      ),
    ),
    // The raw place under the fork: it shows when the fork is broken off.
    {
      name: "antler-break-right",
      at: [4.3, -44.6, 0.8],
      turn: [0, 0, -0.9],
      shape: { kind: "sphere", size: [2.9, 2.2, 2.8] },
      color: BROKEN,
      outline: false,
    },
    {
      name: "antler-tip-right",
      at: [5, -43.5, 0],
      parts: [
        {
          name: "antler-knot-right",
          at: [-0.6, -0.8, 0],
          shape: { kind: "sphere", size: [3.8, 3.8, 3.6] },
          color: ANTLER,
          shine: 0.3,
        },
        prong("antler-inner-right", 1.9, 13),
        prong("antler-outer-right", 3.15, 16.5),
      ],
    },
    // The sap that sticks to the antlers when he dips them into the flow.
    {
      name: "antler-sap-right",
      at: [6.5, -42, 2.5],
      shape: { kind: "sphere", size: [6.4, 8.6, 4.4] },
      color: SAP,
      shine: 1,
      parts: [
        {
          name: "antler-sap-light-right",
          at: [1.6, 3, 3.8],
          shape: { kind: "sphere", size: [1.3, 2.4, 0.6] },
          color: SAP_LIGHT,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** A leg of three parts with a spine and a claw. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number, size = 1): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.9 * size, length: 11 * size },
    shapeAt: [0, 6 * size, 0],
    color: LEG,
    shine: 0.6,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 12.5 * size, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 2.2 * size, length: 11 * size },
        shapeAt: [0, 6 * size, 0],
        color: LEG,
        shine: 0.6,
        parts: [
          {
            name: `spine-${name}-right`,
            at: [1.4, 7.5 * size, 0],
            turn: [0, 0, -1.1],
            shape: { kind: "cone", radius: 1, length: 4 },
            shapeAt: [0, 2, 0],
            color: LEG,
            outline: false,
          },
          {
            name: `foot-${name}-right`,
            at: [0, 12.5 * size, 0],
            turn: [0, 0, lower * 0.4],
            shape: { kind: "capsule", radius: 1.3, length: 6 * size },
            shapeAt: [0, 3 * size, 0],
            color: CLAW,
            shine: 0.4,
          },
        ],
      },
    ],
  };
}

/** A feeler with an elbow and a club at its end, as the real one. */
const FEELER: Part = {
  name: "feeler-right",
  at: [20, -10, 8],
  turn: [0, 0, -1.45],
  shape: { kind: "capsule", radius: 1.2, length: 12 },
  shapeAt: [0, 6.5, 0],
  color: CLAW,
  parts: [
    {
      name: "feeler-end-right",
      at: [0, 13, 0],
      turn: [0, 0, -0.95],
      shape: { kind: "capsule", radius: 1, length: 8 },
      shapeAt: [0, 4, 0],
      color: CLAW,
      parts: [0, 1, 2].map((index): Part => ({
        name: `club-${String(index)}-right`,
        at: [1.2, 6 + index * 2.4, 0],
        turn: [0, 0, -0.9],
        shape: { kind: "sphere", size: [1.3, 3, 1.2] },
        color: COVER_LIGHT,
        outline: index === 1,
      })),
    },
  ],
};

/** A piece of bark between his antlers, as `stagbranch.ts` shows it in the flight. */
const BARK_PART: Part = {
  name: "bark",
  at: [0, -46, 7],
  shape: { kind: "capsule", radius: 5.8, length: 24 },
  shapeTurn: [0, 0, Math.PI / 2],
  color: BARK,
  shine: 0,
  parts: [
    ...[-7, -1, 6].map((x, index): Part => ({
      name: `bark-crack-${String(index)}`,
      at: [x, (index % 2) * 2 - 1, 5],
      turn: [0, 0, Math.PI / 2 + (index - 1) * 0.2],
      shape: { kind: "capsule", radius: 0.7, length: 7 },
      color: BARK_DARK,
      outline: false,
    })),
    {
      name: "bark-light",
      at: [2, 3.2, 4.2],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 0.8, length: 15 },
      color: BARK_LIGHT,
      outline: false,
    },
  ],
};

/** His wide head: the eyes of the bosses, steep brows, a ridge, the mouth with its orange brush, the antlers. */
const HEAD_PART: Part = {
  name: "head",
  at: [0, -10, 3],
  parts: [
    {
      name: "skull",
      at: [0, -9, 0],
      shape: { kind: "sphere", size: [22, 12.5, 8.8] },
      color: HEAD,
      shine: 0.4,
    },
    // The ridge of the head over the base of the antlers.
    ...pair({
      name: "ridge-right",
      at: [16, -13, 4.2],
      turn: [0, 0, 0.9],
      shape: { kind: "capsule", radius: 1.6, length: 7 },
      color: SHIELD_EDGE,
      shine: 0.7,
      outline: false,
    }),
    ...pair(bossEye([7.4, -9.6, 7.8], HEAD, 0.66)),
    ...pair({
      name: "brow-right",
      at: [7.8, -2.6, 14.5],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.6, length: 8.6 },
      color: BROW,
      outline: false,
    }),
    {
      name: "tongue",
      at: [0, -19, 4],
      shape: { kind: "capsule", radius: 1.7, length: 9 },
      shapeAt: [0, -5, 0],
      color: TONGUE,
      shine: 0.8,
    },
    {
      name: "mouth",
      at: [0, -18.5, 2],
      shape: { kind: "sphere", size: [8, 3.4, 4] },
      color: MOUTH,
      parts: [
        {
          name: "mouth-inside",
          at: [0, -0.5, 1.6],
          shape: { kind: "sphere", size: [5.8, 2.3, 3] },
          color: THROAT,
          surface: "flat",
          outline: false,
        },
        {
          name: "mouth-tongue",
          at: [0, -1.4, 3.2],
          shape: { kind: "sphere", size: [2.6, 1.1, 1.6] },
          color: TONGUE,
          outline: false,
        },
      ],
    },
    ...pair(ANTLER_RIGHT),
    ...pair(FEELER),
    BARK_PART,
  ],
};

/** His neck shield: wide and glossy, with a light edge and the plate of its armor. */
const SHIELD_PART: Part = {
  name: "shield",
  at: [0, -3, 5],
  shape: { kind: "sphere", size: [23.5, 11, 8.8] },
  color: SHIELD,
  shine: 0.35,
  parts: [
    ...pair({
      name: "shield-edge-right",
      at: [13.5, 4.6, 4.6],
      turn: [0, 0, 1.2],
      shape: { kind: "capsule", radius: 0.9, length: 10 },
      color: SHIELD_EDGE,
      outline: false,
    }),
    {
      name: "shield-line",
      at: [0, 0, 8.2],
      shape: { kind: "capsule", radius: 0.6, length: 11 },
      color: SHIELD_EDGE,
      outline: false,
    },
    {
      // The plate on the neck shield: a heavy crest with three blunt spikes to the front.
      name: "plate-neck",
      at: [0, -0.5, 4.4],
      shape: { kind: "sphere", size: [18.5, 9, 6.6] },
      color: PLATE,
      shine: 1,
      parts: [-1, 0, 1].map((side): Part => ({
        name: `plate-spike-${String(side + 1)}`,
        at: [side * 9.5, -5 + Math.abs(side) * 1.5, 3],
        turn: [0, 0, Math.PI - side * -0.35],
        shape: { kind: "cone", radius: 2.8, length: 8.5 },
        shapeAt: [0, 3, 0],
        color: PLATE_EDGE,
        shine: 0.8,
      })),
    },
  ],
};

/**
 * A wing cover: chestnut and glossy, with fine lines along it. It is one half of an egg: the two covers meet at the seam.
 * Its joint is at its front: it opens to the side.
 */
const COVER_RIGHT: Part = {
  name: "cover-right",
  at: [-0.5, 4, 4.4],
  shape: { kind: "half", size: [21.5, 27.5, 10] },
  shapeAt: [0, 20, 0],
  color: COVER,
  shine: 0.22,
  parts: [
    // The dark edge at the seam.
    {
      name: "cover-seam-right",
      at: [1.2, 20, 9.6],
      shape: { kind: "capsule", radius: 0.8, length: 33 },
      color: COVER_EDGE,
      outline: false,
    },
    ...[
      { x: 6.4, y: 19.5, z: 9.2, turn: -0.04, length: 32 },
      { x: 12, y: 18.5, z: 8, turn: -0.08, length: 25 },
    ].map(({ x, y, z, turn, length }, index): Part => ({
      name: `cover-line-${String(index)}-right`,
      at: [x, y, z],
      turn: [0, 0, turn],
      shape: { kind: "capsule", radius: 0.5, length },
      color: COVER_EDGE,
      outline: false,
    })),
    {
      name: "cover-light-right",
      at: [16, 16, 6.2],
      turn: [0, 0, 0.1],
      shape: { kind: "capsule", radius: 0.9, length: 15 },
      color: COVER_LIGHT,
      outline: false,
    },
    {
      // The plate of armor on the cover, with two ridges.
      name: "plate-right",
      at: [0.4, 17, 2.4],
      shape: { kind: "half", size: [21, 22.5, 9.8] },
      color: PLATE,
      shine: 0.8,
      parts: [
        {
          name: "plate-ridge-right",
          at: [9.5, 0, 9],
          turn: [0, 0, 0.06],
          shape: { kind: "capsule", radius: 1.5, length: 24 },
          color: PLATE_EDGE,
          shine: 0.6,
        },
        {
          name: "plate-rivet-right",
          at: [16, -1, 6.4],
          turn: [0, 0, 0.14],
          shape: { kind: "capsule", radius: 1, length: 13 },
          color: PLATE_EDGE,
          outline: false,
        },
      ],
    },
  ],
};

/** A ring of his soft back. */
function softRing(index: number, y: number, width: number): Part {
  return {
    name: `soft-ring-${String(index)}`,
    at: [0, y, 1.4],
    shape: { kind: "sphere", size: [width, 1.3, 7.6] },
    color: SOFT_RING,
    outline: false,
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("rear", [13, 14, -3], -1.15, 0.75, 1.1)),
        ...pair(leg("mid", [15, 4, -3], -1.65, -0.35, 1.05)),
        ...pair(leg("front", [15, -6, -2], -2.05, -0.75)),
        {
          name: "soft-back",
          at: [0, 23, 1],
          shape: { kind: "sphere", size: [19, 25, 7.5] },
          color: SOFT,
          shine: 0.4,
          surface: "soft",
          parts: [
            softRing(1, -8, 17.6),
            softRing(2, 0, 18.4),
            softRing(3, 8, 17.2),
            softRing(4, 15, 13.4),
          ],
        },
        ...pair({
          name: "wing-right",
          at: [6, 4, 9],
          turn: [0, 0, 0.12],
          shape: { kind: "sphere", size: [10, 31, 0.6] },
          shapeAt: [4, 29, 0],
          color: WING,
          surface: "wing",
          // The veins: one strong one at the front edge, two fine ones.
          parts: [
            { x: 10.5, y: 27, turn: -0.06, length: 40, radius: 0.7 },
            { x: 5.5, y: 25, turn: 0.04, length: 36, radius: 0.4 },
            { x: 0.5, y: 27, turn: 0.1, length: 30, radius: 0.4 },
          ].map(({ x, y, turn, length, radius }, index): Part => ({
            name: `vein-${String(index)}-right`,
            at: [x, y, 0.5],
            turn: [0, 0, turn],
            shape: { kind: "capsule", radius, length },
            color: RIB,
            outline: false,
          })),
        }),
        ...pair(COVER_RIGHT),
        SHIELD_PART,
        HEAD_PART,
      ],
    },
  ],
};

/** The parts that only show in some motions: at other times they have no size. */
const ONLY_IN: Record<string, readonly string[]> = {
  bark: ["hook"],
  mouth: ["roar"],
  tongue: ["lick"],
  "antler-sap-right": ["dip", "fling"],
  "antler-sap-left": ["dip", "fling"],
};

/** The size of his thin wings at rest: they lie folded under the covers. */
const FOLDED = { wide: 0.4, long: 0.55 };

/** The parts that do not show in this motion, and the folded wings. */
function atRest(motion: string): Pose {
  return addPoses(
    Object.fromEntries(
      Object.entries(ONLY_IN).map(([name, motions]) => [
        name,
        { grow: motions.includes(motion) ? 1 : 0 },
      ]),
    ),
    bothSides("wing-right", { grow: [FOLDED.wide, FOLDED.long, 1] }),
  );
}

/** He breathes, his feelers feel the air. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  const breath = wave(time, 0.55);
  return addPoses(
    {
      body: { grow: [1 + 0.012 * breath, 1 - 0.008 * breath, 1] },
      head: { turn: [0, 0, wave(time, 0.45) * 0.035] },
    },
    bothSides("cover-right", { turn: [0, 0, -0.006 - 0.006 * breath] }),
    bothSides("feeler-right", swing(1.3, 0, 0.16), swing(1.3, 0.35, 0.16)),
    bothSides("feeler-end-right", swing(1.7, 0.2, 0.2), swing(1.7, 0.6, 0.2)),
  );
}

/**
 * The steps of his six legs: three feet stay on the wood while the other three step (the gait of a beetle). `stride` is
 * the size of a step, `perSecond` the steps of one foot. His body rolls from side to side with them.
 */
function steps(input: FigureInput, stride: number, perSecond: number): Pose {
  const { time } = input;
  const step = (phase: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * stride],
  });
  const [side] = input.lean;
  return addPoses(
    {
      body: {
        turn: [0, wave(time, perSecond) * stride * 0.1, wave(time, perSecond) * stride * 0.07],
        move: [0, Math.abs(wave(time, perSecond)) * stride * 2, 0],
      },
      head: { turn: [0, 0, side * 0.12] },
    },
    bothSides("leg-front-right", step(0), step(0.5)),
    bothSides("leg-mid-right", step(0.5), step(0)),
    bothSides("leg-rear-right", step(0.1), step(0.6)),
    bothSides("shin-front-right", step(0.25), step(0.75)),
    bothSides("shin-rear-right", step(0.35), step(0.85)),
  );
}

/** His antlers: 1 is wide open, 0 is at rest, -1 is shut (the tips cross). */
function antlers(open: number): Pose {
  return bothSides("antler-right", { turn: [0, 0, open > 0 ? 0.62 * open : 0.4 * open] });
}

/** He walks over Seven: proud (angry from phase 2 on), his antlers open and close slowly. */
function idle(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  const speed = Math.min(Math.abs(input.lean[0]) * 2.2, 1);
  return addPoses(
    alive(input),
    steps(input, 0.06 + 0.3 * speed, 1.1 + 1.4 * speed),
    face(input, restMood(input), 0.66),
    antlers(0.14 + 0.12 * wave(input.time, 0.6 + 0.7 * fury)),
  );
}

/** He licks the sap with his orange brush, content, his eyes half shut. He has not seen Seven. */
function lick(input: FigureInput): Pose {
  const { time } = input;
  const lap = Math.max(wave(time, 1.5), 0);
  return addPoses(
    alive(input),
    steps(input, 0.04, 0.5),
    face(input, mixMood(PROUD, DAZED, 0.75), 0.66),
    antlers(0.5),
    {
      head: { move: [0, -2.4 * lap, 0], turn: [0, 0, wave(time, 0.75) * 0.06] },
      tongue: { grow: [1, 0.35 + 1.1 * lap, 1] },
      body: { turn: [0, 0, wave(time, 0.75) * 0.03] },
    },
  );
}

/** He sees Seven: his eyes go wide, he stands still in the turn, then his face turns furious. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = STAG_BEETLE.entrance;
  const up = ease(Math.min(t / 0.2, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.5) / (noticeSeconds * 0.35), 0), 1));
  return addPoses(
    alive(input),
    steps(input, 0.3 * (1 - anger), 3),
    face(input, mixMood(SURPRISED, FURIOUS, anger), 0.66),
    antlers(0.5 - 0.7 * anger),
    { head: { grow: 1 + 0.07 * up * (1 - anger) } },
    bothSides("feeler-right", { turn: [0, 0, 0.5 * up * (1 - anger)] }),
  );
}

/** He walks to his line: heavy steps, furious. */
function rise(input: FigureInput): Pose {
  return addPoses(alive(input), steps(input, 0.32, 2.4), face(input, FURIOUS, 0.66), antlers(0.25));
}

/** He rears up on his back legs: his front part comes up to the camera, his front legs beat the air. */
function rearUp(input: FigureInput, up: number): Pose {
  const beat = wave(input.time, 5) * 0.2 * up;
  return addPoses(
    {
      body: { grow: 1 + 0.07 * up, move: [0, 4 * up, 0], turn: [-0.1 * up, 0, 0] },
      head: { grow: 1 + 0.08 * up, move: [0, -2 * up, 6 * up] },
      shield: { grow: 1 + 0.05 * up },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.75 * up + beat] }),
    bothSides("shin-front-right", { turn: [0, 0, -0.5 * up] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.2 * up] }),
  );
}

/**
 * He cries out: he rears up, his antlers go wide open and shake, his mouth opens. In his cry at the start of phase 2,
 * his armor closes over him: the plates grow from the seam.
 */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.28, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 17) * up;
  const armor = ease(Math.min(Math.max((input.motionTime - 0.25) / 0.45, 0), 1));
  const plate = { grow: armor };
  return addPoses(
    alive(input),
    rearUp(input, up),
    face(input, mixMood(restMood(input), FURIOUS, up), 0.66),
    antlers(0.2 + 0.8 * up + 0.06 * shake),
    {
      body: { move: [shake * 1.2, 0, 0] },
      mouth: { grow: [1 + 0.6 * up, 1 + 2 * up, 1] },
      "plate-neck": plate,
    },
    bothSides("plate-right", plate),
    bothSides("cover-right", { turn: [0, 0, -0.12 * up] }),
    bothSides("feeler-right", { turn: [0, 0, 0.5 * up] }),
  );
}

/** He opens his antlers for a snap: he crouches back, wider and wider, and trembles at the end. */
function open(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / STAG_BEETLE.phases[1].openSeconds, 1);
  const wide = ease(part * 1.25);
  const quiver = wave(input.time, 21) * part * part;
  return addPoses(
    alive(input),
    face(input, mixMood(ANGRY, FURIOUS, wide), 0.66),
    antlers(0.1 + 0.95 * wide + 0.05 * quiver),
    {
      body: {
        move: [quiver * 0.8, 6 * wide, 0],
        grow: [1 + 0.05 * wide, 1 - 0.07 * wide, 1],
      },
      head: { grow: 1 + 0.04 * wide },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.3 * wide] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.2 * wide] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.45 * wide] }),
    bothSides("feeler-right", { turn: [0, 0, 0.6 * wide] }),
  );
}

/** He shoots down: stretched long, his antlers wide, his legs behind him. */
function lunge(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    face(input, FURIOUS, 0.66),
    antlers(1.05),
    { body: { grow: [0.92, 1.14, 1] }, head: { move: [0, -3, 0] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.7] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.8] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.7] }),
  );
}

/** The antlers snap shut: they go a little too far and spring back. His body runs into his head. */
function snap(input: FigureInput): Pose {
  const t = input.motionTime;
  const shut = keys(
    [
      [0, 0.6],
      [0.05, -1.2],
      [0.16, -0.85],
      [0.3, -1],
    ],
    t,
  );
  const squash = 1 - ease(Math.min(t / 0.25, 1));
  return addPoses(alive(input), face(input, FURIOUS, 0.66), antlers(shut), {
    body: { grow: [1 + 0.1 * squash, 1 - 0.12 * squash, 1] },
  });
}

/**
 * His antlers stick in the wood: he pulls and wriggles, his legs scratch over the wood. His wing covers slip apart: his
 * soft back shows between them. His face: first surprised, then dazed and cross.
 */
function stuck(input: FigureInput): Pose {
  const t = input.motionTime;
  const pull = Math.max(wave(t, 1.6, -0.1), 0);
  const shake = wave(t, 8) * pull;
  const gap = ease(Math.min(t / 0.2, 1));
  return addPoses(
    alive(input),
    steps(input, 0.42, 4.2),
    face(input, mixMood(SURPRISED, DAZED, ease(Math.min(Math.max(t - 0.5, 0) / 0.6, 1))), 0.66),
    antlers(-0.95),
    {
      // The antlers stay in the wood: his body moves behind them.
      body: { move: [shake * 1.4, 3.2 * pull, 0], turn: [0, 0, shake * 0.05] },
      head: { move: [-shake * 1.4, -3.2 * pull, -3 * gap] },
      shield: { move: [0, -1.4 * pull, 0] },
    },
    bothSides("cover-right", {
      turn: [0, 0, -0.2 * gap - 0.07 * pull],
      move: [1.2 * gap, 3.5 * gap, 0],
    }),
    bothSides("feeler-right", { turn: [0, 0, 0.4 * wave(t, 2.6)] }),
  );
}

/** He bends down and hooks a piece of bark: his antlers close on it, it breaks off and lifts up. */
function hook(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / STAG_BEETLE.toss.hookSeconds, 1);
  const grip = ease(Math.min(part / 0.4, 1));
  const lift = ease(Math.min(Math.max((part - 0.35) / 0.4, 0), 1));
  const strain = wave(input.time, 19) * grip * (1 - lift);
  return addPoses(
    alive(input),
    face(input, mixMood(ANGRY, FURIOUS, grip), 0.66),
    antlers(0.7 - 1.05 * grip),
    {
      body: { move: [strain, -4 * grip + 7 * lift, 0] },
      head: { turn: [0, 0, 0.16 * strain + 0.12 * lift], move: [0, 3 * lift, 4 * lift] },
      bark: { grow: lift > 0 ? 0.5 + lift : 0, turn: [0, 0, 0.15 * strain] },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.3 * grip] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.3 * grip] }),
  );
}

/** He throws: his head whips up, his antlers spread. The bark flies. */
function toss(input: FigureInput): Pose {
  const fling = 1 - ease(Math.min(input.motionTime / 0.4, 1));
  return addPoses(alive(input), face(input, FURIOUS, 0.66), antlers(0.15 + 0.85 * fling), {
    body: { move: [0, -8 * fling, 0], grow: [1 - 0.05 * fling, 1 + 0.08 * fling, 1] },
    head: { turn: [0, 0, -0.1 * fling], move: [0, -3 * fling, 3 * fling] },
  });
}

/** He rears up for a stamp: he gets bigger (nearer to the camera), his front legs go up. */
function rear(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / STAG_BEETLE.stamp.rearSeconds, 1);
  const up = ease(part * 1.15);
  return addPoses(
    alive(input),
    rearUp(input, 1.5 * up),
    face(input, FURIOUS, 0.66),
    antlers(0.1 + 0.4 * up),
    { body: { move: [wave(input.time, 18) * up, 0, 0] } },
  );
}

/** He stamped: he is flat on the wood, then he springs back. */
function stamp(input: FigureInput): Pose {
  const flat = 1 - ease(Math.min(input.motionTime / 0.32, 1));
  return addPoses(
    alive(input),
    face(input, FURIOUS, 0.66),
    antlers(0.45 * flat),
    { body: { grow: [1 + 0.13 * flat, 1 - 0.1 * flat, 1], move: [0, -3 * flat, 0] } },
    bothSides("leg-front-right", { turn: [0, 0, -0.45 * flat] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.15 * flat] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.35 * flat] }),
  );
}

/** He dips his antlers into the sap at his side: he swings far round, thick sap hangs on them. */
function dip(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / STAG_BEETLE.sap.windSeconds, 1);
  const back = ease(Math.min(part / 0.7, 1));
  const sap = ease(Math.min(Math.max((part - 0.25) / 0.35, 0), 1));
  return addPoses(
    alive(input),
    steps(input, 0.2 * (1 - back), 3),
    face(input, ANGRY, 0.66),
    antlers(0.15 + 0.2 * back),
    {
      body: { turn: [0, 0, 0.75 * back], move: [0, 5 * back, 0] },
      head: { turn: [0, 0, 0.35 * back] },
    },
    bothSides("antler-sap-right", { grow: sap }),
  );
}

/** He flings the sap up: his whole body whips round to the other side. */
function fling(input: FigureInput): Pose {
  const { flingSeconds } = STAG_BEETLE.sap;
  const swing = keys(
    [
      [0, 1],
      [flingSeconds * 0.4, -0.75],
      [flingSeconds, 0],
    ],
    input.motionTime,
  );
  const sap = 1 - ease(Math.min(input.motionTime / (flingSeconds * 0.4), 1));
  return addPoses(
    alive(input),
    face(input, FURIOUS, 0.66),
    antlers(0.8),
    {
      body: { turn: [0, 0, 0.75 * swing], grow: [1, 1 + 0.06 * Math.abs(swing), 1] },
      head: { turn: [0, 0, 0.35 * swing] },
    },
    bothSides("antler-sap-right", { grow: sap }),
  );
}

/** His wing covers `spread` open (0 to 1), and his thin wings `out` (0 folded, 1 spread) that beat. */
function wings(input: FigureInput, spread: number, out: number, perSecond: number): Pose {
  const beat = (phase: number) => wave(input.time, perSecond, phase);
  return addPoses(
    bothSides("cover-right", {
      turn: [0, -0.25 * spread, (-1.25 + 0.05 * beat(0)) * spread],
      move: [1.5 * spread, -1 * spread, 1.5 * spread],
    }),
    bothSides("wing-right", {
      // At rest, they are folded to a small size (`atRest()`): this opens them to their full size.
      grow: [(FOLDED.wide + 0.75 * out) / FOLDED.wide, (FOLDED.long + 0.5 * out) / FOLDED.long, 1],
      turn: [0, (0.2 + 0.55 * beat(0)) * out, (-0.95 + 0.16 * beat(0.25)) * out],
    }),
  );
}

/** He opens his wing covers: they spring up, his soft back is bare, the thin wings unfold and start to beat. */
function unfold(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / STAG_BEETLE.flight.openSeconds, 1);
  const spread = ease(Math.min(part / 0.45, 1));
  const out = ease(Math.min(Math.max((part - 0.2) / 0.4, 0), 1));
  return addPoses(
    alive(input),
    face(input, FURIOUS, 0.66),
    antlers(0.2 + 0.3 * out),
    wings(input, spread, out, 10 + 8 * part),
    {
      body: { grow: [1 + 0.05 * out, 1 - 0.05 * spread + 0.08 * out, 1], move: [0, 3 * out, 0] },
    },
  );
}

/** He flies: covers wide open, wings a blur, his legs hang back, his antlers point ahead. */
function fly(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    face(input, FURIOUS, 0.66),
    antlers(0.5 + 0.08 * wave(input.time, 6)),
    wings(input, 1, 1, 19),
    { body: { grow: [1.04, 1.1, 1.04], move: [wave(input.time, 13) * 0.6, 0, 0] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.55 + wave(input.time, 2) * 0.1] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.75 + wave(input.time, 2, 0.3) * 0.1] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.55 + wave(input.time, 2, 0.6) * 0.1] }),
  );
}

/**
 * He landed, and his thin wings do not fit under the covers: the covers close, jump open again, he wriggles. Real
 * beetles do it too.
 */
function fold(input: FigureInput): Pose {
  const { foldSeconds } = STAG_BEETLE.flight;
  const t = input.motionTime;
  const end = ease(Math.min(Math.max((t - foldSeconds + 0.3) / 0.3, 0), 1));
  // Three tries: each time the covers spring open again.
  const pump = Math.max(wave(t, 1.6), 0) * (1 - end);
  const spread = (0.85 - 0.4 * pump) * (1 - end);
  const out = (0.42 - 0.2 * pump) * (1 - end);
  return addPoses(
    alive(input),
    steps(input, 0.12, 2.2),
    face(input, mixMood(DAZED, ANGRY, end), 0.66),
    antlers(0.05),
    wings(input, spread, out, 5),
    {
      body: { turn: [0, 0, wave(t, 3.2) * 0.05 * (1 - end)], move: [0, -2 * pump, 0] },
      head: { turn: [0, 0, wave(t, 1.6, 0.2) * 0.14 * (1 - end)] },
    },
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "lick":
      return { parts: lick(input), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "rise":
      return { parts: rise(input), flash: 0 };
    case "roar":
      return { parts: roar(input, STAG_BEETLE.roarSeconds), flash: 0 };
    case "open":
      return { parts: open(input), flash: 0 };
    case "lunge":
      return { parts: lunge(input), flash: 0 };
    case "snap":
      return { parts: snap(input), flash: 0 };
    case "stuck":
      return { parts: stuck(input), flash: 0 };
    case "hook":
      return { parts: hook(input), flash: 0 };
    case "toss":
      return { parts: toss(input), flash: 0 };
    case "rear":
      return { parts: rear(input), flash: 0 };
    case "stamp":
      return { parts: stamp(input), flash: 0 };
    case "dip":
      return { parts: dip(input), flash: 0 };
    case "fling":
      return { parts: fling(input), flash: 0 };
    case "unfold":
      return { parts: unfold(input), flash: 0 };
    case "fly":
      return { parts: fly(input), flash: 0 };
    case "fold":
      return { parts: fold(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** The plates of his armor, in the order in which they break off. */
const PLATES = ["plate-left", "plate-right", "plate-neck"];

/** The plates that he does not wear now have no size. Without `plates` in the input, he wears none. */
function bare(input: FigureInput): Pose {
  const left = input.plates ?? 0;
  const gone = PLATES.slice(0, PLATES.length - left);
  return Object.fromEntries(gone.map((name) => [name, { grow: 0 }]));
}

/** In phase 5 (`wear` 1), the fork of his left antler is broken off: the raw place shows. */
function broken(input: FigureInput): Pose {
  return (input.wear ?? 0) > 0 ? { "antler-tip-left": { grow: 0 } } : {};
}

/** His flinch after a hit (`hurt` from 1 to 0): his head jerks back into the neck shield, he squeezes his eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.6 * hurt, 0], turn: [0, 0, 0.05 * hurt] } },
    bothSides("lid-right", { move: [0, -6 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -2 * hurt, 0] }),
  );
}

/** The part of the flash of a hit that he shows. */
const DIM = 0.7;

/** The pose with its size. A hit flashes him white and makes him flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(
      atRest(input.motion),
      parts,
      bare(input),
      broken(input),
      flinch(input.hurt ?? 0),
      { figure: { grow: SIZE } },
    ),
    // His black parts show a flash much more than the light parts of the others: his flash is weaker.
    flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
  };
}

export const stagBeetle: Figure = {
  name: "stagbeetle",
  label: "Hirschkäfer",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "lick", label: "Saft lecken", seconds: null },
    { name: "notice", label: "Bemerken", seconds: STAG_BEETLE.entrance.noticeSeconds },
    { name: "rise", label: "Marschieren", seconds: null },
    { name: "roar", label: "Schrei", seconds: STAG_BEETLE.roarSeconds },
    { name: "open", label: "Geweih öffnen", seconds: STAG_BEETLE.phases[1].openSeconds },
    { name: "lunge", label: "Vorstoß", seconds: null },
    { name: "snap", label: "Zuschnappen", seconds: 0.4 },
    { name: "stuck", label: "Stecken", seconds: null },
    { name: "hook", label: "Rinde hebeln", seconds: STAG_BEETLE.toss.hookSeconds },
    { name: "toss", label: "Werfen", seconds: 0.5 },
    { name: "rear", label: "Aufbäumen", seconds: STAG_BEETLE.stamp.rearSeconds },
    { name: "stamp", label: "Stampfen", seconds: 0.5 },
    { name: "dip", label: "Ins Harz tauchen", seconds: STAG_BEETLE.sap.windSeconds },
    { name: "fling", label: "Harz schleudern", seconds: STAG_BEETLE.sap.flingSeconds },
    { name: "unfold", label: "Flügel öffnen", seconds: STAG_BEETLE.flight.openSeconds },
    { name: "fly", label: "Flug", seconds: null },
    { name: "fold", label: "Flügel falten", seconds: STAG_BEETLE.flight.foldSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
