import { BIG_CATERPILLAR } from "../content/enemies.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  face,
  FURIOUS,
  mixMood,
  restMood,
  type Mood,
} from "./boss-face.ts";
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
/** In its anger (phase 2 and 3), its dots glow red. */
const DOT_HOT = "#ff2a14";
/** In its anger, the fork of its neck stays out this far, and it wriggles. */
const ANGRY_FORK = 0.7;
const HOLE_RING = "#e8d870";
const HOLE = "#1d1a14";
const LEG = "#24201a";
const PROLEG = "#8fd052";
const HEAD = "#93d356";
const CHEEK = "#79bd45";
const BROW = "#1d1a14";
const MOUTH = "#2a0c0c";
const THROAT = "#7a1d22";
const JAW = "#5a3a1e";
const TOOTH = "#f0e6c8";
const FORK = "#ff8a1a";
const FORK_TIP = "#e8501a";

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
    ...[-0.55, 0, 0.55].map((place): Part => {
      const dot = `${name}-dot-${place < 0 ? "a" : place > 0 ? "c" : "b"}`;
      return {
        name: dot,
        at: [Math.sin(place) * (wide + 0.9), high + 0.2, Math.cos(place) * (deep + 0.9)],
        face: [Math.sin(place), 0, Math.cos(place)],
        shape: { kind: "sphere", size: [3.6, 3, 1.4] },
        color: DOT,
        surface: "flat",
        outline: false,
        // The dot in its anger: a red layer over it. It shows in phase 2 and 3.
        parts: [
          {
            name: `${dot}-hot`,
            shape: { kind: "sphere", size: [3.9, 3.3, 1.6] },
            color: DOT_HOT,
            surface: "flat",
            outline: false,
          },
        ],
      };
    }),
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
    ...pair(bossEye([10.5, 5, 19.5], HEAD)),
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

/**
 * The twig and the leaf on which the caterpillar sits: one painted picture (`render/perch-painter.ts`), in the style
 * of the tree over its arena, so that it does not look pasted in (the user's wish). The twig goes up out of the field,
 * to the bough of the tree (who does not fly needs a carrier). The leaf swings with the whole figure (`swing` in the
 * input). All values are in the units of the body: the edges of the picture, the base and the tip of the leaf, its
 * half width, and the bites that the caterpillar ate out of its edge (`at` along the leaf from 0 to 1, side 1 is the
 * upper edge).
 */
export const PERCH = {
  left: -290,
  right: 290,
  bottom: -170,
  top: 600,
  leafBase: [-158, 38] as const,
  leafTip: [157, -59] as const,
  leafWidth: 80,
  bites: [
    { at: 0.58, side: 1, radius: 26 },
    { at: 0.74, side: 1, radius: 15 },
    { at: 0.4, side: -1, radius: 18 },
  ],
};

const perch: Part = {
  name: "perch",
  flash: false,
  shine: 0,
  at: [0, 0, -40],
  shape: {
    kind: "picture",
    picture: "caterpillar-perch",
    width: PERCH.right - PERCH.left,
    height: PERCH.top - PERCH.bottom,
  },
  shapeAt: [(PERCH.left + PERCH.right) / 2, (PERCH.top + PERCH.bottom) / 2, 0],
  surface: "soft",
};

const root: Part = {
  name: "figure",
  parts: [{ name: "body", at: [0, -70, 0], parts: [perch, segment(0)] }],
};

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

/**
 * The fork of the neck: hidden, or out by `amount` (0 to 1), and it wriggles. In its anger it stays out a part
 * (`ANGRY_FORK`): a real swallowtail caterpillar pushes it out when something threatens it.
 */
function forkPose(input: FigureInput, amount: number): Pose {
  const out = Math.max(amount, input.angry === true ? ANGRY_FORK : 0);
  return bothSides(
    "fork-right",
    { grow: out, turn: [0, 0, wave(input.time, 6) * 0.15 * out] },
    { grow: out, turn: [0, 0, wave(input.time, 6, 0.5) * 0.15 * out] },
  );
}

/** Its anger in phase 2 and 3 (`angry` in the input): its dots glow red. */
function anger(input: FigureInput): Pose {
  const hot = input.angry === true ? 1 : 0;
  const pose: Pose = {};
  SEGMENTS.forEach((_, index) => {
    for (const place of ["a", "b", "c"])
      pose[`band-${String(index + 1)}-dot-${place}-hot`] = { grow: hot };
  });
  return pose;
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

/** The taps of its jaws on the twig per second, while it calls the small caterpillars. */
const DRUM_TAPS_PER_SECOND = 5;

/**
 * It calls the small caterpillars (`seconds` long): it lifts its head and drums its jaws on its twig, in fast taps,
 * as real caterpillars send signals. It is no cry (the user's rule: a boss cries out only at its entrance and at a new
 * phase): its mouth stays shut, its face is stern, and its body stays calm. Its head is up: the weak spot.
 */
function drum(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.2, 1],
      [seconds - 0.2, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  // Each tap is quick down and back: a sharp knock, then a rest.
  const tap =
    Math.max(Math.sin(input.motionTime * DRUM_TAPS_PER_SECOND * 2 * Math.PI), 0) ** 3 * up;
  return addPoses(
    sway(input, 0.15),
    face(input, mixMood(restMood(input), ANGRY, up)),
    forkPose(input, 0),
    {
      "segment-5": { turn: [-0.1 * up + 0.1 * tap, 0, 0], move: [0, 3 * up, 0] },
      head: {
        turn: [-0.15 * up + 0.4 * tap, 0, 0],
        move: [0, 6 * up - 3 * tap, 0],
        grow: 1 + 0.06 * up,
      },
      mouth: { grow: [1, 1 - 0.3 * up, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.4 * tap] }),
  );
}

/** Surprised: wide open eyes, raised brows, small pupils. For the moment in which it sees Seven. */
const SURPRISED: Mood = {
  lid: 3,
  slant: -0.12,
  brow: -0.25,
  browDown: -2.5,
  eye: 1.12,
  pupil: 0.5,
  rage: 0,
};

/**
 * It sees Seven in its entrance (`seconds` long): it stops chewing, lifts its head from the leaf and stares at him
 * with wide eyes. Then its face turns furious, its mouth shut tight. Its cry follows.
 */
function notice(input: FigureInput, seconds: number): Pose {
  const time = input.motionTime;
  const lift = keys(
    [
      [0, 0],
      [0.18, 1],
    ],
    time,
  );
  const shock = keys(
    [
      [0, 0],
      [0.1, 1],
      [seconds * 0.55, 1],
      [seconds * 0.7, 0],
    ],
    time,
  );
  const fury = keys(
    [
      [seconds * 0.55, 0],
      [seconds * 0.72, 1],
    ],
    time,
  );
  const mood = mixMood(mixMood(restMood(input), SURPRISED, shock), FURIOUS, fury);
  return addPoses(sway(input, 0.3), face(input, mood), forkPose(input, 0), {
    "segment-4": { turn: [0.2 * (1 - lift), 0, 0] },
    "segment-5": { turn: [0.25 * (1 - lift) - 0.08 * lift, 0, 0] },
    head: {
      turn: [0.22 * (1 - lift) - 0.14 * lift + 0.12 * fury, 0, 0],
      move: [0, 1 + 6 * lift, 1.5],
      grow: 1 + 0.05 * shock,
    },
    mouth: { grow: [1 - 0.15 * fury, 0.8 - 0.4 * fury, 1] },
  });
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "notice":
      return { parts: notice(input, BIG_CATERPILLAR.noticeSeconds), flash: 0 };
    case "roar":
      return { parts: roar(input, BIG_CATERPILLAR.roarSeconds), flash: 0 };
    case "rage":
      return { parts: roar(input, BIG_CATERPILLAR.rageSeconds), flash: 0 };
    case "drum":
      return { parts: drum(input, BIG_CATERPILLAR.callSeconds), flash: 0 };
    case "rear":
      return {
        parts: rear(input, Math.min(input.motionTime / BIG_CATERPILLAR.rearSeconds, 1)),
        flash: 0,
      };
    case "spit":
      return { parts: spit(input), flash: 0 };
    case "death":
      return bossDeath(input, eat(input));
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
    parts: addPoses(parts, anger(input), flinch(hurt), {
      figure: { grow: SIZE, turn: [0, 0, input.swing ?? 0] },
    }),
    flash: bossFlash(flash, input),
  };
}

export const bigCaterpillar: Figure = {
  name: "bigcaterpillar",
  label: "Große Raupe",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "eat", label: "Fressen", seconds: null },
    { name: "notice", label: "Bemerken", seconds: BIG_CATERPILLAR.noticeSeconds },
    { name: "roar", label: "Schrei", seconds: BIG_CATERPILLAR.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: BIG_CATERPILLAR.rageSeconds },
    { name: "drum", label: "Trommeln", seconds: BIG_CATERPILLAR.callSeconds },
    { name: "rear", label: "Aufrichten", seconds: BIG_CATERPILLAR.rearSeconds },
    { name: "spit", label: "Spucken", seconds: 0.5 },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
