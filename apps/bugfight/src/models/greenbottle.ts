import { eggParts } from "./eggcluster.ts";
import {
  abdomenBand,
  abdomenMiddle,
  AWAKE,
  flight,
  flyRoot,
  wingsOpen,
  type FlyLook,
} from "./fly.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  clamp,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The greenbottle: a fat blow fly in metallic green and gold. Its mark is its back part: the bomb bay. Before a drop, the
// back part swells, its two halves open at the end, and the egg cluster in it glows. At its death, it swells up as a
// balloon and pops.

const GREEN = "#23a65c";
const DEEP = "#0d6b58";
const GOLD = "#b8d94a";

const ABDOMEN: Vec3 = [15, 17, 12];
const MIDDLE = abdomenMiddle(ABDOMEN);

/** The bomb bay: two flaps over the end of the back part, and the eggs between them. */
function bay(): Part[] {
  const flap = (side: 1 | -1): Part => ({
    name: side === 1 ? "flap-right" : "flap-left",
    at: [side * 2, MIDDLE - 4, 1],
    shape: { kind: "half", size: [side * 13, 15.5, 11.5] },
    shapeAt: [-side * 1.5, -2, 0],
    color: GREEN,
    shine: 0.9,
  });
  return [
    // They lie over the flaps: gold and deep green.
    abdomenBand("band-1", ABDOMEN, MIDDLE + 10, GOLD, 1.5, 0.9),
    abdomenBand("band-2", ABDOMEN, MIDDLE + 4.5, DEEP, 1.9, 0.9),
    {
      name: "bay-dark",
      at: [0, MIDDLE - 9, 5],
      shape: { kind: "sphere", size: [8.5, 10, 7] },
      color: "#2a0d1c",
      surface: "flat",
      outline: false,
    },
    { name: "bay-eggs", at: [0, MIDDLE - 10, 9], parts: eggParts("bay-", 0.72) },
    flap(1),
    flap(-1),
  ];
}

const LOOK: FlyLook = {
  thorax: GREEN,
  stripe: GOLD,
  abdomen: GREEN,
  head: "#2c4a44",
  eye: "#a3271f",
  leg: "#17272a",
  wing: "#dfeee0",
  vein: "#4d7a66",
  belly: "#a9d98a",
  thoraxSize: [15.5, 14.5, 11],
  abdomenSize: ABDOMEN,
  shine: 0.95,
  legWidth: 1.6,
  marks: bay(),
};

export const GREENBOTTLE_DEATH_SECONDS = 0.8;
/** It swells up for this long, then it pops. */
export const GREENBOTTLE_POP_SECONDS = 0.38;

/** The bomb bay: 0 is shut, 1 is open. The eggs in it swell and glow. */
function open(part: number, t: number): Pose {
  const swell = 1 + 0.12 * part + wave(t, 7) * 0.03 * part;
  return {
    abdomen: { grow: [swell, 1 + 0.05 * part, 1] },
    ...bothSides("flap-right", { turn: [0, 0, 0.42 * part], move: [5.5 * part, 1.5 * part, 0] }),
    "bay-eggs": { grow: part * (1 + wave(t, 6) * 0.1) },
    "bay-dark": { grow: part },
  };
}

/** In the gallery, the motion "bay" opens the bay one time in each 1.6 seconds. In the game, the sim says how far. */
function openingOf(input: FigureInput): number {
  if (input.ripe !== undefined) return clamp(input.ripe, 0, 1);
  if (input.motion !== "bay") return 0;
  return ease((input.motionTime % 1.6) / 0.5) * (1 - ease(((input.motionTime % 1.6) - 1.1) / 0.2));
}

/** The heavy flight: slower beats, and the back part hangs and swings. */
function heavyFlight(time: number): Pose {
  return addPoses(flight(time), {
    torso: { move: [0, wave(time, 1.3) * 1.5, 0], grow: [1 + wave(time, 2.6) * 0.02, 1, 1] },
    abdomen: { turn: [0, 0, wave(time, 1.3, 0.3) * 0.07] },
  });
}

function motionOf(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const part = openingOf(input);
  const base = addPoses(heavyFlight(time), open(part, time));
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, {
          torso: { turn: [0, 0, 0.18 * squash], grow: [1 + 0.14 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "drop": {
      // The cluster is out: the empty back part springs back.
      const spring = (1 - ease(t / 0.3)) * wave(t, 7, 0.25);
      return {
        parts: addPoses(heavyFlight(time), open(Math.max(1 - t / 0.12, 0), time), {
          torso: { grow: [1 - 0.12 * spring, 1 + 0.14 * spring, 1] },
        }),
        flash: 0,
      };
    }
    case "death": {
      // It swells up as a balloon and wobbles, then it pops: only its wings flutter on for a moment.
      const balloon = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.18, 1.1],
          [0.36, 1.55],
          [0.4, 0],
        ],
        t,
      );
      const popped = ease((t - 0.36) / 0.3);
      const wobble = wave(t, 13) * 0.1 * (1 - popped);
      const body: PartPose = {
        grow: [balloon * (1 + wobble), balloon * (1 - wobble), balloon],
      };
      const shrink = 1 - ease((t - 0.55) / 0.25);
      return {
        parts: addPoses(
          AWAKE,
          wingsOpen(time, 1, 14),
          open(0, time),
          {
            thorax: body,
            abdomen: body,
            head: { grow: balloon === 0 ? 0 : 1 + (balloon - 1) * 0.4 },
          },
          bothSides("eye-right", { grow: 1.3 }),
          bothSides("wing-right", {
            move: [popped * 26, popped * 10, 0],
            turn: [0, 0, popped * 2.4],
            grow: shrink,
          }),
          ...["front", "mid", "rear"].map((leg) =>
            bothSides(`leg-${leg}-right`, {
              move: [popped * 18, 0, 0],
              turn: [0, 0, popped * -2],
              grow: shrink,
            }),
          ),
        ),
        flash: balloon > 1.3 ? 0.25 : 1 - ease(t / 0.15),
      };
    }
    default:
      // "hover" and "bay": the bay itself comes from `open()`. Before the drop, it blinks.
      return { parts: base, flash: part > 0.15 ? Math.max(wave(time, 6), 0) * 0.28 * part : 0 };
  }
}

/** The figure is larger than its hit area: a fat bomber. */
const SIZE = 1.18;

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionOf(input);
  return { parts: addPoses(parts, { torso: { grow: SIZE } }), flash };
}

export const greenbottle: Figure = {
  name: "greenbottle",
  label: "Schmeißfliege",
  spec: { root: flyRoot(LOOK), shine: 0.6 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "bay", label: "Klappe öffnen", seconds: null },
    { name: "drop", label: "Abwurf", seconds: 0.3 },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: GREENBOTTLE_DEATH_SECONDS },
  ],
  pose,
};
