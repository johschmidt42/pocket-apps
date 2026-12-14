import { WASP_GUARD } from "../content/waspqueen.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, wave, type Pose, type Vec3 } from "./pose.ts";

// A wasp of the guard of the queen: a slim young wasp with a helmet of white paper (a half of a cap of its cell) and a
// straight sting as a lance. The player sees it from above. Its head is at -y, as the head of the queen. En garde, its
// back part swings under it, so that the lance points to the front.

const BLACK = "#241c24";
const YELLOW = "#f2ac14";
const ORANGE = "#e8761c";
const WING = "#8f5a2a";
const STEEL = "#e4ebf4";
const HELMET = "#e9dfc9";
const HELMET_LINE = "#a3967c";
const EYE = "#fff6e0";
const PUPIL = "#2a0d10";

const SIZE = 1.5;

function leg(name: string, y: number, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at: [4, y, -2],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.9, length: 12 },
    shapeAt: [0, 6, 0],
    color: ORANGE,
  };
}

function band(index: number, y: number, size: Vec3): Part {
  return {
    name: `band-${String(index)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size },
    color: BLACK,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("rear", 3, -1.15)),
        ...pair(leg("mid", 0, -1.7)),
        ...pair(leg("front", -4, -2.25)),
        {
          name: "abdomen",
          at: [0, 9, 0],
          shape: { kind: "sphere", size: [5.6, 10, 5.2] },
          shapeAt: [0, 11, 0],
          color: YELLOW,
          parts: [
            band(1, 5.4, [5, 1.5, 4.6]),
            band(2, 10.4, [5.9, 1.5, 5.5]),
            band(3, 15.4, [5.3, 1.4, 4.9]),
            {
              name: "lance",
              at: [0, 20, 0],
              shape: { kind: "cone", radius: 1.7, length: 17 },
              shapeAt: [0, 8, 0],
              color: STEEL,
              shine: 1,
            },
          ],
        },
        ...pair({
          name: "wing-right",
          at: [4, -1, 5],
          turn: [0, 0, -1.25],
          shape: { kind: "sphere", size: [4, 13, 0.4] },
          shapeAt: [0, 13, 0],
          color: WING,
          surface: "wing",
          parts: [
            {
              name: "vein-right",
              at: [2.4, 12, 0.4],
              shape: { kind: "capsule", radius: 0.5, length: 19 },
              color: "#4a2a14",
              outline: false,
            },
          ],
        }),
        {
          name: "breast",
          at: [0, 0, 1],
          shape: { kind: "sphere", size: [6.4, 8, 5.6] },
          color: BLACK,
          parts: pair({
            name: "sign-right",
            at: [2.6, -1, 4.6],
            turn: [0, 0, -0.2],
            shape: { kind: "capsule", radius: 0.7, length: 4.4 },
            color: YELLOW,
            outline: false,
          }),
        },
        {
          name: "head",
          at: [0, -10, 2],
          shape: { kind: "sphere", size: [7.4, 5.4, 5] },
          color: YELLOW,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.7, -1.8, 3.6],
              shape: { kind: "sphere", size: [2.5, 2.4, 1.6] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.5, -0.7, 1],
                  shape: { kind: "sphere", size: [1.1, 1.3, 0.8] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            {
              // The helmet: its brim hangs low over the eyes, so that the guard looks grim.
              name: "helmet",
              at: [0, 1.9, 3],
              shape: { kind: "sphere", size: [7.6, 4.1, 4.4] },
              color: HELMET,
              shine: 0,
              parts: [
                {
                  name: "helmet-point",
                  at: [0, 1, 2.6],
                  shape: { kind: "cone", radius: 2.2, length: 8 },
                  shapeAt: [0, 3.6, 0],
                  color: HELMET,
                  shine: 0,
                },
                ...[-3.6, 3.6].map((x, index): Part => ({
                  name: `helmet-line-${String(index)}`,
                  at: [x, 0, 3.9],
                  shape: { kind: "sphere", size: [0.6, 2.8, 0.4] },
                  color: HELMET_LINE,
                  outline: false,
                })),
              ],
            },
            ...pair({
              name: "feeler-right",
              at: [2.6, -4.4, 1.6],
              turn: [0, 0, -2.5],
              shape: { kind: "capsule", radius: 0.6, length: 7 },
              shapeAt: [0, 3.8, 0],
              color: BLACK,
            }),
          ],
        },
      ],
    },
  ],
};

/** The length of its flinch at a hit. */
const HIT_SECONDS = 0.22;

/** It flies: its wings buzz, its legs hang. `front` swings the lance to the front (0 to 1). */
function fly(input: FigureInput, front: number, beat = 1): Pose {
  const { time } = input;
  const buzz = wave(time, 14) * 0.24 * beat;
  return addPoses(bothSides("wing-right", { turn: [0, 0, buzz] }), {
    torso: { move: [0, wave(time, 1.4) * 1.1, 0] },
    abdomen: {
      turn: [0, 0, front * Math.PI * 0.94 + wave(time, 0.9) * 0.05 * (1 - front)],
      move: [-4 * front, -2 * front, -5 * front],
    },
    lance: { turn: [0, 0, 0.19 * front] },
  });
}

function motionPose(input: FigureInput): Pose {
  const { motion, motionTime, time } = input;
  switch (motion) {
    case "hatch": {
      const out = ease(clamp(motionTime / WASP_GUARD.hatchSeconds, 0, 1));
      return addPoses(
        fly(input, 0, out),
        bothSides("wing-right", {
          turn: [0, 0, 1 - out],
          grow: [0.4 + 0.6 * out, 0.4 + 0.6 * out, 1],
        }),
        { torso: { grow: 0.3 + 0.7 * out, turn: [0, 0, (1 - out) * 2.4] } },
      );
    }
    case "aim": {
      const set = ease(clamp(motionTime / 0.2, 0, 1));
      const back = ease(clamp(motionTime / 0.9, 0, 1));
      return addPoses(fly(input, set), {
        torso: {
          move: [wave(time, 22) * 0.5 * back, 6 * back, 0],
          grow: [1 + 0.08 * back, 1 - 0.08 * back, 1],
        },
      });
    }
    case "thrust":
      return addPoses(
        fly(input, 1, 0),
        bothSides("wing-right", { turn: [0, 0, 0.75] }),
        ...["rear", "mid", "front"].map((name) =>
          bothSides(`leg-${name}-right`, { turn: [0, 0, 1] }),
        ),
        { torso: { grow: [0.84, 1.24, 1] } },
      );
    case "hit": {
      const squash = 1 - ease(clamp(motionTime / HIT_SECONDS, 0, 1));
      return addPoses(fly(input, 0), {
        torso: { grow: [1 + 0.2 * squash, 1 - 0.16 * squash, 1], move: [0, 4 * squash, 0] },
      });
    }
    case "death": {
      const part = clamp(motionTime / 0.35, 0, 1);
      return addPoses(fly(input, 0, 0), {
        torso: { turn: [0, 0, part * 3], grow: 1 - part },
      });
    }
    default:
      return fly(input, 0);
  }
}

function flashOf({ motion, motionTime }: FigureInput): number {
  if (motion === "death") return 1;
  return motion === "hit" ? 1 - ease(clamp(motionTime / HIT_SECONDS, 0, 1)) : 0;
}

function pose(input: FigureInput): FigurePose {
  return {
    parts: addPoses(motionPose(input), { body: { grow: SIZE } }),
    flash: flashOf(input),
  };
}

export const waspGuard: Figure = {
  name: "waspguard",
  label: "Wespen-Garde",
  spec: { root },
  motions: [
    { name: "idle", label: "Formation", seconds: null },
    { name: "hatch", label: "Schlüpfen", seconds: WASP_GUARD.hatchSeconds },
    { name: "aim", label: "En garde", seconds: WASP_GUARD.aimSeconds },
    { name: "thrust", label: "Stoß", seconds: null },
    { name: "hit", label: "Treffer", seconds: HIT_SECONDS },
    { name: "death", label: "Tod", seconds: 0.35 },
  ],
  pose,
};
