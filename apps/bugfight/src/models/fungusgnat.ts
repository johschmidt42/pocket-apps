import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The fungus gnat ("Trauermücke", Bradysia) from above: +y is its head. Its marks: a small, thin body with a high,
// humped back, long thin legs that hang down in the flight, long antennae of beads, and two pale wings with a dark fork of
// veins. The real one is dark and smoky. Here, it is rust orange with bright wings: the user could not see the dark one on
// the dark floor of the pots (104.0). It is the only enemy that rises out of the soil: in its rise, its legs hang straight down and its wings beat hard.

export const FUNGUS_GNAT_COLORS = {
  body: "#c9612c",
  back: "#8d3f24",
  band: "#f0c08a",
  head: "#5c2a1e",
  eye: "#140e11",
  leg: "#d8b48c",
  antenna: "#c79a72",
  wing: "#dfe6ea",
  vein: "#7b6f74",
  soil: "#5a3f2a",
};
const C = FUNGUS_GNAT_COLORS;

/** A long thin leg with a knee. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, knee: number, long: number): Part {
  const thigh = 8 * long;
  const shin = 12 * long;
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.7, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: C.leg,
    outline: false,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, thigh, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 0.5, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: C.leg,
        outline: false,
      },
    ],
  };
}

/** An antenna of beads: two thin parts with small beads on them. */
const antenna: Part = {
  name: "antenna-right",
  at: [1.2, 2, 1],
  turn: [0, 0, -0.42],
  shape: { kind: "capsule", radius: 0.55, length: 7 },
  shapeAt: [0, 3.5, 0],
  color: C.antenna,
  outline: false,
  parts: [
    ...[2, 5].map((y, index): Part => ({
      name: `bead-${String(index)}-right`,
      at: [0, y, 0],
      shape: { kind: "sphere", size: [0.85, 0.85, 0.85] },
      color: C.antenna,
      outline: false,
    })),
    {
      name: "antenna-tip-right",
      at: [0, 7, 0],
      turn: [0, 0, 0.32],
      shape: { kind: "capsule", radius: 0.45, length: 6 },
      shapeAt: [0, 3, 0],
      color: C.antenna,
      outline: false,
      parts: [1.5, 4.5].map((y, index): Part => ({
        name: `tip-bead-${String(index)}-right`,
        at: [0, y, 0],
        shape: { kind: "sphere", size: [0.7, 0.7, 0.7] },
        color: C.antenna,
        outline: false,
      })),
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [2.4, 4.5, -2], -0.45, 0.5, 1)),
        ...pair(leg("mid", [3, 1.5, -2], -1.55, -0.3, 1.05)),
        ...pair(leg("rear", [2.6, -1.2, -2], -2.45, -0.35, 1.2)),
        {
          name: "belly",
          at: [0, -2.5, 0.5],
          shape: { kind: "capsule", radius: 2.5, length: 12 },
          shapeAt: [0, -7.5, 0],
          color: C.body,
          shine: 0.35,
          parts: [-4.5, -8, -11.5].map((y, index): Part => ({
            name: `band-${String(index)}`,
            at: [0, y, 0.6],
            shape: { kind: "sphere", size: [2.75, 0.8, 2.6] },
            color: C.band,
            outline: false,
          })),
        },
        {
          // The high, humped back of a gnat.
          name: "back",
          at: [0, 2.2, 2.2],
          shape: { kind: "sphere", size: [4.4, 5.4, 4.8] },
          color: C.back,
          shine: 0.45,
        },
        ...pair({
          name: "wing-right",
          at: [2.4, 2.6, 4.2],
          turn: [0, 0, -2.0],
          shape: { kind: "sphere", size: [3.9, 10.5, 0.4] },
          shapeAt: [0, 10.2, 0],
          color: C.wing,
          surface: "wing",
          parts: [
            {
              // The dark fork of the veins: the mark of the gnat.
              name: "vein-right",
              at: [0.4, 7, 0.4],
              turn: [0, 0, 0.08],
              shape: { kind: "capsule", radius: 0.42, length: 10 },
              color: C.vein,
              outline: false,
              parts: [
                {
                  name: "fork-right",
                  at: [0, 4, 0],
                  turn: [0, 0, -0.45],
                  shape: { kind: "capsule", radius: 0.34, length: 6 },
                  shapeAt: [0, 3, 0],
                  color: C.vein,
                  outline: false,
                },
              ],
            },
          ],
        }),
        {
          name: "head",
          at: [0, 8, 1.5],
          shape: { kind: "sphere", size: [2.9, 2.5, 2.5] },
          color: C.head,
          parts: [
            ...pair({
              name: "eye-right",
              at: [2.1, 0.5, 0.9],
              shape: { kind: "sphere", size: [1.6, 1.9, 1.7] },
              color: C.eye,
              shine: 1,
              outline: false,
            }),
            ...pair(antenna),
          ],
        },
      ],
    },
  ],
};

/** The flight: the wings beat, the long legs hang back and sway. `hard`: a fast, hard beat (the rise and the dive). */
function flight(time: number, hard: number): Pose {
  const beat = 30 + 8 * hard;
  return addPoses(
    {
      torso: { turn: [0, 0, wave(time, 2.1) * 0.1 * (1 - hard)] },
      belly: { turn: [0, 0, wave(time, 2.7, 0.2) * 0.18] },
    },
    bothSides("wing-right", {
      turn: [0, wave(time, beat) * (0.75 + 0.2 * hard), 0.55 + wave(time, beat, 0.25) * 0.35],
    }),
    bothSides("leg-front-right", { turn: [0, 0, wave(time, 1.9) * 0.1] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.2 * hard + wave(time, 1.9, 0.3) * 0.1] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.3 * hard + wave(time, 1.9, 0.6) * 0.12] }),
    bothSides(
      "antenna-right",
      { turn: [0, 0, wave(time, 3.1) * 0.15] },
      { turn: [0, 0, wave(time, 2.8, 0.4) * 0.15] },
    ),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "ascend":
      return { parts: flight(time, 1), flash: 0 };
    case "quiver": {
      // It quivers: a fast shiver of the whole body, the wings up, the legs pulled in.
      const shiver = wave(time, 26) * 0.12;
      return {
        parts: addPoses(
          flight(time, 0.5),
          { torso: { turn: [0, 0, shiver], grow: [1.08, 1.08, 1] } },
          bothSides("leg-rear-right", { turn: [0, 0, 0.5] }),
          bothSides("leg-mid-right", { turn: [0, 0, 0.35] }),
        ),
        flash: 0,
      };
    }
    case "plunge":
      // Its wings and legs go back: an arrow.
      return {
        parts: addPoses(
          flight(time, 1),
          bothSides("wing-right", { turn: [0, 0, -0.45] }),
          bothSides("leg-front-right", { turn: [0, 0, -0.9] }),
          bothSides("leg-rear-right", { turn: [0, 0, 0.35] }),
          { torso: { grow: [0.92, 1.14, 1] } },
        ),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.15);
      return {
        parts: addPoses(flight(time, 0), {
          torso: { grow: [1 + 0.22 * dent, 1 - 0.16 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // Its legs and wings fold, and it falls in a spiral.
      const fold = ease(t / 0.15);
      const small = keys(
        [
          [0, 1.2],
          [0.4, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          flight(time, 0),
          { torso: { turn: [0, 0, t * 18], grow: clamp(small, 0.001, 2) } },
          bothSides("wing-right", { turn: [0, 0, -0.9 * fold] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.6 * fold] }),
          bothSides("leg-rear-right", { turn: [0, 0, -0.6 * fold] }),
        ),
        flash: 1 - ease(t / 0.1),
      };
    }
    default:
      return { parts: flight(time, 0), flash: 0 };
  }
}

export const fungusgnat: Figure = {
  name: "fungusgnat",
  label: "Trauermücke",
  spec: { root, shine: 0.35 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "ascend", label: "Aufsteigen", seconds: null },
    { name: "quiver", label: "Zittern", seconds: null },
    { name: "plunge", label: "Sturzflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.15 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
