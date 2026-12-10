import { SEED_CRACKER } from "../content/enemies.ts";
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

// The seed cracker ("Körnerknacker"), the mini boss of chapter 1: a major worker of the harvester ants (Messor). As the
// real majors, it has a huge head with huge jaws, made to crack seeds: red-brown, with fine ridges, on a black body.
// It holds a golden grain in its jaws. It has the face of the bosses (`boss-face.ts`). See `SEED_CRACKER`.

const HEAD = "#a3401f";
const RIDGE = "#7a2a12";
const BODY = "#241615";
const LEG = "#3a1c12";
const JAW = "#7a2e16";
const WING = "#e9eff6";
const BROW = "#3b120a";
const MOUTH = "#3a0e08";
const GRAIN = "#d9a955";
const CREASE = "#8a5a24";
const SHINE = "#fff1c8";

/** The figure is this much larger than the flying ant: its radius in the sim is much larger. */
const SIZE = 3.2;

/** A leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.6, length: 9 },
    shapeAt: [0, 5, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 10, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.4, length: 9 },
        shapeAt: [0, 5, 0],
        color: LEG,
      },
    ],
  };
}

/** A huge jaw with teeth on its inner edge. It points down and a little in: the two jaws hold the grain. */
const JAW_RIGHT: Part = {
  name: "jaw-right",
  at: [7.5, 1.5, 13],
  turn: [0, 0, -0.38],
  shape: { kind: "sphere", size: [4.4, 13, 3.8] },
  shapeAt: [0, -9.5, 0],
  color: JAW,
  parts: [
    {
      name: "jaw-tip-right",
      at: [-0.8, -19.5, 0],
      turn: [0, 0, -0.5],
      shape: { kind: "sphere", size: [1.8, 4.5, 1.8] },
      shapeAt: [0, -2.5, 0],
      color: JAW,
    },
    ...[-6, -11].map((y, index): Part => ({
      name: `tooth-${String(index)}-right`,
      at: [-3, y, 0],
      turn: [0, 0, 1.3],
      shape: { kind: "sphere", size: [1.2, 2.2, 1.2] },
      color: JAW,
      outline: false,
    })),
  ],
};

/** The golden grain between its jaws, with its crease and a shine. */
const GRAIN_PART: Part = {
  name: "grain",
  at: [0, -11, 15.5],
  shape: { kind: "sphere", size: [6, 8.5, 5] },
  color: GRAIN,
  shine: 0.6,
  parts: [
    {
      name: "grain-crease",
      at: [0, 0, 4.4],
      shape: { kind: "capsule", radius: 0.6, length: 11 },
      color: CREASE,
      outline: false,
    },
    {
      name: "grain-shine",
      at: [-2.6, 2.6, 4.2],
      shape: { kind: "sphere", size: [1.2, 2.2, 0.6] },
      color: SHINE,
      surface: "flat",
      outline: false,
    },
  ],
};

/** Its huge head: the eyes of the bosses, steep brows, fine ridges, long feelers, the jaws and the grain. */
const HEAD_PART: Part = {
  name: "head",
  at: [0, 7, 1],
  shape: { kind: "sphere", size: [19, 16, 14] },
  shapeAt: [0, 13, 4],
  color: HEAD,
  shine: 0.5,
  parts: [
    ...pair(bossEye([7.8, 16, 15.2], HEAD, 0.7)),
    ...pair({
      name: "brow-right",
      at: [8.2, 22.4, 16.4],
      turn: [0, 0, -1.1],
      shape: { kind: "capsule", radius: 1.7, length: 8.5 },
      color: BROW,
      outline: false,
    }),
    // The fine ridges of the head of a harvester ant: they run back from its brow.
    {
      name: "ridge-middle",
      at: [0, 24, 15],
      shape: { kind: "capsule", radius: 0.6, length: 8 },
      color: RIDGE,
      outline: false,
    },
    ...pair({
      name: "ridge-right",
      at: [3.6, 24.5, 14.4],
      turn: [0, 0, -0.18],
      shape: { kind: "capsule", radius: 0.55, length: 7 },
      color: RIDGE,
      outline: false,
    }),
    {
      name: "mouth",
      at: [0, 0, 16],
      shape: { kind: "sphere", size: [6, 3, 2] },
      color: MOUTH,
      outline: false,
    },
    ...pair(JAW_RIGHT),
    GRAIN_PART,
    ...pair({
      name: "feeler-right",
      at: [9, 25, 7],
      turn: [-0.2, 0, -0.5],
      shape: { kind: "capsule", radius: 1.2, length: 12 },
      shapeAt: [0, 6.5, 0],
      color: LEG,
      parts: [
        {
          name: "feeler-end-right",
          at: [0, 13, 0],
          turn: [0.5, 0, -1],
          shape: { kind: "capsule", radius: 1, length: 13 },
          shapeAt: [0, 7, 0],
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
          at: [4, 5, -6],
          turn: [0, 0, -1.05],
          shape: { kind: "sphere", size: [6.5, 17, 0.5] },
          shapeAt: [0, 16, 0],
          color: WING,
          surface: "wing",
        }),
        ...pair({
          name: "wing-small-right",
          at: [4, 2, -6.5],
          turn: [0, 0, -1.75],
          shape: { kind: "sphere", size: [4.5, 12, 0.5] },
          shapeAt: [0, 11, 0],
          color: WING,
          surface: "wing",
        }),
        { name: "thorax", shape: { kind: "sphere", size: [8.5, 9, 8] }, color: BODY, shine: 0.6 },
        {
          name: "waist",
          at: [0, -9.5, 0],
          shape: { kind: "sphere", size: [3.2, 3.2, 3.2] },
          color: BODY,
        },
        {
          name: "gaster",
          at: [0, -11, 0],
          shape: { kind: "sphere", size: [11, 13, 10.5] },
          shapeAt: [0, -12, 1.5],
          color: BODY,
          shine: 0.8,
        },
        ...pair(leg("front", [6.5, 3.5, 4.5], -2, 1.3)),
        ...pair(leg("mid", [7.5, -1, 2.5], -1.75, -0.9)),
        ...pair(leg("rear", [6.5, -6, 1], -2.4, -0.5)),
        HEAD_PART,
      ],
    },
  ],
};

/** The beat of its wings, the swing of its legs and its feelers: it hovers. All motions lie on top of it. */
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
      body: { move: [0, wave(time, 1.4) * 2, 0], turn: [0, 0, -side * 0.25] },
      head: { turn: [0.1, 0, wave(time, 0.7) * 0.03] },
      gaster: { turn: [wave(time, 1.4, 0.3) * 0.07, 0, 0] },
      mouth: { grow: 0 },
    },
    bothSides("wing-right", wing(0)),
    bothSides("wing-small-right", wing(0.15)),
    bothSides("feeler-right", swing(1.6, 0, 0.14), swing(1.6, 0.35, 0.14)),
    bothSides("feeler-end-right", swing(1.6, 0.2, 0.18), swing(1.6, 0.55, 0.18)),
    bothSides("leg-front-right", swing(2, 0, 0.1), swing(2, 0.5, 0.1)),
    bothSides("leg-mid-right", swing(2, 0.2, 0.12), swing(2, 0.7, 0.12)),
    bothSides("leg-rear-right", swing(2, 0.4, 0.12), swing(2, 0.9, 0.12)),
  );
}

/** Its jaws chew a little on the grain. In its anger, faster. */
function chew(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  return bothSides("jaw-right", {
    turn: [0, 0, (0.04 + 0.05 * fury) * wave(input.time, 1.2 + 3 * fury)],
  });
}

/** The grain is gone from its jaws (it cracked, or it flew). */
const NO_GRAIN: Pose = { grain: { grow: 0 } };

/** It sits on its pile: its wings lie still on its back, its legs rest, it does not beat its wings. */
function sit(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    {
      body: { move: [0, wave(time, 0.5) * 0.8, 0] },
      gaster: { turn: [wave(time, 0.5, 0.3) * 0.04, 0, 0] },
      mouth: { grow: 0 },
    },
    bothSides("wing-right", { turn: [0, 0, 0.45] }),
    bothSides("wing-small-right", { turn: [0, 0, 0.6] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 0.9) * 0.12] },
      { turn: [0, 0, wave(time, 0.9, 0.4) * 0.12] },
    ),
    bothSides("leg-front-right", { turn: [0, 0, 0.35] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.2] }),
  );
}

/**
 * It sits on its pile and cracks grains, content: its head bobs down to the grain, its jaws work fast, and now and then
 * it cracks one (the grain gets flat and grows back). It has not seen Seven: its eyes are half shut with pleasure.
 */
function munch(input: FigureInput): Pose {
  const { time } = input;
  const bite = Math.max(wave(time, 1.6), 0);
  const crack = (time % 1.4) / 1.4;
  const flat = crack < 0.15 ? Math.sin((crack / 0.15) * Math.PI) : 0;
  return addPoses(
    sit(input),
    face(input, mixMood(PROUD, DAZED, 0.55), 0.7),
    {
      head: { turn: [0.2 + 0.12 * bite, 0, wave(time, 0.6) * 0.05] },
      grain: { grow: [1 + 0.12 * flat, 1 - 0.3 * flat, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.12 * bite + 0.1 * wave(time, 3.2)] }),
  );
}

/**
 * It sees Seven: its head snaps up, its eyes go wide, its grain falls from its jaws, and its face turns furious. Its
 * wings start to beat.
 */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = SEED_CRACKER.entrance;
  const up = ease(Math.min(t / 0.18, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.45) / (noticeSeconds * 0.4), 0), 1));
  const drop = ease(Math.min(Math.max((t - 0.15) / 0.25, 0), 1));
  return addPoses(
    sit(input),
    face(input, mixMood(SURPRISED, FURIOUS, anger), 0.7),
    {
      head: { turn: [-0.25 * up, 0, 0], grow: 1 + 0.05 * up * (1 - anger) },
      grain: { grow: 1 - drop, move: [0, -8 * drop, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.35 * up * (1 - anger)] }),
    bothSides("feeler-right", { turn: [0.4 * up, 0, -0.3 * up] }),
  );
}

/** It lifts off its pile: its wings beat fast, its legs hang down, it glares at Seven. */
function rise(input: FigureInput): Pose {
  return addPoses(
    hover(input, 20),
    face(input, FURIOUS, 0.7),
    NO_GRAIN,
    { body: { turn: [-0.15, 0, 0] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.4] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.4] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.5] }),
  );
}

/** At rest on its line: it hovers, proud (angry in phase 2 and 3), and chews on its grain. */
function idle(input: FigureInput): Pose {
  return addPoses(hover(input), face(input, restMood(input), 0.7), chew(input));
}

/** It cries out: head up, jaws wide apart, mouth open, feelers back. The grain is in its mouth. */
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
    NO_GRAIN,
    {
      body: { move: [shake * 2, 5 * up, 0] },
      head: { turn: [-0.35 * up, 0, shake * 0.04], grow: 1 + 0.06 * up },
      mouth: { grow: [1 + 0.4 * up, 1 + 2.4 * up, 1] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.8 * up] }),
    bothSides("feeler-right", { turn: [0.5 * up, 0, -0.35 * up] }),
    bothSides("leg-front-right", { turn: [0, 0, 1 * up] }),
  );
}

/** It squeezes the grain: its head bends down, its jaws press, the grain shakes and gets flat. Its face gets furious. */
function squeeze(input: FigureInput): Pose {
  const press = ease(Math.min(input.motionTime / SEED_CRACKER.crack.squeezeSeconds, 1));
  const tremble = wave(input.time, 23) * press;
  return addPoses(
    hover(input),
    face(input, mixMood(ANGRY, FURIOUS, press), 0.7),
    {
      head: { turn: [0.35 * press, 0, tremble * 0.03] },
      grain: { grow: [1 + 0.15 * press, 1 - 0.25 * press, 1], move: [tremble * 0.8, 0, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.2 * press + tremble * 0.03] }),
    bothSides("feeler-right", { turn: [0, 0, -0.3 * press] }),
  );
}

/** The grain cracked: the jaws snap shut, the head jerks up. */
function cracked(input: FigureInput): Pose {
  const snap = 1 - ease(Math.min(input.motionTime / 0.3, 1));
  return addPoses(
    hover(input),
    face(input, FURIOUS, 0.7),
    NO_GRAIN,
    {
      head: { turn: [-0.2 * snap, 0, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.3 * snap] }),
  );
}

/** It swings its head back with the grain: a toss comes. */
function wind(input: FigureInput): Pose {
  const back = ease(Math.min(input.motionTime / SEED_CRACKER.toss.windSeconds, 1));
  return addPoses(hover(input), face(input, ANGRY, 0.7), chew(input), {
    head: { turn: [-0.45 * back, 0.25 * back, 0] },
    body: { turn: [-0.15 * back, 0, 0] },
  });
}

/** It flings its head forward: the grain flies. */
function tossed(input: FigureInput): Pose {
  const fling = 1 - ease(Math.min(input.motionTime / 0.35, 1));
  return addPoses(
    hover(input),
    face(input, ANGRY, 0.7),
    NO_GRAIN,
    {
      head: { turn: [0.4 * fling, -0.2 * fling, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, 0.5 * fling] }),
  );
}

/** It rears up high and slams its head against the roof (at the end of the motion). */
function slam(input: FigureInput): Pose {
  const { slamSeconds } = SEED_CRACKER.rain;
  const up = keys(
    [
      [0, 0],
      [slamSeconds * 0.7, 1],
      [slamSeconds, -0.4],
    ],
    input.motionTime,
  );
  return addPoses(hover(input, 15), face(input, FURIOUS, 0.7), chew(input), {
    body: { move: [0, 9 * up, 0], turn: [-0.25 * up, 0, 0] },
    head: { turn: [-0.5 * up, 0, 0] },
  });
}

/** After its slam: its head rings, it shakes it. */
function shaking(input: FigureInput): Pose {
  const shake = wave(input.time, 9) * (1 - ease(Math.min(input.motionTime / 1, 1)));
  return addPoses(hover(input), face(input, ANGRY, 0.7), chew(input), {
    head: { turn: [0, 0, shake * 0.18] },
  });
}

/** It crouches for its leap: its body gets short, its legs pull in, it looks down at Seven, furious. */
function crouch(input: FigureInput): Pose {
  const down = ease(Math.min(input.motionTime / SEED_CRACKER.leap.aimSeconds, 1));
  const quiver = wave(input.time, 21) * down;
  return addPoses(
    hover(input, 18),
    face(input, FURIOUS, 0.7),
    chew(input),
    {
      body: { grow: [1 + 0.08 * down, 1 - 0.14 * down, 1], move: [quiver, -4 * down, 0] },
      head: { turn: [0.25 * down, 0, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.6 * down] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.6 * down] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.6 * down] }),
  );
}

/** In the air: stretched long, its legs spread out wide, its jaws open. */
function leap(input: FigureInput): Pose {
  return addPoses(
    hover(input, 20),
    face(input, FURIOUS, 0.7),
    { body: { grow: [0.95, 1.1, 1] } },
    bothSides("jaw-right", { turn: [0, 0, 0.45] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.6] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.6] }),
  );
}

/** Dazed after its landing: its eyes half shut, its head wobbles, its feelers hang down. Its grain is gone. */
function dazed(input: FigureInput): Pose {
  const wobble = wave(input.time, 0.9);
  return addPoses(
    hover(input, 7),
    face(input, DAZED, 0.7),
    NO_GRAIN,
    { head: { turn: [0.2, 0, 0.16 * wobble] }, body: { turn: [0, 0, 0.06 * wobble] } },
    bothSides("feeler-right", { turn: [-0.5, 0, -0.4] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "munch":
      return { parts: munch(input), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "rise":
      return { parts: rise(input), flash: 0 };
    case "roar":
      return { parts: roar(input, SEED_CRACKER.roarSeconds), flash: 0 };
    case "squeeze":
      return { parts: squeeze(input), flash: 0 };
    case "crack":
      return { parts: cracked(input), flash: 0 };
    case "wind":
      return { parts: wind(input), flash: 0 };
    case "toss":
      return { parts: tossed(input), flash: 0 };
    case "slam":
      return { parts: slam(input), flash: 0 };
    case "shake":
      return { parts: shaking(input), flash: 0 };
    case "crouch":
      return { parts: crouch(input), flash: 0 };
    case "leap":
      return { parts: leap(input), flash: 0 };
    case "dazed":
      return { parts: dazed(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** Its flinch after a hit (`hurt` from 1 to 0): its head jerks back, it squeezes its eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { turn: [-0.2 * hurt, 0, 0.08 * hurt] }, thorax: { turn: [-0.06 * hurt, 0, 0] } },
    bothSides("lid-right", { move: [0, -6 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -2 * hurt, 0] }),
  );
}

/** The pose with its size. A hit flashes it white and makes it flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(parts, flinch(input.hurt ?? 0), { figure: { grow: SIZE } }),
    flash: bossFlash(flash, input),
  };
}

export const seedCracker: Figure = {
  name: "seedcracker",
  label: "Körnerknacker",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "munch", label: "Körner knacken", seconds: null },
    { name: "notice", label: "Bemerken", seconds: SEED_CRACKER.entrance.noticeSeconds },
    { name: "rise", label: "Abheben", seconds: null },
    { name: "roar", label: "Schrei", seconds: SEED_CRACKER.roarSeconds },
    { name: "squeeze", label: "Pressen", seconds: SEED_CRACKER.crack.squeezeSeconds },
    { name: "crack", label: "Knacken", seconds: 0.5 },
    { name: "wind", label: "Ausholen", seconds: SEED_CRACKER.toss.windSeconds },
    { name: "toss", label: "Werfen", seconds: 0.5 },
    { name: "slam", label: "Kopfstoß", seconds: SEED_CRACKER.rain.slamSeconds },
    { name: "shake", label: "Kopfschütteln", seconds: 1 },
    { name: "crouch", label: "Ducken", seconds: SEED_CRACKER.leap.aimSeconds },
    { name: "leap", label: "Sprung", seconds: null },
    { name: "dazed", label: "Benommen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
