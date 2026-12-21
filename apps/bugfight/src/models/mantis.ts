import { MANTIS } from "../content/mantis.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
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
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The praying mantis ("Die Gottesanbeterin", Mantis religiosa), the boss of chapter 6. The player sees her from above.
// She is long and thin and green, as a stem of the plant on which she waits: a triangle head with two large eyes at its
// corners, a long neck, and her two forelegs folded in front of it as hands in prayer. On the inner side of each foreleg
// is the black spot with a white middle that is the real sign of her kind. Her long wing covers lie on her back. Under
// them are her hind wings with a large eye spot each: she shows them in her display.
//
// Her head is at -y: at rest she faces Seven, down the screen. The input `mantis` gives the turn of her head (it follows
// Seven), the reach of her forelegs (0 folded, 1 at the full reach of a strike) and the height of her leap.

const GREEN = "#6f9036";
const GREEN_DARK = "#465f22";
const GREEN_LIGHT = "#a9bd62";
const COVER = "#7a9a40";
const EYE_GREEN = "#98ae52";
const HIND_WING = "#d8cf9c";
const SPOT_DARK = "#2a2420";
const SPOT_RING = "#e7c45a";
const SPOT_WHITE = "#f4ecd2";

/** The figure is this much larger than its parts: the field units of `MANTIS` are this many model units. */
const SIZE = 2.6;
/** The size of her face. */
const FACE = 0.6;

/** The lengths of the parts of a foreleg: the hip (coxa), the thigh with its spines, the shin and the claw. */
const ARM = { coxa: 15, femur: 20.5, tibia: 15.5, claw: 4 } as const;
/** The rest turns of a foreleg (her right one): forward, the thigh a little inward, the shin folded back on it. */
const ARM_REST = { coxa: Math.PI + 0.12, femur: -0.25, tibia: -2.84 } as const;
/** Her shoulders: there her forelegs start. */
const SHOULDER_Y = -33;
/**
 * In a strike her forelegs stretch this much longer: the tips reach `MANTIS.strike.reach` beyond her head, as the lane
 * in the sim.
 */
const STRETCH =
  (((MANTIS.body[0]?.along ?? 0) + MANTIS.strike.reach) / SIZE + SHOULDER_Y) /
  (ARM.coxa + ARM.femur + ARM.tibia + ARM.claw);

/** A foreleg: her right one. The thigh has a row of spines on its inner side, the hip the eye spot of her kind. */
const FORELEG: Part = {
  name: "arm-right",
  at: [3, SHOULDER_Y, 2],
  turn: [0, 0, ARM_REST.coxa],
  shape: { kind: "capsule", radius: 2.3, length: ARM.coxa - 4 },
  shapeAt: [0, ARM.coxa / 2, 0],
  color: GREEN,
  surface: "soft",
  parts: [
    {
      name: "armspot-right",
      at: [1.1, 8.5, 2],
      shape: { kind: "sphere", size: [1.9, 2.3, 0.6] },
      color: SPOT_DARK,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "armspot-eye-right",
          at: [0, 0, 0.4],
          shape: { kind: "sphere", size: [0.9, 1.1, 0.4] },
          color: SPOT_WHITE,
          surface: "flat",
          outline: false,
        },
      ],
    },
    {
      name: "femur-right",
      at: [0, ARM.coxa, 0],
      turn: [0, 0, ARM_REST.femur],
      shape: { kind: "capsule", radius: 2.8, length: ARM.femur - 5 },
      shapeAt: [0, ARM.femur / 2, 0.4],
      color: GREEN,
      surface: "soft",
      parts: [
        ...[0, 1, 2, 3].map((index): Part => ({
          name: `spine-${String(index)}-right`,
          at: [2.3, 4.5 + index * 3.8, 0.4],
          turn: [0, 0, -Math.PI / 2 + 0.55],
          shape: { kind: "cone", radius: 0.7, length: 3.2 },
          shapeAt: [0, 1.2, 0],
          color: GREEN_LIGHT,
          outline: false,
        })),
        {
          name: "tibia-right",
          at: [0, ARM.femur, 0],
          turn: [0, 0, ARM_REST.tibia],
          shape: { kind: "capsule", radius: 1.6, length: ARM.tibia - 3 },
          shapeAt: [0, ARM.tibia / 2, 0.6],
          color: GREEN,
          parts: [
            {
              name: "claw-right",
              at: [0, ARM.tibia, 0.6],
              turn: [0, 0, -0.55],
              shape: { kind: "cone", radius: 1.2, length: ARM.claw },
              shapeAt: [0, ARM.claw / 2 - 0.5, 0],
              color: GREEN_DARK,
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** The rest turns of her four walking legs (her right side; 0 is back, negative is to her right). */
const LEGS = {
  mid: { at: [4.5, -3, 0], turns: [-2.0, 1.0, 0.4], long: [22, 20, 8] },
  rear: { at: [4.5, 6, 0], turns: [-1.05, 0.65, 0.25], long: [24, 24, 9] },
} as const;
type LegName = keyof typeof LEGS;
const LEG_NAMES = ["mid", "rear"] as const satisfies readonly LegName[];

/** A long, thin walking leg: her right one. */
function leg(name: LegName): Part {
  const { at, turns, long } = LEGS[name];
  const [upper, lower, foot] = long;
  return {
    name: `leg-${name}-right`,
    at: [at[0], at[1], at[2]],
    turn: [0, 0, turns[0]],
    shape: { kind: "capsule", radius: 1.15, length: upper - 2 },
    shapeAt: [0, upper / 2, 0],
    color: GREEN,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, upper, 0],
        turn: [0, 0, turns[1]],
        shape: { kind: "capsule", radius: 0.85, length: lower - 2 },
        shapeAt: [0, lower / 2, 0],
        color: GREEN,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, lower, 0],
            turn: [0, 0, turns[2]],
            shape: { kind: "capsule", radius: 0.65, length: foot },
            shapeAt: [0, foot / 2, 0],
            color: GREEN_DARK,
            outline: false,
          },
        ],
      },
    ],
  };
}

/** Her long wing cover: her right one. It lies on her back, and it has a pale stripe at its outer edge. */
const COVER_PART: Part = {
  name: "cover-right",
  at: [1.3, -4, 6.5],
  turn: [0, 0, -0.06],
  shape: { kind: "sphere", size: [6.6, 30, 1.2] },
  shapeAt: [0, 29, 0],
  color: COVER,
  shine: 0.3,
  parts: [
    {
      name: "edge-right",
      at: [5, 27, 0.7],
      turn: [0, 0, -0.04],
      shape: { kind: "capsule", radius: 0.8, length: 42 },
      color: GREEN_LIGHT,
      outline: false,
    },
    {
      name: "vein-right",
      at: [0.6, 30, 1.1],
      shape: { kind: "capsule", radius: 0.35, length: 46 },
      color: GREEN_DARK,
      outline: false,
    },
    {
      name: "covertip-right",
      at: [0, 50, 0],
      shape: { kind: "sphere", size: [5.6, 9, 1.1] },
      color: COVER,
      outline: false,
    },
  ],
};

/** Her hind wing: her right one, with its large eye spot. Folded, it lies under her wing cover. */
const HIND_WING_PART: Part = {
  name: "hindwing-right",
  at: [1.5, -2, 5.6],
  turn: [0, 0, -0.1],
  shape: { kind: "sphere", size: [13, 25, 0.6] },
  shapeAt: [3, 23, 0],
  color: HIND_WING,
  surface: "soft",
  shine: 0,
  parts: [
    {
      name: "wingspot-right",
      at: [4.5, 25, 0.6],
      shape: { kind: "sphere", size: [7.5, 7.5, 0.6] },
      color: SPOT_DARK,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "wingspot-ring-right",
          at: [0, 0, 0.3],
          shape: { kind: "sphere", size: [5, 5, 0.5] },
          color: SPOT_RING,
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "wingspot-dot-right",
              at: [-0.6, 0.6, 0.3],
              shape: { kind: "sphere", size: [2.6, 2.6, 0.4] },
              color: SPOT_DARK,
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** Her long back part: green, with its segments, and the two short tails at its tip. */
const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 8, 0],
  parts: [
    {
      name: "belly",
      at: [0, 26, 0],
      shape: { kind: "sphere", size: [9.5, 28, 5.6] },
      color: GREEN,
      surface: "soft",
      shine: 0.25,
    },
    ...[10, 18, 26, 34, 42].map((y, index): Part => ({
      name: `segment-${String(index)}`,
      at: [0, y, 0],
      shape: { kind: "sphere", size: [9.4 - index * 0.5, 1.1, 5.7 - index * 0.3] },
      color: GREEN_DARK,
      outline: false,
    })),
    ...pair({
      name: "cercus-right",
      at: [1.4, 52, 0.5],
      turn: [0, 0, -0.3],
      shape: { kind: "capsule", radius: 0.6, length: 4 },
      shapeAt: [0, 2, 0],
      color: GREEN_DARK,
      outline: false,
    }),
  ],
};

/** A long, thin antenna. */
const ANTENNA: Part = {
  name: "antenna-right",
  at: [2.4, -11, 3.6],
  turn: [0, 0, Math.PI + 0.35],
  shape: { kind: "capsule", radius: 0.45, length: 17 },
  shapeAt: [0, 8.5, 0],
  color: GREEN_DARK,
  outline: false,
  parts: [
    {
      name: "antenna-end-right",
      at: [0, 17, 0],
      turn: [0, 0, -0.25],
      shape: { kind: "capsule", radius: 0.35, length: 14 },
      shapeAt: [0, 7, 0],
      color: GREEN_DARK,
      outline: false,
    },
  ],
};

/** Her triangle head: wide at her eyes, narrow at her mouth. Its joint is her neck: it turns there. */
const HEAD: Part = {
  name: "head",
  at: [0, -38, 4],
  parts: [
    {
      name: "skull",
      at: [0, -6, 0],
      shape: { kind: "sphere", size: [10, 6.4, 4.6] },
      color: GREEN,
      surface: "soft",
      shine: 0.3,
    },
    {
      name: "cheeks",
      at: [0, -11, -0.4],
      shape: { kind: "sphere", size: [5.6, 6, 3.6] },
      color: GREEN,
      surface: "soft",
    },
    {
      name: "snout",
      at: [0, -14.5, -0.4],
      turn: [0, 0, Math.PI],
      shape: { kind: "cone", radius: 2.8, length: 5.5 },
      shapeAt: [0, 1.5, 0],
      color: GREEN_LIGHT,
      outline: false,
    },
    ...[-2, 0, 2].map((x, index): Part => ({
      name: `ocellus-${String(index)}`,
      at: [x, -4.6 - (x === 0 ? 1 : 0), 4.4],
      shape: { kind: "sphere", size: [0.8, 0.8, 0.4] },
      color: GREEN_LIGHT,
      surface: "flat",
      outline: false,
    })),
    ...pair({
      name: "dome-right",
      at: [9, -6.4, 1.4],
      shape: { kind: "sphere", size: [4.6, 5, 4.6] },
      color: EYE_GREEN,
      shine: 0.6,
    }),
    ...pair(bossEye([8.6, -7.6, 4.9], GREEN, FACE)),
    ...pair({
      name: "brow-right",
      at: [7.4, -2.4, 8.4],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.1, length: 6 },
      color: GREEN_DARK,
      outline: false,
    }),
    ...pair(ANTENNA),
    ...pair({
      name: "jaw-right",
      at: [1.5, -17.5, -0.4],
      turn: [0, 0, Math.PI + 0.45],
      shape: { kind: "capsule", radius: 0.9, length: 2.6 },
      shapeAt: [0, 1.6, 0],
      color: GREEN_DARK,
      outline: false,
    }),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...LEG_NAMES.flatMap((name) => pair(leg(name))),
        ABDOMEN,
        {
          name: "thorax",
          at: [0, 0, 2],
          shape: { kind: "sphere", size: [6, 11, 5] },
          color: GREEN,
          surface: "soft",
        },
        ...pair(HIND_WING_PART),
        ...pair(COVER_PART),
        {
          name: "neck",
          at: [0, -20, 3],
          shape: { kind: "capsule", radius: 3.2, length: 22 },
          color: GREEN,
          surface: "soft",
          parts: [
            {
              name: "neck-ridge",
              at: [0, 0, 2.6],
              shape: { kind: "capsule", radius: 0.7, length: 22 },
              color: GREEN_LIGHT,
              outline: false,
            },
          ],
        },
        {
          name: "shoulders",
          at: [0, SHOULDER_Y, 3],
          shape: { kind: "sphere", size: [5.4, 5, 3.6] },
          color: GREEN,
          surface: "soft",
        },
        HEAD,
        ...pair(FORELEG),
      ],
    },
  ],
};

// The poses.

/** Turns the parts of a walking leg on both sides. */
function legs(name: LegName, upper: number, lower = 0, foot = 0): Pose {
  return addPoses(
    bothSides(`leg-${name}-right`, { turn: [0, 0, upper] }),
    bothSides(`shin-${name}-right`, { turn: [0, 0, lower] }),
    bothSides(`foot-${name}-right`, { turn: [0, 0, foot] }),
  );
}

/** The turns of a foreleg away from its rest (the right one; more: out to her side, and the shin opens). */
type ArmTurns = { coxa: number; femur: number; tibia: number; lift?: number; grow?: number };

function arm(side: "right" | "left", turns: ArmTurns): Pose {
  const sign = side === "right" ? 1 : -1;
  const z = (value: number): PartPose => ({ turn: [0, 0, value * sign] });
  return {
    [`arm-${side}`]: {
      turn: [0, 0, turns.coxa * sign],
      move: [0, 0, turns.lift ?? 0],
      grow: [1, turns.grow ?? 1, 1],
    },
    [`femur-${side}`]: z(turns.femur),
    [`tibia-${side}`]: z(turns.tibia),
  };
}

/** Both forelegs in the same pose. */
function arms(turns: ArmTurns): Pose {
  return addPoses(arm("right", turns), arm("left", turns));
}

/** Her forelegs straight to the front, as far as `reach` (0 folded in prayer, 1 at the full reach of a strike). */
function reachOut(reach: number): ArmTurns {
  return {
    coxa: -0.12 * reach,
    femur: -ARM_REST.femur * reach,
    tibia: -ARM_REST.tibia * reach,
    lift: 2 * reach,
    grow: 1 + (STRETCH - 1) * reach,
  };
}

/** Her forelegs open, high and wide: the threat before a strike (0 to 1). Her eye spots show. */
function openArms(part: number): ArmTurns {
  return { coxa: 0.5 * part, femur: 0.35 * part, tibia: 1.25 * part, lift: 4 * part };
}

/** Her wings: `cover` turns the wing covers out, `spread` the hind wings. The hind wings unfold as they spread. */
function wings(cover: number, spread: number): Pose {
  return addPoses(
    bothSides("cover-right", { turn: [0, 0, -cover], move: [0, 0, 1.5 * cover] }),
    // Folded, her hind wings lie narrow under her wing covers.
    bothSides("hindwing-right", {
      turn: [0, 0, -spread],
      grow:
        spread <= 0.01
          ? 0
          : [0.25 + 0.75 * Math.min(spread / 1.3, 1), 0.6 + 0.4 * Math.min(spread / 1.3, 1), 1],
    }),
  );
}

/** Her jaws: 0 shut, 1 wide open. */
function jaws(open: number): Pose {
  return bothSides("jaw-right", { turn: [0, 0, 0.6 * open] });
}

/** She is alive: she sways a little as a stem in the air, her antennas feel, her back part breathes. */
function alive(input: FigureInput, sway = 1): Pose {
  const { time } = input;
  const chew = input.angry === true ? Math.max(wave(time, 2.2), 0) : 0;
  return addPoses(
    {
      body: {
        turn: [0, 0, wave(time, 0.35) * 0.03 * sway],
        move: [wave(time, 0.35, 0.25) * 0.8 * sway, 0, 0],
      },
      abdomen: {
        turn: [0, 0, wave(time, 0.3, 0.4) * 0.04 * sway],
        grow: [1, 1 + 0.02 * wave(time, 0.5), 1],
      },
    },
    bothSides(
      "antenna-right",
      { turn: [0, 0, wave(time, 0.7) * 0.12] },
      { turn: [0, 0, wave(time, 0.7, 0.35) * 0.12] },
    ),
    bothSides(
      "antenna-end-right",
      { turn: [0, 0, wave(time, 1.1, 0.2) * 0.2] },
      { turn: [0, 0, wave(time, 1.1, 0.6) * 0.2] },
    ),
    // In her anger her jaws work all the time.
    jaws(0.5 * chew),
  );
}

/** At rest: she prays on her stem. Only her head moves. */
function pray(input: FigureInput): Pose {
  const bob = wave(input.time, 0.4, 0.1) * 0.04;
  return addPoses(
    alive(input),
    face(input, restMood(input), FACE),
    arms({ coxa: bob, femur: -bob, tibia: 0 }),
  );
}

/** As a stem: straight and thin, her forelegs straight to the front together, her legs along her body. */
function stemPose(part: number): Pose {
  return addPoses(
    arms({ coxa: -0.2 * part, femur: -ARM_REST.femur * part, tibia: -ARM_REST.tibia * part }),
    legs("mid", -0.85 * part, -0.9 * part),
    legs("rear", 0.85 * part, -0.6 * part),
    bothSides("antenna-right", { turn: [0, 0, -0.3 * part] }),
  );
}

/** She waits as a stem: her eyes are half shut. */
function stem(input: FigureInput): Pose {
  return addPoses(alive(input), face(input, mixMood(PROUD, DAZED, 0.7), FACE), stemPose(1));
}

/** She sees Seven: her eyes open wide. She is still a stem. */
function notice(input: FigureInput): Pose {
  const wide = ease(input.motionTime / 0.4);
  return addPoses(alive(input), face(input, mixMood(DAZED, SURPRISED, wide), FACE), stemPose(1));
}

/** She unfolds from the stem: her legs, then her forelegs. */
function unfold(input: FigureInput): Pose {
  const part = ease(input.motionTime / MANTIS.entrance.riseSeconds);
  return addPoses(
    alive(input),
    face(input, mixMood(SURPRISED, PROUD, part), FACE),
    stemPose(1 - part),
    { body: { grow: 1 + 0.06 * Math.sin(part * Math.PI) } },
  );
}

/** Her cry: she rears up, her forelegs wide open, her wings half open, her jaws wide. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.28, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 17) * up;
  return addPoses(
    alive(input, 1 - up),
    face(input, mixMood(restMood(input), FURIOUS, up), FACE),
    arms(openArms(1.15 * up)),
    wings(0.45 * up, 0.9 * up),
    jaws(up),
    {
      body: { move: [shake * 1.2, 0, 5 * up], grow: 1 + 0.08 * up },
      head: { grow: 1 + 0.14 * up },
      abdomen: { grow: [1, 1 - 0.08 * up, 1] },
    },
    bothSides("antenna-right", { turn: [0, 0, 0.4 * up + 0.1 * shake] }),
  );
}

/** Her walk: her four legs step in turns, her forelegs stay folded. */
function walk(input: FigureInput): Pose {
  const step = (phase: number) => wave(input.time, 2.4, phase);
  return addPoses(
    alive(input, 0.4),
    face(input, restMood(input), FACE),
    {
      "leg-mid-right": { turn: [0, 0, 0.32 * step(0)] },
      "leg-mid-left": { turn: [0, 0, 0.32 * step(0)] },
      "leg-rear-right": { turn: [0, 0, 0.3 * step(0.5)] },
      "leg-rear-left": { turn: [0, 0, 0.3 * step(0.5)] },
      "shin-mid-right": { turn: [0, 0, 0.18 * step(0.25)] },
      "shin-mid-left": { turn: [0, 0, 0.18 * step(0.75)] },
      body: { move: [0.8 * step(0.1), 0, 0.6 * Math.abs(step(0))] },
    },
    arms({ coxa: -0.05, femur: 0.05, tibia: 0 }),
  );
}

/** Her warning: her forelegs open wide and tremble, her eye spots show, her body draws back. */
function cock(input: FigureInput): Pose {
  const set = ease(input.motionTime / 0.16);
  const tremble = wave(input.time, 21) * 0.04 * set;
  return addPoses(
    alive(input, 0.3),
    face(input, mixMood(ANGRY, FURIOUS, set), FACE),
    arms({ ...openArms(set), coxa: 0.5 * set + tremble }),
    jaws(0.7 * set),
    { body: { move: [0, 3 * set, 2 * set], grow: [1, 1 - 0.04 * set, 1] } },
  );
}

/** Her strike: her forelegs shoot out straight to the front, her body stretches after them. */
function strike(input: FigureInput): Pose {
  const reach = input.mantis?.reach ?? ease(input.motionTime / MANTIS.strike.outSeconds);
  return addPoses(
    alive(input, 0),
    face(input, FURIOUS, FACE),
    arms(reachOut(reach)),
    jaws(1),
    legs("mid", 0.25 * reach, -0.2 * reach),
    legs("rear", -0.25 * reach, 0.2 * reach),
    { body: { grow: [1 - 0.06 * reach, 1 + 0.05 * reach, 1] } },
  );
}

/** Her weak moment: her forelegs lie out on the leaves, they sink, and she pants. */
function recover(input: FigureInput): Pose {
  const reach = input.mantis?.reach ?? 1 - 0.4 * ease(input.motionTime);
  const pant = wave(input.time, 2.6);
  const sag = 1 - reach;
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(DAZED, ANGRY, 0.35), FACE),
    arms({ ...reachOut(reach), tibia: -ARM_REST.tibia * reach - 0.4 * sag, lift: -1 }),
    jaws(0.3 + 0.2 * pant),
    { body: { grow: [1 + 0.025 * pant, 1, 1 - 0.03 * pant] } },
  );
}

/** Her leap: she draws in her legs, and her wings flutter. */
function leap(input: FigureInput): Pose {
  const air =
    input.mantis?.air ?? Math.sin(Math.PI * Math.min(input.motionTime / MANTIS.leap.seconds, 1));
  const flutter = wave(input.time, 19);
  return addPoses(
    alive(input, 0),
    face(input, mixMood(restMood(input), FURIOUS, 0.6), FACE),
    wings(0.3 * air, (0.6 + 0.25 * flutter) * air),
    legs("mid", -0.5 * air, -0.5 * air),
    legs("rear", 0.45 * air, -0.4 * air),
    arms({ coxa: -0.1 * air, femur: 0.2 * air, tibia: 0 }),
  );
}

/** Her display: she rears up, her wings stand open with their eye spots, her forelegs are high and wide. */
function displayPose(input: FigureInput, open: number): Pose {
  return addPoses(
    face(input, mixMood(restMood(input), FURIOUS, open), FACE),
    wings(0.85 * open, 1.4 * open),
    arms({ ...openArms(1.25 * open), lift: 6 * open }),
    jaws(open),
    {
      body: { move: [0, 2 * open, 6 * open], grow: 1 + 0.06 * open },
      abdomen: { grow: [1 + 0.06 * open, 1 - 0.12 * open, 1] },
      head: { grow: 1 + 0.1 * open },
    },
  );
}

/** She rears up and opens her wings. */
function rear(input: FigureInput): Pose {
  return addPoses(
    alive(input, 0.3),
    displayPose(input, ease(input.motionTime / MANTIS.display.rearSeconds)),
  );
}

/** She rattles her open wings: her back part pumps, her wings tremble. */
function rattle(input: FigureInput): Pose {
  const tremble = wave(input.time, 24);
  return addPoses(
    alive(input, 0),
    displayPose(input, 1),
    bothSides("hindwing-right", { turn: [0, 0.12 * tremble, 0.05 * tremble] }),
    bothSides("cover-right", { turn: [0, 0.06 * tremble, 0] }),
    { abdomen: { turn: [0, 0, 0.05 * wave(input.time, 6)] } },
  );
}

/** She closes her wings again. */
function close(input: FigureInput): Pose {
  return addPoses(
    alive(input, 0.3),
    displayPose(input, 1 - ease(input.motionTime / MANTIS.display.closeSeconds)),
  );
}

/** She lays her egg case: her back part bends and pumps, her wing covers lift. */
function lay(input: FigureInput): Pose {
  const pump = Math.max(wave(input.time, 1.8), 0);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), PROUD, 0.6), FACE),
    wings(0.22, 0.1),
    {
      abdomen: {
        turn: [0, 0, 0.1 * wave(input.time, 0.9)],
        grow: [1 + 0.08 * pump, 1 + 0.04 * pump, 1],
        move: [0, 2 * pump, -1.5 * pump],
      },
    },
    bothSides("lid-right", { move: [0, -3 * FACE, 0] }),
  );
}

/** Her groom: she lifts one foreleg to her mouth and cleans it, then the other. Her eyes are half shut. */
function groom(input: FigureInput): Pose {
  const { time } = input;
  const side = wave(input.motionTime, 0.55, 0.25) > 0 ? "right" : "left";
  const lift = ease(Math.abs(wave(input.motionTime, 0.55, 0.25)) * 2);
  const lick = wave(time, 5) * lift;
  const head = side === "right" ? -1 : 1;
  return addPoses(
    alive(input, 0.4),
    face(input, mixMood(restMood(input), DAZED, 0.55), FACE),
    arm(side, {
      coxa: -0.55 * lift,
      femur: -0.35 * lift + 0.06 * lick,
      tibia: 0.5 * lift,
      lift: 3 * lift,
    }),
    jaws(0.5 + 0.5 * lick),
    { head: { turn: [0, 0, 0.25 * head * lift], move: [0, -1 * lift, 1.5 * lift] } },
  );
}

/**
 * Her death: she rears up with her forelegs wide, as in her cry, and shakes. Then she tips over on her side, her legs
 * curl in, her wings hang open. The blast of the effects covers the end.
 */
function death(input: FigureInput): FigurePose {
  const time = input.motionTime;
  const length = BOSS_DEATH.blastSeconds;
  const up = ease(time / 0.3) * (1 - ease((time - 0.7) / 0.4));
  const tip = ease((time - 0.6) / (length - 0.7));
  const still = { ...input, mad: 0, mantis: { head: 0, reach: 0, air: 0 } };
  const pose = addPoses(
    face(still, mixMood(FURIOUS, DAZED, tip), FACE),
    arms(openArms(1.2 * up + 0.4 * tip)),
    wings(0.4 * up + 0.5 * tip, 0.9 * up + 0.7 * tip),
    jaws(1 - 0.6 * tip),
    legs("mid", 0.6 * tip, 0.9 * tip, 0.5 * tip),
    legs("rear", 0.9 * tip, 0.9 * tip, 0.5 * tip),
    bothSides("antenna-right", { turn: [0, 0, 0.5 * tip] }),
    {
      body: {
        turn: [0, 0.9 * tip, 0.25 * tip],
        move: [0, 0, 5 * up],
        grow: 1 + 0.06 * up - 0.08 * tip,
      },
      head: { turn: [0, 0, -0.4 * tip] },
      abdomen: { turn: [0, 0, 0.3 * tip] },
    },
  );
  return bossDeath(input, pose);
}

/** The pose of each motion, without the size, the turn of her head and her wear. */
function motionPose(input: FigureInput): FigurePose {
  const live = (parts: Pose): FigurePose => ({ parts, flash: 0 });
  switch (input.motion) {
    case "stem":
      return live(stem(input));
    case "notice":
      return live(notice(input));
    case "unfold":
      return live(unfold(input));
    case "roar":
      return live(roar(input, MANTIS.roarSeconds));
    case "rage":
      return live(roar(input, MANTIS.rageSeconds));
    case "walk":
      return live(walk(input));
    case "cock":
      return live(cock(input));
    case "strike":
      return live(strike(input));
    case "recover":
      return live(recover(input));
    case "leap":
      return live(leap(input));
    case "rear":
      return live(rear(input));
    case "rattle":
      return live(rattle(input));
    case "close":
      return live(close(input));
    case "lay":
      return live(lay(input));
    case "groom":
      return live(groom(input));
    case "death":
      return death(input);
    default:
      return live(pray(input));
  }
}

const NONE: PartPose = { grow: 0 };

/** What she lost in the fight: in phase 4 the tip of an antenna, in phase 5 also the tip of a wing cover. */
function changes(input: FigureInput): Pose {
  const wear = input.motion === "death" ? 2 : (input.wear ?? 0);
  return addPoses(
    wear >= 1 ? { "antenna-end-left": NONE } : {},
    wear >= 2 ? { "covertip-right": NONE, "antenna-end-right": { grow: [1, 0.5, 1] } } : {},
  );
}

/** Her head follows Seven (`mantis.head`). */
function headTurn(input: FigureInput): Pose {
  return { head: { turn: [0, 0, input.mantis?.head ?? 0] } };
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    {
      head: { move: [0, 2 * hurt, 0], turn: [0, 0, 0.06 * hurt] },
      body: { move: [0, 1.2 * hurt, 0] },
    },
    bothSides("lid-right", { move: [0, -6 * FACE * hurt, 0] }),
  );
}

/** The part of the flash of a hit that she shows. */
const DIM = 0.7;

/** The pose with its size. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const grown = parts.figure?.grow === 0 ? {} : { figure: { grow: SIZE } };
  // A motion that does not open her wings keeps them folded.
  const folded = parts["hindwing-right"] === undefined ? wings(0, 0) : {};
  return {
    parts: addPoses(parts, folded, changes(input), headTurn(input), flinch(input.hurt ?? 0), grown),
    flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
  };
}

export const mantis: Figure = {
  name: "mantis",
  label: "Gottesanbeterin",
  spec: { root },
  motions: [
    { name: "pray", label: "Lauern", seconds: null },
    { name: "stem", label: "Als Stängel", seconds: null },
    { name: "notice", label: "Bemerken", seconds: MANTIS.entrance.noticeSeconds },
    { name: "unfold", label: "Entfalten", seconds: MANTIS.entrance.riseSeconds },
    { name: "roar", label: "Schrei", seconds: MANTIS.roarSeconds },
    { name: "rage", label: "Wut", seconds: MANTIS.rageSeconds },
    { name: "walk", label: "Gehen", seconds: null },
    { name: "cock", label: "Arme öffnen", seconds: null },
    { name: "strike", label: "Fangschlag", seconds: null },
    { name: "recover", label: "Erholen", seconds: null },
    { name: "leap", label: "Sprung", seconds: MANTIS.leap.seconds },
    { name: "rear", label: "Aufrichten", seconds: MANTIS.display.rearSeconds },
    { name: "rattle", label: "Rasseln", seconds: null },
    { name: "close", label: "Flügel schließen", seconds: MANTIS.display.closeSeconds },
    { name: "lay", label: "Eier legen", seconds: MANTIS.eggs.laySeconds },
    { name: "groom", label: "Putzen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
