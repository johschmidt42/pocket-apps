import { CADDIS } from "../content/caddis.ts";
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
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The head of the Master Builder ("Der Baumeister"), the second mini boss of chapter 4, seen from above: a giant caddisfly
// larva. A hard brown head with big eyes, bushy gray brows and a beard of bristles, two jaws, a small twig behind its ear as
// the pencil of a carpenter, three plates behind it, and six legs that reach forward. Its front is at -y. Its house and its
// soft body are drawn by `render/caddis-view.ts`; the figure shows a soft end of its own only in the gallery.

const HEAD = "#8a5228";
const HEAD_LIGHT = "#c78a4e";
const HEAD_DARK = "#4a2716";
const PLATE = "#6b3d20";
const PLATE_LIGHT = "#a06a3a";
const LEG = "#9c6636";
const LEG_DARK = "#4d2b18";
const JAW = "#33170f";
const BROW = "#c9c4b4";
const SOFT = "#f3e6c6";
const SOFT_DARK = "#cfae86";
const THROAT = "#3a0c12";
const TWIG = "#7c5633";
const LEAF = "#7fa64a";
const DAZE = "#dff3ee";

/** The figure is this much larger than its parts. */
const SIZE = 3;
const EYES = 0.66;

/** A small detail that lies on a surface. */
function detail(name: string, at: Vec3, size: Vec3, color: string): Part {
  return { name, at, shape: { kind: "sphere", size }, color, outline: false, shine: 0.1 };
}

/** The right leg of a pair: a thigh to the side, and a shin with a claw that reaches forward. */
function leg(name: string, at: Vec3, out: number, long: number): Part {
  return {
    name: `${name}-right`,
    at,
    turn: [0, 0, out],
    shape: { kind: "capsule", radius: 2.3, length: long },
    shapeAt: [0, -long / 2, 0],
    color: LEG,
    shine: 0.3,
    parts: [
      detail(`${name}-knee-right`, [0, -long - 1, 1.4], [2.7, 2.7, 2.2], LEG_DARK),
      {
        name: `${name}-shin-right`,
        at: [0, -long - 1, 0.4],
        turn: [0, 0, -out * 1.15],
        shape: { kind: "capsule", radius: 1.7, length: long * 0.95 },
        shapeAt: [0, -long * 0.5, 0],
        color: LEG,
        shine: 0.3,
        parts: [
          {
            name: `${name}-claw-right`,
            at: [0, -long * 1.02, 0],
            turn: [0, 0, 0.4],
            shape: { kind: "cone", radius: 1.5, length: 5 },
            shapeAt: [0, -2, 0],
            shapeTurn: [0, 0, Math.PI],
            color: LEG_DARK,
          },
        ],
      },
    ],
  };
}

const LEGS = ["front", "mid", "hind"] as const;

/** The right jaw: short and strong, for stones. */
const JAW_RIGHT: Part = {
  name: "jaw-right",
  at: [4.6, -10.6, 1],
  turn: [0, 0, 0.25],
  shape: { kind: "cone", radius: 2.8, length: 8 },
  shapeAt: [0, -3, 0],
  shapeTurn: [0, 0, Math.PI],
  color: JAW,
  shine: 0.6,
};

const HEAD_PART: Part = {
  name: "head",
  at: [0, 0, 8],
  parts: [
    {
      name: "mouth",
      at: [0, -9.4, -2],
      shape: { kind: "sphere", size: [5.6, 4.6, 3] },
      color: THROAT,
      surface: "flat",
    },
    ...pair(JAW_RIGHT),
    // The twig behind its ear, with one leaf: the pencil of a carpenter.
    {
      name: "pencil",
      at: [12, 2, 5],
      turn: [0, 0, 0.5],
      parts: [
        {
          name: "pencil-twig",
          shape: { kind: "capsule", radius: 1.2, length: 17 },
          color: TWIG,
          shine: 0.1,
        },
        {
          name: "pencil-leaf",
          at: [1.6, 9.4, 0.6],
          turn: [0, 0, -0.6],
          shape: { kind: "sphere", size: [2.3, 4.6, 1] },
          color: LEAF,
        },
      ],
    },
    {
      name: "skull",
      shape: { kind: "sphere", size: [13.6, 12.2, 8] },
      color: HEAD,
      surface: "soft",
      shine: 0.55,
      parts: [
        detail("skull-light", [-5, 5.4, 6], [4.6, 2.6, 1.4], HEAD_LIGHT),
        detail("skull-mark", [0, 6.6, 5.6], [2.6, 4, 1.4], HEAD_DARK),
        ...pair(detail("skull-dot-right", [5.4, 7, 4.8], [1.2, 1.2, 0.8], HEAD_DARK)),
        ...pair(detail("skull-dot-low-right", [8.6, 4.6, 4.4], [0.9, 0.9, 0.7], HEAD_DARK)),
      ],
    },
    // Its beard: stiff bristles around its mouth.
    ...[-3, -2, -1, 1, 2, 3].map((place): Part => ({
      name: `bristle-${String(place + 3)}`,
      at: [place * 3, -9.6 + Math.abs(place) * 1.5, 4],
      turn: [0, 0, place * 0.24],
      shape: { kind: "cone", radius: 1.15, length: 8 - Math.abs(place) * 0.7 },
      shapeAt: [0, -2.6, 0],
      shapeTurn: [0, 0, Math.PI],
      color: BROW,
    })),
    ...pair(bossEye([5.9, -1.6, 6], HEAD, EYES)),
    ...pair({
      name: "brow-right",
      at: [6.4, 4.6, 12.4],
      turn: [0, 0, -1.62],
      shape: { kind: "capsule", radius: 2, length: 8.4 },
      color: BROW,
      parts: [
        detail("brow-tuft-right", [0.8, 4.4, 0.6], [1.9, 2.4, 1.6], BROW),
        detail("brow-tuft-low-right", [1.2, -1.4, 0.6], [1.7, 2.4, 1.6], BROW),
      ],
    }),
  ],
};

/** A hard plate on its back. */
function plate(name: string, y: number, wide: number, color: string): Part {
  return {
    name,
    at: [0, y, 2],
    shape: { kind: "sphere", size: [wide, 5.4, 6] },
    color,
    surface: "soft",
    shine: 0.4,
    parts: [
      detail(`${name}-light`, [-wide * 0.35, 1.2, 5], [wide * 0.34, 1.4, 1], PLATE_LIGHT),
      detail(`${name}-line`, [0, 0, 5.4], [0.7, 4, 0.8], HEAD_DARK),
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        {
          name: "end",
          parts: [0, 1, 2, 3].map((index): Part => ({
            name: `end-${String(index)}`,
            at: [0, 36 + index * 8.4, -2 - index * 0.6],
            shape: { kind: "sphere", size: [12.6 - index * 1.3, 6.4, 7] },
            color: index === 3 ? SOFT_DARK : SOFT,
            surface: "soft",
          })),
        },
        {
          name: "soft",
          at: [0, 29, -1],
          shape: { kind: "sphere", size: [12.6, 7, 6.6] },
          color: SOFT,
          surface: "soft",
        },
        ...pair(leg("hind", [9, 22, -1], 1.02, 17)),
        ...pair(leg("mid", [9, 15.5, 0], 0.86, 16)),
        ...pair(leg("front", [8.4, 9, 1], 0.7, 11)),
        plate("plate-hind", 23, 11.6, PLATE),
        plate("plate-mid", 17, 11.8, PLATE),
        plate("plate-front", 10.8, 11.4, HEAD),
        HEAD_PART,
        {
          // Small lights that circle over its head while it is dizzy.
          name: "daze",
          at: [0, 0, 40],
          parts: [0, 1, 2, 3].map((index): Part => ({
            name: `daze-${String(index)}`,
            at: [Math.cos((index * Math.PI) / 2) * 19, Math.sin((index * Math.PI) / 2) * 16, 0],
            shape: { kind: "sphere", size: [2.1, 2.1, 1.2] },
            color: DAZE,
            surface: "flat",
          })),
        },
      ],
    },
  ],
};

const look = (input: FigureInput, mood: Mood): Pose => face(input, mood, EYES);

/** Its legs: `reach` stretches them forward (1) or folds them (-1), `fast` and `wide` are their steps. */
function legs(input: FigureInput, fast: number, wide: number, reach = 0): Pose {
  return addPoses(
    ...LEGS.map((name, index) => {
      const step = (shift: number) => wave(input.time, fast, index * 0.33 + shift) * wide;
      return addPoses(
        bothSides(
          `${name}-right`,
          { turn: [0, 0, step(0) - 0.42 * reach] },
          { turn: [0, 0, step(0.5) - 0.42 * reach] },
        ),
        bothSides(
          `${name}-shin-right`,
          { turn: [0, 0, step(0.2) * 0.8 + 0.34 * reach] },
          { turn: [0, 0, step(0.7) * 0.8 + 0.34 * reach] },
        ),
      );
    }),
  );
}

/** Its front legs lift a thing over its head, or throw it (`part` 0: at its sides, 1: over its head). */
function lift(part: number, shake = 0): Pose {
  return addPoses(
    bothSides("front-right", { turn: [0, 0, -0.2 * part + shake], move: [0, -5 * part, 6 * part] }),
    bothSides("front-shin-right", { turn: [0, 0, -0.5 * part] }),
    bothSides("mid-right", { turn: [0, 0, -0.25 * part + shake], move: [0, -3 * part, 3 * part] }),
  );
}

/** Its jaws: 1 is wide open. */
const jaws = (open: number): Pose => bothSides("jaw-right", { turn: [0, 0, 0.75 * open] });

/** Its mouth, and its daze: they show only at times. */
const mouth = (open: number): Pose => ({ mouth: { grow: [open, open * 1.2, open] } });

/** It crawls or waits: it mumbles into its beard, its legs walk. */
function crawl(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  const mumble = Math.max(wave(input.time, 3.1) * wave(input.time, 0.37), 0);
  return addPoses(
    look(input, restMood(input)),
    legs(input, 1.7 + fury * 0.5, 0.3),
    jaws(mumble * 0.5),
    {
      head: {
        move: [wave(input.time, 0.8) * 0.7, 0, 0],
        turn: [0, 0, wave(input.time, 0.8) * 0.05],
      },
    },
  );
}

/** It works on its house in its entrance: content, with its eyes on its stone. It does not see Seven. */
function work(input: FigureInput): Pose {
  const { headSeconds, pieceSeconds } = CADDIS.work;
  const t = input.motionTime - headSeconds;
  const proud = ease((t - pieceSeconds) / 0.5);
  const calm: Mood = { ...DAZED, lid: -0.6, pupil: 1.1 };
  return addPoses(
    look({ ...input, look: [0, 0] }, calm),
    legs(input, 1.2, 0.16),
    lift(0.5 * (1 - proud)),
    {
      // It tilts its head from side to side: it looks at its work.
      head: { turn: [0, 0, wave(input.time, 0.55) * (0.12 + 0.24 * proud)] },
    },
  );
}

/** It sees Seven: wide eyes, then anger. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const anger = ease((t - 0.45) / 0.4);
  const jump = keys(
    [
      [0, 0],
      [0.1, 1],
      [0.3, 0],
    ],
    t,
  );
  return addPoses(
    look(input, mixMood(SURPRISED, FURIOUS, anger)),
    legs(input, 3, 0.1, jump),
    jaws(anger),
    {
      head: { grow: 1 + 0.14 * jump },
      pencil: { move: [4 * jump, 7 * jump, 4 * jump], turn: [0, 0, jump * 0.6] },
    },
  );
}

/** It cries out: its jaws tear open, its legs stand off, it shakes as an angry craftsman at his window. */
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
  const shake = wave(input.time, 16) * up;
  return addPoses(
    look(input, mixMood(restMood(input), FURIOUS, up)),
    legs(input, 7, 0.12 * up, -0.7 * up),
    jaws(1.3 * up + 0.12 * shake),
    mouth(0.4 + 0.9 * up),
    {
      body: { move: [shake * 1.1, 0, 0] },
      head: { grow: 1 + 0.16 * up },
      pencil: { turn: [0, 0, 0.3 * shake] },
    },
  );
}

/** It lifts a thing over its head, farther and farther back. */
function wind(input: FigureInput): Pose {
  const part = ease(Math.min(input.motionTime / 0.5, 1));
  const shake = wave(input.time, 13) * 0.06 * part;
  return addPoses(
    look(input, mixMood(ANGRY, FURIOUS, part)),
    legs(input, 1, 0.05),
    lift(part, shake),
    jaws(0.4),
    {
      head: { move: [0, 3 * part, 0] },
    },
  );
}

/** It throws: its front legs snap forward. */
function throwing(input: FigureInput): Pose {
  const beat = (input.motionTime % CADDIS.skip.everySeconds) / CADDIS.skip.everySeconds;
  const snap = keys(
    [
      [0, 1],
      [0.35, 0],
      [0.95, 0.9],
      [1, 1],
    ],
    beat,
  );
  return addPoses(
    look(input, FURIOUS),
    legs(input, 1, 0.05, 0.8 * snap),
    lift(1 - snap),
    jaws(0.8 * snap),
    {
      head: { move: [0, -2.5 * snap, 0] },
    },
  );
}

/** It pulls its head in: its eyes squeeze shut. */
function tuck(input: FigureInput): Pose {
  return addPoses(look(input, { ...FURIOUS, lid: -2.6 }), legs(input, 6, 0.12, -1));
}

/** It spins silk: its head swings from side to side. */
function spin(input: FigureInput): Pose {
  return addPoses(look(input, ANGRY), legs(input, 5, 0.26, 0.3), jaws(0.4), {
    head: { turn: [0, 0, wave(input.time, 2.2) * 0.4], move: [wave(input.time, 2.2) * 3, 0, 0] },
  });
}

/** It swims: its legs row together in strokes. */
function swim(input: FigureInput, fast: number): Pose {
  const stroke = wave(input.time, fast);
  return addPoses(
    look(input, restMood(input)),
    jaws(0.4),
    {
      head: { turn: [0, 0, wave(input.time, fast * 0.5) * 0.08] },
    },
    ...LEGS.map((name, index) =>
      bothSides(`${name}-right`, { turn: [0, 0, 0.5 + stroke * (0.55 + index * 0.1)] }),
    ),
  );
}

/** It coils up before its dart, and it trembles. */
function coil(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / CADDIS.dart.coilSeconds, 1);
  return addPoses(look(input, FURIOUS), legs(input, 8, 0.08, -1.4 * part), jaws(part), {
    head: { move: [wave(input.time, 19) * part, 3 * part, 0] },
  });
}

/** It darts: its legs lie at its body. */
function dart(input: FigureInput): Pose {
  return addPoses(look(input, FURIOUS), legs(input, 6, 0.06, -2.2), jaws(1.2), mouth(0.9));
}

/** It is out of breath, or dizzy (`turns`: small lights circle over it). */
function pant(input: FigureInput, turns: boolean): Pose {
  const heave = wave(input.time, 2.1);
  return addPoses(
    look(input, { ...DAZED, pupil: 0.75 }),
    legs(input, 0.7, 0.14, -0.4),
    jaws(0.8 + 0.2 * heave),
    mouth(0.9 + 0.15 * heave),
    {
      head: {
        turn: [0, 0, wave(input.time, 0.8) * 0.22],
        move: [wave(input.time, 0.8) * 1.8, 0, 0],
        grow: 1 + 0.03 * heave,
      },
      daze: turns ? { grow: 1, turn: [0, 0, input.time * 4] } : { grow: 0 },
    },
  );
}

/** It kicks up gravel: it looks over its shoulder. */
function kick(input: FigureInput): Pose {
  return addPoses(look(input, FURIOUS), legs(input, 4.8, 0.6), jaws(0.8), {
    body: { move: [wave(input.time, 4.8) * 1.4, 0, 0] },
  });
}

function motionPose(input: FigureInput): Pose {
  switch (input.motion) {
    case "work":
      return work(input);
    case "notice":
      return notice(input);
    case "roar":
      return roar(input, CADDIS.roarSeconds);
    case "rage":
      return roar(input, CADDIS.rageSeconds);
    case "wind":
      return wind(input);
    case "throw":
      return throwing(input);
    case "tuck":
      return tuck(input);
    case "spin":
      return spin(input);
    case "swim":
      return swim(input, 1.9);
    case "coil":
      return coil(input);
    case "dart":
      return dart(input);
    case "pant":
      return pant(input, false);
    case "dizzy":
      return pant(input, true);
    case "kick":
      return kick(input);
    case "death":
      return addPoses(crawl(input), look(input, DAZED));
    default:
      return crawl(input);
  }
}

/** Its flinch after a hit (`hurt` from 1 to 0): its head jerks back, it squeezes its eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.6 * hurt, 0] } },
    bothSides("lid-right", { move: [0, -5 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -1.4 * hurt, 0] }),
  );
}

/** The largest turn of its head against its body, in radians. */
export const CADDIS_HEAD_TURN = 1.35;

function pose(input: FigureInput): FigurePose {
  const parts = addPoses(
    { daze: { grow: 0 }, mouth: { grow: 0.6 } },
    // In the game (`follower` is known there), the view draws its soft body.
    { end: { grow: input.follower === undefined ? 1 : 0 } },
    { soft: { grow: input.follower === undefined ? 1 : 0.94 } },
    motionPose(input),
    { head: { turn: [0, 0, clamp(input.turn ?? 0, -CADDIS_HEAD_TURN, CADDIS_HEAD_TURN)] } },
    flinch(input.hurt ?? 0),
    { figure: { grow: SIZE } },
  );
  if (input.motion === "death") return bossDeath(input, parts);
  // Its pale body and its wooden legs are light already: a full flash would hide its face.
  return { parts, flash: 0.3 * bossFlash(0, input) };
}

export const caddis: Figure = {
  name: "caddis",
  label: "Baumeister",
  spec: { root, shine: 0.4 },
  motions: [
    { name: "crawl", label: "Kriechen", seconds: null },
    { name: "work", label: "Bauen", seconds: null },
    { name: "notice", label: "Bemerken", seconds: null },
    { name: "roar", label: "Schrei", seconds: CADDIS.roarSeconds },
    { name: "rage", label: "Wut", seconds: CADDIS.rageSeconds },
    { name: "wind", label: "Ausholen", seconds: null },
    { name: "throw", label: "Werfen", seconds: null },
    { name: "tuck", label: "Einziehen", seconds: null },
    { name: "spin", label: "Spinnen", seconds: null },
    { name: "swim", label: "Schwimmen", seconds: null },
    { name: "coil", label: "Ducken", seconds: null },
    { name: "dart", label: "Schießen", seconds: null },
    { name: "pant", label: "Keuchen", seconds: null },
    { name: "dizzy", label: "Schwindlig", seconds: null },
    { name: "kick", label: "Kies", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
