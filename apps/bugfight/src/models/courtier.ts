import { COURTIER } from "../content/flylord.ts";
import { flyWing } from "./fly-parts.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// A courtier of the Lord of the Flies (`flylord.ts`): a small green bottle fly (Lucilia) in a collar of cake paper, seen
// from above. Its metal green shows it at first sight against the blue of its king and the cream of the cake. Its head is
// at -y, as the head of its king. See `COURTIER`.

const GREEN = "#2f9e58";
const GREEN_DARK = "#146239";
const GREEN_LIGHT = "#a6f0b8";
const EYE = "#a3182f";
const EYE_LIGHT = "#ff9aa8";
const LEG = "#14201b";
const PAPER = "#f4f1ea";

const leg = (name: string, y: number, turn: number): Part => ({
  name: `leg-${name}-right`,
  at: [5, y, -3],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.5, length: 10 },
  shapeAt: [0, 6, 0],
  color: LEG,
});

const root: Part = {
  name: "body",
  parts: [
    ...pair(leg("rear", 6, -0.8)),
    ...pair(leg("mid", 1, -1.6)),
    ...pair(leg("front", -4, -2.4)),
    {
      name: "belly",
      at: [0, 10, 0],
      shape: { kind: "sphere", size: [9, 11, 7.5] },
      color: GREEN,
      shine: 1,
      parts: [-3.5, 2, 7].map((y, index): Part => ({
        name: `ring-${String(index)}`,
        at: [0, y, 1],
        shape: { kind: "sphere", size: [8.6 - index * 0.7, 1.1, 6.8 - index * 0.4] },
        color: GREEN_DARK,
        outline: false,
      })),
    },
    {
      name: "breast",
      at: [0, -1, 3],
      shape: { kind: "sphere", size: [8.6, 7.6, 7] },
      color: GREEN,
      shine: 1,
      parts: [
        {
          name: "gloss",
          at: [-3, 1.6, 6],
          turn: [0, 0, 0.9],
          shape: { kind: "capsule", radius: 0.9, length: 4 },
          color: GREEN_LIGHT,
          outline: false,
        },
      ],
    },
    ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((angle, index): Part => ({
      name: `fold-${String(index)}`,
      at: [Math.sin(angle) * 8.6, -7.5 + Math.cos(angle) * 3.6, 4],
      turn: [0, 0, -angle * 0.8],
      shape: { kind: "sphere", size: [3, 3.8, 1.4] },
      color: PAPER,
      shine: 0,
    })),
    ...pair(flyWing({ at: [5, 0, 8], length: 25, width: 7 })),
    {
      name: "head",
      at: [0, -12, 4],
      shape: { kind: "sphere", size: [6.5, 5.5, 5] },
      color: GREEN_DARK,
      parts: pair({
        name: "eye-right",
        at: [5, -0.5, 1.5],
        turn: [0, 0, -0.25],
        shape: { kind: "sphere", size: [4.8, 6.4, 4.6] },
        color: EYE,
        shine: 1,
        parts: [
          {
            name: "glint-right",
            at: [1, 2.4, 4],
            shape: { kind: "sphere", size: [1.3, 1.6, 0.7] },
            color: EYE_LIGHT,
            surface: "flat",
            outline: false,
          },
        ],
      }),
    },
  ],
};

/** Its flight: the wings whirr, the body jitters a little. All motions lie on top of it. */
function hover({ time }: FigureInput, perSecond = 24): Pose {
  return addPoses(
    { body: { move: [0.8 * wave(time, 9), 0.8 * wave(time, 7, 0.3), 0] } },
    bothSides("wing-right", {
      turn: [0, 0.5 * wave(time, perSecond), -0.5 + 0.2 * wave(time, perSecond, 0.25)],
    }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.12 * wave(time, 1.4)] }),
  );
}

function animate(input: FigureInput): FigurePose {
  const { motion, motionTime } = input;
  switch (motion) {
    case "warn": {
      // It blinks and crouches back, as each enemy before a straight attack.
      const part = Math.min(motionTime / COURTIER.blinkSeconds, 1);
      const shake = 1.5 * part * wave(motionTime, 19);
      return {
        parts: addPoses(hover(input, 27), {
          body: { move: [shake, 4 * part, 0], grow: [1 + 0.12 * part, 1 - 0.12 * part, 1] },
        }),
        flash: wave(motionTime, 5) > 0 ? 0.55 : 0,
      };
    }
    case "dash":
      return {
        parts: addPoses(
          bothSides("wing-right", { turn: [0, 0.5 * wave(input.time, 27), 0.3] }),
          bothSides("leg-front-right", { turn: [0, 0, 1.7] }),
          bothSides("leg-mid-right", { turn: [0, 0, 1.1] }),
          { body: { grow: [0.9, 1.18, 1] } },
        ),
        flash: 0,
      };
    case "hatch": {
      const out = ease(Math.min(motionTime / COURTIER.hatchSeconds, 1));
      return {
        parts: addPoses(hover(input, 12 + 12 * out), {
          body: { grow: 0.35 + 0.65 * out, turn: [0, 0, (1 - out) * 4] },
        }),
        flash: 0,
      };
    }
    case "death": {
      // It spins down like a fly on its back.
      const part = Math.min(motionTime / 0.5, 1);
      return {
        parts: addPoses(hover(input, 6), {
          body: { turn: [0, Math.PI * ease(part * 2), part * 7], grow: 1 - 0.85 * part * part },
        }),
        flash: 0.7 * (1 - part),
      };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

/** A courtier as a figure for the view, the viewer and the tests. */
export const courtier: Figure = {
  name: "courtier",
  label: "Höfling",
  spec: { root, shine: 0.5 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "warn", label: "Blinken", seconds: COURTIER.blinkSeconds },
    { name: "dash", label: "Sausen", seconds: null },
    { name: "hatch", label: "Schlüpfen", seconds: COURTIER.hatchSeconds },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose: animate,
};
