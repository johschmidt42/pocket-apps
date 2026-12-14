import { DEATHWATCH } from "../content/deathwatch.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Deathwatch ("Die Totenuhr", Xestobium rufovillosum), the first mini boss of chapter 5. The player sees it from above:
// a stout brown beetle with a checkered pattern of pale hairs, as the real one has it. Its neck shield is a hood, as the real
// one pulls it over its head: with the rope around its waist, it looks as a gloomy monk who rings the bell. Its head is at
// -y: at rest it faces Seven, down the screen. The view turns it (`seenFromAbove`).
// `wear` is its phase less 1: from phase 2 on, an iron hoop of its barrel hangs around its body, and splinters stick in its
// back. In phase 3, its rope is torn off. `ripe` is how near the next jump of the hands is: it trembles before it.

const COVER = "#6d4630";
const COVER_EDGE = "#3d241a";
const HAIR = "#bfae86";
const HAIR_DARK = "#94815d";
const HOOD = "#57372a";
const HOOD_LIGHT = "#8a6148";
const HOOD_IN = "#1c110d";
const HEAD = "#3b2620";
const BROW = "#b59f78";
const JAW = "#1f1310";
const LEG = "#4a2d20";
const CLAW = "#9c7a58";
const ROPE = "#bdb29a";
const ROPE_DARK = "#7c7362";
const BELLY = "#9a7358";
const BELLY_RING = "#6f4d3a";
const SOFT = "#d7ab8c";
const SOFT_RING = "#b07f62";
const WING = "#cdb891";
const RIB = "#84633f";
const IRON = "#5d6670";
const IRON_LIGHT = "#a9b4bd";
const OAK = "#c79a66";
const MOUTH = "#8a3426";
const THROAT = "#250606";
const TONGUE = "#d9685a";

/** The figure is this much larger than its parts. */
const SIZE = 3.05;
const EYES = 0.62;

/** The middle and the half axes of a round body, for the hairs on it. */
type Dome = { at: Vec3; size: Vec3 };

/** A tuft of pale hairs on a dome, at a place from its middle: two short strokes that lie on the surface. */
function tuft(name: string, dome: Dome, x: number, y: number, long: number): Part[] {
  const color = (Math.round(x) + Math.round(y)) % 3 === 0 ? HAIR_DARK : HAIR;
  return [-1, 1].map((side) =>
    hairs(`${name}-${side < 0 ? "a" : "b"}`, dome, x + side * 1.25, y + side * 0.9, long, color),
  );
}

/** One stroke of hairs on a dome. */
function hairs(
  name: string,
  dome: Dome,
  x: number,
  y: number,
  length: number,
  color: string,
): Part {
  const [wide, long, high] = dome.size;
  const up = Math.sqrt(Math.max(1 - (x / wide) ** 2 - (y / long) ** 2, 0.04));
  return {
    name,
    at: [dome.at[0] + x, dome.at[1] + y, dome.at[2] + up * high - 0.35],
    face: [x / wide ** 2, y / long ** 2, up / high],
    shape: { kind: "sphere", size: [1.25, length, 0.9] },
    color,
    shine: 0,
    outline: false,
  };
}

/** The middle of a wing cover, from its joint. */
const COVER_DOME: Dome = { at: [0, 19, 0], size: [20.5, 25.5, 11] };

/** The places of the hairs on a cover: the fields of a chess board, a little crooked. */
const CHECKERS: readonly [number, number][] = [
  [4, -19],
  [11.5, -16],
  [7.6, -11.4],
  [15.6, -9.2],
  [3.4, -6.4],
  [11.4, -3.8],
  [17.6, -0.6],
  [7, 1.6],
  [14.4, 5],
  [3.2, 7.4],
  [10.2, 10],
  [15.6, 12.6],
  [6, 15.8],
  [10.6, 18],
  [3, 21.4],
];

/** A wing cover: one half of an egg. Its joint is at its front: it opens to the side. */
const COVER_RIGHT: Part = {
  name: "cover-right",
  at: [-0.4, 3, 3.5],
  shape: { kind: "half", size: COVER_DOME.size },
  shapeAt: COVER_DOME.at,
  color: COVER,
  shine: 0.12,
  parts: [
    {
      name: "cover-seam-right",
      at: [1, 19, 10.6],
      shape: { kind: "capsule", radius: 0.8, length: 32 },
      color: COVER_EDGE,
      outline: false,
    },
    ...CHECKERS.flatMap(([x, y], index) =>
      tuft(`tuft-${String(index)}-right`, COVER_DOME, x, y, 2.5 + (index % 3) * 0.4),
    ),
  ],
};

/** A short leg of three parts. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.9, length: 9 },
    shapeAt: [0, 5, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 10.5, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 2.2, length: 8 },
        shapeAt: [0, 4.5, 0],
        color: LEG,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, 9.5, 0],
            turn: [0, 0, lower * 0.5],
            shape: { kind: "capsule", radius: 1.5, length: 4.5 },
            shapeAt: [0, 2.5, 0],
            color: CLAW,
          },
        ],
      },
    ],
  };
}

/** A short feeler with a club of three parts, as the real one. It comes out from under the hood. */
const FEELER: Part = {
  name: "feeler-right",
  at: [9, -6, 3],
  turn: [0, 0, -2.2],
  shape: { kind: "capsule", radius: 1.1, length: 9 },
  shapeAt: [0, 5, 0],
  color: CLAW,
  parts: [0, 1, 2].map((index): Part => ({
    name: `club-${String(index)}-right`,
    at: [0.3 * index, 11 + index * 3.4, 0],
    shape: { kind: "sphere", size: [2 - index * 0.2, 2.4, 1.6] },
    color: index === 1 ? ROPE : CLAW,
  })),
};

/** The parts of an eye keep their color in the dark of the cellar. */
function shining(part: Part): Part {
  return {
    ...part,
    ...(part.name.startsWith("lid") || part.name.startsWith("lash") ? {} : { shines: true }),
    ...(part.parts === undefined ? {} : { parts: part.parts.map(shining) }),
  };
}

const HEAD_PART: Part = {
  name: "head",
  at: [0, -13, 4],
  parts: [
    {
      name: "skull",
      at: [0, -7, 0],
      shape: { kind: "sphere", size: [12.5, 9.8, 8] },
      color: HEAD,
      shine: 0.35,
    },
    ...pair({
      name: "jaw-right",
      at: [3.6, -14.6, 2],
      turn: [0, 0, Math.PI - 0.1],
      shape: { kind: "cone", radius: 2.3, length: 6.4 },
      shapeAt: [0, 2.4, 0],
      color: JAW,
      shine: 0.8,
    }),
    {
      name: "mouth",
      at: [0, -13.2, 3.4],
      shape: { kind: "sphere", size: [5.4, 2.8, 3.6] },
      color: MOUTH,
      parts: [
        {
          name: "mouth-inside",
          at: [0, -0.3, 1.7],
          shape: { kind: "sphere", size: [3.9, 1.9, 2.6] },
          color: THROAT,
          surface: "flat",
          outline: false,
        },
        {
          name: "mouth-tongue",
          at: [0, -1, 3],
          shape: { kind: "sphere", size: [2, 0.9, 1.4] },
          color: TONGUE,
          outline: false,
        },
      ],
    },
    ...pair(shining(bossEye([5.2, -7.6, 6.6], HEAD, EYES))),
    ...pair({
      name: "brow-right",
      at: [5.6, -1.6, 12.6],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.5, length: 7.4 },
      color: BROW,
      outline: false,
    }),
  ],
};

/** The brim of the hood: a thick roll of stuff around the head, open to the front. */
function brim(): Part[] {
  const pieces = 12;
  const [from, to] = [-0.36, Math.PI + 0.36];
  const at = (index: number): [number, number] => {
    const angle = from + ((to - from) * index) / pieces;
    return [Math.cos(angle) * 17.5, -18.5 + Math.sin(angle) * 13];
  };
  return Array.from({ length: pieces }, (_, index): Part => {
    const [x1, y1] = at(index);
    const [x2, y2] = at(index + 1);
    return {
      name: `brim-${String(index)}`,
      // It lies on the dome of the hood: high in its middle, low at its ends.
      at: [
        (x1 + x2) / 2,
        (y1 + y2) / 2,
        8.5 + 6 * Math.max(Math.sin((Math.PI * (index + 0.5)) / 12), 0),
      ],
      turn: [0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2],
      shape: { kind: "capsule", radius: 2.7, length: Math.hypot(x2 - x1, y2 - y1) },
      color: HOOD_LIGHT,
      shine: 0,
    };
  });
}

const HOOD_DOME: Dome = { at: [0, -7, 2.5], size: [23.5, 15.5, 11.5] };

const HOOD_PART: Part = {
  name: "hood",
  parts: [
    // The dark inside of the hood, behind the head.
    {
      name: "hood-inside",
      at: [0, -16, 3],
      shape: { kind: "sphere", size: [16.5, 12.5, 6] },
      color: HOOD_IN,
      shine: 0,
    },
    {
      name: "hood-top",
      at: HOOD_DOME.at,
      shape: { kind: "sphere", size: HOOD_DOME.size },
      color: HOOD,
      shine: 0.1,
      parts: [],
    },
    // The folds of the stuff, and its tip on the back.
    ...pair({
      name: "hood-fold-right",
      at: [9.5, -1.5, 13],
      turn: [0.1, 0, 0.75],
      shape: { kind: "capsule", radius: 0.8, length: 8 },
      color: COVER_EDGE,
      outline: false,
    }),
    {
      name: "hood-tip",
      at: [0, 3, 13.4],
      turn: [-0.1, 0, 0],
      shape: { kind: "cone", radius: 7, length: 17 },
      shapeAt: [0, 5, 0],
      color: HOOD,
      shine: 0,
      parts: [
        {
          name: "hood-tassel",
          at: [0.4, 14, 0],
          shape: { kind: "sphere", size: [2.6, 2.6, 2.4] },
          color: HOOD_LIGHT,
        },
      ],
    },
    ...[
      [-15, 2.5],
      [15, 2.5],
      [-9, 7.4],
      [9, 7.4],
      [-16.4, -4],
      [16.4, -4],
    ].flatMap(([x = 0, y = 0], index) => tuft(`hood-tuft-${String(index)}`, HOOD_DOME, x, y, 2.6)),
  ],
};

/** The rope around its waist, with a knot and two loose ends. */
const ROPE_PART: Part = {
  name: "rope",
  parts: [
    ...Array.from({ length: 11 }, (_, index): Part => {
      const part = (index / 10) * 2 - 1;
      return {
        name: `rope-${String(index)}`,
        at: [part * 20.5, 6.5 - part * part * 1.5, 4 + 11 * Math.sqrt(1.02 - part * part)],
        turn: [0, 0, Math.PI / 2 + 0.55],
        shape: { kind: "capsule", radius: 1.9, length: 2.6 },
        color: index % 2 === 0 ? ROPE : ROPE_DARK,
        shine: 0,
      };
    }),
    {
      name: "rope-knot",
      at: [9.5, 7, 15],
      shape: { kind: "sphere", size: [3.4, 3, 2.6] },
      color: ROPE,
      shine: 0,
    },
    ...[0, 1].map((index): Part => ({
      name: `rope-end-${String(index)}`,
      at: [10.5 + index * 1.5, 8.5, 14],
      turn: [0.12, 0, -0.35 - index * 0.5],
      shape: { kind: "capsule", radius: 1.3, length: 10 - index * 2 },
      shapeAt: [0, 5.5, 0],
      color: index === 0 ? ROPE : ROPE_DARK,
      shine: 0,
    })),
  ],
};

/** The iron hoop of its barrel hangs around its body, and splinters of oak stick in its back. */
const WRECK_PART: Part = {
  name: "wreck",
  parts: [
    ...Array.from({ length: 9 }, (_, index): Part => {
      const part = (index / 8) * 2 - 1;
      return {
        name: `hoop-${String(index)}`,
        at: [part * 20, 27 + part * 7, 4.2 + 11 * Math.sqrt(1.03 - part * part)],
        turn: [0, 0, Math.PI / 2 + 0.34],
        shape: { kind: "capsule", radius: 2.1, length: 4.6 },
        color: index === 2 ? IRON_LIGHT : IRON,
        shine: 0.9,
      };
    }),
    ...[
      { x: -9, y: 17, turn: 0.5 },
      { x: 12, y: 38, turn: -0.7 },
      { x: 4, y: 40, turn: 0.15 },
    ].map(({ x, y, turn }, index): Part => ({
      name: `stuck-${String(index)}`,
      at: [x, y, 10],
      turn: [0.5, 0, turn],
      shape: { kind: "cone", radius: 1.9, length: 12 },
      shapeAt: [0, 5, 0],
      color: OAK,
      shine: 0,
    })),
  ],
};

/** Its light belly: the player sees it when it lies on its back. */
const BELLY_PART: Part = {
  name: "belly",
  at: [0, 18, -5],
  shape: { kind: "sphere", size: [18.5, 23.5, 7] },
  color: BELLY,
  shine: 0.3,
  parts: [-9, -2, 5, 12].map((y, index): Part => ({
    name: `belly-ring-${String(index)}`,
    at: [0, y, -6.9 + Math.abs(y) * 0.09],
    turn: [0, 0, Math.PI / 2],
    shape: { kind: "capsule", radius: 0.9, length: 25 - Math.abs(y) * 0.8 },
    color: BELLY_RING,
    outline: false,
  })),
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        {
          // Its trunk rolls over when it falls on its back: its head stays as it is, so that its face shows.
          name: "trunk",
          parts: [
            ...pair(leg("rear", [13, 16, -3.5], -1.05, 0.6)),
            ...pair(leg("mid", [15, 5, -3.5], -1.6, -0.3)),
            ...pair(leg("front", [14, -4, -3], -2, -0.7)),
            BELLY_PART,
            {
              name: "soft-back",
              at: [0, 21, 1],
              shape: { kind: "sphere", size: [17.5, 22.5, 7.5] },
              color: SOFT,
              surface: "soft",
              parts: [-8, 0, 8, 15].map((y, index): Part => ({
                name: `soft-ring-${String(index)}`,
                at: [0, y, 1.2],
                shape: { kind: "sphere", size: [16.2 - Math.abs(y) * 0.28, 1.2, 7.2] },
                color: SOFT_RING,
                outline: false,
              })),
            },
            ...pair({
              name: "wing-right",
              at: [6, 4, 9],
              turn: [0, 0, 0.12],
              shape: { kind: "sphere", size: [10, 29, 0.6] },
              shapeAt: [4, 27, 0],
              color: WING,
              surface: "wing",
              parts: [
                { x: 10, y: 25, turn: -0.06, length: 38, radius: 0.7 },
                { x: 5, y: 24, turn: 0.04, length: 34, radius: 0.4 },
                { x: 0.5, y: 25, turn: 0.1, length: 28, radius: 0.4 },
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
            WRECK_PART,
            ROPE_PART,
            HOOD_PART,
          ],
        },
        ...pair(FEELER).map((part): Part => ({ ...part, at: [part.at?.[0] ?? 0, -19, 3] })),
        HEAD_PART,
        { name: "brim", parts: brim() },
      ],
    },
  ],
};

/** In the barrel, only its head comes out: the sim counts the place of its head, so the figure is this far back. */
const BEHIND = 15;

const inBarrel: Pose = { body: { move: [0, BEHIND, 0] } };

/** The motions in which its mouth is open. */
const MOUTH_OPEN: ReadonlySet<string> = new Set(["roar", "rage", "peek", "kick", "wake", "dizzy"]);

/** The things that do not show now, and its folded wings. */
function dressed(input: FigureInput): Pose {
  const wear = input.wear ?? 0;
  return addPoses(
    {
      mouth: { grow: MOUTH_OPEN.has(input.motion) ? 1 : 0 },
      wreck: { grow: wear > 0 ? 1 : 0 },
      rope: { grow: wear > 1 ? 0 : 1 },
    },
    bothSides("wing-right", { grow: [0.4, 0.55, 1] }),
  );
}

/** It breathes, its feelers feel the air. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const { time } = input;
  const breath = wave(time, 0.5);
  return addPoses(
    {
      body: { grow: [1 + 0.014 * breath, 1 - 0.01 * breath, 1] },
      head: { turn: [0, 0, wave(time, 0.4) * 0.03] },
      "hood-tip": { turn: [0, 0, wave(time, 0.6) * 0.12] },
      "rope-end-0": { turn: [0, 0, wave(time, 0.8) * 0.12] },
      "rope-end-1": { turn: [0, 0, wave(time, 0.8, 0.3) * 0.15] },
    },
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 1.1) * 0.16] },
      { turn: [0, 0, wave(time, 1.1, 0.35) * 0.16] },
    ),
  );
}

const faceOf = (input: FigureInput, mood: Mood): Pose => face(input, mood, EYES);

/** Its legs hold fast (1) or are drawn in under the body (-1). */
function legs(spread: number): Pose {
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, -0.35 * spread] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.12 * spread] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.4 * spread] }),
  );
}

/** Its wing covers are open (1), and its wings beat. */
function wings(input: FigureInput, open: number): Pose {
  const beat = wave(input.time, 21);
  return addPoses(
    bothSides("cover-right", {
      turn: [0.25 * open, 0, -1.05 * open],
      grow: [1 - 0.22 * open, 1, 1],
    }),
    bothSides("wing-right", {
      turn: [0, 0, -0.98 * open + 0.34 * beat * open],
      grow: [1 + 1.6 * open, 1 + 0.95 * open, 1],
    }),
  );
}

/** A cry: it stretches, its mouth opens wide, its hood slides back. `up` from 0 to 1. */
function cry(input: FigureInput, up: number): Pose {
  const shake = wave(input.time, 17) * up;
  return addPoses(faceOf(input, mixMood(restMood(input), FURIOUS, up)), {
    body: { move: [shake * 1.1, 0, 0], grow: 1 + 0.06 * up },
    head: { move: [0, -3.5 * up, 2 * up], grow: 1 + 0.1 * up },
    mouth: { grow: [1 + 0.7 * up, 0.4 + 2 * up, 1] },
    hood: { move: [0, 1.6 * up, 0] },
    "jaw-right": { turn: [0, 0, 0.6 * up] },
    "jaw-left": { turn: [0, 0, -0.6 * up] },
  });
}

const cryCurve = (input: FigureInput, seconds: number): number =>
  keys(
    [
      [0, 0],
      [0.16, 1.15],
      [0.34, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );

/** One blow of its head: back, then down hard, and a spring back. 0 is at rest, 1 is the blow. */
function blow(part: number): number {
  return keys(
    [
      [0, 0],
      [0.55, -0.7],
      [0.68, 1.25],
      [0.8, 0.8],
      [1, 0],
    ],
    part,
  );
}

const nod = (hit: number): Pose => ({
  head: { move: [0, -3.6 * hit, 0], grow: 1 + 0.07 * Math.max(hit, 0) },
  brim: { move: [0, -2.2 * hit, 0] },
  hood: { move: [0, -1.6 * hit, 0] },
  trunk: { grow: [1 + 0.03 * hit, 1 - 0.04 * hit, 1] },
});

/** Its head breaks out, stretches, spits its splinters, and pants. */
function peek(input: FigureInput): Pose {
  const { spitSeconds, staySeconds } = DEATHWATCH.knock;
  const out = keys(
    [
      [0, 0.7],
      [0.12, 1.25],
      [spitSeconds - 0.06, 0.75],
      [spitSeconds + 0.05, 1.5],
      [spitSeconds + 0.3, 1],
      [staySeconds, 1],
    ],
    input.motionTime,
  );
  const spits = Math.abs(input.motionTime - spitSeconds) < 0.16 ? 1 : 0;
  const pant = input.motionTime > spitSeconds + 0.3 ? Math.max(wave(input.time, 2.4), 0) : 0;
  return addPoses(
    inBarrel,
    faceOf(input, input.motionTime < spitSeconds + 0.2 ? FURIOUS : mixMood(ANGRY, DAZED, 0.5)),
    {
      body: { grow: [2 - out * 0.5 - 0.5, 0.75 + out * 0.25, 1] },
      head: { move: [0, -2.4 * out - 1.2 * pant, 0] },
      mouth: { grow: [0.8 + 0.8 * spits, 0.5 + 1.8 * spits + 0.5 * pant, 1] },
    },
  );
}

/** It thinks that Seven is its mate: a soft look, its head sways to its song. */
function love(input: FigureInput): Pose {
  const sway = wave(input.time, 0.9);
  return addPoses(
    inBarrel,
    faceOf(input, { ...DAZED, lid: -0.6, slant: -0.25, brow: -0.6, browDown: -2, pupil: 1.5 }),
    {
      body: { turn: [0, 0, 0.12 * sway], move: [1.5 * sway, -1.5 * Math.abs(sway), 0] },
      head: { turn: [0, 0, 0.16 * sway], move: [0, -2, 0] },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.55 + 0.15 * wave(input.time, 1.8)] }),
  );
}

/** On the clock: it sits low, holds fast, and trembles before each jump (`ripe`). */
function tick(input: FigureInput): Pose {
  const near = input.ripe ?? 0;
  const tremble = wave(input.time, 19) * near * near;
  return addPoses(faceOf(input, restMood(input)), legs(0.5 + 0.5 * near), {
    body: { move: [0.9 * tremble, 0, 0], grow: [1 + 0.04 * near, 1 - 0.05 * near, 1] },
    head: { move: [0, 2.2 * near, 0] },
    brim: { move: [0, 1.2 * near, 0] },
  });
}

/** It strikes the hour with its head, one blow for each strike (`ripe` 1). After the last one, it is out of breath. */
function strike(input: FigureInput): Pose {
  const { strikeSeconds } = DEATHWATCH.clock;
  if ((input.ripe ?? 1) === 0)
    return addPoses(faceOf(input, mixMood(ANGRY, DAZED, 0.6)), legs(1), {
      head: { move: [0, -1.5 * Math.max(wave(input.time, 2.2), 0), 0] },
    });
  // The ring starts in the middle of the beat: there its head is down.
  const part = (((input.motionTime / strikeSeconds - 0.5 + 0.68) % 1) + 1) % 1;
  return addPoses(faceOf(input, FURIOUS), legs(1), nod(blow(part) * 1.8));
}

/** It pulls itself off the face of the clock: its body stretches, its wing covers open with jerks. */
function strain(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / DEATHWATCH.tear.pullSeconds, 1);
  const jerk = Math.max(wave(input.time, 4.5), 0) * part;
  return addPoses(
    faceOf(input, FURIOUS),
    legs(1 + 0.5 * part),
    wings(input, ease(Math.max(part - 0.3, 0) / 0.7) * (0.6 + 0.4 * jerk)),
    { body: { grow: [1 - 0.06 * jerk, 1 + 0.12 * jerk, 1], move: [0, -3 * jerk, 0] } },
  );
}

/** It flies: heavy, its legs hang down, its body sways against its wings. */
function fly(input: FigureInput, hurry = 0): Pose {
  return addPoses(wings(input, 1), legs(-0.4 - 0.5 * hurry), {
    body: {
      move: [0.6 * wave(input.time, 21), 1.2 * wave(input.time, 1.6), 0],
      turn: [0, 0, -0.1 * input.lean[0]],
      grow: 1 + 0.015 * wave(input.time, 10.5),
    },
  });
}

/** It aims: it draws back, curls up, and hums higher. */
function hum(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / DEATHWATCH.ram.humSeconds, 1));
  const quiver = wave(input.time, 23) * part;
  return addPoses(fly(input, part), faceOf(input, mixMood(ANGRY, FURIOUS, part)), {
    body: { move: [quiver, 9 * part, 0], grow: [1 + 0.1 * part, 1 - 0.12 * part, 1] },
    head: { move: [0, 3 * part, 0] },
  });
}

function ram(input: FigureInput): Pose {
  return addPoses(fly(input, 1), faceOf(input, FURIOUS), {
    body: { grow: [0.9, 1.16, 1] },
    head: { move: [0, -2.5, 0] },
  });
}

/** Its head sticks in the floor: its back end is up, its legs push. */
function stuck(input: FigureInput): Pose {
  const push = wave(input.time, 2.8);
  const kick = wave(input.time, 5.6) * 0.3;
  return addPoses(
    faceOf(input, mixMood(SURPRISED, DAZED, 0.4)),
    legs(0.8),
    {
      body: { grow: [1.05 + 0.04 * push, 0.9 - 0.05 * push, 1], turn: [0, 0, 0.07 * push] },
      head: { grow: [1, 0.72, 1], move: [0, 3, 0] },
    },
    bothSides("cover-right", { turn: [0, 0, -0.35 - 0.1 * push] }),
    bothSides("leg-rear-right", { turn: [0, 0, kick] }, { turn: [0, 0, -kick] }),
    bothSides("leg-mid-right", { turn: [0, 0, -kick] }, { turn: [0, 0, kick] }),
  );
}

/** It rides on the pendulum: it sits low on the disc, its hood flies in the wind, it likes it. */
function ride(input: FigureInput): Pose {
  const bounce = Math.abs(wave(input.time, 3.3));
  return addPoses(faceOf(input, { ...FURIOUS, eye: 1.15 }), legs(1), {
    body: { grow: [1 + 0.05 * bounce, 1 - 0.05 * bounce, 1] },
    "hood-tip": { turn: [0, 0, 0.7 * wave(input.time, 2.3)] },
  });
}

/** It is dizzy from its ride: its head goes round, its feelers hang. */
function dizzy(input: FigureInput): Pose {
  const round = input.time * 5;
  return addPoses(
    faceOf(input, { ...DAZED, lid: 1, pupil: 0.6, eye: 1.1 }),
    {
      body: { turn: [0, 0, 0.16 * wave(input.time, 0.8)] },
      head: { move: [Math.cos(round) * 2.6, Math.sin(round) * 1.8, 0] },
      mouth: { grow: [0.8, 0.7, 1] },
      "pupil-right": { move: [Math.cos(round) * 1.6, Math.sin(round) * 1.8, 0] },
      "pupil-left": { move: [-Math.cos(round) * 1.6, Math.sin(round) * 1.8, 0] },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.7] }),
    bothSides("cover-right", { turn: [0, 0, -0.2] }),
  );
}

/** It lies on its back, its legs drawn in, its eyes shut. `over` is the part of its roll, from 0 to 1. */
function onBack(input: FigureInput, over: number): Pose {
  const shut: Mood = { ...DAZED, lid: -8, slant: 0, brow: -0.2, browDown: -1 };
  return addPoses(
    faceOf(input, mixMood(SURPRISED, shut, over)),
    { trunk: { turn: [0, Math.PI * over, 0] }, brim: { move: [0, 0, -7 * over] } },
    // Its legs lie on its belly.
    bothSides("leg-front-right", {
      turn: [0, 0, -0.5 * over],
      move: [-3 * over, 6 * over, -9 * over],
    }),
    bothSides("leg-mid-right", {
      turn: [0, 0, 3.6 * over],
      move: [-2 * over, 4 * over, -9 * over],
    }),
    bothSides("leg-rear-right", { turn: [0, 0, 2.9 * over], move: [-2 * over, 0, -9 * over] }),
    bothSides("shin-front-right", { turn: [0, 0, 1.4 * over] }),
    bothSides("shin-mid-right", { turn: [0, 0, 1.4 * over] }),
    bothSides("shin-rear-right", { turn: [0, 0, 1.3 * over] }),
    bothSides("feeler-right", { turn: [0, 0, -0.5 * over] }),
  );
}

/** It stiffens in the air and falls on its back: much too grand. */
function fall(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / DEATHWATCH.dead.fallSeconds, 1);
  const high = Math.sin(Math.PI * Math.min(part * 1.25, 1));
  return addPoses(onBack(input, ease(Math.min(part * 1.3, 1))), {
    body: {
      turn: [0, 0, 2 * Math.PI * ease(part)],
      grow: [1 + 0.25 * high, 1 + 0.25 * high, 1],
    },
  });
}

/** Seven waited: one leg twitches, one eye opens and looks around. */
function twitch(input: FigureInput): Pose {
  const jerk = Math.max(wave(input.time, 2.2), 0) * wave(input.time, 13);
  return addPoses(onBack(input, 1), {
    "leg-rear-right": { turn: [0, 0, -0.7 + 0.4 * jerk] },
    "shin-rear-right": { turn: [0, 0, -1 + 0.5 * jerk] },
    "lid-left": { move: [0, 5.4, 0] },
    "brow-left": { move: [0, 3, 0] },
  });
}

/** A shot woke it: it jumps back on its feet, furious. */
function wake(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / DEATHWATCH.dead.wakeSeconds, 1);
  const jump = Math.sin(Math.PI * part);
  return addPoses(onBack(input, 1 - ease(Math.min(part * 2, 1))), part > 0.3 ? cry(input, 1) : {}, {
    body: { grow: 1 + 0.2 * jump },
  });
}

/** The parts of the motion that runs. */
function moving(input: FigureInput): Pose {
  switch (input.motion) {
    case "inside":
      return addPoses(inBarrel, faceOf(input, restMood(input)));
    case "peek":
      return peek(input);
    case "roar":
      return addPoses(inBarrel, cry(input, cryCurve(input, DEATHWATCH.roarSeconds)));
    case "love":
      return love(input);
    case "rage":
      return addPoses(legs(1), cry(input, cryCurve(input, DEATHWATCH.rageSeconds)));
    case "tick":
      return tick(input);
    case "strike":
      return strike(input);
    case "tearoff":
      return strain(input);
    case "hum":
      return hum(input);
    case "ram":
      return ram(input);
    case "stuck":
      return stuck(input);
    case "chime": {
      const part = (input.motionTime / DEATHWATCH.chime.everySeconds) % 1;
      return addPoses(fly(input), faceOf(input, FURIOUS), nod(blow((part + 0.68) % 1)));
    }
    case "ride":
      return ride(input);
    case "dizzy":
      return dizzy(input);
    case "fall":
      return fall(input);
    case "lie":
      return onBack(input, 1);
    case "twitch":
      return twitch(input);
    case "wake":
      return wake(input);
    default:
      return addPoses(fly(input), faceOf(input, restMood(input)));
  }
}

/** Its flinch after a hit (`hurt` from 1 to 0): its head jerks back into its hood. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.4 * hurt, 0] }, brim: { move: [0, 0.8 * hurt, 0] } },
    bothSides("lid-right", { move: [0, -4 * hurt, 0] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const size: Pose = { figure: { grow: SIZE } };
  const base = addPoses(dressed(input), alive(input));
  if (input.motion === "death") {
    const end = bossDeath(input, addPoses(base, onBack(input, 1)));
    return { parts: addPoses(end.parts, size), flash: end.flash };
  }
  return {
    parts: addPoses(base, moving(input), flinch(input.hurt ?? 0), size),
    flash: bossFlash(0, { ...input, hurt: (input.hurt ?? 0) * 0.55 }),
  };
}

const { knock, clock, ram: rush, dead } = DEATHWATCH;

export const deathwatch: Figure = {
  name: "deathwatch",
  label: "Totenuhr",
  spec: { root },
  motions: [
    { name: "fly", label: "Flug", seconds: null },
    { name: "inside", label: "Im Fass", seconds: null },
    { name: "peek", label: "Kopf heraus", seconds: knock.staySeconds },
    { name: "roar", label: "Schrei im Fass", seconds: DEATHWATCH.roarSeconds },
    { name: "love", label: "Verliebt", seconds: null },
    { name: "rage", label: "Wut", seconds: DEATHWATCH.rageSeconds },
    { name: "tick", label: "Ticken", seconds: null },
    { name: "strike", label: "Stunde schlagen", seconds: clock.strikeSeconds },
    { name: "tearoff", label: "Losreißen", seconds: DEATHWATCH.tear.pullSeconds },
    { name: "hum", label: "Zielen", seconds: rush.humSeconds },
    { name: "ram", label: "Rammen", seconds: null },
    { name: "stuck", label: "Steckt fest", seconds: null },
    { name: "chime", label: "Zwölf Schläge", seconds: null },
    { name: "ride", label: "Auf dem Pendel", seconds: null },
    { name: "dizzy", label: "Schwindlig", seconds: null },
    { name: "fall", label: "Umfallen", seconds: dead.fallSeconds },
    { name: "lie", label: "Stellt sich tot", seconds: null },
    { name: "twitch", label: "Bein zuckt", seconds: null },
    { name: "wake", label: "Aufwachen", seconds: dead.wakeSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
