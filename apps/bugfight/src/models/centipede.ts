import { CENTIPEDE } from "../content/centipede.ts";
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
import {
  LEG,
  LEG_CLAW,
  LEG_DARK,
  PLATE_DARK,
  PLATE_LIGHT,
  SEGMENT_BODY,
  segmentPose,
  SIZE,
  VENOM,
} from "./centipedesegment.ts";
import {
  pair,
  prefixParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The head of the giant centipede ("Der Riesen-Hundertfüßer", as a Scolopendra), the second mini boss of chapter 2. The
// player sees it from above: a flat, glossy red-brown plate with the eyes of the bosses and steep black brows, two long
// feelers of many rings, and the poison claws under its neck. They are its first pair of legs: thick, bent as sickles,
// with black tips and a drop of pink venom. They open wide before it spits or strikes. As the stag beetle, its head is
// at -y: at rest it faces Seven. Its body is in `centipedesegment.ts`. See `CENTIPEDE`.

const HEAD = "#b23a1c";
const HEAD_LIGHT = "#ea7f4a";
const NECK = "#7d2413";
const BROW = "#220a08";
const MOUTH = "#5a1410";
const THROAT = "#23050a";
const TOOTH = "#e9cfae";
const LEAF = "#8a5a2c";
const LEAF_DARK = "#4e2f16";
const LEAF_LIGHT = "#bd8748";
const DAZE = "#dfe8f0";

/** The size of its eyes (see `bossEye()`). */
const EYES = 0.6;

/** A point of a claw (from its joint) and how thick the claw is there. */
const CLAW: readonly { x: number; y: number; radius: number }[] = [
  { x: 0, y: 1, radius: 5.4 },
  { x: 4.6, y: -3, radius: 5.5 },
  { x: 7.6, y: -8.6, radius: 4.9 },
  { x: 8.2, y: -14.6, radius: 4 },
  { x: 6.6, y: -20.2, radius: 3 },
  { x: 3.4, y: -24.6, radius: 2 },
  { x: -0.6, y: -27.4, radius: 1 },
];

/** The place along a claw at `part` (0 at the joint, 1 at the tip), between its points. */
function clawAt(part: number): { x: number; y: number; radius: number } {
  const last = CLAW.length - 1;
  const index = Math.min(Math.floor(part * last), last - 1);
  const from = CLAW[index] ?? { x: 0, y: 0, radius: 1 };
  const to = CLAW[index + 1] ?? from;
  const t = part * last - index;
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    radius: from.radius + (to.radius - from.radius) * t,
  };
}

/** The steps of the strokes along a claw: many, so that no joint shows. */
const CLAW_STEPS = 14;

/** The color of a claw from its root to its black tip. */
function clawColor(index: number): string {
  if (index < 2) return NECK;
  if (index < 7) return LEG;
  return index < 9 ? LEG_DARK : LEG_CLAW;
}

/** A stroke along the claw, from the step `index` to the next one. */
function clawStroke(index: number): Part {
  const start = clawAt(index / CLAW_STEPS);
  const end = clawAt((index + 1) / CLAW_STEPS);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return {
    name: `claw-${String(index)}-right`,
    at: [(start.x + end.x) / 2, (start.y + end.y) / 2, 0],
    turn: [0, 0, Math.atan2(dy, dx) - Math.PI / 2],
    shape: {
      kind: "capsule",
      radius: (start.radius + end.radius) / 2,
      length: Math.hypot(dx, dy),
    },
    color: clawColor(index),
    shine: 0.3,
  };
}

/** The right poison claw. A positive turn around z opens it. */
const CLAW_RIGHT: Part = {
  name: "claw-right",
  at: [10.5, -3, -3],
  parts: [
    ...Array.from({ length: CLAW_STEPS }, (_, index) => clawStroke(index)),
    ...[3, 4, 5, 6].map((index): Part => {
      const at = clawAt((index + 0.5) / CLAW_STEPS);
      const next = clawAt((index + 1.5) / CLAW_STEPS);
      return {
        name: `claw-light-${String(index)}-right`,
        at: [at.x + at.radius * 0.35, at.y, at.radius * 0.88],
        turn: [0, 0, Math.atan2(next.y - at.y, next.x - at.x) - Math.PI / 2],
        shape: { kind: "capsule", radius: 0.6, length: 2.6 },
        color: HEAD_LIGHT,
        outline: false,
      };
    }),
    {
      // The thorn at the inner side of the claw.
      name: "claw-thorn-right",
      at: [1.6, -8, 1],
      turn: [0, 0, 2.2],
      shape: { kind: "cone", radius: 1.5, length: 5.4 },
      shapeAt: [0, 2, 0],
      color: LEG_CLAW,
      shine: 0.4,
    },
    {
      // The drop of pink venom at the tip.
      name: "venom-right",
      at: [-1, -28.4, 1.4],
      shape: { kind: "sphere", size: [2.5, 3.2, 2.3] },
      color: VENOM,
      surface: "flat",
      parts: [
        {
          name: "venom-light-right",
          at: [0.6, 1, 2],
          shape: { kind: "sphere", size: [0.8, 1.1, 0.5] },
          color: "#ffe3f0",
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The rings of a feeler from its root to its tip, in joints that bend one after the other. */
const FEELER_JOINTS = 5;

/** A joint of a feeler with three rings, and all joints behind it. */
function feelerJoint(index: number): Part {
  const radius = 1.75 - index * 0.24;
  const length = 3.2;
  const rings = [0, 1, 2].map((ring): Part => ({
    name: `feeler-${String(index)}-${String(ring)}-right`,
    at: [0, length * (ring + 0.5), 0],
    shape: { kind: "sphere", size: [radius, length * 0.62, radius] },
    color: index < 2 ? LEG : index < 4 ? LEG_DARK : NECK,
    shine: 0.3,
  }));
  return {
    name: `feeler-${String(index)}-right`,
    at: index === 0 ? [6.2, -15.2, 1] : [0, length * 3, 0],
    turn: [0, 0, index === 0 ? -2.45 : 0.13],
    parts: [...rings, ...(index + 1 < FEELER_JOINTS ? [feelerJoint(index + 1)] : [])],
  };
}

/** The dead leaf at which it gnaws in its entrance. */
const LEAF_PART: Part = {
  name: "leaf",
  at: [0, -27, -5],
  turn: [0, 0, -0.25],
  shape: { kind: "leaf", length: 36, width: 11, fold: 3, curl: 2, bites: [] },
  shapeAt: [-18, 0, 0],
  color: LEAF,
  shine: 0,
  parts: [
    {
      name: "leaf-rib",
      at: [0, 0, 1.4],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 0.55, length: 32 },
      color: LEAF_DARK,
      outline: false,
    },
    ...[-9, 0, 8].map((x, index): Part => ({
      name: `leaf-vein-${String(index)}`,
      at: [x, 2.6, 1.8],
      turn: [0, 0, -0.7],
      shape: { kind: "capsule", radius: 0.35, length: 6 },
      color: LEAF_LIGHT,
      outline: false,
    })),
  ],
};

const HEAD_PART: Part = {
  name: "head",
  at: [0, -1, 4],
  parts: [
    {
      name: "skull",
      at: [0, -6.4, 0],
      shape: { kind: "sphere", size: [14.2, 12.4, 7.6] },
      color: HEAD,
      surface: "soft",
      shine: 0.6,
    },
    // The plate of the head has a dark rim at its back and two fine grooves.
    ...[-2, -1, 0, 1, 2].map((place): Part => ({
      name: `skull-rim-${String(place + 2)}`,
      at: [place * 4, 4.4 - Math.abs(place) * 1.1, 3.6 - Math.abs(place) * 0.5],
      turn: [0, 0, Math.PI / 2 + place * 0.2],
      shape: { kind: "capsule", radius: 0.9, length: 3.2 },
      color: PLATE_DARK,
      outline: false,
    })),
    ...pair({
      name: "skull-groove-right",
      at: [2.6, 1, 7.1],
      turn: [0, 0, -0.16],
      shape: { kind: "capsule", radius: 0.45, length: 5 },
      color: PLATE_DARK,
      outline: false,
    }),
    ...pair({
      name: "skull-light-right",
      at: [11.4, -5, 4.4],
      turn: [0, 0, 0.16],
      shape: { kind: "capsule", radius: 0.75, length: 6 },
      color: HEAD_LIGHT,
      outline: false,
    }),
    ...pair(feelerJoint(0)),
    ...pair(bossEye([5.9, -8.6, 6.6], HEAD, EYES)),
    ...pair({
      name: "brow-right",
      at: [6.5, -2.7, 12.6],
      turn: [0, 0, -1.62],
      shape: { kind: "capsule", radius: 1.55, length: 9 },
      color: BROW,
      outline: false,
    }),
    {
      name: "mouth",
      at: [0, -17, 1.4],
      shape: { kind: "sphere", size: [6.4, 3.4, 3.6] },
      color: MOUTH,
      parts: [
        {
          name: "throat",
          at: [0, -0.6, 1.5],
          shape: { kind: "sphere", size: [4.6, 2.4, 2.8] },
          color: THROAT,
          surface: "flat",
          outline: false,
        },
        ...pair({
          name: "tooth-right",
          at: [3.2, -1.6, 2.6],
          turn: [0, 0, 2.5],
          shape: { kind: "cone", radius: 1, length: 3.6 },
          color: TOOTH,
          outline: false,
        }),
      ],
    },
  ],
};

/**
 * The first segments behind its head, only for the gallery and the title screen: there it would be a head without a
 * body. In the game, its segments are enemies of their own. Each one: its place and its turn behind the head.
 */
const TRAIL: readonly { prefix: string; at: Vec3; turn: number }[] = [
  { prefix: "trail1-", at: [0.6, 16, -1.4], turn: -0.08 },
  { prefix: "trail2-", at: [2.8, 28, -2.8], turn: -0.26 },
  { prefix: "trail3-", at: [7, 39.4, -4.2], turn: -0.42 },
  { prefix: "trail4-", at: [12.6, 50.2, -5.6], turn: -0.5 },
];

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        LEAF_PART,
        ...TRAIL.map(({ prefix, at, turn }): Part => ({
          name: `${prefix}place`,
          at,
          turn: [0, 0, turn],
          parts: [prefixParts(SEGMENT_BODY, prefix)],
        })),
        ...pair(CLAW_RIGHT),
        // The plate of its neck: the claws sit under it.
        {
          name: "neck",
          at: [0, 6, 1.4],
          shape: { kind: "sphere", size: [12.2, 8.4, 5.6] },
          color: NECK,
          surface: "soft",
          shine: 0.7,
          parts: [
            {
              name: "neck-ridge",
              at: [0, 1, 5.2],
              shape: { kind: "capsule", radius: 0.75, length: 5 },
              color: PLATE_LIGHT,
              outline: false,
            },
          ],
        },
        HEAD_PART,
        {
          // Small pale lights that circle over its head while it is dizzy.
          name: "daze",
          at: [0, -6, 22],
          parts: [0, 1, 2, 3].map((index): Part => ({
            name: `daze-${String(index)}`,
            at: [Math.cos((index * Math.PI) / 2) * 17, Math.sin((index * Math.PI) / 2) * 17, 0],
            shape: { kind: "sphere", size: [1.9, 1.9, 1.2] },
            color: DAZE,
            surface: "flat",
          })),
        },
      ],
    },
  ],
};

/** The parts that only show in some motions: at other times they have no size. */
const ONLY_IN: Record<string, readonly string[]> = {
  leaf: ["gnaw", "notice"],
  mouth: ["roar", "rear", "spit", "gape"],
  daze: ["dizzy"],
};

function atRest(motion: string): Pose {
  return Object.fromEntries(
    Object.entries(ONLY_IN).map(([name, motions]) => [
      name,
      { grow: motions.includes(motion) ? 1 : 0 },
    ]),
  );
}

/** Its feelers: they feel the way in front of it, joint by joint. `fast` is their speed, `wide` their swing. */
function feelers(input: FigureInput, fast: number, wide: number, back = 0): Pose {
  const poses: Pose[] = [];
  for (let index = 0; index < FEELER_JOINTS; index++) {
    const swing = (shift: number) => wave(input.time, fast, shift - index * 0.12) * wide;
    const bend = index === 0 ? back : back * 0.25;
    poses.push(
      bothSides(
        `feeler-${String(index)}-right`,
        { turn: [0, 0, swing(0) + bend] },
        { turn: [0, 0, swing(0.4) + bend] },
      ),
    );
  }
  return addPoses(...poses);
}

/** Its poison claws: 1 is wide open, 0 is at rest, -1 is shut (the tips cross). */
function claws(open: number): Pose {
  return bothSides("claw-right", {
    turn: [0, 0, open > 0 ? 0.72 * open : 0.2 * open],
    move: [1.6 * Math.max(open, 0), 0, 0],
  });
}

/** The drops of venom at the tips of its claws. */
function venom(size: number): Pose {
  return bothSides("venom-right", { grow: size });
}

const look = (input: FigureInput, mood: Mood): Pose => face(input, mood, EYES);

/** It crawls: its head swings a little with its steps, its claws chew. */
function crawl(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  return addPoses(
    look(input, restMood(input)),
    feelers(input, 1.7 + fury, 0.13),
    claws(0.16 + 0.14 * wave(input.time, 1.4 + fury)),
    venom(0.75),
    { head: { turn: [0, 0, wave(input.time, 1.6) * 0.06] } },
  );
}

/** It runs: its feelers lie back, its claws are half open, its face is furious. */
function run(input: FigureInput): Pose {
  return addPoses(
    look(input, FURIOUS),
    feelers(input, 5, 0.08, -0.35),
    claws(0.45 + 0.12 * wave(input.time, 6)),
    venom(0.9),
    {
      head: { turn: [0, 0, wave(input.time, 4.5) * 0.07] },
      body: { grow: [0.97, 1.05, 1] },
    },
  );
}

/** It trembles before its run: it draws back, its claws open. */
function tense(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / CENTIPEDE.run.warnSeconds, 1);
  const quiver = wave(input.time, 22) * part;
  return addPoses(
    look(input, mixMood(ANGRY, FURIOUS, part)),
    feelers(input, 7, 0.1 * part, -0.3 * part),
    claws(0.2 + 0.6 * part + 0.05 * quiver),
    venom(0.8 + 0.2 * part),
    {
      body: {
        move: [0.9 * quiver, 3.5 * ease(part), 0],
        grow: [1 + 0.05 * part, 1 - 0.05 * part, 1],
      },
    },
  );
}

/** Its front part is up, `up` from 0 to 1: its claws open wide, its mouth opens. */
function raised(input: FigureInput, up: number, mood: Mood): Pose {
  return addPoses(
    look(input, mood),
    feelers(input, 2.4, 0.12, 0.28 * up),
    claws(0.15 + 0.85 * up + 0.05 * wave(input.time, 9) * up),
    venom(0.8 + 0.2 * up),
    {
      mouth: { grow: [0.6 + 0.6 * up, 0.5 + 1.1 * up, 1] },
      head: { grow: 1 + 0.06 * up, turn: [0, 0, wave(input.time, 1.1) * 0.07 * up] },
    },
  );
}

/** It rises before the venom. */
function rear(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / CENTIPEDE.venom.riseSeconds, 1);
  return addPoses(raised(input, ease(part * 1.3), mixMood(ANGRY, FURIOUS, part)), {
    body: { move: [wave(input.time, 18) * 0.7 * part, 0, 0] },
  });
}

/** It spits: its head jerks forward with each shot. */
function spit(input: FigureInput): Pose {
  const jerk = Math.max(wave(input.motionTime, 1 / CENTIPEDE.venom.everySeconds, 0.25), 0) ** 3;
  return addPoses(raised(input, 1, FURIOUS), {
    body: { move: [0, -2.4 * jerk, 0], grow: [1 - 0.03 * jerk, 1 + 0.04 * jerk, 1] },
  });
}

/** It is out of breath: its claws hang open, its body heaves. */
function gape(input: FigureInput): Pose {
  const heave = wave(input.time, 2.1);
  return addPoses(raised(input, 0.75, mixMood(ANGRY, DAZED, 0.45)), {
    body: { grow: [1 + 0.035 * heave, 1 - 0.02 * heave, 1] },
  });
}

/** It cries out: it rises high, shakes, and its claws tear wide open. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.25, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 17) * up;
  return addPoses(
    raised(input, up, mixMood(restMood(input), FURIOUS, up)),
    claws(0.35 * up + 0.07 * shake),
    {
      body: { move: [shake * 1.3, 0, 0], grow: 1 + 0.06 * up },
      mouth: { grow: 1 + 0.35 * up },
    },
  );
}

/** Curled up in its heap of leaves, it gnaws at a leaf, its eyes half shut. It has not seen Seven. */
function gnaw(input: FigureInput): Pose {
  const bite = Math.max(wave(input.time, 2.2), 0);
  return addPoses(
    look(input, mixMood(PROUD, DAZED, 0.8)),
    feelers(input, 0.6, 0.1, 0.2),
    claws(-0.25 - 0.5 * bite),
    venom(0),
    {
      head: { move: [0, -1.2 * bite, 0], turn: [0, 0, wave(input.time, 0.55) * 0.08] },
      leaf: { turn: [0, 0, wave(input.time, 1.1) * 0.07], move: [0, 1.2 * bite, 0] },
    },
  );
}

/** It sees Seven: its feelers stand up, its eyes go wide, its leaf falls, then its face turns furious. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = CENTIPEDE.entrance;
  const up = ease(Math.min(t / 0.18, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.5) / (noticeSeconds * 0.35), 0), 1));
  const falls = ease(Math.min(Math.max((t - 0.15) / 0.5, 0), 1));
  return addPoses(
    look(input, mixMood(SURPRISED, FURIOUS, anger)),
    feelers(input, 6, 0.05, 0.5 * up * (1 - anger) - 0.2 * anger),
    claws(0.5 * up + 0.3 * anger),
    venom(anger),
    {
      head: { grow: 1 + 0.08 * up * (1 - anger) },
      leaf: { grow: 1 - falls, move: [0, -8 * falls, -6 * falls], turn: [0, 0, 1.2 * falls] },
    },
  );
}

/** Its claws clash in the ring: they go too far and spring back. */
function bite(input: FigureInput): Pose {
  const t = input.motionTime;
  const shut = keys(
    [
      [0, 1],
      [0.06, -1.6],
      [0.18, -0.6],
      [0.3, -1],
    ],
    t,
  );
  const squash = 1 - ease(Math.min(t / 0.25, 1));
  return addPoses(
    look(input, mixMood(FURIOUS, SURPRISED, ease(Math.min(Math.max(t - 0.2, 0) / 0.15, 1)))),
    feelers(input, 4, 0.1, -0.3),
    claws(shut),
    venom(0.9),
    { body: { grow: [1 + 0.1 * squash, 1 - 0.1 * squash, 1], move: [0, -5 * squash, 0] } },
  );
}

/** It is dizzy: its head goes round, its claws hang, its feelers are limp, pale lights circle over it. */
function dizzy(input: FigureInput, lights: boolean): Pose {
  const { time } = input;
  return addPoses(
    look(input, { ...DAZED, pupil: 0.7 }),
    feelers(input, 0.9, 0.24, 0.25),
    claws(0.55 + 0.1 * wave(time, 1.2)),
    venom(0.7),
    {
      head: {
        turn: [0, 0, wave(time, 0.85) * 0.3],
        move: [wave(time, 0.85) * 3.4, wave(time, 0.85, 0.25) * 2.2, 0],
      },
      body: { turn: [0, 0, wave(time, 0.85, 0.1) * 0.1] },
    },
    lights ? { daze: { turn: [0, 0, time * 4.2] } } : {},
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "gnaw":
      return { parts: gnaw(input), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "roar":
      return { parts: roar(input, CENTIPEDE.roarSeconds), flash: 0 };
    case "tense":
      return { parts: tense(input), flash: 0 };
    case "run":
      return { parts: run(input), flash: 0 };
    case "rear":
      return { parts: rear(input), flash: 0 };
    case "spit":
      return { parts: spit(input), flash: 0 };
    case "gape":
      return { parts: gape(input), flash: 0 };
    case "bite":
      return { parts: bite(input), flash: 0 };
    case "reel":
      return { parts: dizzy(input, false), flash: 0 };
    case "dizzy":
      return { parts: dizzy(input, true), flash: 0 };
    case "death":
      return bossDeath(input, crawl(input));
    default:
      return { parts: crawl(input), flash: 0 };
  }
}

/** Its flinch after a hit (`hurt` from 1 to 0): its head jerks back, it squeezes its eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.6 * hurt, 0], turn: [0, 0, 0.06 * hurt] } },
    bothSides("lid-right", { move: [0, -5 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -1.6 * hurt, 0] }),
  );
}

/** The segments behind its head: in the game (`follower` is known there) they have no size. */
function trail(input: FigureInput): Pose {
  if (input.follower !== undefined)
    return Object.fromEntries(TRAIL.map(({ prefix }) => [`${prefix}place`, { grow: 0 }]));
  const poses = TRAIL.map(({ prefix }, index) => {
    const last = index === TRAIL.length - 1;
    const segment = segmentPose({
      ...input,
      gait: input.time * 0.6 - index * 0.17,
      wear: last ? 1 : 0,
      ripe: 0,
    });
    return Object.fromEntries(
      Object.entries(segment).map(([name, part]) => [`${prefix}${name}`, part]),
    );
  });
  return addPoses(...poses);
}

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(atRest(input.motion), trail(input), parts, flinch(input.hurt ?? 0), {
      figure: { grow: SIZE },
    }),
    // A part of the flash of the other bosses: its face stays clear under a stream of hits.
    flash: 0.5 * bossFlash(flash, input),
  };
}

export const centipede: Figure = {
  name: "centipede",
  label: "Riesen-Hundertfüßer",
  spec: { root, shine: 0.45 },
  motions: [
    { name: "crawl", label: "Laufen", seconds: null },
    { name: "gnaw", label: "Blatt nagen", seconds: null },
    { name: "notice", label: "Bemerken", seconds: CENTIPEDE.entrance.noticeSeconds },
    { name: "roar", label: "Schrei", seconds: CENTIPEDE.roarSeconds },
    { name: "tense", label: "Lauern", seconds: CENTIPEDE.run.warnSeconds },
    { name: "run", label: "Rennen", seconds: null },
    { name: "rear", label: "Aufrichten", seconds: CENTIPEDE.venom.riseSeconds },
    { name: "spit", label: "Gift spucken", seconds: null },
    { name: "gape", label: "Außer Atem", seconds: null },
    { name: "bite", label: "Zubeißen", seconds: CENTIPEDE.coil.biteSeconds },
    { name: "reel", label: "Taumeln", seconds: null },
    { name: "dizzy", label: "Schwindelig", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
