import { DRILL_GRUB } from "../content/drillmaster.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, wave, type Pose } from "./pose.ts";

// A grub of the Drillmaster, seen from above: a fat larva of a wood wasp that looks out of its hole. Its rings are dull and
// sandy, its head is a hard brown cap with strong jaws and small angry eyes. Its front is at -y, its tail is in the dark
// hole. See `DRILL_GRUB` and `sim/drillmaster-things.ts`.

const SKIN = "#a78a63";
const SKIN_DARK = "#75603f";
const CAP = "#6a3d22";
const JAW = "#2a1812";
const EYE = "#f0e2cf";

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...[0, 1, 2].map((ring): Part => ({
          name: `ring-${String(ring)}`,
          at: [0, 11 - ring * 7.5, ring * 4],
          shape: { kind: "sphere", size: [12.5 + ring * 1.3, 7, 9] },
          color: ring === 0 ? SKIN_DARK : SKIN,
          surface: "soft",
          shine: 0.04,
        })),
        {
          name: "head",
          at: [0, -11.5, 12],
          shape: { kind: "sphere", size: [10.4, 8, 8] },
          color: CAP,
          surface: "soft",
          shine: 0.25,
          parts: [
            ...pair({
              name: "eye-right",
              at: [4.4, -2.6, 6.6],
              shape: { kind: "sphere", size: [2.5, 2.2, 1.6] },
              color: EYE,
              surface: "flat",
              outline: false,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.5, -0.6, 1.4],
                  shape: { kind: "sphere", size: [1.3, 1.4, 0.6] },
                  color: "#b3261c",
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "brow-right",
              at: [4.4, -0.2, 8.2],
              turn: [0, 0, -1.05],
              shape: { kind: "capsule", radius: 0.9, length: 5 },
              color: JAW,
              outline: false,
            }),
            ...pair({
              name: "jaw-right",
              at: [3.4, -6.6, 1],
              turn: [0, 0, 2.7],
              shape: { kind: "cone", radius: 2, length: 7 },
              shapeAt: [0, 2.4, 0],
              color: JAW,
              shine: 0.8,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** It looks around, and its rings move in waves. */
function sit(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    {
      body: { turn: [0, 0, 0.09 * wave(time, 0.7)] },
      "ring-1": { grow: 1 + 0.05 * wave(time, 1.4) },
      "ring-2": { grow: 1 + 0.05 * wave(time, 1.4, 0.35) },
      head: { turn: [0, 0, 0.12 * wave(time, 0.9)], move: [0, 0.8 * wave(time, 1.4, 0.5), 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.2 - 0.2 * wave(time, 2.2)] }),
  );
}

/** It swells: its cheeks are full, its jaws open. Then it spits. */
function chew(input: FigureInput): Pose {
  const full = ease(input.motionTime / DRILL_GRUB.chewSeconds);
  return addPoses(
    sit(input),
    {
      body: { move: [0, 4 * full, 0] },
      "ring-2": { grow: 1 + 0.26 * full },
      "ring-1": { grow: 1 + 0.12 * full },
      head: { move: [0.6 * full * wave(input.time, 12), 0, 0] },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.7 * full] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "peek": {
      const out = ease(t / DRILL_GRUB.peekSeconds);
      return {
        parts: addPoses(sit(input), {
          figure: { grow: Math.max(0.35 + 0.65 * out, 0.001) },
          body: { move: [0, 14 * (1 - out), 0] },
        }),
        flash: 0,
      };
    }
    case "hide": {
      const gone = ease(t / DRILL_GRUB.hideSeconds);
      return {
        parts: addPoses(sit(input), {
          figure: { grow: Math.max(1 - gone, 0.001) },
          body: { move: [0, 12 * gone, 0] },
        }),
        flash: 0,
      };
    }
    case "chew":
      return { parts: chew(input), flash: 0 };
    case "hit":
      return {
        parts: addPoses(sit(input), { body: { move: [0, 2.4 * (1 - ease(t / 0.12)), 0] } }),
        flash: 0.5 * (1 - ease(t / 0.12)),
      };
    case "death": {
      const part = clamp(t / 0.3, 0, 1);
      return {
        parts: addPoses(sit(input), {
          figure: { grow: Math.max((1 + 0.5 * ease(part * 2)) * (1 - ease(part * 2 - 1)), 0.001) },
        }),
        flash: 1 - part,
      };
    }
    default:
      return { parts: sit(input), flash: 0 };
  }
}

export const drillGrub: Figure = {
  name: "drillgrub",
  label: "Holzmade",
  spec: { root, shine: 0.25 },
  motions: [
    { name: "sit", label: "Schauen", seconds: null },
    { name: "peek", label: "Auftauchen", seconds: DRILL_GRUB.peekSeconds },
    { name: "chew", label: "Ausholen", seconds: DRILL_GRUB.chewSeconds },
    { name: "hide", label: "Verschwinden", seconds: DRILL_GRUB.hideSeconds },
    { name: "hit", label: "Treffer", seconds: 0.12 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
