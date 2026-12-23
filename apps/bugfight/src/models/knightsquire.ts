import { KNIGHT_SQUIRE } from "../content/greenknight.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// A squire of the Green Knight, seen from above: a young bush-cricket with no wings yet, light green with a brown stripe. It
// wears a pot of dark iron as a helmet, a little too large for it, and it is as proud as its master: it salutes with its two
// antennae. Its head is at +y.

const GREEN = "#86ad4c";
const GREEN_DARK = "#4c6b28";
const PALE = "#b9d082";
const BROWN = "#6a4a2a";
const IRON = "#4d5a41";
const IRON_LIGHT = "#7f8d70";
const GOLD = "#7d6430";
const EYE = "#f7f2dc";
const PUPIL = "#1c1712";

/** A thin leg: its two parts. The angles are for the right side (0 is to the front, negative is to its right). */
function leg(
  name: string,
  at: [number, number, number],
  turns: [number, number],
  long: [number, number],
  thick: number,
): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turns[0]],
    shape: { kind: "capsule", radius: thick, length: long[0] - thick },
    shapeAt: [0, long[0] / 2, 0],
    color: GREEN,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long[0], 0],
        turn: [0, 0, turns[1]],
        shape: { kind: "capsule", radius: 0.9, length: long[1] },
        shapeAt: [0, long[1] / 2, 0],
        color: GREEN_DARK,
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("front", [4, 8, 0], [-0.8, 0.5], [9, 8], 1.2)),
        ...pair(leg("mid", [4.4, 2, 0], [-1.6, -0.6], [9, 9], 1.2)),
        ...pair(leg("hind", [4, -4, 1], [-2.3, -0.95], [19, 20], 2.5)),
        {
          name: "abdomen",
          at: [0, -9, 0],
          shape: { kind: "sphere", size: [7, 13, 5.4] },
          color: GREEN,
          surface: "soft",
          parts: [
            {
              name: "stripe",
              at: [0, 0.6, 5],
              shape: { kind: "capsule", radius: 1.3, length: 17 },
              color: BROWN,
              outline: false,
            },
            ...[-6, -1, 4].map((y, index): Part => ({
              name: `segment-${String(index)}`,
              at: [0, y, 0.4],
              shape: { kind: "sphere", size: [6.6, 0.7, 5.3] },
              color: GREEN_DARK,
              outline: false,
            })),
          ],
        },
        {
          name: "thorax",
          at: [0, 5, 1.4],
          shape: { kind: "sphere", size: [6.6, 6.6, 5.4] },
          color: PALE,
          surface: "soft",
        },
        {
          name: "head",
          at: [0, 12, 2],
          parts: [
            {
              name: "skull",
              at: [0, 2, 0],
              shape: { kind: "sphere", size: [6.4, 7.6, 5] },
              color: GREEN,
              surface: "soft",
            },
            ...pair({
              name: "eye-right",
              at: [4.3, 4.6, 3.2],
              shape: { kind: "sphere", size: [2.3, 2.6, 1.8] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 0.7, 1.3],
                  shape: { kind: "sphere", size: [1.1, 1.3, 0.7] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            // Its helmet: a pot with a rim of old gold. It slips over its brow.
            {
              name: "helmet",
              at: [0, -0.6, 4.4],
              shape: { kind: "sphere", size: [6.4, 5.4, 4] },
              color: IRON,
              surface: "soft",
              shine: 0.5,
              parts: [
                {
                  name: "helmet-rim",
                  at: [0, 4, 0.6],
                  turn: [0, 0, Math.PI / 2],
                  shape: { kind: "capsule", radius: 0.9, length: 9 },
                  color: GOLD,
                  outline: false,
                },
                {
                  name: "helmet-spike",
                  at: [0, 2, 3.4],
                  turn: [-0.5, 0, 0],
                  shape: { kind: "cone", radius: 1.4, length: 6 },
                  shapeAt: [0, 2.4, 0],
                  color: IRON_LIGHT,
                  outline: false,
                },
              ],
            },
            ...pair({
              name: "antenna-right",
              at: [2, 7.4, 2],
              turn: [0, 0, -0.75],
              shape: { kind: "capsule", radius: 0.75, length: 17 },
              shapeAt: [0, 8.5, 0],
              color: GREEN_DARK,
              outline: false,
              parts: [
                {
                  name: "antenna-end-right",
                  at: [0, 17, 0],
                  turn: [0, 0, -0.35],
                  shape: { kind: "capsule", radius: 0.5, length: 14 },
                  shapeAt: [0, 7, 0],
                  color: BROWN,
                  outline: false,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The pose of its hind legs: 0 folded, 1 stretched in the leap. */
function kick(part: number): Pose {
  return addPoses(
    bothSides("leg-hind-right", { turn: [0, 0, -0.5 * part] }),
    bothSides("shin-hind-right", { turn: [0, 0, 0.75 * part] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  switch (input.motion) {
    case "death": {
      const out = ease(motionTime / 0.35);
      return {
        parts: addPoses(kick(out), {
          figure: { grow: 1 - 0.65 * out, turn: [0, 0, 2.4 * out] },
          helmet: { move: [6 * out, 9 * out, 8 * out], turn: [0, 0, 2 * out] },
        }),
        flash: 1 - out,
      };
    }
    case "hit": {
      // It ducks and jerks back.
      const back = 1 - ease(motionTime / 0.25);
      return {
        parts: addPoses(
          kick(0.35 * back),
          { figure: { move: [0, -3 * back, 0], grow: [1 + 0.12 * back, 1 - 0.14 * back, 1] } },
          bothSides("antenna-right", { turn: [0, 0, -0.5 * back] }),
        ),
        flash: 0.75 * back,
      };
    }
    case "leap": {
      const part = Math.min(motionTime / KNIGHT_SQUIRE.hopSeconds, 1);
      const air = Math.sin(Math.PI * part);
      return {
        parts: addPoses(
          kick(1 - 0.6 * part),
          { body: { grow: [1 - 0.08 * air, 1 + 0.12 * air, 1] } },
          bothSides("antenna-right", { turn: [0, 0, -0.7 * air] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.5 * air] }),
        ),
        flash: 0,
      };
    }
    case "salute": {
      // As its master: the antennae cross, and then they open with a snap.
      const part = motionTime / KNIGHT_SQUIRE.saluteSeconds;
      const cross = ease(part / 0.34) * (1 - ease((part - 0.55) / 0.2));
      const open = ease((part - 0.55) / 0.2);
      return {
        parts: addPoses(
          bothSides("antenna-right", { turn: [0, 0, 0.98 * cross - 0.35 * open] }),
          bothSides("antenna-end-right", { turn: [0, 0, 0.35 * Math.max(cross, open)] }),
          { head: { move: [0, 1.4 * cross, 0] }, body: { grow: 1 + 0.06 * open } },
        ),
        flash: 0,
      };
    }
    default:
      return {
        parts: addPoses(
          {
            abdomen: { grow: [1 + 0.05 * wave(time, 1.8), 1, 1] },
            helmet: { turn: [0, 0, 0.08 * wave(time, 0.9)] },
          },
          bothSides(
            "antenna-right",
            { turn: [0, 0, 0.16 * wave(time, 1.2)] },
            { turn: [0, 0, 0.16 * wave(time, 1.2, 0.4)] },
          ),
        ),
        flash: 0,
      };
  }
}

export const knightSquire: Figure = {
  name: "knightsquire",
  label: "Knappe des Ritters",
  spec: { root },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "leap", label: "Sprung", seconds: KNIGHT_SQUIRE.hopSeconds },
    { name: "salute", label: "Gruß", seconds: KNIGHT_SQUIRE.saluteSeconds },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
