import { BULLET_ANT } from "../content/minibosses.ts";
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

// The bullet ant ("Patronenameise", Paraponera clavata), a prototype of a mini boss: the ant with the most painful
// sting in the world. Big and glossy black, with a long head and red-brown toothed jaws, a hump on her thorax, a big
// node at her waist and a heavy back part with a long red sting. Smoky wings lie over her back. The player sees her from
// above: her head points along her way, and the view turns her (`seenFromAbove`). She has the face of the bosses on top
// of her head (`boss-face.ts`). See `BULLET_ANT`.

const HEAD = "#2c1614";
const BODY = "#1d1211";
const LEG = "#3a2018";
const JAW = "#7a2e18";
const TOOTH = "#c9b49a";
const STING = "#6b1e14";
const VENOM = "#ff7ab8";
const WING = "#8d939c";
const BROW = "#0d0606";
const MOUTH = "#4a0c0a";

/** The figure is this much larger than the flying ant. */
const SIZE = 2.7;

/** A long leg of three parts that reaches out to the side. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.5, length: 11 },
    shapeAt: [0, 6, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 12, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.2, length: 12 },
        shapeAt: [0, 6.5, 0],
        color: LEG,
      },
    ],
  };
}

/** A jaw: a wide blade that points forward and in, with pale teeth on its inner edge. */
const JAW_RIGHT: Part = {
  name: "jaw-right",
  at: [3.8, 9.5, 1.5],
  turn: [0, 0, 0.35],
  shape: { kind: "sphere", size: [3.2, 9, 2.6] },
  shapeAt: [0, 7, 0],
  color: JAW,
  parts: [0, 1, 2].map((index): Part => ({
    name: `tooth-${String(index)}-right`,
    at: [-2, 4 + index * 3, 0.5],
    turn: [0, 0, 1.3],
    shape: { kind: "cone", radius: 0.8, length: 2.2 },
    shapeAt: [0, 1, 0],
    color: TOOTH,
    outline: false,
  })),
};

/** Her long head: the eyes of the bosses on its top, steep brows, the jaws in front and elbowed feelers. */
const HEAD_PART: Part = {
  name: "head",
  at: [0, 14, 1],
  shape: { kind: "sphere", size: [10.5, 12, 8.5] },
  shapeAt: [0, 6, 0],
  color: HEAD,
  shine: 0.9,
  parts: [
    ...pair(bossEye([5.2, 7, 6.6], HEAD, 0.55)),
    ...pair({
      name: "brow-right",
      at: [5.2, 11.4, 7.6],
      turn: [0, 0, -1.15],
      shape: { kind: "capsule", radius: 1.3, length: 6.5 },
      color: BROW,
      outline: false,
    }),
    {
      name: "mouth",
      at: [0, 15.5, 3],
      shape: { kind: "sphere", size: [4, 2.2, 2] },
      color: MOUTH,
      outline: false,
    },
    ...pair(JAW_RIGHT),
    ...pair({
      name: "feeler-right",
      at: [4, 15, 3],
      turn: [0, 0, -0.75],
      shape: { kind: "capsule", radius: 1, length: 11 },
      shapeAt: [0, 6, 0],
      color: LEG,
      parts: [
        {
          name: "feeler-end-right",
          at: [0, 12, 0],
          turn: [0, 0, 1.15],
          shape: { kind: "capsule", radius: 1.1, length: 11 },
          shapeAt: [0, 6, 0],
          color: LEG,
        },
      ],
    }),
  ],
};

/** Her heavy back part with the long sting at its end, and a drop of venom on its tip. */
const GASTER_PART: Part = {
  name: "gaster",
  at: [0, -13, 1],
  shape: { kind: "sphere", size: [10, 13, 8.5] },
  shapeAt: [0, -11, 0],
  color: BODY,
  shine: 1,
  parts: [
    {
      name: "sting",
      at: [0, -23, 0],
      shape: { kind: "cone", radius: 2, length: 10 },
      shapeAt: [0, -4, 0],
      shapeTurn: [0, 0, Math.PI],
      color: STING,
      outline: false,
      parts: [
        {
          name: "venom",
          at: [0, -9.5, 0.5],
          shape: { kind: "sphere", size: [1.8, 2.2, 1.8] },
          color: VENOM,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        {
          name: "thorax",
          shape: { kind: "sphere", size: [7, 11, 7] },
          shapeAt: [0, 2, 0],
          color: BODY,
          shine: 0.9,
          parts: [
            {
              name: "hump",
              at: [0, -3, 5],
              shape: { kind: "sphere", size: [4.5, 5, 3.5] },
              color: BODY,
              shine: 0.9,
            },
          ],
        },
        {
          name: "node",
          at: [0, -9, 1.5],
          shape: { kind: "sphere", size: [4.5, 4, 5] },
          color: BODY,
          shine: 0.9,
        },
        GASTER_PART,
        ...pair(leg("front", [5, 5, 0], -1.3, 1.1)),
        ...pair(leg("mid", [5.5, 0, 0], -1.75, -0.55)),
        ...pair(leg("rear", [5, -5, 0], -2.3, -0.5)),
        // The wings lie folded over her back, on top of her body.
        ...pair({
          name: "wing-right",
          at: [2, 2, 7.5],
          turn: [0, 0, -2.85],
          shape: { kind: "sphere", size: [5, 17, 0.5] },
          shapeAt: [0, 16, 0],
          color: WING,
          surface: "wing",
        }),
        HEAD_PART,
      ],
    },
  ],
};

/** The beat of her wings and the swing of her legs and feelers: she flies. All motions lie on top of it. */
function fly(input: FigureInput, wingsPerSecond = 16): Pose {
  const { time } = input;
  const wing = (phase: number): PartPose => ({
    turn: [
      0,
      wave(time, wingsPerSecond, phase) * 0.6,
      0.35 + wave(time, wingsPerSecond, phase + 0.25) * 0.15,
    ],
  });
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    {
      gaster: { turn: [wave(time, 1.6, 0.3) * 0.06, 0, wave(time, 0.8) * 0.05] },
      mouth: { grow: 0 },
    },
    bothSides("wing-right", wing(0), wing(0.05)),
    bothSides("feeler-right", swing(1.8, 0, 0.15), swing(1.8, 0.35, 0.15)),
    bothSides("leg-front-right", swing(2.4, 0, 0.12), swing(2.4, 0.5, 0.12)),
    bothSides("leg-mid-right", swing(2.4, 0.2, 0.14), swing(2.4, 0.7, 0.14)),
    bothSides("leg-rear-right", swing(2.4, 0.4, 0.14), swing(2.4, 0.9, 0.14)),
  );
}

/** Her jaws: `open` from 0 (closed) to 1 (wide open). */
function jaws(open: number): Pose {
  return bothSides("jaw-right", { turn: [0, 0, -0.6 * open] });
}

/** No drop of venom on her sting. */
const DRY: Pose = { venom: { grow: 0 } };

/** The parts of her that the dark of her burrow hides: all but her head, her eyes and her feelers. */
const BURIED = [
  "thorax",
  "node",
  "gaster",
  "wing-right",
  "wing-left",
  "jaw-right",
  "jaw-left",
  "leg-front-right",
  "leg-front-left",
  "leg-mid-right",
  "leg-mid-left",
  "leg-rear-right",
  "leg-rear-left",
];

/**
 * How far she is out of her burrow, from 0 (only her head shows, deep in the hole) to 1 (all of her). Her head sits in
 * the middle of the hole: her body is under it, in the dark.
 */
function inBurrow(out: number): Pose {
  const grow = Math.max(out, 0.001);
  return addPoses(
    Object.fromEntries(BURIED.map((name) => [name, { grow }])),
    { body: { move: [0, -20 * (1 - out), -6 * (1 - out)] }, mouth: { grow: 0 } },
    DRY,
  );
}

/**
 * She lurks in her burrow: only her feelers and her evil eyes show in the dark. Her feelers twitch and feel the air.
 * She has not seen Seven yet.
 */
function lurk(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    inBurrow(0),
    face(input, mixMood(PROUD, FURIOUS, 0.5), 0.55),
    { head: { turn: [0, 0, wave(time, 0.4) * 0.12] } },
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 3.1) * 0.25 + wave(time, 0.7) * 0.2] },
      { turn: [0, 0, wave(time, 2.7, 0.4) * 0.25 + wave(time, 0.6, 0.2) * 0.2] },
    ),
  );
}

/** She sees Seven: her eyes go wide, then furious; her feelers point at him. She is still in her burrow. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = BULLET_ANT.entrance;
  const up = ease(Math.min(t / 0.18, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.45) / (noticeSeconds * 0.4), 0), 1));
  return addPoses(
    inBurrow(0.15 * anger),
    face(input, mixMood(SURPRISED, FURIOUS, anger), 0.55),
    {
      head: { grow: 1 + 0.08 * up * (1 - anger), move: [wave(input.time, 18) * anger * 0.6, 0, 0] },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.35 * up] }),
  );
}

/** She bursts out of her burrow: her body comes out of the dark in a moment, her wings beat fast, she glares. */
function rise(input: FigureInput): Pose {
  const out = ease(Math.min(0.15 + input.motionTime / 0.3, 1));
  return addPoses(fly(input, 22), inBurrow(out), face(input, FURIOUS, 0.55), jaws(0.4 * out));
}

/** She stalks Seven: she flies, proud (angry in phase 2 and 3), her jaws work. */
function idle(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  return addPoses(
    fly(input),
    face(input, restMood(input), 0.55),
    DRY,
    jaws(0.2 + 0.2 * Math.max(wave(input.time, 1.3 + 2 * fury), 0)),
  );
}

/** She cries out: her head lifts, her jaws open wide, her sting quivers. */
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
    fly(input, 20),
    face(input, mixMood(restMood(input), FURIOUS, up), 0.55),
    {
      head: { turn: [-0.3 * up, 0, shake * 0.05], grow: 1 + 0.08 * up },
      mouth: { grow: [1 + 0.5 * up, 1 + 2 * up, 1] },
      gaster: { turn: [-0.3 * up, 0, shake * 0.08] },
    },
    jaws(1.1 * up),
    bothSides("feeler-right", { turn: [0, 0, 0.4 * up] }),
  );
}

/** She crouches and aims her sprint: her body gets short, her legs pull in, she quivers. */
function aim(input: FigureInput): Pose {
  const down = ease(Math.min(input.motionTime / 0.35, 1));
  const quiver = wave(input.time, 26) * down;
  return addPoses(
    fly(input, 24),
    face(input, FURIOUS, 0.55),
    DRY,
    { body: { grow: [1 + 0.08 * down, 1 - 0.1 * down, 1], move: [quiver * 0.8, -2 * down, 0] } },
    jaws(0.9 * down),
    bothSides("leg-front-right", { turn: [0, 0, 0.5 * down] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.5 * down] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.4 * down] }),
    bothSides("feeler-right", { turn: [0, 0, -0.3 * down] }),
  );
}

/** Her sprint: stretched long, her legs swept back, her wings a blur, her jaws open in front. */
function sprint(input: FigureInput): Pose {
  return addPoses(
    fly(input, 34),
    face(input, FURIOUS, 0.55),
    DRY,
    { body: { grow: [0.92, 1.14, 1] } },
    jaws(1),
    bothSides("leg-front-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.6] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.5] }),
    bothSides("feeler-right", { turn: [0, 0, -0.4] }),
  );
}

/** She brakes and turns between two sprints: her legs reach forward, her back part swings. */
function turn(input: FigureInput): Pose {
  const swing = 1 - ease(Math.min(input.motionTime / 0.3, 1));
  return addPoses(
    fly(input, 24),
    face(input, FURIOUS, 0.55),
    DRY,
    { gaster: { turn: [0, 0, 0.4 * swing] } },
    jaws(0.6),
    bothSides("leg-front-right", { turn: [0, 0, 0.6 * swing] }),
  );
}

/** She pants after her sprints: her eyes half shut, her back part pumps, her jaws hang open. */
function pant(input: FigureInput): Pose {
  const pump = Math.max(wave(input.time, 2.4), 0);
  return addPoses(
    fly(input, 8),
    face(input, mixMood(ANGRY, DAZED, 0.65), 0.55),
    DRY,
    {
      gaster: { grow: [1 + 0.07 * pump, 1 + 0.04 * pump, 1 + 0.07 * pump] },
      mouth: { grow: [1.2, 1 + 1.2 * pump, 1] },
      head: { turn: [0.1, 0, wave(input.time, 0.7) * 0.08] },
    },
    jaws(0.7),
    bothSides("feeler-right", { turn: [0, 0, 0.4] }),
  );
}

/** She turns her back on Seven and lifts her back part: her sting points at him, a drop of venom swells on it. */
function rear(input: FigureInput): Pose {
  const lift = ease(Math.min(input.motionTime / BULLET_ANT.salvo.rearSeconds, 1));
  return addPoses(
    fly(input, 18),
    face(input, FURIOUS, 0.55),
    {
      gaster: { turn: [-0.35 * lift, 0, 0], grow: 1 + 0.06 * lift },
      sting: { grow: [1, 1 + 0.3 * lift, 1] },
      venom: { grow: 0.6 + 0.8 * lift },
    },
    jaws(0.5),
  );
}

/** Her salvo: her back part jerks with each shot. */
function spray(input: FigureInput): Pose {
  const jerk = Math.max(wave(input.time, 1 / BULLET_ANT.salvo.shotGapSeconds), 0);
  return addPoses(
    fly(input, 18),
    face(input, FURIOUS, 0.55),
    {
      gaster: { turn: [-0.35 + 0.12 * jerk, 0, 0], grow: 1.06 - 0.05 * jerk },
      sting: { grow: [1, 1.3, 1] },
      venom: { grow: 1.2 * jerk },
    },
    jaws(0.5),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "lurk":
      return { parts: lurk(input), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "rise":
      return { parts: rise(input), flash: 0 };
    case "roar":
      return { parts: roar(input, BULLET_ANT.roarSeconds), flash: 0 };
    case "aim":
      return { parts: aim(input), flash: 0 };
    case "sprint":
      return { parts: sprint(input), flash: 0 };
    case "turn":
      return { parts: turn(input), flash: 0 };
    case "pant":
      return { parts: pant(input), flash: 0 };
    case "rear":
      return { parts: rear(input), flash: 0 };
    case "spray":
      return { parts: spray(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { turn: [-0.2 * hurt, 0, 0.1 * hurt] }, gaster: { turn: [0.15 * hurt, 0, 0] } },
    bothSides("lid-right", { move: [0, -5 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -1.5 * hurt, 0] }),
  );
}

/** The pose with her size. A hit flashes her white and makes her flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(parts, flinch(input.hurt ?? 0), { figure: { grow: SIZE } }),
    flash: bossFlash(flash, input),
  };
}

export const bulletAnt: Figure = {
  name: "bulletant",
  label: "Patronenameise",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "lurk", label: "Lauern", seconds: null },
    { name: "notice", label: "Bemerken", seconds: BULLET_ANT.entrance.noticeSeconds },
    { name: "rise", label: "Abheben", seconds: null },
    { name: "roar", label: "Schrei", seconds: BULLET_ANT.roarSeconds },
    { name: "aim", label: "Zielen", seconds: BULLET_ANT.sprint.aimSeconds },
    { name: "sprint", label: "Sprint", seconds: null },
    { name: "turn", label: "Wenden", seconds: BULLET_ANT.sprint.turnSeconds },
    { name: "pant", label: "Keuchen", seconds: null },
    { name: "rear", label: "Stachel heben", seconds: BULLET_ANT.salvo.rearSeconds },
    { name: "spray", label: "Giftsalve", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
