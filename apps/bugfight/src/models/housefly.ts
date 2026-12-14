import { flight, flyRoot, AWAKE, onItsBack, wingsOpen, type FlyLook } from "./fly.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The house fly: grey with four dark stripes on its thorax, a pale back part with a dark line, and large brick red eyes.
// Its nice pose: it sits, its wings lie along its body, and it rubs its front legs in front of its head.

const LOOK: FlyLook = {
  thorax: "#8b92a0",
  stripe: "#2f323d",
  abdomen: "#b0a58e",
  head: "#5d6270",
  eye: "#d2381f",
  leg: "#33343f",
  wing: "#e3edf2",
  vein: "#6c7684",
  belly: "#d9cfae",
  thoraxSize: [10.5, 10.5, 7.5],
  abdomenSize: [9.5, 12.5, 7],
  legWidth: 1.15,
  marks: marks(),
};

/** The dark line along the back part, and the dark spots at its sides. */
function marks(): Part[] {
  const dark = "#4a4640";
  return [
    {
      name: "line",
      at: [0, -9, 6.2],
      shape: { kind: "capsule", radius: 1.1, length: 13 },
      color: dark,
      outline: false,
    },
    ...[0, 1].flatMap((row) =>
      [1, -1].map((side): Part => ({
        name: `patch-${String(row)}-${side === 1 ? "right" : "left"}`,
        at: [side * (5.2 - row * 1.2), -7 - row * 6, 4.6 - row * 0.4],
        turn: [0, side * 0.6, side * 0.35],
        shape: { kind: "sphere", size: [2.7, 1.7, 1.2] },
        color: dark,
        outline: false,
      })),
    ),
  ];
}

/** The figure is larger than its hit area: its eyes and its legs must be easy to see. */
const SIZE = 1.2;

/** The length of its death. */
export const HOUSEFLY_DEATH_SECONDS = 0.85;

/**
 * It sits: the wings lie along the body, and the front legs rub each other in front of the head. Now and then it stops
 * and tilts its head.
 */
function rub(time: number): Pose {
  // It rubs for 1.1 seconds, then it rests for a moment.
  const beat = time % 1.45;
  const busy = ease(beat / 0.1) * (1 - ease((beat - 1.05) / 0.15));
  const stroke = wave(time, 6.5) * busy;
  const legs = (phase: number): PartPose => ({
    turn: [0, 0, 0.5],
    move: [0, stroke * 2.8 * phase, 0],
  });
  return addPoses(
    AWAKE,
    {
      torso: { grow: [1, 1 + stroke * 0.015, 1], turn: [0, 0, wave(time, 0.7) * 0.05] },
      head: { turn: [0, 0, (1 - busy) * 0.3 * wave(time, 0.35)] },
      mouth: { grow: [1, 1 + 0.5 * (1 - busy), 1] },
    },
    // The legs reach forward, and the shins meet in front of the head. They slide along each other.
    bothSides("leg-front-right", legs(1), legs(-1)),
    bothSides("shin-front-right", { turn: [0, 0, 0.35 + stroke * 0.12], grow: [1.3, 1.2, 1.3] }),
    bothSides("wing-right", { turn: [0, 0, wave(time, 0.9) * 0.03] }),
  );
}

/**
 * Without breath after its jump: the wings hang half open and beat slowly, the lids are half shut, its legs hang, it
 * wobbles, and drops of sweat fly off its head.
 */
function winded(time: number, t: number): Pose {
  const squash = keys(
    [
      [0, 0.3],
      [0.12, -0.12],
      [0.24, 0.06],
      [0.4, 0],
    ],
    t,
  );
  const pant = wave(t, 3.2);
  const drop = (t * 1.9) % 1;
  return addPoses(
    wingsOpen(time, 0.55, 7),
    {
      torso: {
        turn: [0, 0, wave(t, 1.3) * 0.2],
        grow: [1 + squash + pant * 0.05, 1 - squash * 0.8 + pant * 0.03, 1],
      },
      abdomen: { grow: 1 + pant * 0.08, turn: [0, 0, wave(t, 1.3, 0.3) * 0.16] },
      mouth: { grow: [1.3, 1.7 + pant * 0.3, 1] },
      head: { turn: [0, 0, wave(t, 1.3, 0.2) * 0.14] },
    },
    bothSides("lid-right", { grow: 1 }),
    bothSides("pupil-right", { grow: 0.75 }),
    bothSides("leg-front-right", { turn: [0, 0, -0.25] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.5 + pant * 0.1] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.35] }),
    bothSides("sweat-right", {
      move: [drop * 7, drop * 7, 0],
      grow: Math.sin(Math.PI * drop) * 1.9,
    }),
  );
}

/** The warning: it shakes, its wings stand up and buzz, its eyes get large, and it blinks. */
function warn(time: number, t: number): FigurePose {
  const wound = ease(t / 0.25);
  return {
    parts: addPoses(
      flight(time),
      wingsOpen(time, 0.35 * wound, 30),
      {
        torso: {
          move: [wave(t, 22) * 1.1 * wound, -5 * wound, 0],
          grow: [1 + 0.14 * wound, 1 - 0.14 * wound, 1],
        },
        head: { grow: 1 + 0.12 * wound },
      },
      bothSides("eye-right", { grow: 1 + 0.22 * wound }),
      bothSides("pupil-right", { grow: 1 - 0.3 * wound }),
      bothSides("leg-front-right", { turn: [0, 0, -0.3 * wound] }),
    ),
    // It blinks three times, faster and faster.
    flash: Math.max(wave(t * t * 1.2 + t * 2.6, 1), 0) * 0.75,
  };
}

/** The dash at Seven: long and thin, the wings back, the legs along the body. */
function charge(time: number, t: number): Pose {
  const long = keys(
    [
      [0, 0],
      [0.07, 0.42],
      [0.3, 0.28],
    ],
    t,
  );
  return addPoses(
    flight(time),
    { torso: { grow: [1 - long * 0.45, 1 + long, 1] } },
    bothSides("wing-right", { turn: [0, 0, -0.35] }),
    bothSides("leg-front-right", { turn: [0, 0, -1.1] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.6] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.4] }),
  );
}

function motionOf(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "rub":
      return { parts: rub(time), flash: 0 };
    case "land": {
      // The wings fold, the legs spread, and the body squashes on the ground.
      const folded = ease(t / 0.18);
      const squash = keys(
        [
          [0, -0.12],
          [0.1, 0.22],
          [0.25, 0],
        ],
        t,
      );
      return {
        parts: addPoses(AWAKE, wingsOpen(time, 1 - folded), {
          torso: { grow: [1 + squash, 1 - squash * 0.7, 1] },
        }),
        flash: 0,
      };
    }
    case "jump": {
      // It is thin and long across its way: a smear.
      const smear = 1 - ease(t / 0.16);
      return {
        parts: addPoses(flight(time), { torso: { grow: [1 + 0.55 * smear, 1 - 0.3 * smear, 1] } }),
        flash: 0,
      };
    }
    case "winded":
      return { parts: winded(time, t), flash: 0 };
    case "warn":
      return warn(time, t);
    case "rush":
      return { parts: charge(time, t), flash: 0 };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(flight(time), {
          torso: { turn: [0, 0, 0.5 * squash], grow: [1 + 0.22 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death":
      return {
        parts: addPoses(onItsBack(t, HOUSEFLY_DEATH_SECONDS), {
          torso: { turn: [0, 0, t * 9] },
        }),
        flash: 1 - ease(t / 0.15),
      };
    default:
      return { parts: flight(time), flash: 0 };
  }
}

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionOf(input);
  return { parts: addPoses(parts, { torso: { grow: SIZE } }), flash };
}

export const housefly: Figure = {
  name: "housefly",
  label: "Stubenfliege",
  spec: { root: flyRoot(LOOK) },
  motions: [
    { name: "hover", label: "Fliegen", seconds: null },
    { name: "land", label: "Landen", seconds: 0.25 },
    { name: "rub", label: "Beine reiben", seconds: null },
    { name: "jump", label: "Ausweichen", seconds: 0.2 },
    { name: "winded", label: "Außer Atem", seconds: null },
    { name: "warn", label: "Warnung", seconds: 0.6 },
    { name: "rush", label: "Angriff", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: HOUSEFLY_DEATH_SECONDS },
  ],
  pose,
};
