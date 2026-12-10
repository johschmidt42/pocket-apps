import { GIANT_CUTTER } from "../content/minibosses.ts";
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
import {
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type LeafShape,
  type Part,
} from "./model.ts";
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

// The giant leafcutter ("Riesen-Blattschneiderin"), a prototype of a mini boss: a soldier of the leafcutter ants (Atta).
// As the real soldiers, she has a huge head with two lobes and spines at its back, and spines on her thorax. Her jaws
// are long and thin and cross as the blades of scissors. As real leafcutters do, she holds a big jagged piece of a
// leaf high in her jaws by its stem: it floats over her body with a clear gap (no leaf touches her body: the user found
// the leaves that cut into her body ugly), and it sways as she flies. Before a throw, a fan of sharp leaf blades shows
// in her jaws. She has the face of the bosses (`boss-face.ts`). See `GIANT_CUTTER`.

const HEAD = "#b4562a";
const RIDGE = "#7a3414";
const BODY = "#8f3f1c";
const GASTER = "#4e2412";
const LEG = "#5a2a12";
const JAW = "#2b1a12";
const EDGE = "#e4ddcc";
const WING = "#eaf2ea";
const BROW = "#3b120a";
const MOUTH = "#3a0e08";
const LEAF = "#7fbf4a";
const STEM = "#4e7a2a";
const BLADE = "#b4e67a";

/** The figure is this much larger than the flying ant: its radius in the sim is much larger. */
const SIZE = 3;

/** A leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.4, length: 11 },
    shapeAt: [0, 6, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 12, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.2, length: 11 },
        shapeAt: [0, 6, 0],
        color: LEG,
      },
    ],
  };
}

/** A sharp spine that points up and out from its joint. */
function spine(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name,
    at,
    turn: [0.5, 0, turn],
    shape: { kind: "cone", radius: 1.6, length },
    shapeAt: [0, length / 2, 0],
    color: RIDGE,
    outline: false,
  };
}

/**
 * A jaw as one blade of a pair of scissors: long and thin, dark, with a pale sharp edge and fine teeth on its inner
 * side. It points down and in: the two jaws cross under the face.
 */
const JAW_RIGHT: Part = {
  name: "jaw-right",
  at: [6.5, 2, 12.5],
  turn: [0, 0, -0.5],
  shape: { kind: "sphere", size: [2.8, 15, 2.6] },
  shapeAt: [0, -13, 0],
  color: JAW,
  shine: 0.8,
  parts: [
    {
      name: "jaw-edge-right",
      at: [-1.9, -13, 1.2],
      shape: { kind: "capsule", radius: 0.55, length: 22 },
      color: EDGE,
      surface: "flat",
      outline: false,
    },
    {
      name: "jaw-tip-right",
      at: [-0.4, -27, 0],
      turn: [0, 0, -0.35],
      shape: { kind: "cone", radius: 1.6, length: 6 },
      shapeAt: [0, -2, 0],
      shapeTurn: [0, 0, Math.PI],
      color: JAW,
      outline: false,
    },
    ...[-8, -13, -18].map((y, index): Part => ({
      name: `tooth-${String(index)}-right`,
      at: [-2.4, y, 0],
      turn: [0, 0, 1.4],
      shape: { kind: "cone", radius: 0.9, length: 2.4 },
      shapeAt: [0, 1, 0],
      color: EDGE,
      outline: false,
    })),
  ],
};

/**
 * The height of the leaf over the crossing of her jaws: higher than her head and her body, so that it never touches
 * them, also when her head bends.
 */
const LEAF_LIFT = 20;

/**
 * The big piece of a leaf that she holds high in her jaws (head-local): a short stem from the crossing of her jaws up
 * to the leaf, and the leaf, which points away from her head (down in the picture) and floats over her body. Its edge
 * is jagged: she cut it out of a leaf. The view sways it (`hover()`).
 */
const LEAF_PART: Part = {
  name: "leaf",
  at: [0, -20, 12],
  parts: [
    {
      name: "leaf-stem",
      at: [0, 0, LEAF_LIFT / 2],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "capsule", radius: 0.9, length: LEAF_LIFT },
      color: STEM,
      outline: false,
      flash: false,
    },
    {
      name: "leaf-blade",
      at: [0, 0, LEAF_LIFT],
      turn: [0, 0, -Math.PI / 2],
      shape: leafShape(46, 19, 4),
      color: LEAF,
      shine: 0,
      flash: false,
    },
  ],
};

/** A leaf shape: a blade along +x from its base, cupped, with bites out of its edge where she cut it. */
function leafShape(length: number, width: number, bites: number): LeafShape {
  return {
    kind: "leaf",
    length,
    width,
    fold: 0.35,
    curl: 0.25,
    bites: Array.from({ length: bites }, (_, index) => ({
      at: (index + 1) / (bites + 1),
      side: index % 2 === 0 ? 1 : -1,
      radius: width * 0.45,
      depth: 0.45,
    })),
  };
}

/** The sharp leaf blades that she fans out in her jaws before a throw. They show only then (see `pose()`). */
const BLADES: Part[] = [-0.55, 0, 0.55].map((turn, index): Part => ({
  name: `blade-${String(index)}`,
  at: [0, -15, 21],
  turn: [0, 0, -Math.PI / 2 + turn],
  shape: leafShape(24, 4.5, 0),
  color: BLADE,
  flash: false,
}));

/** The names of the blades, to hide them. */
const BLADE_NAMES = BLADES.map((blade) => blade.name);

/**
 * Her huge head: two lobes at its back with a spine and a small piece of leaf on each, the eyes of the bosses, steep brows, long feelers, the
 * scissor jaws and the leaf.
 */
const HEAD_PART: Part = {
  name: "head",
  at: [0, 7, 1],
  shape: { kind: "sphere", size: [18, 15, 13] },
  shapeAt: [0, 13, 4],
  color: HEAD,
  shine: 0.5,
  parts: [
    ...pair({
      name: "lobe-right",
      at: [9, 23, 3],
      shape: { kind: "sphere", size: [9.5, 8.5, 9] },
      color: HEAD,
      shine: 0.5,
      parts: [spine("lobe-spine-right", [4, 4, 3], -0.6, 9)],
    }),
    ...pair(bossEye([7.4, 15, 14.6], HEAD, 0.7)),
    ...pair({
      name: "brow-right",
      at: [7.8, 21.4, 15.8],
      turn: [0, 0, -1.1],
      shape: { kind: "capsule", radius: 1.7, length: 8.5 },
      color: BROW,
      outline: false,
    }),
    // The groove down the middle of the head, between the lobes.
    {
      name: "groove",
      at: [0, 25, 14],
      shape: { kind: "capsule", radius: 0.7, length: 9 },
      color: RIDGE,
      outline: false,
    },
    {
      name: "mouth",
      at: [0, 0, 15.5],
      shape: { kind: "sphere", size: [6, 3, 2] },
      color: MOUTH,
      outline: false,
    },
    ...pair(JAW_RIGHT),
    LEAF_PART,
    ...BLADES,
    ...pair({
      name: "feeler-right",
      at: [9, 19, 9],
      turn: [-0.2, 0, -0.85],
      shape: { kind: "capsule", radius: 1.1, length: 14 },
      shapeAt: [0, 7.5, 0],
      color: LEG,
      parts: [
        {
          name: "feeler-end-right",
          at: [0, 15, 0],
          turn: [0.4, 0, 1.2],
          shape: { kind: "capsule", radius: 0.95, length: 15 },
          shapeAt: [0, 8, 0],
          color: LEG,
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
      parts: [
        ...pair({
          name: "wing-right",
          at: [4, 4, -6],
          turn: [0, 0, -1.1],
          shape: { kind: "sphere", size: [6.5, 18, 0.5] },
          shapeAt: [0, 17, 0],
          color: WING,
          surface: "wing",
        }),
        ...pair({
          name: "wing-small-right",
          at: [4, 1, -6.5],
          turn: [0, 0, -1.8],
          shape: { kind: "sphere", size: [4.5, 12, 0.5] },
          shapeAt: [0, 11, 0],
          color: WING,
          surface: "wing",
        }),
        {
          name: "thorax",
          shape: { kind: "sphere", size: [8, 10, 8] },
          color: BODY,
          shine: 0.6,
          parts: [
            ...pair(spine("spine-front-right", [5, 4, 5], -0.7, 7)),
            ...pair(spine("spine-back-right", [4, -5, 5], -1.3, 6)),
          ],
        },
        {
          name: "waist",
          at: [0, -10.5, 0],
          shape: { kind: "sphere", size: [3, 3, 3] },
          color: BODY,
        },
        {
          name: "gaster",
          at: [0, -12, 0],
          shape: { kind: "sphere", size: [10, 11.5, 9.5] },
          shapeAt: [0, -11, 1.5],
          color: GASTER,
          shine: 0.8,
        },
        ...pair(leg("front", [6.5, 4, 4.5], -2.1, 1.2)),
        ...pair(leg("mid", [7.5, -1, 2.5], -1.75, -1)),
        ...pair(leg("rear", [6.5, -6, 1], -2.5, -0.6)),
        HEAD_PART,
      ],
    },
  ],
};

/** The beat of her wings, the swing of her legs and her feelers: she hovers. All motions lie on top of it. */
function hover(input: FigureInput, wingsPerSecond = 12): Pose {
  const { time } = input;
  const [side] = input.lean;
  const wing = (phase: number): PartPose => ({
    turn: [
      0,
      wave(time, wingsPerSecond, phase) * 0.55,
      wave(time, wingsPerSecond, phase + 0.25) * 0.12,
    ],
  });
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    {
      body: { move: [0, wave(time, 1.2) * 2, 0], turn: [0, 0, -side * 0.3] },
      head: { turn: [0.1, 0, wave(time, 0.6) * 0.03] },
      gaster: { turn: [wave(time, 1.2, 0.3) * 0.07, 0, 0] },
      mouth: { grow: 0 },
      // Her leaf sways on its stem as she flies, and it trails a little behind her turns.
      leaf: {
        turn: [
          wave(time, 0.9) * 0.05,
          wave(time, 0.7, 0.3) * 0.06,
          wave(time, 0.55) * 0.14 + side * 0.25,
        ],
      },
    },
    bothSides("wing-right", wing(0)),
    bothSides("wing-small-right", wing(0.15)),
    bothSides("feeler-right", swing(1.4, 0, 0.12), swing(1.4, 0.35, 0.12)),
    bothSides("feeler-end-right", swing(1.4, 0.2, 0.16), swing(1.4, 0.55, 0.16)),
    bothSides("leg-front-right", swing(1.8, 0, 0.1), swing(1.8, 0.5, 0.1)),
    bothSides("leg-mid-right", swing(1.8, 0.2, 0.12), swing(1.8, 0.7, 0.12)),
    bothSides("leg-rear-right", swing(1.8, 0.4, 0.12), swing(1.8, 0.9, 0.12)),
  );
}

/** Her jaws open and close as scissors: `open` from -0.2 (crossed hard) to 1 (wide open). */
function jaws(open: number): Pose {
  return bothSides("jaw-right", { turn: [0, 0, 0.55 * open] });
}

/** Her jaws snip a little at the leaf. In her anger, faster. */
function snip(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  return jaws(0.08 + 0.08 * Math.max(wave(input.time, 1.1 + 2.5 * fury), 0));
}

/** The leaf is gone from her jaws (she dropped it, or it flies in her whirl). */
const NO_LEAF: Pose = { leaf: { grow: 0 } };

/** She sits on the floor: her wings lie still on her back, her legs rest. */
function sit(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    {
      body: { move: [0, wave(time, 0.5) * 0.8, 0] },
      gaster: { turn: [wave(time, 0.5, 0.3) * 0.04, 0, 0] },
      mouth: { grow: 0 },
    },
    bothSides("wing-right", { turn: [0, 0, 0.5] }),
    bothSides("wing-small-right", { turn: [0, 0, 0.65] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 0.8) * 0.12] },
      { turn: [0, 0, wave(time, 0.8, 0.4) * 0.12] },
    ),
    bothSides("leg-front-right", { turn: [0, 0, 0.35] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.2] }),
  );
}

/**
 * She sits on the floor and cuts her leaf, content: her head turns along the edge of the leaf, her jaws snip fast. She
 * has not seen Seven: her eyes are half shut.
 */
function cutLeaf(input: FigureInput): Pose {
  const { time } = input;
  const snipping = Math.max(wave(time, 3.4), 0);
  return addPoses(
    sit(input),
    face(input, mixMood(PROUD, DAZED, 0.55), 0.7),
    {
      head: { turn: [0.2, 0, wave(time, 0.45) * 0.12] },
      leaf: { turn: [0, 0, wave(time, 0.45) * 0.1] },
    },
    jaws(0.1 + 0.35 * snipping),
  );
}

/** She sees Seven: her head snaps up, her eyes go wide, her leaf falls, and her face turns furious. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = GIANT_CUTTER.entrance;
  const up = ease(Math.min(t / 0.18, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.45) / (noticeSeconds * 0.4), 0), 1));
  const drop = ease(Math.min(Math.max((t - 0.15) / 0.25, 0), 1));
  return addPoses(
    sit(input),
    face(input, mixMood(SURPRISED, FURIOUS, anger), 0.7),
    {
      head: { turn: [-0.25 * up, 0, 0], grow: 1 + 0.05 * up * (1 - anger) },
      leaf: { grow: 1 - drop, move: [0, -8 * drop, 0] },
    },
    jaws(0.6 * up * (1 - anger)),
    bothSides("feeler-right", { turn: [0.4 * up, 0, -0.3 * up] }),
  );
}

/** She lifts off the floor: her wings beat fast, her legs hang down, she glares at Seven. */
function rise(input: FigureInput): Pose {
  return addPoses(
    hover(input, 20),
    face(input, FURIOUS, 0.7),
    NO_LEAF,
    { body: { turn: [-0.15, 0, 0] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.4] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.4] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.5] }),
  );
}

/** At rest on her line: she hovers, proud (angry in phase 2 and 3), and snips at her leaf. */
function idle(input: FigureInput): Pose {
  return addPoses(hover(input), face(input, restMood(input), 0.7), snip(input));
}

/** She cries out: head up, jaws wide apart, mouth open, feelers back. */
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
    hover(input, 16),
    face(input, mixMood(restMood(input), FURIOUS, up), 0.7),
    NO_LEAF,
    {
      body: { move: [shake * 2, 5 * up, 0] },
      head: { turn: [-0.35 * up, 0, shake * 0.04], grow: 1 + 0.06 * up },
      mouth: { grow: [1 + 0.4 * up, 1 + 2.4 * up, 1] },
    },
    jaws(1.1 * up),
    bothSides("feeler-right", { turn: [0.5 * up, 0, -0.35 * up] }),
    bothSides("leg-front-right", { turn: [0, 0, 1 * up] }),
  );
}

/** She fans out her leaf blades: her jaws open wide, the blades spread and tremble, her head swings back. */
function wind(input: FigureInput): Pose {
  const open = ease(Math.min(input.motionTime / 0.3, 1));
  const tremble = wave(input.time, 24) * open;
  const fan = (turn: number): PartPose => ({
    grow: open,
    turn: [0, 0, turn * open + tremble * 0.04],
  });
  return addPoses(
    hover(input, 15),
    face(input, mixMood(ANGRY, FURIOUS, open), 0.7),
    NO_LEAF,
    { head: { turn: [-0.3 * open, 0, tremble * 0.03] }, body: { move: [tremble * 0.6, 0, 0] } },
    { "blade-0": fan(-0.25), "blade-1": fan(0), "blade-2": fan(0.25) },
    jaws(0.9 * open),
    bothSides("feeler-right", { turn: [0, 0, 0.35 * open] }),
  );
}

/** She throws: her head snaps forward, her jaws snap shut, the blades are gone. */
function throwBlades(input: FigureInput): Pose {
  const snap = 1 - ease(Math.min(input.motionTime / 0.3, 1));
  return addPoses(
    hover(input, 15),
    face(input, FURIOUS, 0.7),
    NO_LEAF,
    { head: { turn: [0.4 * snap, 0, 0], grow: 1 + 0.05 * snap } },
    jaws(-0.2 * snap),
  );
}

/**
 * She cuts new blades from the leaf in her jaws: her head bends back, her jaws snip fast, the leaf shakes. Her face is
 * busy, not on guard: her weak spot.
 */
function recut(input: FigureInput): Pose {
  const bend = ease(Math.min(input.motionTime / 0.25, 1));
  const snipping = Math.max(wave(input.time, 7), 0);
  const shake = wave(input.time, 9) * bend;
  return addPoses(
    hover(input, 10),
    face(input, mixMood(ANGRY, DAZED, 0.35), 0.7),
    {
      head: { turn: [-0.5 * bend, 0, wave(input.time, 1.5) * 0.08] },
      leaf: { turn: [shake * 0.06, shake * 0.05, shake * 0.08] },
    },
    jaws(0.1 + 0.55 * snipping),
    bothSides("leg-front-right", { turn: [0, 0, 0.5 * bend] }),
  );
}

/** She spins in her whirl: her body turns round and round, her legs and her jaws spread out. */
function spin(input: FigureInput): Pose {
  const speed = Math.min(input.motionTime / 0.5, 1);
  return addPoses(
    hover(input, 22),
    face(input, FURIOUS, 0.7),
    NO_LEAF,
    { body: { turn: [0, 0, input.motionTime * 2 * Math.PI * 1.6 * speed] } },
    jaws(0.8),
    bothSides("leg-front-right", { turn: [0, 0, -0.4] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.4] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.4] }),
  );
}

/** Dizzy after her whirl: her eyes half shut, her head and her body wobble, her feelers hang down. */
function dizzy(input: FigureInput): Pose {
  const wobble = wave(input.time, 0.9);
  const slow = Math.max(1 - input.motionTime / 0.5, 0);
  return addPoses(
    hover(input, 7),
    face(input, DAZED, 0.7),
    NO_LEAF,
    {
      head: { turn: [0.2, 0, 0.16 * wobble] },
      body: { turn: [0, 0, 0.08 * wobble + slow * 1.2] },
    },
    jaws(0.3),
    bothSides("feeler-right", { turn: [-0.5, 0, -0.4] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "cutleaf":
      return { parts: cutLeaf(input), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "rise":
      return { parts: rise(input), flash: 0 };
    case "roar":
      return { parts: roar(input, GIANT_CUTTER.roarSeconds), flash: 0 };
    case "wind":
      return { parts: wind(input), flash: 0 };
    case "throw":
      return { parts: throwBlades(input), flash: 0 };
    case "recut":
      return { parts: recut(input), flash: 0 };
    case "spin":
      return { parts: spin(input), flash: 0 };
    case "dizzy":
      return { parts: dizzy(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { turn: [-0.2 * hurt, 0, 0.08 * hurt] }, thorax: { turn: [-0.06 * hurt, 0, 0] } },
    bothSides("lid-right", { move: [0, -6 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -2 * hurt, 0] }),
  );
}

/** The blades show only while she fans them out: else they are gone. */
const NO_BLADES: Pose = Object.fromEntries(BLADE_NAMES.map((name) => [name, { grow: 0 }]));

/** The pose with her size. A hit flashes her white and makes her flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const blades = input.motion === "wind" ? {} : NO_BLADES;
  return {
    parts: addPoses(parts, blades, flinch(input.hurt ?? 0), { figure: { grow: SIZE } }),
    flash: bossFlash(flash, input),
  };
}

export const giantCutter: Figure = {
  name: "giantcutter",
  label: "Riesen-Blattschneiderin",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "cutleaf", label: "Blatt schneiden", seconds: null },
    { name: "notice", label: "Bemerken", seconds: GIANT_CUTTER.entrance.noticeSeconds },
    { name: "rise", label: "Abheben", seconds: null },
    { name: "roar", label: "Schrei", seconds: GIANT_CUTTER.roarSeconds },
    { name: "wind", label: "Klingen fächern", seconds: GIANT_CUTTER.throw.windSeconds },
    { name: "throw", label: "Werfen", seconds: 0.5 },
    { name: "recut", label: "Klingen schneiden", seconds: GIANT_CUTTER.throw.recutSeconds },
    { name: "spin", label: "Wirbel", seconds: null },
    { name: "dizzy", label: "Schwindlig", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
