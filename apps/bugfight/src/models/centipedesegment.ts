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

// A segment of the body of the giant centipede (`centipede.ts`), seen from above: a flat, glossy plate of red-brown
// armor with two grooves and a dark rim, and a pair of long orange legs with dark claws. As its head, its front is at -y.
// The plates lie over each other as the tiles of a roof. The last segment has the two long tail legs. The player sees a
// long body of many of them: all legs move in one wave that runs from the head to the tail.

export const PLATE = "#97301a";
export const PLATE_DARK = "#4a130c";
export const PLATE_LIGHT = "#d8683c";
const MEMBRANE = "#3a1410";
export const LEG = "#d56a26";
export const LEG_DARK = "#8c3414";
export const LEG_CLAW = "#2a0d0a";
export const VENOM = "#ff2e88";

/** The figure is this much larger than its parts. The head has the same size. */
export const SIZE = 3;

/** A leg of three parts that gets thin to its claw. The joint is at its root, the leg goes along +y of the joint. */
export function leg(name: string, at: Vec3, turn: number, long: number, thick: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.65 * thick, length: 6.2 * long },
    shapeAt: [0, 3.6 * long, 0],
    color: LEG,
    shine: 0.5,
    parts: [
      {
        name: `knee-${name}-right`,
        at: [0, 7.4 * long, 0],
        turn: [0, 0, -0.5],
        shape: { kind: "capsule", radius: 1.25 * thick, length: 5.4 * long },
        shapeAt: [0, 3.2 * long, 0],
        color: LEG,
        shine: 0.5,
        parts: [
          {
            name: `joint-${name}-right`,
            at: [0, 0, 0.6],
            shape: { kind: "sphere", size: [1.5 * thick, 1.2 * thick, 1.2 * thick] },
            color: LEG_DARK,
            outline: false,
          },
          {
            name: `foot-${name}-right`,
            at: [0, 6.8 * long, 0],
            turn: [0, 0, -0.45],
            shape: { kind: "cone", radius: 1.15 * thick, length: 7 * long },
            shapeAt: [0, 3 * long, 0],
            color: LEG_CLAW,
            shine: 0.4,
          },
          {
            // The spine of the leg: it grows in hot pink before the leg sheds it.
            name: `spine-${name}-right`,
            at: [0, 3.5 * long, 1.5],
            parts: [
              {
                name: `needle-${name}-right`,
                at: [0, 4.4, 0],
                shape: { kind: "cone", radius: 1.5, length: 11 },
                color: VENOM,
                surface: "flat",
              },
              {
                name: `needle-light-${name}-right`,
                at: [0, 3, 1.3],
                shape: { kind: "cone", radius: 0.6, length: 7 },
                color: "#ffd9ea",
                surface: "flat",
                outline: false,
              },
            ],
          },
        ],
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
        ...pair(leg("walk", [8, 0.5, -1.5], -1.42, 1.15, 1)),
        // The long legs at its tail: thick, with a thorn.
        ...pair({
          name: "tail-right",
          at: [4.5, 5.5, -1],
          turn: [0, 0, -0.34],
          shape: { kind: "capsule", radius: 2.5, length: 9 },
          shapeAt: [0, 5.5, 0],
          color: PLATE,
          shine: 0.5,
          parts: [
            {
              name: "tail-thorn-right",
              at: [-1.6, 9, 0.6],
              turn: [0, 0, 0.8],
              shape: { kind: "cone", radius: 1, length: 4.4 },
              shapeAt: [0, 1.8, 0],
              color: LEG_CLAW,
              outline: false,
            },
            {
              name: "tail-mid-right",
              at: [0, 11.5, 0],
              turn: [0, 0, 0.12],
              shape: { kind: "capsule", radius: 2, length: 9 },
              shapeAt: [0, 5, 0],
              color: LEG,
              shine: 0.5,
              parts: [
                {
                  name: "tail-end-right",
                  at: [0, 10.5, 0],
                  turn: [0, 0, 0.16],
                  shape: { kind: "cone", radius: 1.7, length: 13 },
                  shapeAt: [0, 6, 0],
                  color: LEG_DARK,
                  shine: 0.4,
                },
              ],
            },
          ],
        }),
        {
          name: "membrane",
          at: [0, 0, -1.5],
          shape: { kind: "sphere", size: [8.6, 9.4, 4] },
          color: MEMBRANE,
          shine: 0,
        },
        // The roots of its legs: small orange knobs at the sides of the plate.
        ...pair({
          name: "knob-right",
          at: [9.2, 0.4, 0.4],
          shape: { kind: "sphere", size: [2.6, 3.2, 2.4] },
          color: LEG_DARK,
        }),
        {
          name: "plate",
          at: [0, 0, 1.4],
          shape: { kind: "sphere", size: [10.6, 7.9, 5.4] },
          color: PLATE,
          surface: "soft",
          shine: 0.75,
          parts: [
            // The dark rim at the back of the plate, and two grooves along it.
            ...[-2, -1, 0, 1, 2].map((place): Part => ({
              name: `rim-${String(place + 2)}`,
              at: [place * 3.5, 6.3 - Math.abs(place) * 0.95, 3 - Math.abs(place) * 0.35],
              turn: [0, 0, Math.PI / 2 + place * 0.2],
              shape: { kind: "capsule", radius: 0.85, length: 2.9 },
              color: PLATE_DARK,
              outline: false,
            })),
            ...pair({
              name: "groove-right",
              at: [4, -0.4, 4.75],
              turn: [0, 0, -0.07],
              shape: { kind: "capsule", radius: 0.5, length: 8 },
              color: PLATE_DARK,
              outline: false,
            }),
            {
              name: "ridge",
              at: [0, -0.6, 5.1],
              shape: { kind: "capsule", radius: 0.75, length: 6.4 },
              color: PLATE_LIGHT,
              outline: false,
            },
            ...pair({
              name: "edge-right",
              at: [8.4, -0.6, 2.9],
              turn: [0, 0, 0.06],
              shape: { kind: "capsule", radius: 0.6, length: 5 },
              color: PLATE_LIGHT,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The legs swing this far, and the pair swings against each other. */
const STRIDE = 0.42;

/**
 * The steps of its pair of legs: `gait` gives their phase in turns. The phase comes from the way that the centipede
 * crawled and the place of the segment: the feet do not slide, and a wave runs through the body.
 */
function steps(input: FigureInput): Pose {
  const phase = (input.gait ?? 0) + input.time * 0.25;
  const step = (shift: number): PartPose => ({ turn: [0, 0, wave(phase, 1, shift) * STRIDE] });
  const knee = (shift: number): PartPose => ({
    turn: [0, 0, wave(phase, 1, shift + 0.25) * STRIDE * 0.6],
  });
  const lift = (shift: number): PartPose => ({
    grow: 1 + 0.07 * wave(phase, 1, shift + 0.25),
  });
  return addPoses(
    bothSides("leg-walk-right", step(0), step(0.5)),
    bothSides("leg-walk-right", lift(0), lift(0.5)),
    bothSides("knee-walk-right", knee(0), knee(0.5)),
    { plate: { turn: [0, wave(phase, 1) * 0.05, 0] } },
  );
}

/** The long legs at the end: `wear` is how far they are out. They sway. */
function tail(input: FigureInput): Pose {
  const out = ease(input.wear ?? 0);
  const sway = wave(input.time, 0.9) * 0.12;
  return addPoses(
    bothSides("tail-right", { grow: out, turn: [0, 0, sway] }, { grow: out, turn: [0, 0, -sway] }),
    bothSides(
      "tail-end-right",
      { turn: [0, 0, wave(input.time, 0.9, -0.15) * 0.2] },
      { turn: [0, 0, -wave(input.time, 0.9, -0.15) * 0.2] },
    ),
  );
}

/** The spines of its legs: they grow with the glow (`ripe`) and tremble. */
function spines(input: FigureInput): Pose {
  const glow = input.ripe ?? 0;
  const tremble = wave(input.time, 23) * 0.14 * glow;
  return bothSides("spine-walk-right", { grow: ease(glow) * 1.1, turn: [0, 0, tremble] });
}

function pose(input: FigureInput): FigurePose {
  const base = addPoses(steps(input), tail(input), spines(input), { figure: { grow: SIZE } });
  if (input.motion !== "death") return { parts: base, flash: 0 };
  // It cracks: it jumps up, turns and is gone.
  const t = input.motionTime;
  const size = keys(
    [
      [0, 1],
      [0.14, 1.28],
      [0.5, 0],
    ],
    t,
  );
  return {
    parts: addPoses(base, {
      figure: { grow: size },
      body: { turn: [0, 0, t * 5] },
      plate: { move: [0, -5 * t, 8 * t] },
    }),
    flash: 0.3 * (1 - ease(t / 0.2)),
  };
}

export const centipedeSegment: Figure = {
  name: "centipedesegment",
  label: "Hundertfüßer-Segment",
  spec: { root, shine: 0.5 },
  motions: [
    { name: "crawl", label: "Laufen", seconds: null },
    { name: "death", label: "Abbrechen", seconds: 0.5 },
  ],
  pose,
};
