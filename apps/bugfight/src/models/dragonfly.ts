import { DRAGONFLY } from "../content/dragonfly.ts";
import { bossDeath } from "./boss-death.ts";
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
import { armPose, DRAGONFLY_SIZE, forLarva, LARVA_BODY, SHOWN_ARM } from "./dragonfly-larva.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The Emperor Dragonfly ("Die Königslibelle", Anax imperator), the first mini boss of chapter 4, seen from above. The figure
// holds two bodies, and each motion shows one: the larva (`dragonfly-larva.ts`) and the dragonfly. The dragonfly has the
// colors of a real male: an apple-green breast, a sky-blue abdomen with a black line along it, huge eyes that meet on the
// top of its head, and four clear wings with a net of veins and a dark cell near each tip. It moves its wings in two pairs,
// one after the other. Its abdomen is a chain of eight segments: it bends, and it points up to the sun (the "obelisk").
// Its head is at -y. The view turns it (`seenFromAbove`). See `DRAGONFLY`.

const GREEN = "#7fc23a";
const GREEN_DARK = "#3f7a24";
const GREEN_LIGHT = "#d6ef86";
const BLUE = "#2aa5e8";
const BLUE_LIGHT = "#9be4ff";
const BLACK = "#16202e";
const EYE = "#1590a8";
const EYE_DARK = "#0c5f7c";
const EYE_LIGHT = "#8ff2e6";
const WING = "#d8f4f4";
const SHEEN = "#8fdcec";
const VEIN = "#27506a";
const CELL = "#c8761e";
const LEG = "#1c2530";
const BROW = "#0d1520";

/** The scale of the eyes of the bosses on its own huge eyes. */
const EYES = 0.82;

/** The segments of its abdomen: the length of each, and the radius at its front. */
const SEGMENTS = 8;
const SEGMENT = 7.4;
const widthOf = (index: number) => (index === 0 ? 5.8 : index === 1 ? 4.5 : 4.7 - index * 0.1);

/** A segment of its abdomen and all segments behind it: each one hangs at the end of the one before it. */
function segment(index: number): Part {
  const radius = widthOf(index);
  const last = index === SEGMENTS - 1;
  return {
    name: `abdomen-${String(index)}`,
    at: index === 0 ? [0, 10.5, -1] : [0, SEGMENT, 0],
    shape: { kind: "capsule", radius, length: SEGMENT * 0.74 },
    shapeAt: [0, SEGMENT / 2, 0],
    color: index === 0 ? GREEN : BLUE,
    surface: "soft",
    shine: 0.8,
    parts: [
      {
        name: `line-${String(index)}`,
        at: [0, SEGMENT / 2, radius * 0.86],
        shape: { kind: "sphere", size: [radius * 0.36, SEGMENT * 0.56, 1.1] },
        color: BLACK,
        outline: false,
      },
      {
        name: `seam-${String(index)}`,
        at: [0, SEGMENT * 0.96, radius * 0.7],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.85, length: radius * 1.35 },
        color: BLACK,
        outline: false,
      },
      ...pair({
        name: `gloss-${String(index)}-right`,
        at: [radius * 0.62, SEGMENT * 0.45, radius * 0.72],
        shape: { kind: "capsule", radius: 0.55, length: SEGMENT * 0.42 },
        color: index === 0 ? GREEN_LIGHT : BLUE_LIGHT,
        outline: false,
      }),
      ...(last
        ? pair({
            name: "clasper-right",
            at: [1.9, SEGMENT + 2.4, 0.5],
            turn: [0, 0, -0.26],
            shape: { kind: "sphere", size: [1.9, 5.4, 1.3] },
            shapeAt: [0, 3.6, 0],
            color: BLACK,
          })
        : [segment(index + 1)]),
    ],
  };
}

/**
 * The right wing of a pair: along +x, `long` and `wide`, clear, with a net of dark veins, a strong front edge with a small
 * notch in its middle, and an amber cell near its tip. Its joint is at the breast.
 */
function wing(name: string, at: [number, number, number], long: number, wide: number): Part {
  const along = (x: number, y: number, length: number, turn: number, radius: number): Part => ({
    name: `vein-${name}-${String(Math.round(x * 100))}-${String(Math.round(y * 100))}-right`,
    at: [x * long, y * wide, 0.6],
    turn: [0, 0, Math.PI / 2 + turn],
    shape: { kind: "capsule", radius, length: length * long },
    color: VEIN,
    outline: false,
  });
  return {
    name: `wing-${name}-right`,
    at,
    shape: { kind: "sphere", size: [long / 2, wide / 2, 0.6] },
    shapeAt: [long / 2, 0, 0],
    color: WING,
    surface: "wing",
    parts: [
      // A shine of blue near the breast, and one that runs to the tip when the wings unfold (`gleam`).
      {
        name: `sheen-${name}-right`,
        at: [long * 0.34, wide * 0.06, 0.2],
        shape: { kind: "sphere", size: [long * 0.3, wide * 0.36, 0.5] },
        color: SHEEN,
        surface: "wing",
      },
      {
        name: `gleam-${name}-right`,
        at: [long * 0.16, 0, 1.2],
        turn: [0, 0, 0.28],
        shape: { kind: "capsule", radius: 1.5, length: wide * 0.62 },
        color: "#ffffff",
        surface: "flat",
        outline: false,
      },
      along(0.5, -0.43, 0.82, 0, 0.95),
      along(0.46, -0.22, 0.8, 0.02, 0.5),
      along(0.5, 0, 0.84, 0.03, 0.42),
      along(0.42, 0.2, 0.66, 0.05, 0.38),
      ...[0.2, 0.34, 0.48, 0.62, 0.76].map((x, index): Part => ({
        name: `cross-${name}-${String(index)}-right`,
        at: [x * long, 0.02 * wide, 0.5],
        turn: [0, 0, 0.16 - index * 0.06],
        shape: { kind: "capsule", radius: 0.32, length: wide * (0.74 - Math.abs(x - 0.5) * 0.7) },
        color: VEIN,
        outline: false,
      })),
      {
        name: `cell-${name}-right`,
        at: [long * 0.85, -wide * 0.31, 0.9],
        turn: [0, 0, Math.PI / 2 - 0.13],
        shape: { kind: "capsule", radius: 1.35, length: long * 0.075 },
        color: CELL,
        outline: false,
      },
    ],
  };
}

const WINGS: Part[] = [
  ...pair(wing("hind", [5.2, 4.8, 5], 58, 18.5)),
  ...pair(wing("fore", [5.6, -4.6, 6.5], 63, 14.5)),
];

/** A thin leg with spines: in the flight, all six make a basket under its breast. */
function leg(name: string, at: [number, number, number], upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.9, length: 11 },
    shapeAt: [0, 6, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 12.5, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.35, length: 12 },
        shapeAt: [0, 6, 0],
        color: LEG,
        parts: [3, 7, 11].map((y, index): Part => ({
          name: `spine-${name}-${String(index)}-right`,
          at: [0.9, y, 0],
          turn: [0, 0, -1.05],
          shape: { kind: "cone", radius: 0.6, length: 4.6 },
          shapeAt: [0, 2, 0],
          color: LEG,
          outline: false,
        })),
      },
    ],
  };
}

/** Its breast: apple-green and high, with a dark line and light bands, and the muscles of its wings. */
const BREAST: Part = {
  name: "breast",
  at: [0, 0, 2],
  shape: { kind: "sphere", size: [12, 14.5, 11] },
  color: GREEN,
  surface: "soft",
  shine: 0.7,
  parts: [
    {
      name: "breast-line",
      at: [0, 0, 10.6],
      shape: { kind: "sphere", size: [1.1, 10, 0.9] },
      color: GREEN_DARK,
      outline: false,
    },
    ...pair({
      name: "band-right",
      at: [5.6, -1.5, 8.6],
      turn: [0, 0, -0.25],
      shape: { kind: "capsule", radius: 1.5, length: 10 },
      color: GREEN_LIGHT,
      outline: false,
    }),
    ...pair({
      name: "muscle-right",
      at: [6.6, 6.4, 6],
      shape: { kind: "sphere", size: [3.6, 3.6, 3] },
      color: BLUE,
      shine: 0.9,
    }),
  ],
};

/** Its huge eye: the two meet on the top of its head. Light dots are its facets. */
const DOME: Part = {
  name: "dome-right",
  at: [7.8, -3, 1.5],
  turn: [0, 0, 0.42],
  shape: { kind: "sphere", size: [9.6, 12, 9.6] },
  color: EYE,
  surface: "soft",
  shine: 1,
  parts: [
    ...[
      [2.4, 8.4],
      [5.6, 5.6],
      [7.2, 1.6],
      [7.2, -2.8],
      [5, -6.8],
    ].map(([x = 0, y = 0], index): Part => ({
      name: `facet-${String(index)}-right`,
      at: [x, y, 6.2 - index * 0.1],
      shape: { kind: "sphere", size: [1.1, 1.1, 0.8] },
      color: EYE_LIGHT,
      outline: false,
    })),
    {
      name: "dome-shade-right",
      at: [5.4, -1.4, 3.2],
      shape: { kind: "sphere", size: [5, 9, 5.8] },
      color: EYE_DARK,
      outline: false,
    },
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -16.5, 3.5],
  parts: [
    {
      name: "snout",
      at: [0, -11.4, -0.5],
      shape: { kind: "sphere", size: [8.4, 6.4, 6.6] },
      color: GREEN_LIGHT,
      surface: "soft",
      parts: [
        {
          name: "snout-mark",
          at: [0, 1.8, 5.4],
          shape: { kind: "sphere", size: [3.6, 1.9, 1.2] },
          color: BLACK,
          outline: false,
        },
      ],
    },
    ...pair({
      name: "jaw-right",
      at: [4.4, -15.4, -0.5],
      turn: [0, 0, 0.2],
      shape: { kind: "cone", radius: 2.8, length: 9 },
      shapeTurn: [0, 0, Math.PI],
      shapeAt: [0, -3, 0],
      color: BLACK,
      shine: 0.9,
    }),
    {
      // The inside of its mouth: it opens in a cry.
      name: "throat",
      at: [0, -14.6, 2.6],
      shape: { kind: "sphere", size: [4.8, 4, 1] },
      color: "#5b0d1c",
      surface: "flat",
      outline: false,
    },
    ...pair(DOME),
    ...pair(bossEye([7, -4.4, 8.4], EYE_DARK, EYES)),
    ...pair({
      name: "brow-right",
      at: [7.4, 2.8, 12.4],
      turn: [0, 0, Math.PI / 2 + 0.08],
      shape: { kind: "capsule", radius: 1.5, length: 10.5 },
      color: BROW,
      outline: false,
    }),
  ],
};

const FLY_BODY: Part = {
  name: "fly",
  parts: [
    ...pair(leg("front", [7, -8, -4], -2.6, -0.5)),
    ...pair(leg("mid", [8.5, -3, -4], -2.1, -0.85)),
    ...pair(leg("rear", [8, 3, -4], -1.1, 0.85)),
    segment(0),
    ...WINGS,
    BREAST,
    HEAD,
  ],
};

const root: Part = { name: "figure", parts: [LARVA_BODY, FLY_BODY] };

// The larva.

/** The larva alone, with its arm as long as the sim says. `open`: how wide the hooks of the arm are open. */
function asLarva(input: FigureInput, open: number, ...poses: Pose[]): Pose {
  return addPoses(
    { fly: { grow: 0 } },
    forLarva(addPoses({ crack: { grow: 0 } }, armPose(input.arm ?? 0, open), ...poses)),
  );
}

/**
 * A pose of the larva with the line of light on its back. It replaces the size 0 of `asLarva`: sizes of two poses
 * multiply, thus a second size could not show the line.
 */
function withCrack(pose: Pose, wide: number, long: number): Pose {
  return { ...pose, ...forLarva({ crack: { grow: [wide, long, 1] } }) };
}

/** Its face. */
function look(input: FigureInput, mood: Mood): Pose {
  return face(input, mood, EYES);
}

/** The legs of the larva row: `strength` 1 is the calm swimming. */
function row(input: FigureInput, strength: number, perSecond = 0.9): Pose {
  const swing = (phase: number): PartPose => ({
    turn: [0, 0, 0.16 * strength * wave(input.time, perSecond, phase)],
  });
  return addPoses(
    bothSides("leg-front-right", swing(0), swing(0.5)),
    bothSides("leg-mid-right", swing(0.35), swing(0.85)),
    bothSides("leg-rear-right", swing(0.7), swing(0.2)),
  );
}

/** Its belly waves a little from side to side: `side` in radians. */
function waggle(side: number): Pose {
  return { belly: { turn: [0, 0, side] }, tail: { turn: [0, 0, side * 1.6] } };
}

/** It swims on the water. */
function swim(input: FigureInput): Pose {
  const { time } = input;
  const breath = 0.025 * wave(time, 0.8);
  return asLarva(
    input,
    0,
    row(input, 1),
    waggle(0.06 * wave(time, 0.7)),
    look(input, restMood(input)),
    {
      belly: { grow: [1 + breath, 1 - breath, 1] },
      head: { turn: [0, 0, 0.05 * wave(time, 0.45)] },
      mask: { grow: 1 + 0.04 * wave(time, 1.6) },
    },
  );
}

/** Its cry: it rears up, its legs spread, its mask opens. `up` from 0 to 1. */
function screech(input: FigureInput, up: number): Pose {
  const shake = wave(input.time, 17) * up;
  return addPoses(
    asLarva(
      input,
      0,
      row(input, 1 + 2 * up, 3),
      waggle(0.12 * shake),
      look(input, mixMood(restMood(input), FURIOUS, up)),
      {
        body: { move: [shake * 1.2, 3 * up, 0], grow: 1 + 0.08 * up },
        head: { grow: 1 + 0.1 * up, move: [0, -2 * up, 3 * up], turn: [0, 0, 0.04 * shake] },
        mask: { grow: [1 + 0.25 * up, 1 + 0.45 * up, 1.2], move: [0, -4 * up, 0] },
      },
      bothSides("leg-front-right", { turn: [0, 0, 0.5 * up] }),
      bothSides("leg-rear-right", { turn: [0, 0, 0.25 * up] }),
      bothSides("fold-right", { turn: [0, 0, 0.9 * up], move: [2.4 * up, 0, 0] }),
    ),
  );
}

/** The strength of a cry of this length: quickly up, and down at its end. */
function cryPart(input: FigureInput, seconds: number): number {
  return keys(
    [
      [0, 0],
      [0.22, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
}

/** It aims with its mask: it crouches back like a spring, and its whole body points at Seven. */
function aim(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / DRAGONFLY.mask.nextAimSeconds, 1));
  const tremble = wave(input.time, 24) * part;
  return asLarva(
    input,
    0,
    row(input, 0.3),
    waggle(0.05 * tremble),
    look(input, mixMood(ANGRY, FURIOUS, part)),
    {
      body: { move: [0.8 * tremble, 6 * part, 0], grow: [1 + 0.07 * part, 1 - 0.1 * part, 1] },
      head: { move: [0, 4 * part, 2 * part] },
      mask: { move: [0, -1.5 * part, 0], grow: 1 + 0.18 * part },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.45 * part] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 * part] }),
  );
}

/** The arm is on its way out or back: its body jerks against it, the hooks are open on the way out. */
function shoot(input: FigureInput, snapped: boolean): Pose {
  const kick = Math.max(1 - input.motionTime / 0.16, 0);
  return asLarva(
    input,
    snapped ? 0.1 : 1,
    look(input, FURIOUS),
    {
      body: { move: [0, -7 * kick, 0], grow: [1 - 0.08 * kick, 1 + 0.14 * kick, 1] },
      head: { move: [0, -3 * kick, 0], grow: 1.06 },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.9 * kick] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.5 * kick] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.4 * kick] }),
  );
}

/** The arm is stuck in the water: it pulls and pulls, its eyes wide. Its weak moment. */
function stuck(input: FigureInput): Pose {
  const t = input.motionTime;
  const pull = Math.max(wave(t, 1.5), 0);
  const shake = wave(input.time, 15) * pull;
  return asLarva(
    input,
    0.15 + 0.2 * Math.max(wave(t, 3), 0),
    row(input, 2.4, 2.6),
    waggle(0.1 * shake + 0.12 * wave(t, 1.5)),
    look(input, mixMood(SURPRISED, DAZED, 0.35)),
    {
      body: { move: [shake, 5 * pull, 0], grow: [1 + 0.05 * pull, 1 - 0.05 * pull, 1] },
      head: { turn: [0, 0, 0.12 * wave(t, 2.2)], grow: 1.05 },
    },
  );
}

/** It sucks in water: its belly swells, its tail opens. */
function suck(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / DRAGONFLY.jet.suckSeconds, 1));
  const tremble = wave(input.time, 20) * part;
  return asLarva(
    input,
    0,
    row(input, 0.4),
    look(input, mixMood(ANGRY, FURIOUS, part)),
    {
      belly: { grow: [1 + 0.26 * part, 1 + 0.06 * part, 1.1], move: [0.6 * tremble, 0, 0] },
      tail: { grow: 1 + 0.35 * part },
      vent: { grow: 1 + 0.5 * part },
    },
    bothSides("leg-rear-right", { turn: [0, 0, -0.25 * part] }),
  );
}

/** The jet: its belly squeezes, it shoots forward, its legs lie along its body. */
function jet(input: FigureInput): Pose {
  const t = input.motionTime;
  const push = Math.max(1 - t / 0.38, 0);
  return asLarva(
    input,
    0,
    waggle(0.08 * wave(t, 6) * push),
    look(input, FURIOUS),
    {
      body: { grow: [1 - 0.1 * push, 1 + 0.16 * push, 1] },
      belly: { grow: [1 - 0.22 * push, 1 + 0.08 * push, 1] },
      tail: { grow: 1 + 0.5 * push },
      vent: { grow: 1 + 0.9 * push },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.75 * push] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.95 * push] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.5 * push] }),
  );
}

/** Deep in the water, it swims fast: its legs along its body, its belly waves. */
function dive(input: FigureInput): Pose {
  const { time } = input;
  return asLarva(
    input,
    0,
    waggle(0.16 * wave(time, 2.2)),
    look(input, ANGRY),
    { body: { grow: [0.95, 1.06, 1] } },
    bothSides("leg-front-right", { turn: [0, 0, -0.6 + 0.15 * wave(time, 2.2)] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.75] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.35 + 0.15 * wave(time, 2.2, 0.5)] }),
  );
}

/** It bursts out of the water: all legs spread, its mask open. Then it falls back on the water. */
function burst(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = Math.exp(-t * 3.6);
  const splash = wave(t, 3.4) * up;
  return asLarva(
    input,
    0,
    row(input, 1, 2),
    waggle(0.1 * splash),
    look(input, mixMood(restMood(input), FURIOUS, up)),
    {
      body: { grow: [1 + 0.32 * up, 1 + 0.28 * up, 1], turn: [0, 0, 0.1 * splash] },
      mask: { grow: 1 + 0.5 * up },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.7 * up] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.3 * up] }),
    bothSides("fold-right", { turn: [0, 0, 0.8 * up] }),
  );
}

/** The cry of rage at the end of the first phase: it screeches, and light shows through a line on its back. */
function swell(input: FigureInput): Pose {
  const up = cryPart(input, DRAGONFLY.rageSeconds);
  const part = Math.min(input.motionTime / DRAGONFLY.rageSeconds, 1);
  return withCrack(screech(input, up), 0.3 * part, 0.6 * part);
}

/** It climbs on the lily pad, leg by leg, tired and heavy. */
function climb(input: FigureInput): Pose {
  const { motionTime: t } = input;
  const part = ease(t / DRAGONFLY.hatch.climbSeconds);
  return withCrack(
    asLarva(input, 0, row(input, 2.6, 2.4), waggle(0.1 * wave(t, 2.4)), look(input, DAZED), {
      body: { turn: [0, 0, 0.07 * wave(t, 2.4)] },
    }),
    0.3 + 0.2 * part,
    0.6 + 0.2 * part,
  );
}

/** Its skin cracks: it holds still and trembles, its back swells, and the line of light grows. */
function crack(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / DRAGONFLY.hatch.crackSeconds, 1);
  const throb = Math.max(wave(input.motionTime, 2.4), 0) * part;
  const shake = wave(input.time, 21) * part * part;
  return withCrack(
    asLarva(input, 0, look(input, mixMood(DAZED, SURPRISED, part)), {
      body: { move: [1.5 * shake, 0, 0], turn: [0, 0, 0.03 * shake] },
      back: { grow: [1 + 0.16 * part + 0.07 * throb, 1 + 0.1 * part, 1.2] },
      belly: { grow: [1 - 0.12 * part, 1, 1] },
    }),
    0.5 + 1.1 * part + 0.3 * throb,
    0.8 + 0.5 * part,
  );
}

// The dragonfly.

/** The wings of the dragonfly: how fast they beat, how far they are swept back, their size, and how wet they are. */
type WingPose = {
  /** The beats in a second, and the height of a beat in radians. */
  beats: number;
  high: number;
  /** Both pairs turn back (more than 0) or to the front, in radians. */
  fore: number;
  hind: number;
  /** 1 is the full wing. In the hatching, they are small and narrow. */
  long?: number;
  wide?: number;
};

/** The two pairs beat one after the other: the hind wings are a half beat later. */
function wings(input: FigureInput, pose: WingPose): Pose {
  const { beats, high, fore, hind, long = 1, wide = 1 } = pose;
  const flap = (phase: number) => high * (0.5 + 0.5 * wave(input.time, beats, phase));
  const swing = (phase: number) => 0.12 * high * wave(input.time, beats, phase + 0.25);
  const grow: [number, number, number] = [long, wide, 1];
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, -flap(0), fore + swing(0)], grow }),
    bothSides("wing-hind-right", { turn: [0, -flap(0.5), hind + swing(0.5)], grow }),
  );
}

/** The wings in the air: they beat so fast that they shimmer. */
const FLYING: WingPose = { beats: 14, high: 0.95, fore: -0.14, hind: 0.2 };

/**
 * The shine that runs over its wings, from the breast to the tips: `part` from 0 to 1 is on its way, else it is not
 * there.
 */
function gleam(part: number): Pose {
  const size = part <= 0 || part >= 1 ? 0 : Math.sin(part * Math.PI);
  const one = (name: string, long: number) =>
    bothSides(`gleam-${name}-right`, { move: [part * long * 0.72, 0, 0], grow: [size, size, 1] });
  return addPoses(one("fore", 63), one("hind", 58));
}

/** Its abdomen bends: `side` to the side, `up` to the camera (radians in all, over all segments). */
function bend(side: number, up = 0, phase = 0, time = 0): Pose {
  const pose: Pose = {};
  for (let index = 0; index < SEGMENTS; index++) {
    const ripple = phase * Math.sin(time - index * 0.55) * 0.05 * index;
    pose[`abdomen-${String(index)}`] = { turn: [up / SEGMENTS, 0, side / SEGMENTS + ripple] };
  }
  return pose;
}

/** Its mouth: `open` from 0 to 1. */
function jaws(open: number): Pose {
  return addPoses(bothSides("jaw-right", { turn: [0, 0, 0.75 * open], move: [1.6 * open, 0, 0] }), {
    throat: { grow: open },
  });
}

/** The dragonfly alone. */
function asFly(...poses: Pose[]): Pose {
  return addPoses({ "larva-body": { grow: 0 } }, gleam(0), jaws(0), ...poses);
}

/** It stands in the air: the breast still, the abdomen swings behind it. */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const [side] = input.lean;
  return asFly(
    wings(input, FLYING),
    bend(-0.5 * side + 0.08 * wave(time, 0.6), 0, 1, time * 4),
    look(input, restMood(input)),
    {
      fly: { turn: [0, 0.16 * side, 0.08 * side], move: [0, 1.2 * wave(time, 1.3), 0] },
      head: { turn: [0, 0, 0.1 * wave(time, 0.55)] },
    },
    jaws(0.12 + 0.1 * wave(time, 0.9)),
  );
}

/** It tracks Seven: it stands still like a hawk, its head turned to the mark, its abdomen straight. */
function track(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const part = ease(Math.min(motionTime / 0.4, 1));
  return asFly(
    wings(input, { ...FLYING, beats: 17, high: 0.8 }),
    bend(0.04 * wave(time, 3), 0.1 * part, 0.3, time * 6),
    look(input, mixMood(restMood(input), FURIOUS, 0.6 * part)),
    {
      head: { grow: 1 + 0.08 * part, move: [0, -1.5 * part, 0] },
      fly: { grow: [1 - 0.03 * part, 1 + 0.03 * part, 1] },
    },
    jaws(0.3 * part),
  );
}

/** The mark is closed: it pulls back like the string of a bow, its wings swing to the front. */
function pull(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / DRAGONFLY.hunt.lockSeconds, 1));
  const tremble = wave(input.time, 26) * part;
  return asFly(
    wings(input, { beats: 22, high: 0.35, fore: -0.14 - 0.5 * part, hind: 0.2 - 0.55 * part }),
    bend(0.06 * tremble, 0.5 * part),
    look(input, FURIOUS),
    {
      fly: { move: [0.8 * tremble, 3 * part, 0], grow: [1 + 0.1 * part, 1 - 0.1 * part, 1] },
      head: { move: [0, 3 * part, 0], grow: 1.08 },
    },
    jaws(0.6 * part),
  );
}

/** It shoots off: long and narrow, its wings swept back as on a jet, its jaws open. */
function strike(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / 0.06, 1));
  return asFly(
    wings(input, { beats: 24, high: 0.25, fore: 0.14 + 0.5 * part, hind: 0.3 + 0.55 * part }),
    bend(0.05 * wave(input.time, 12)),
    look(input, FURIOUS),
    {
      fly: { grow: [1 - 0.13 * part, 1 + 0.2 * part, 1] },
      head: { move: [0, -2 * part, 0], grow: 1.05 },
    },
    jaws(part),
    bothSides("leg-front-right", { turn: [0, 0, -0.35 * part] }),
  );
}

/** It stops dead in the air: all four wings brake, its abdomen swings on to the front. */
function stop(input: FigureInput): Pose {
  const brake = Math.exp(-input.motionTime * 7);
  return asFly(
    wings(input, { beats: 20, high: 1.1, fore: -0.14 - 0.45 * brake, hind: 0.2 - 0.4 * brake }),
    bend(0.7 * brake * wave(input.motionTime, 2, 0.25), 0.7 * brake),
    look(input, FURIOUS),
    { fly: { grow: [1 + 0.14 * brake, 1 - 0.14 * brake, 1] } },
    jaws(0.5),
  );
}

/** It darts to a place: a little of the strike. */
function dart(input: FigureInput): Pose {
  return asFly(
    wings(input, { beats: 18, high: 0.7, fore: 0.1, hind: 0.36 }),
    bend(0.16 * wave(input.time, 3), 0, 0.6, input.time * 8),
    look(input, restMood(input)),
    { fly: { grow: [0.95, 1.06, 1] } },
  );
}

/** It glares at Seven from near: its head big, its wings wide, its jaws snap. */
function glare(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / 0.15, 1));
  return asFly(
    wings(input, { ...FLYING, beats: 18, fore: -0.3, hind: 0.28 }),
    bend(0.1 * wave(input.time, 2), 0.3 * part, 0.5, input.time * 6),
    look(input, mixMood(ANGRY, FURIOUS, part)),
    { head: { grow: 1 + 0.16 * part, move: [0, -2.5 * part, 2] } },
    jaws(part * (0.5 + 0.5 * wave(input.motionTime, 7))),
  );
}

/** It flies backwards and spits: its abdomen curls up, its head kicks with each fan. */
function back(input: FigureInput): Pose {
  const { everySeconds } = DRAGONFLY.retreat;
  const kick = Math.max(1 - (input.motionTime % everySeconds) / (everySeconds * 0.6), 0);
  return asFly(
    wings(input, { beats: 18, high: 0.9, fore: -0.42, hind: -0.02 }),
    bend(0.3 * wave(input.motionTime, 0.7), 0.8, 0.8, input.time * 5),
    look(input, FURIOUS),
    { head: { move: [0, 2 - 4.5 * kick, 0], grow: 1 + 0.1 * kick } },
    jaws(0.35 + 0.65 * kick),
  );
}

/** It beats its wings for the wind: slow, huge beats with its whole body. */
function beat(input: FigureInput): Pose {
  const up = ease(Math.min(input.motionTime / 0.3, 1));
  const stroke = wave(input.motionTime, 2);
  return asFly(
    wings(input, { beats: 7, high: 1.25, fore: -0.2 + 0.24 * stroke, hind: 0.2 + 0.24 * stroke }),
    bend(0.12 * stroke, 0.5 * up, 0.8, input.time * 6),
    look(input, FURIOUS),
    {
      fly: { move: [0, 4 * stroke * up, 0], grow: 1 + 0.09 * up + 0.04 * stroke },
    },
    jaws(0.4 * up),
    bothSides("leg-front-right", { turn: [0, 0, 0.6 * up] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.5 * up] }),
  );
}

/** It comes down on the lily pad: its legs reach out, its wings brake. */
function settle(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / DRAGONFLY.hunt.settleSeconds, 1));
  return asFly(
    wings(input, { beats: 15, high: 1 - 0.6 * part, fore: -0.14 - 0.1 * part, hind: 0.2 }),
    bend(0, 0.4 * part, 0.6 * (1 - part), input.time * 6),
    look(input, mixMood(restMood(input), DAZED, part)),
    { fly: { grow: 1.06 - 0.06 * part } },
    bothSides("leg-front-right", { turn: [0, 0, 0.9 * part] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.75 * part] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.1 * part] }),
  );
}

/**
 * The "obelisk": it sits on the lily pad, its abdomen straight up to the sun, its wings hang down to the front. It is hot
 * and out of breath: its weak moment.
 */
function bask(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = ease(Math.min(t / 0.35, 1));
  const pant = wave(t, 2.1);
  return asFly(
    wings(input, { beats: 0.9, high: 0.1, fore: -0.14 - 0.34 * up, hind: 0.2 - 0.3 * up }),
    { "abdomen-0": { turn: [1.28 * up, 0, 0.06 * wave(t, 1)], grow: [1 + 0.3 * up, 1, 1] } },
    look(input, mixMood(restMood(input), DAZED, up)),
    {
      fly: { grow: [1 + 0.025 * pant, 1 - 0.02 * pant, 1] },
      head: { turn: [0, 0, 0.13 * wave(t, 0.8)], move: [0, 0.8 * pant, 0] },
    },
    jaws(0.5 + 0.3 * pant),
    bothSides("leg-front-right", { turn: [0, 0, 0.9] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.75] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.1] }),
  );
}

/** Its cry of rage in the air: its wings rattle, its abdomen whips. */
function rage(input: FigureInput): Pose {
  const up = cryPart(input, DRAGONFLY.rageSeconds);
  const shake = wave(input.time, 18) * up;
  return asFly(
    wings(input, {
      beats: 23,
      high: 0.95 + 0.3 * up,
      fore: -0.14 - 0.25 * up,
      hind: 0.2 + 0.1 * up,
    }),
    bend(0.9 * up * wave(input.motionTime, 2.2), 0.5 * up, up, input.time * 12),
    look(input, mixMood(restMood(input), FURIOUS, up)),
    {
      fly: { move: [1.4 * shake, 3 * up, 0], grow: 1 + 0.1 * up },
      head: { grow: 1 + 0.15 * up, move: [0, -2 * up, 3 * up], turn: [0, 0, 0.05 * shake] },
    },
    jaws(up),
  );
}

/** It comes out of the skin: soft and pale, its wings small and wet, its abdomen short. */
function hatch(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / DRAGONFLY.hatch.outSeconds, 1);
  const out = ease(part);
  const heave = Math.max(wave(input.motionTime, 1.8), 0) * (1 - part);
  return asFly(
    wings(input, {
      beats: 2.2,
      high: 0.12,
      fore: 1.1,
      hind: 1.25,
      long: 0.16 + 0.1 * out,
      wide: 0.4,
    }),
    bend(0.35 * wave(input.motionTime, 1.1) * (1 - 0.5 * part)),
    look(input, mixMood(DAZED, SURPRISED, 0.5 * out)),
    {
      fly: { grow: [0.62 + 0.38 * out + 0.06 * heave, 0.55 + 0.45 * out - 0.05 * heave, 1] },
      "abdomen-0": { grow: [1.15, 0.45 + 0.25 * out, 1] },
      head: { turn: [0, 0, 0.16 * wave(input.motionTime, 1.4)] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.9 * out] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.75 * out] }),
  );
}

/** Its wings unfold: they grow to their full size, then a shine runs over them, and they beat for the first time. */
function unfold(input: FigureInput): Pose {
  const t = input.motionTime;
  const part = Math.min(t / DRAGONFLY.hatch.unfoldSeconds, 1);
  const open = ease(part / 0.62);
  const ready = ease((part - 0.82) / 0.18);
  const spring = 0.08 * Math.sin(Math.min(part / 0.62, 1) * Math.PI);
  return asFly(
    wings(input, {
      beats: 14,
      high: 0.06 + 0.9 * ready,
      fore: 1.1 - 1.24 * open,
      hind: 1.25 - 1.05 * open,
      long: 0.26 + 0.74 * open + spring,
      wide: 0.4 + 0.6 * open + spring,
    }),
    gleam((part - 0.5) / 0.42),
    bend(0.1 * wave(t, 1) * (1 - ready), 0.25 * open),
    look(input, mixMood(DAZED, PROUD, open)),
    {
      "abdomen-0": { grow: [1.15 - 0.15 * open, 0.7 + 0.3 * open, 1] },
      fly: { grow: 1 + 0.1 * Math.sin(ready * Math.PI) },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.9 * (1 - ready)] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.75 * (1 - ready)] }),
  );
}

/** The length of its death: it shakes, its wings come off, and it sinks in the water. */
export const DRAGONFLY_DEATH_SECONDS = 2.6;
/** Its wings come off at this part of its death, and it falls on the water at this part. */
const WINGS_OFF = 0.3;
const SPLASH = 0.7;

/**
 * Its death: it shakes in the air and turns. Its four wings come off, one after the other, and turn down to the water as
 * the seeds of a maple. Its body falls in a spiral and sinks.
 */
function death(input: FigureInput): FigurePose {
  const part = Math.min(input.motionTime / DRAGONFLY_DEATH_SECONDS, 1);
  if (part < WINGS_OFF) {
    const alive = asFly(wings(input, { ...FLYING, beats: 25 }), look(input, SURPRISED), jaws(0.8));
    const { parts, flash } = bossDeath({ ...input, motionTime: part * 2.6 }, alive);
    return { parts, flash: flash * 0.7 };
  }
  const t = (part - WINGS_OFF) / (1 - WINGS_OFF);
  const fall = Math.min((part - WINGS_OFF) / (SPLASH - WINGS_OFF), 1);
  const sunk = ease((part - SPLASH) / (1 - SPLASH));
  const spin = (late: number, x: number, y: number): PartPose => {
    const own = Math.max(t - late, 0) / (1 - late);
    const away = 1 - (1 - own) ** 2;
    return {
      move: [x * away, y * away, 10],
      turn: [0.5 * Math.sin(own * 30), 0, own * 17],
      grow: Math.max(1 - 0.45 * own - ease((own - 0.8) / 0.2) * 0.55, 0),
    };
  };
  const wingsOff = addPoses(
    bothSides("wing-fore-right", spin(0, 88, -46), spin(0.1, 96, -14)),
    bothSides("wing-hind-right", spin(0.16, 62, 58), spin(0.06, 84, 44)),
  );
  return {
    parts: addPoses(asFly(look(input, mixMood(SURPRISED, DAZED, fall))), wingsOff, {
      breast: { grow: 1 - sunk },
      head: { grow: 1 - sunk, turn: [0, 0, 0.5 * Math.sin(t * 9)] },
      "abdomen-0": { grow: 1 - sunk, turn: [0, 0, 0.4 * Math.sin(t * 7)] },
      fly: { turn: [0, 0, 2.6 * ease(fall)], grow: 1.12 - 0.34 * fall },
    }),
    flash: 0,
  };
}

function animate(input: FigureInput): Pose {
  switch (input.motion) {
    case "roar":
      return screech(input, cryPart(input, DRAGONFLY.roarSeconds));
    case "swell":
      return swell(input);
    case "aim":
      return aim(input);
    case "shoot":
      return shoot(input.arm === undefined ? { ...input, arm: SHOWN_ARM } : input, false);
    case "fold":
      return shoot(input.arm === undefined ? { ...input, arm: SHOWN_ARM / 2 } : input, true);
    case "strain":
      return stuck(input.arm === undefined ? { ...input, arm: SHOWN_ARM } : input);
    case "suck":
      return suck(input);
    case "jet":
      return jet(input);
    case "submerge":
      return dive(input);
    case "surge":
      return burst(input);
    case "climb":
      return climb(input);
    case "crack":
      return crack(input);
    case "hatch":
      return hatch(input);
    case "unfold":
      return unfold(input);
    case "hover":
      return hover(input);
    case "track":
      return track(input);
    case "pull":
      return pull(input);
    case "strike":
      return strike(input);
    case "stop":
      return stop(input);
    case "settle":
      return settle(input);
    case "bask":
      return bask(input);
    case "dart":
      return dart(input);
    case "glare":
      return glare(input);
    case "back":
      return back(input);
    case "beat":
      return beat(input);
    case "rage":
      return rage(input);
    default:
      return swim(input);
  }
}

const { mask, jet: jets, surge, hatch: hatching, hunt, retreat, wind } = DRAGONFLY;

/**
 * A motion that belongs to a state of the fight is a little longer than the state: at its end, the figure must not show the
 * other body for a picture.
 */
const held = (seconds: number) => seconds + 0.5;

/** The Emperor Dragonfly as a figure for the view, the viewer and the tests. */
export const dragonfly: Figure = {
  name: "dragonfly",
  label: "Die Königslibelle",
  spec: { root, shine: 0.45 },
  motions: [
    { name: "hover", label: "In der Luft stehen", seconds: null },
    { name: "swim", label: "Larve schwimmt", seconds: null },
    { name: "roar", label: "Schrei der Larve", seconds: held(DRAGONFLY.roarSeconds) },
    { name: "aim", label: "Fangmaske zielt", seconds: held(mask.aimSeconds) },
    { name: "shoot", label: "Fangmaske schießt", seconds: held(mask.outSeconds) },
    { name: "strain", label: "Arm steckt fest", seconds: held(mask.stuckSeconds) },
    { name: "fold", label: "Arm klappt ein", seconds: held(mask.snapSeconds + mask.backSeconds) },
    { name: "suck", label: "Wasser einsaugen", seconds: held(jets.turnSeconds + jets.suckSeconds) },
    { name: "jet", label: "Wasserstrahl", seconds: held(jets.afterSeconds) },
    { name: "submerge", label: "Tauchen", seconds: null },
    { name: "surge", label: "Aus dem Wasser", seconds: held(surge.restSeconds) },
    { name: "swell", label: "Wut der Larve", seconds: held(DRAGONFLY.rageSeconds) },
    { name: "climb", label: "Auf das Blatt", seconds: held(hatching.climbSeconds) },
    { name: "crack", label: "Haut reißt", seconds: held(hatching.crackSeconds) },
    { name: "hatch", label: "Schlüpfen", seconds: held(hatching.outSeconds) },
    { name: "unfold", label: "Flügel entfalten", seconds: held(hatching.unfoldSeconds) },
    { name: "track", label: "Vorausberechnen", seconds: null },
    { name: "pull", label: "Ausholen", seconds: held(hunt.lockSeconds) },
    { name: "strike", label: "Abfangen", seconds: null },
    { name: "stop", label: "Stehen bleiben", seconds: held(hunt.stopSeconds) },
    { name: "dart", label: "Huschen", seconds: null },
    { name: "settle", label: "Landen", seconds: held(hunt.settleSeconds) },
    { name: "bask", label: "Obelisk", seconds: null },
    { name: "glare", label: "Anstarren", seconds: held(retreat.glareSeconds) },
    { name: "back", label: "Rückwärtsflug", seconds: null },
    { name: "beat", label: "Wind schlagen", seconds: held(wind.beatSeconds) },
    { name: "rage", label: "Wut", seconds: held(DRAGONFLY.rageSeconds) },
    { name: "death", label: "Tod", seconds: DRAGONFLY_DEATH_SECONDS },
  ],
  pose: (input) => {
    const { parts, flash } =
      input.motion === "death" ? death(input) : { parts: animate(input), flash: 0 };
    return {
      parts: addPoses(parts, { figure: { grow: DRAGONFLY_SIZE } }),
      // Its pale arm and its wings are light already: a full flash would make it a white blot.
      flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * 0.65 }),
    };
  },
};
