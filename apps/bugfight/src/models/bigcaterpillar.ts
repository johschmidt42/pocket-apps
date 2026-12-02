import { BIG_CATERPILLAR } from "../content/enemies.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The big caterpillar, the mini boss of the tutorial. It stands up on its back end on a large leaf and shows its face
// to the player, as the other enemies do: +y is up, +z is to the camera. Its leaf hangs on a twig from the top of the
// field. Its look follows the caterpillar of the swallowtail ("Schwalbenschwanz"): bright green segments, each with a
// black band with orange dots, white breathing holes, short black true legs at the top and fleshy prolegs at the
// bottom. When it cries out, it pushes its orange fork ("Nackengabel", the osmeterium) out of its neck, as a real
// swallowtail caterpillar does when it is in danger. Its face shows its mood with lids, brows and jaws: content while
// it eats, angry when it attacks, furious when it cries out. All its round parts have the surface "soft": more steps
// of light, so the large figure looks round and heavy.

const BODY = "#7fc64a";
const BODY_DARK = "#69ae3c";
const BAND = "#1d1a14";
const DOT = "#ff9622";
const HOLE_RING = "#e8d870";
const HOLE = "#1d1a14";
const LEG = "#24201a";
const PROLEG = "#8fd052";
const HEAD = "#93d356";
const CHEEK = "#79bd45";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const GLINT = "#ffffff";
const RAGE = "#e0281c";
const BROW = "#1d1a14";
const MOUTH = "#2a0c0c";
const THROAT = "#7a1d22";
const JAW = "#5a3a1e";
const TOOTH = "#f0e6c8";
const FORK = "#ff8a1a";
const FORK_TIP = "#e8501a";
const LEAF = "#64b246";
const STALK = "#6f8a3a";
const BARK = "#6b4a2e";
const BARK_DARK = "#4f3420";

/**
 * The figure is built at the size of the other caterpillars and then grows by this factor: a boss is big. The middle of
 * its body is the middle of the figure: there the sim has its place.
 */
const SIZE = 1.7;

/** The segments of the body, from the bottom up: the place of each one over the one before it, and its size. */
const SEGMENTS: { up: number; size: [number, number, number] }[] = [
  { up: 0, size: [34, 24, 28] },
  { up: 24, size: [32, 23, 27] },
  { up: 23, size: [30, 22, 26] },
  { up: 22, size: [28, 21, 25] },
  { up: 21, size: [26, 20, 24] },
];
/** The lower segments stand on prolegs, the upper two have the short black true legs. */
const PROLEG_SEGMENTS = 3;

/**
 * The black band of a segment, with orange dots on its front. The band of the neck (the top segment) is lower: the
 * head bends down over it when it eats, and its mouth must not dip into the band.
 */
function band(index: number, wide: number, deep: number): Part[] {
  const name = `band-${String(index + 1)}`;
  const high = index === SEGMENTS.length - 1 ? -2 : 5;
  return [
    {
      name,
      at: [0, high, 0],
      shape: { kind: "sphere", size: [wide + 1.2, 5, deep + 1.2] },
      color: BAND,
      surface: "soft",
      outline: false,
    },
    ...[-0.55, 0, 0.55].map((place): Part => ({
      name: `${name}-dot-${place < 0 ? "a" : place > 0 ? "c" : "b"}`,
      at: [Math.sin(place) * (wide + 0.9), high + 0.2, Math.cos(place) * (deep + 0.9)],
      face: [Math.sin(place), 0, Math.cos(place)],
      shape: { kind: "sphere", size: [3.6, 3, 1.4] },
      color: DOT,
      surface: "flat",
      outline: false,
    })),
  ];
}

/** A leg of a segment: a fleshy proleg with a dark foot at the bottom, a short black pointed leg at the top. */
function leg(index: number, wide: number, high: number, deep: number): Part[] {
  const name = `leg-${String(index + 1)}-right`;
  if (index < PROLEG_SEGMENTS) {
    return pair({
      name,
      at: [wide - 7, -high * 0.5, deep * 0.45],
      turn: [0.3, 0, 2.4],
      shape: { kind: "capsule", radius: 4.6, length: 6 },
      shapeAt: [0, 4, 0],
      color: PROLEG,
      surface: "soft",
      parts: [
        {
          name: `foot-${String(index + 1)}-right`,
          at: [0, 9, 0],
          shape: { kind: "sphere", size: [4.4, 2.2, 4.4] },
          color: LEG,
          outline: false,
        },
      ],
    });
  }
  return pair({
    name,
    at: [wide - 8, -high * 0.35, deep * 0.6],
    turn: [0.5, 0, 2.2],
    shape: { kind: "cone", radius: 2.4, length: 8 },
    shapeAt: [0, 4, 0],
    color: LEG,
  });
}

/** One segment, with its band, a breathing hole at each side, its legs, and the segment over it. */
function segment(index: number): Part {
  const now = SEGMENTS[index];
  if (now === undefined) throw new Error(`No segment ${String(index)}.`);
  const [wide, high, deep] = now.size;
  const parts: Part[] = [
    ...band(index, wide, deep),
    ...pair({
      name: `hole-${String(index + 1)}-right`,
      at: [wide - 3, -3, deep * 0.5],
      face: [0.85, 0, 0.5],
      shape: { kind: "sphere", size: [1.6, 2.4, 0.8] },
      color: HOLE,
      surface: "flat",
      outline: false,
      parts: [
        {
          // A thin yellow rim around the hole.
          name: `hole-${String(index + 1)}-rim-right`,
          at: [0, 0, -0.3],
          shape: { kind: "sphere", size: [2.3, 3.1, 0.6] },
          color: HOLE_RING,
          surface: "flat",
          outline: false,
        },
      ],
    }),
    ...leg(index, wide, high, deep),
  ];
  const next = SEGMENTS[index + 1] === undefined ? [head] : [segment(index + 1)];
  return {
    name: `segment-${String(index + 1)}`,
    at: [0, now.up, index === 0 ? 0 : 1.5],
    shape: { kind: "sphere", size: now.size },
    color: index % 2 === 0 ? BODY : BODY_DARK,
    surface: "soft",
    parts: [...parts, ...next],
  };
}

/**
 * An eye: white, with a black pupil and a glint, a red iris that shows in its anger, and a lid. The lid is a half ball
 * in the color of the head over the top of the eye, with a dark line at its edge. A low lid looks sleepy; a slanted
 * lid, low at the inner corner, looks angry.
 */
const eye: Part = {
  name: "eye-right",
  at: [10.5, 5, 19.5],
  turn: [0, 0.3, 0],
  shape: { kind: "sphere", size: [8, 9.5, 5] },
  color: EYE,
  surface: "flat",
  parts: [
    {
      name: "iris-right",
      at: [-1.2, -1.5, 4.1],
      shape: { kind: "sphere", size: [4.6, 5.2, 1.4] },
      color: RAGE,
      surface: "flat",
      outline: false,
    },
    {
      name: "pupil-right",
      at: [-1.2, -1.5, 4.3],
      shape: { kind: "sphere", size: [3.4, 4, 1.8] },
      color: PUPIL,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "glint-right",
          at: [1.1, 1.4, 1.5],
          shape: { kind: "sphere", size: [1.1, 1.2, 0.6] },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    {
      name: "lid-right",
      at: [0, 4.5, 0],
      shape: { kind: "half", size: [10.5, 9, 7.6] },
      shapeTurn: [0, 0, Math.PI / 2],
      color: HEAD,
      surface: "soft",
      outline: false,
      parts: [
        {
          name: "lash-right",
          at: [0, 0, 6.6],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 1.1, length: 13 },
          color: BROW,
          outline: false,
        },
      ],
    },
  ],
};

/** The fork of the neck (the osmeterium): two orange horns. It is hidden: only a cry pushes it out. */
const fork: Part = {
  name: "fork",
  at: [0, 19, 4],
  parts: pair({
    name: "fork-right",
    turn: [0.15, 0, -0.6],
    shape: { kind: "capsule", radius: 3.2, length: 30 },
    shapeAt: [0, 16, 0],
    color: FORK,
    surface: "soft",
    parts: [
      {
        name: "fork-tip-right",
        at: [0, 33, 0],
        turn: [0, 0, 0.35],
        shape: { kind: "capsule", radius: 2.8, length: 8 },
        shapeAt: [0, 4, 0],
        color: FORK_TIP,
        surface: "soft",
      },
    ],
  }),
};

const head: Part = {
  name: "head",
  at: [0, 28, 4],
  shape: { kind: "sphere", size: [27, 25, 25] },
  color: HEAD,
  surface: "soft",
  parts: [
    fork,
    ...pair({
      name: "cheek-right",
      at: [13, -6, 17],
      face: [0.5, -0.2, 0.85],
      shape: { kind: "sphere", size: [7, 5, 1.5] },
      color: CHEEK,
      surface: "flat",
      outline: false,
    }),
    ...pair(eye),
    ...pair({
      name: "brow-right",
      at: [10.5, 16.5, 21.5],
      turn: [0, 0, -1.7],
      shape: { kind: "capsule", radius: 2.2, length: 10 },
      color: BROW,
      outline: false,
    }),
    {
      // The open mouth: dark, and red deep in it. It grows tall when it opens.
      name: "mouth",
      at: [0, -9.5, 22.6],
      shape: { kind: "sphere", size: [7, 3, 2.6] },
      color: MOUTH,
      outline: false,
      parts: [
        {
          name: "throat",
          at: [0, -0.6, 1.4],
          shape: { kind: "sphere", size: [4, 1.6, 1.4] },
          color: THROAT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    ...pair({
      // A jaw at each side of the mouth: a curved dark blade with two teeth. They spread apart in a cry.
      name: "jaw-right",
      at: [6.8, -8.5, 23.6],
      turn: [0, 0, 2.95],
      shape: { kind: "cone", radius: 2.8, length: 9 },
      shapeAt: [0, 4.5, 0],
      color: JAW,
      surface: "soft",
      parts: [0.35, 0.7].map((along, index): Part => ({
        name: `tooth-${String(index + 1)}-right`,
        at: [-1.6, 9 * along, 0],
        turn: [0, 0, 1.2],
        shape: { kind: "cone", radius: 0.9, length: 2.6 },
        shapeAt: [0, 1.2, 0],
        color: TOOTH,
        outline: false,
      })),
    }),
  ],
};

/** The leaf hangs slanted on its twig: its base up at the left, its tip down at the right. */
const LEAF_SLANT = 0.3;
/** The length of the leaf, from its base to its tip. */
const LEAF_LONG = 330;

/**
 * The twig that carries the leaf: it goes up out of the field, to the bush over the field (who does not fly needs a
 * carrier). The leaf swings at its end: the whole figure turns with it (`swing` in the input).
 */
const twig: Part = {
  name: "twig",
  flash: false,
  at: [0, 30, 0],
  shape: { kind: "capsule", radius: 6, length: 380 },
  shapeAt: [0, 190, 0],
  color: BARK,
  surface: "soft",
  parts: [
    {
      // A knot of the bark, and a small leaf on a side shoot.
      name: "twig-knot",
      flash: false,
      at: [-3, 120, 3],
      shape: { kind: "sphere", size: [8, 6, 5] },
      color: BARK_DARK,
      surface: "soft",
    },
    {
      name: "twig-shoot",
      flash: false,
      at: [4, 170, 0],
      turn: [0, 0, -0.9],
      shape: { kind: "capsule", radius: 2.4, length: 30 },
      shapeAt: [0, 14, 0],
      color: BARK,
      surface: "soft",
      parts: [
        {
          name: "twig-leaf",
          flash: false,
          at: [0, 30, 0],
          turn: [0.4, 0, Math.PI / 2],
          shape: { kind: "leaf", length: 46, width: 13, fold: 0.4, curl: 0.4, bites: [] },
          color: LEAF,
          surface: "soft",
        },
      ],
    },
  ],
};

/**
 * The leaf behind the caterpillar (`render/leaf-geometry.ts`): long, pointed, cupped, with a tip that curls up and the
 * bites that the caterpillar ate out of its edge. Its stalk goes straight up into its twig.
 */
const leaf: Part = {
  name: "leaf",
  flash: false,
  at: [-158, 38, -40],
  turn: [-0.3, 0, -LEAF_SLANT],
  shape: {
    kind: "leaf",
    length: LEAF_LONG,
    width: 60,
    fold: 0.32,
    curl: 0.55,
    bites: [
      { at: 0.58, side: 1, radius: 26, depth: 0.85 },
      { at: 0.74, side: 1, radius: 15, depth: 0.9 },
      { at: 0.4, side: -1, radius: 18, depth: 0.6 },
    ],
  },
  color: LEAF,
  surface: "soft",
  parts: [
    {
      name: "stalk",
      flash: false,
      at: [2, 0, 1],
      turn: [0, 0, LEAF_SLANT + 0.35],
      shape: { kind: "capsule", radius: 4, length: 34 },
      shapeAt: [0, 16, 0],
      color: STALK,
      surface: "soft",
      parts: [{ ...twig, turn: [0, 0, -0.35] }],
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [{ name: "body", at: [0, -70, 0], parts: [leaf, segment(0)] }],
};

/**
 * A mood of the face: `lid` lifts the lids (more is wider open), `slant` turns them (anger: low at the inner corner),
 * `brow` turns the brows and `browDown` lowers them, `eye` is the height of the eyes, `pupil` the size of the pupils,
 * and `rage` the size of the red iris.
 */
type Mood = {
  lid: number;
  slant: number;
  brow: number;
  browDown: number;
  eye: number;
  pupil: number;
  rage: number;
};

/** Content: half-closed lids, soft brows. */
const CONTENT: Mood = {
  lid: -1.5,
  slant: -0.08,
  brow: -0.15,
  browDown: 0,
  eye: 1,
  pupil: 1,
  rage: 0,
};
/** Angry: slanted lids and steep brows, a little red in the eyes. */
const ANGRY: Mood = {
  lid: 0,
  slant: 0.42,
  brow: 0.6,
  browDown: 2.5,
  eye: 0.95,
  pupil: 0.85,
  rage: 0.6,
};
/** Furious, in a cry: steep lids and brows, small pupils in red eyes. */
const FURIOUS: Mood = {
  lid: 0.5,
  slant: 0.55,
  brow: 0.8,
  browDown: 3,
  eye: 1.05,
  pupil: 0.6,
  rage: 1,
};

/** A mood between two moods. */
function mixMood(from: Mood, to: Mood, amount: number): Mood {
  const mix = (key: keyof Mood) => from[key] + (to[key] - from[key]) * amount;
  return {
    lid: mix("lid"),
    slant: mix("slant"),
    brow: mix("brow"),
    browDown: mix("browDown"),
    eye: mix("eye"),
    pupil: mix("pupil"),
    rage: mix("rage"),
  };
}

/** The mood at rest: content, or angry in its second and third phase. */
function restMood(input: FigureInput): Mood {
  return input.angry === true ? ANGRY : CONTENT;
}

/** The pose of the face for a mood. The pupils look at Seven, and it blinks from time to time. */
function face(input: FigureInput, mood: Mood): Pose {
  const [lookX, lookY] = input.look;
  const blink = (input.time + 1.3) % 4.2 < 0.12;
  return addPoses(
    bothSides("lid-right", {
      turn: [0, 0, mood.slant],
      move: [0, blink ? -9 : mood.lid, 0],
    }),
    bothSides("brow-right", { turn: [0, 0, mood.brow], move: [0, -mood.browDown, 0] }),
    bothSides("eye-right", { grow: [1, mood.eye, 1] }),
    bothSides("pupil-right", {
      move: [lookX * 2, lookY * 2, 0],
      grow: mood.pupil,
    }),
    bothSides("iris-right", { move: [lookX * 2, lookY * 2, 0], grow: mood.rage }),
  );
}

/** The body sways and the segments wriggle a little. In its anger it is faster. The fork of its neck is hidden. */
function sway(input: FigureInput, amount: number): Pose {
  const speed = input.angry === true ? 1.8 : 1;
  const pose: Pose = {};
  SEGMENTS.forEach((_, index) => {
    pose[`segment-${String(index + 1)}`] = {
      turn: [0, 0, wave(input.time, 0.45 * speed, index * 0.12) * 0.05 * amount],
    };
  });
  return pose;
}

/** The fork of the neck: hidden, or out by `amount` (0 to 1), and it wriggles. */
function forkPose(input: FigureInput, amount: number): Pose {
  return bothSides(
    "fork-right",
    { grow: amount, turn: [0, 0, wave(input.time, 6) * 0.15 * amount] },
    { grow: amount, turn: [0, 0, wave(input.time, 6, 0.5) * 0.15 * amount] },
  );
}

/** It eats: its head is down at the leaf, and its jaws chew. */
function eat(input: FigureInput): Pose {
  const chew = wave(input.time, input.angry === true ? 4 : 2.6);
  return addPoses(
    sway(input, 1),
    face(input, restMood(input)),
    forkPose(input, 0),
    {
      "segment-4": { turn: [0.2, 0, 0] },
      "segment-5": { turn: [0.25, 0, 0] },
      head: { turn: [0.22, 0, 0], move: [0, 1, 1.5] },
      mouth: { grow: [1, 0.8 + 0.5 * Math.abs(chew), 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, chew * 0.25] }),
  );
}

/** It rears up to spit: the upper segments straighten, the head goes up, the mouth opens. `amount` from 0 to 1. */
function rear(input: FigureInput, amount: number): Pose {
  const up = ease(amount);
  return addPoses(
    sway(input, 0.4),
    face(input, mixMood(restMood(input), ANGRY, up)),
    forkPose(input, 0),
    {
      "segment-3": { turn: [-0.1 * up, 0, 0] },
      "segment-4": { turn: [-0.15 * up, 0, 0] },
      "segment-5": { turn: [-0.2 * up, 0, 0], move: [0, 4 * up, 0] },
      head: { turn: [-0.3 * up, 0, 0], move: [0, 8 * up, 0], grow: 1 + 0.08 * up },
      mouth: { grow: [1 + 0.1 * up, 1 + 1.6 * up, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.3 * up] }),
  );
}

/** It spits: the head snaps forward, then it comes back up. */
function spit(input: FigureInput): Pose {
  const snap = keys(
    [
      [0, 0],
      [0.06, 1],
      [0.3, 0.3],
    ],
    input.motionTime,
  );
  return addPoses(rear(input, 1), {
    head: { turn: [0.45 * snap, 0, 0], move: [0, -6 * snap, 6 * snap] },
    "segment-5": { turn: [0.2 * snap, 0, 0] },
  });
}

/**
 * It cries out for `seconds`: it rears up high, its face furious, the mouth wide open, the jaws wide apart, its fork
 * out of its neck, and its whole body shakes.
 */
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
    sway(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, up)),
    forkPose(input, up),
    {
      "segment-3": { turn: [-0.12 * up, 0, 0] },
      "segment-4": { turn: [-0.18 * up, 0, 0] },
      "segment-5": { turn: [-0.25 * up, 0, 0], move: [0, 5 * up, 0] },
      body: { move: [shake * 2.5, 0, 0] },
      head: { turn: [-0.35 * up, 0, shake * 0.04], move: [0, 10 * up, 0], grow: 1 + 0.12 * up },
      mouth: { grow: [1 + 0.7 * up, 1 + 2.6 * up, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.6 * up] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "roar":
      return { parts: roar(input, BIG_CATERPILLAR.roarSeconds), flash: 0 };
    case "rage":
      return { parts: roar(input, BIG_CATERPILLAR.rageSeconds), flash: 0 };
    case "call":
      return { parts: roar(input, BIG_CATERPILLAR.callSeconds), flash: 0 };
    case "rear":
      return {
        parts: rear(input, Math.min(input.motionTime / BIG_CATERPILLAR.rearSeconds, 1)),
        flash: 0,
      };
    case "spit":
      return { parts: spit(input), flash: 0 };
    case "death": {
      // It falls off its leaf: it shrinks fast and is gone. The burst of the effects covers it.
      const size = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.4, 0],
        ],
        input.motionTime,
      );
      return {
        parts: addPoses(eat(input), { body: { grow: size, move: [0, -60 * input.motionTime, 0] } }),
        flash: 1,
      };
    }
    default:
      return { parts: eat(input), flash: 0 };
  }
}

/**
 * Its flinch after a hit (`hurt` from 1 to 0): the head jerks back, it squeezes its eyes shut, its brows go down and
 * its mouth twists. The body squashes a little.
 */
function flinch(hurt: number): Pose {
  return addPoses(
    {
      head: { turn: [-0.22 * hurt, 0, 0.08 * hurt], move: [0, 0, -5 * hurt] },
      "segment-5": { turn: [-0.1 * hurt, 0, 0] },
      body: { grow: [1 + 0.05 * hurt, 1 - 0.05 * hurt, 1] },
      mouth: { grow: [1 + 0.4 * hurt, 1 - 0.3 * hurt, 1] },
    },
    bothSides("lid-right", { move: [0, -7 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -2.5 * hurt, 0] }),
  );
}

/** The pose with its size and the swing of its twig. A hit flashes it white and makes it flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const hurt = input.hurt ?? 0;
  return {
    parts: addPoses(parts, flinch(hurt), {
      figure: { grow: SIZE, turn: [0, 0, input.swing ?? 0] },
    }),
    flash: Math.max(flash, hurt * 0.55, (input.blocked ?? 0) * 0.3),
  };
}

export const bigCaterpillar: Figure = {
  name: "bigcaterpillar",
  label: "Große Raupe",
  spec: { root },
  motions: [
    { name: "eat", label: "Fressen", seconds: null },
    { name: "roar", label: "Schrei", seconds: BIG_CATERPILLAR.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: BIG_CATERPILLAR.rageSeconds },
    { name: "call", label: "Rufen", seconds: BIG_CATERPILLAR.callSeconds },
    { name: "rear", label: "Aufrichten", seconds: BIG_CATERPILLAR.rearSeconds },
    { name: "spit", label: "Spucken", seconds: 0.5 },
    { name: "death", label: "Fallen", seconds: 0.5 },
  ],
  pose,
};
