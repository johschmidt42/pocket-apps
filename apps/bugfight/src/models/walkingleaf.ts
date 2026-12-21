import { WALKING_LEAF } from "../content/walkingleaf.ts";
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
import {
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type LeafShape,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Walking Leaf ("Das Wandelnde Blatt"), the first mini boss of chapter 6: a giant female leaf insect (Phyllium), seen
// from above. Her abdomen is a broad flat leaf with a midrib, brown side veins and dry spots at its edge. Her legs have
// flat lobes as small leaves. Her small head has short, thick red-brown feelers and the face of the bosses: eyes with
// heavy lids, a red iris and steep brows (`boss-face.ts`). Her head points along +y: the view turns her to her front
// (`seenFromAbove`). When she hides, she folds her legs under her leaf and tucks in her head: then she looks like the
// fallen leaves of `fallenleaf.ts`, which use the same blade (`leafBlade()`). Only her tells show her: her feelers
// twitch, and her red eye opens. See `WALKING_LEAF`.

/** The colors of her leaf: a dull green, brown veins, a tan for the dry spots and a dark brown for the dry tip. */
export const LEAF_GREEN = "#7e9e48";
export const LEAF_VEIN = "#6f5230";
export const LEAF_DRY = "#b8935a";
export const LEAF_DEAD = "#7a5a34";
const HEAD = "#7f9c44";
const THORAX = "#7ea34a";
const LEG = "#68873a";
const LOBE = "#8aad4e";
const FEELER = "#8c4a2c";
const BROW = "#2e2410";
const MOUTH = "#3a1a0c";

/** The figure is this much larger than its parts in this file: its radius in the sim is large. */
const SIZE = 2.6;

/** Her leaf: from its base at the joint along +x. */
export const BLADE_LENGTH = 60;
export const BLADE_WIDTH = 20;

/** A dry spot of a leaf: a flat tan patch with no outline. */
function drySpot(name: string, at: Vec3, size: [number, number], color = LEAF_DRY): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [size[0], size[1], 0.35] },
    color,
    surface: "flat",
    outline: false,
  };
}

/** A brown vein of a leaf: a thin flat line from the midrib to the side, slanted to the tip. */
function vein(name: string, along: number, side: 1 | -1, length: number): Part {
  return {
    name,
    at: [along, side * 0.4, 1.3],
    turn: [0, 0, side * -0.62],
    shape: { kind: "capsule", radius: 0.32, length },
    shapeAt: [0, side * (length / 2), 0],
    color: LEAF_VEIN,
    surface: "flat",
    outline: false,
  };
}

/**
 * A leaf blade with its veins and its dry spots, along +x from the joint: her abdomen, and each fallen leaf. `look`
 * picks its bites and its dry spots, so that two leaves are not the same.
 */
export function leafBlade(name: string, look: number, color = LEAF_GREEN): Part {
  const bites = [
    { at: 0.62, side: 1 as const, radius: 3.2, depth: 0.35 },
    { at: 0.35, side: -1 as const, radius: 2.6, depth: 0.3 },
    { at: 0.8, side: -1 as const, radius: 2.4, depth: 0.4 },
  ].filter((_, index) => (look + index) % 3 !== 0);
  const shape: LeafShape = {
    kind: "leaf",
    length: BLADE_LENGTH,
    width: BLADE_WIDTH,
    fold: 0.1,
    curl: 0.05,
    bites,
  };
  const flip = look % 2 === 0 ? 1 : -1;
  const veins = [10, 20, 30, 40].flatMap((along, index): Part[] => {
    const length = [9, 12, 11, 7][index] ?? 8;
    return [
      vein(`${name}-vein-${String(index)}-right`, along, 1, length),
      vein(`${name}-vein-${String(index)}-left`, along, -1, length),
    ];
  });
  return {
    name,
    shape,
    color,
    shine: 0,
    parts: [
      {
        name: `${name}-midrib`,
        at: [BLADE_LENGTH * 0.47, 0, 1.2],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.5, length: BLADE_LENGTH * 0.86 },
        color: LEAF_VEIN,
        surface: "flat",
        outline: false,
      },
      ...veins,
      drySpot(`${name}-dry-0`, [22 + (look % 3) * 6, flip * 13, 1.5], [3.6, 2.4]),
      drySpot(`${name}-dry-1`, [40 - (look % 4) * 3, -flip * 10.5, 1.4], [2.6, 2]),
      drySpot(`${name}-dry-tip`, [BLADE_LENGTH - 3.5, 0, 1.1], [3.4, 2.6], LEAF_DEAD),
    ],
  };
}

/** A flat lobe on a leg: a small leaf along the leg (its +y). */
function lobe(name: string, length: number, width: number, side: number): Part {
  return {
    name,
    at: [side * 0.9, 0.5, -0.3],
    turn: [0, 0, Math.PI / 2],
    shape: { kind: "leaf", length, width, fold: 0.1, curl: 0, bites: [] },
    color: LOBE,
    shine: 0,
  };
}

/**
 * A leg of two parts with a lobe on each: the femur from the body, and the tibia. The angles are for the right side:
 * a negative angle points out to the right.
 */
function leg(name: string, at: Vec3, upper: number, lower: number, size: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.85, length: 9 * size },
    shapeAt: [0, 5 * size, 0],
    color: LEG,
    parts: [
      lobe(`lobe-${name}-right`, 12 * size, 5 * size, 1),
      {
        name: `shin-${name}-right`,
        at: [0, 10 * size, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.65, length: 8 * size },
        shapeAt: [0, 4.5 * size, 0],
        color: LEG,
        parts: [
          lobe(`shin-lobe-${name}-right`, 7.5 * size, 3 * size, -1),
          {
            name: `foot-${name}-right`,
            at: [0, 9.5 * size, 0],
            turn: [0, 0, lower * 0.4],
            shape: { kind: "capsule", radius: 0.5, length: 2.5 },
            shapeAt: [0, 1.5, 0],
            color: FEELER,
            outline: false,
          },
        ],
      },
    ],
  };
}

/** Her small head: the eyes of the bosses at its sides, steep brows, a small mouth, and short thick feelers. */
const HEAD_PART: Part = {
  name: "head",
  at: [0, 34, 1.4],
  shape: { kind: "sphere", size: [6.8, 6.2, 4] },
  shapeAt: [0, 2.5, 0],
  color: HEAD,
  shine: 0.25,
  parts: [
    ...pair(bossEye([4.4, 3, 2.6], HEAD, 0.5)),
    ...pair({
      name: "brow-right",
      at: [4.2, 6.6, 3.6],
      turn: [0, 0, -1.1],
      shape: { kind: "capsule", radius: 0.85, length: 4.6 },
      color: BROW,
      outline: false,
    }),
    {
      name: "mouth",
      at: [0, 8, 1.6],
      shape: { kind: "sphere", size: [2.4, 1.4, 1.2] },
      color: MOUTH,
      outline: false,
    },
    ...pair({
      name: "feeler-right",
      at: [2, 7.6, 2],
      turn: [0, 0, -0.45],
      shape: { kind: "capsule", radius: 0.8, length: 4.5 },
      shapeAt: [0, 2.8, 0],
      color: FEELER,
      parts: [
        {
          name: "feeler-end-right",
          at: [0, 5.4, 0],
          turn: [0, 0, 0.35],
          shape: { kind: "capsule", radius: 0.65, length: 4 },
          shapeAt: [0, 2.4, 0],
          color: FEELER,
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
        // Her abdomen: the leaf, from her thorax back. Its widest part is about at her middle.
        {
          name: "abdomen",
          at: [0, 22, 0],
          turn: [0, 0, -Math.PI / 2],
          parts: [leafBlade("blade", 0)],
        },
        {
          name: "thorax",
          at: [0, 24, 0.8],
          shape: { kind: "sphere", size: [6, 6.5, 2.4] },
          color: THORAX,
          shine: 0.2,
          parts: [
            {
              name: "prothorax",
              at: [0, 6.5, 0.2],
              shape: { kind: "sphere", size: [4.4, 4, 2.2] },
              color: THORAX,
              shine: 0.2,
            },
          ],
        },
        ...pair(leg("front", [2.8, 30, -0.4], -0.45, 0.55, 1.1)),
        ...pair(leg("mid", [4.6, 25, -0.6], -1.55, 0.6, 0.95)),
        ...pair(leg("rear", [4.6, 20, -0.8], -2.35, -0.45, 1.05)),
        HEAD_PART,
      ],
    },
  ],
};

/** The legs with this many turns: `front`, `mid` and `rear` for the femur of each pair, `shin` for all tibias. */
function legs(front: number, mid: number, rear: number, shin = 0): Pose {
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, front] }),
    bothSides("leg-mid-right", { turn: [0, 0, mid] }),
    bothSides("leg-rear-right", { turn: [0, 0, rear] }),
    bothSides("shin-front-right", { turn: [0, 0, shin] }),
    bothSides("shin-mid-right", { turn: [0, 0, shin] }),
    bothSides("shin-rear-right", { turn: [0, 0, shin] }),
  );
}

/**
 * How far she is folded up as a leaf, from 0 (open, on her legs) to 1 (a leaf): her front legs lie along her head, her
 * other legs fold under her leaf, her head and her feelers tuck in, her eyes shut.
 */
function folded(fold: number): Pose {
  const grow = 1 - 0.4 * fold;
  return addPoses(
    // Her front legs lie together along her head: with her head they look as the stalk of a leaf. Her other legs fold
    // back under her leaf.
    legs(0.44 * fold, -1.0 * fold, -0.5 * fold, -0.5 * fold),
    bothSides("leg-mid-right", { grow }),
    bothSides("leg-rear-right", { grow }),
    {
      head: { move: [0, -3 * fold, -0.8 * fold], grow: 1 - 0.35 * fold },
      mouth: { grow: 1 - fold },
    },
    bothSides("brow-right", { grow: 1 - fold }),
    bothSides("eye-right", { grow: 1 - 0.55 * fold }),
    bothSides("feeler-right", { grow: Math.max(1 - fold, 0.001) }),
  );
}

/**
 * Her eyes shut, as a leaf has none: the lids are down. `open` from 0 (shut) to 1 (the face of the mood).
 */
function shut(open: number): Pose {
  return bothSides("lid-right", { move: [0, -9 * 0.5 * (1 - open), 0] });
}

/** The time of a tell of her hide: 1 while it shows, 0 else. Each `every` seconds for `length` seconds. */
function tell(time: number, every: number, length: number, shift: number): number {
  const at = (time + shift) % every;
  if (at > length) return 0;
  return Math.sin((at / length) * Math.PI);
}

/**
 * She hides as a leaf. Her tells: her feelers twitch out from under her leaf, and her red eye opens a crack. Each tell
 * has its own beat. (Her sway out of step with the wind is in the sim.)
 */
function hide(input: FigureInput): Pose {
  const { twitchSeconds, twitchOutSeconds, blinkSeconds, blinkEvery } = WALKING_LEAF.hide;
  const twitch = tell(input.time, twitchSeconds, twitchOutSeconds, 0.4);
  const blink = tell(input.time, blinkEvery, blinkSeconds, 1.1);
  const flick = wave(input.time, 9) * twitch;
  return addPoses(
    folded(1),
    face(input, mixMood(FURIOUS, ANGRY, 0.3), 0.5),
    shut(blink * 0.85),
    bothSides(
      "feeler-right",
      { grow: Math.max(twitch, 0.001), turn: [0, 0, 0.35 * flick] },
      { grow: Math.max(twitch * 0.85, 0.001), turn: [0, 0, -0.3 * flick] },
    ),
    // The eye that opens grows to its full size and shows its red iris large: one sees it at the size of the game.
    bothSides("eye-right", { grow: 1 + 1.2 * blink }),
    bothSides("iris-right", { grow: 1 + 0.4 * blink }),
  );
}

/** Her walk: her legs step in two groups of three, and her body sways as a leaf in the wind. */
function walkPose(input: FigureInput, stepsPerSecond = 1.4): Pose {
  const { time } = input;
  const step = (phase: number) => wave(time, stepsPerSecond, phase) * 0.16;
  const sway = wave(time, 1 / WALKING_LEAF.walk.swaySeconds);
  return addPoses(
    {
      body: { turn: [0, 0, sway * 0.07], move: [sway * 1.2, 0, 0] },
      abdomen: { turn: [0, 0, wave(time, 1 / WALKING_LEAF.walk.swaySeconds, 0.2) * 0.03] },
      mouth: { grow: 0 },
    },
    bothSides("leg-front-right", { turn: [0, 0, step(0)] }, { turn: [0, 0, step(0.5)] }),
    bothSides("leg-mid-right", { turn: [0, 0, step(0.5)] }, { turn: [0, 0, step(0)] }),
    bothSides("leg-rear-right", { turn: [0, 0, step(0)] }, { turn: [0, 0, step(0.5)] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 0.9) * 0.15] },
      { turn: [0, 0, wave(time, 0.9, 0.4) * 0.15] },
    ),
  );
}

/** At rest on her line: she walks and sways, proud (angry in phase 2 and 3). */
function idle(input: FigureInput): Pose {
  return addPoses(walkPose(input), face(input, restMood(input), 0.5));
}

/** She runs to her place among the leaves, and folds up at the end of the way (`seconds`). */
function gather(input: FigureInput, seconds: number): Pose {
  const fold = ease(
    Math.min(Math.max((input.motionTime - seconds * 0.55) / (seconds * 0.4), 0), 1),
  );
  return addPoses(walkPose(input, 4.2), folded(fold), face(input, ANGRY, 0.5), shut(1 - fold));
}

/** She sees Seven in her entrance: her feelers come out, her eyes open wide and get furious, her head lifts. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = WALKING_LEAF.entrance;
  const up = ease(Math.min(t / 0.3, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.45) / (noticeSeconds * 0.4), 0), 1));
  return addPoses(
    folded(1 - 0.45 * up),
    face(input, mixMood(SURPRISED, FURIOUS, anger), 0.5),
    shut(up),
    bothSides("feeler-right", {
      grow: Math.max(up, 0.001),
      turn: [0, 0, wave(input.time, 7) * 0.2],
    }),
    { head: { grow: 1 + 0.08 * up * (1 - anger) } },
  );
}

/** She stands up: her legs unfold, she glares at Seven. */
function rise(input: FigureInput): Pose {
  const open = ease(Math.min(0.55 + input.motionTime / 0.6, 1));
  return addPoses(walkPose(input, 2.4), folded(1 - open), face(input, FURIOUS, 0.5));
}

/** She cries out: her front legs rise with their lobes spread, her head lifts, her mouth opens. */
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
    walkPose(input, 0.6),
    face(input, mixMood(restMood(input), FURIOUS, up), 0.5),
    {
      head: { turn: [-0.3 * up, 0, shake * 0.05], grow: 1 + 0.1 * up },
      mouth: { grow: [1 + 0.5 * up, 1 + 1.8 * up, 1] },
      abdomen: { turn: [0, 0, shake * 0.03] },
      body: { move: [shake * 1.5, 0, 0] },
    },
    legs(-0.5 * up, 0, 0),
    bothSides("feeler-right", { turn: [0, 0, -0.4 * up] }),
  );
}

/** Startled: a shot found her. She jumps up out of her leaf form, her legs splay, and her face turns furious. */
function startled(input: FigureInput): Pose {
  const t = input.motionTime;
  const jump = keys(
    [
      [0, 0],
      [0.12, 1],
      [0.45, 0],
    ],
    t,
  );
  const open = ease(Math.min(t / 0.2, 1));
  const anger = ease(Math.min(Math.max((t - 0.25) / 0.3, 0), 1));
  const mood: Mood = mixMood(SURPRISED, mixMood(FURIOUS, DAZED, 0.25), anger);
  return addPoses(
    walkPose(input, 3),
    folded(1 - open),
    face(input, mood, 0.5),
    { body: { grow: 1 + 0.12 * jump } },
    legs(-0.35 * jump, -0.3 * jump, -0.2 * jump),
    bothSides("feeler-right", { turn: [0, 0, wave(input.time, 11) * 0.25] }),
  );
}

/** She lifts the lobes of her legs for her gust: her front legs rise and spread, the lobes tremble. */
function wind(input: FigureInput): Pose {
  const open = ease(Math.min(input.motionTime / 0.35, 1));
  const tremble = wave(input.time, 22) * open;
  return addPoses(
    walkPose(input, 0.8),
    face(input, mixMood(ANGRY, FURIOUS, open), 0.5),
    legs(-0.75 * open + tremble * 0.06, -0.25 * open, 0),
    bothSides("lobe-front-right", { grow: [1, 1 + 0.25 * open, 1] }),
    bothSides("lobe-mid-right", { turn: [0.2 * tremble, 0, 0] }),
    { head: { turn: [-0.2 * open, 0, 0] }, abdomen: { turn: [0, 0, tremble * 0.02] } },
  );
}

/** She throws: her front legs sweep forward, together. */
function throwLeaves(input: FigureInput): Pose {
  const sweep = ease(Math.min(input.motionTime / 0.18, 1));
  return addPoses(
    walkPose(input, 0.8),
    face(input, FURIOUS, 0.5),
    legs(-0.75 + 1.05 * sweep, -0.25, 0),
    { head: { turn: [0.15 * sweep, 0, 0] } },
  );
}

/** She curls her abdomen for her clutch: its tip lifts to the camera. Then it flicks with each egg. */
function curl(input: FigureInput, flick: boolean): Pose {
  const bend = ease(Math.min(input.motionTime / 0.4, 1));
  const jerk = flick ? Math.max(wave(input.time, 1 / WALKING_LEAF.eggs.everySeconds), 0) : 0;
  return addPoses(
    walkPose(input, 0.6),
    face(input, mixMood(ANGRY, FURIOUS, bend), 0.5),
    { abdomen: { turn: [0, -0.45 * bend - 0.15 * jerk, 0], grow: [1 - 0.12 * bend, 1, 1] } },
    legs(0, 0.15 * bend, 0.25 * bend),
  );
}

/** She spreads her legs and her lobes flat as wings: she rises, or she glides and rocks in each swing. */
function soar(input: FigureInput): Pose {
  const open = ease(Math.min(input.motionTime / 0.3, 1));
  const rock = wave(input.time, 0.9);
  return addPoses(
    face(input, FURIOUS, 0.5),
    legs(-0.55 * open, -0.25 * open, 0.3 * open, -0.3 * open),
    bothSides("lobe-front-right", { grow: [1, 1 + 0.3 * open, 1] }),
    bothSides("lobe-mid-right", { grow: [1, 1 + 0.3 * open, 1] }),
    bothSides("lobe-rear-right", { grow: [1, 1 + 0.3 * open, 1] }),
    { body: { turn: [0, rock * 0.25 * open, 0] }, mouth: { grow: 0 } },
    bothSides("feeler-right", { turn: [0, 0, -0.35 * open] }),
  );
}

/** She lies flat after her glide, dazed: her legs splay out, her eyes half shut. Her weak moment. */
function landed(input: FigureInput): Pose {
  const squash = keys(
    [
      [0, 1],
      [0.18, 0],
    ],
    input.motionTime,
  );
  const wobble = wave(input.time, 0.9);
  return addPoses(
    face(input, mixMood(ANGRY, DAZED, 0.7), 0.5),
    legs(-0.35, -0.25, 0.25, -0.2),
    {
      body: { grow: [1 + 0.1 * squash, 1 - 0.06 * squash, 1 - 0.3 * squash] },
      head: { turn: [0.25, 0, 0.18 * wobble] },
      mouth: { grow: 0 },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.5] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "hide":
      return { parts: hide(input), flash: 0 };
    case "gather":
      return { parts: gather(input, WALKING_LEAF.hide.gatherSeconds), flash: 0 };
    case "shuffle":
      return { parts: addPoses(hide(input), walkPose(input, 4)), flash: 0 };
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "standup":
      return { parts: rise(input), flash: 0 };
    case "roar":
      return { parts: roar(input, WALKING_LEAF.roarSeconds), flash: 0 };
    case "startled":
      return { parts: startled(input), flash: 0 };
    case "wind":
      return { parts: wind(input), flash: 0 };
    case "throw":
      return { parts: throwLeaves(input), flash: 0 };
    case "curl":
      return { parts: curl(input, false), flash: 0 };
    case "flick":
      return { parts: curl(input, true), flash: 0 };
    case "soar":
      return { parts: soar(input), flash: 0 };
    case "landed":
      return { parts: landed(input), flash: 0 };
    case "death":
      return bossDeath(input, idle(input));
    default:
      return { parts: idle(input), flash: 0 };
  }
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut, her leaf shivers. */
function flinch(hurt: number): Pose {
  return addPoses(
    {
      head: { turn: [-0.2 * hurt, 0, 0.1 * hurt] },
      abdomen: { turn: [0.08 * hurt, 0, 0.03 * hurt] },
    },
    bothSides("lid-right", { move: [0, -3 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -1 * hurt, 0] }),
  );
}

/** The pose with her size. A hit flashes her white and makes her flinch (`hurt`). */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(parts, flinch(input.hurt ?? 0), {
      // Her middle is the widest part of her leaf: her head is far in front of it.
      body: { move: [0, 4, 0] },
      figure: { grow: SIZE },
    }),
    flash: bossFlash(flash, input),
  };
}

export const walkingLeaf: Figure = {
  name: "walkingleaf",
  label: "Wandelndes Blatt",
  spec: { root, shine: 0.2 },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "hide", label: "Verstecken", seconds: null },
    { name: "gather", label: "Zum Versteck", seconds: WALKING_LEAF.hide.gatherSeconds },
    { name: "shuffle", label: "Mischen", seconds: WALKING_LEAF.hide.shuffleSeconds },
    { name: "notice", label: "Bemerken", seconds: WALKING_LEAF.entrance.noticeSeconds },
    { name: "standup", label: "Aufstehen", seconds: WALKING_LEAF.entrance.riseSeconds },
    { name: "roar", label: "Schrei", seconds: WALKING_LEAF.roarSeconds },
    { name: "startled", label: "Entdeckt", seconds: WALKING_LEAF.hide.startledSeconds },
    { name: "wind", label: "Laub heben", seconds: WALKING_LEAF.gust.windSeconds },
    { name: "throw", label: "Laub werfen", seconds: WALKING_LEAF.gust.afterSeconds },
    { name: "curl", label: "Hinterleib krümmen", seconds: WALKING_LEAF.eggs.curlSeconds },
    { name: "flick", label: "Eier schnippen", seconds: null },
    { name: "soar", label: "Gleiten", seconds: null },
    { name: "landed", label: "Gelandet", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
