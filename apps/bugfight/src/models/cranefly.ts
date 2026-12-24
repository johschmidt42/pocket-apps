import { CRANE_FLY } from "../content/ivy-guests.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The crane fly ("Schnake", Tipulidae) from above: +y is its head. Its marks: a thin gray body with a long snout, two long,
// narrow, clear wings with a dark mark, the two small clubs behind them (its hind wings became clubs), and six legs that are
// far too long. The feet are where the sim has them (`legAngle()` in `sim/craneflies.ts`): a stone finds the leg that the
// player sees. A leg that it threw off is not there (`legs` of the input).

export const CRANE_FLY_COLORS = {
  body: "#8f8a76",
  dark: "#4d463c",
  belly: "#a79e84",
  stripe: "#5f5748",
  head: "#7b7463",
  snout: "#5a5044",
  eye: "#241c1c",
  iris: "#ff5a3c",
  leg: "#b79f78",
  shin: "#a28a66",
  knee: "#4e3d30",
  wing: "#d6dccf",
  mark: "#6d6354",
  club: "#c9b78c",
  heat: "#ff5d93",
};
const C = CRANE_FLY_COLORS;

/** A thigh and a shin are this long. The foot is at `leg.reach`: the knee is out of the straight line by this angle. */
const SEGMENT = 48;
const KNEE = Math.acos(CRANE_FLY.leg.reach / 2 / SEGMENT);
const NAMES = ["front", "mid", "hind"] as const;

/** A leg of the right side: `bend` 1: its knee is on the side of the head. */
function longLeg(name: string, angle: number, bend: 1 | -1): Part {
  return {
    name: `leg-${name}-right`,
    at: [0, 0, -4],
    turn: [0, 0, -angle + bend * KNEE],
    shape: { kind: "capsule", radius: 1.5, length: SEGMENT - 3 },
    shapeAt: [0, SEGMENT / 2, 0],
    color: C.leg,
    outline: false,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, SEGMENT, 0],
        turn: [0, 0, -2 * bend * KNEE],
        shape: { kind: "capsule", radius: 1.15, length: SEGMENT - 3 },
        shapeAt: [0, SEGMENT / 2, 0],
        color: C.shin,
        outline: false,
        parts: [
          {
            name: `knee-${name}-right`,
            shape: { kind: "sphere", size: [2.3, 3.2, 2.3] },
            color: C.knee,
            outline: false,
          },
          {
            // The foot. It gets hot and pink before its drop flies.
            name: `foot-${name}-right`,
            at: [0, SEGMENT, 0],
            shape: { kind: "sphere", size: [2, 2.6, 2] },
            color: C.knee,
            outline: false,
          },
          {
            name: `heat-${name}-right`,
            at: [0, SEGMENT, 1],
            shape: { kind: "sphere", size: [5, 5, 3] },
            color: C.heat,
            surface: "flat",
            shines: true,
            outline: false,
          },
        ],
      },
    ],
  };
}

const LEG_BENDS = [1, 1, -1] as const;

const root: Part = {
  name: "body",
  parts: [
    ...NAMES.flatMap((name, index) =>
      pair(longLeg(name, CRANE_FLY.leg.angles[index] ?? 0, LEG_BENDS[index] ?? 1)),
    ),
    {
      name: "torso",
      parts: [
        {
          name: "tail",
          at: [0, -5, 0],
          shape: { kind: "capsule", radius: 4, length: 29 },
          shapeAt: [0, -17, 0],
          color: C.belly,
          parts: [
            ...[-6, -13, -20, -27].map((y, index): Part => ({
              name: `ring-${String(index)}`,
              at: [0, y, 2],
              shape: { kind: "sphere", size: [3.9, 1.3, 2.7] },
              color: C.stripe,
              outline: false,
            })),
            {
              name: "tip",
              at: [0, -37, 0],
              shape: { kind: "sphere", size: [4.7, 5, 4.2] },
              color: C.dark,
            },
          ],
        },
        ...pair({
          name: "club-right",
          at: [5.5, -4, 2],
          turn: [0, 0, -1.9],
          shape: { kind: "capsule", radius: 0.8, length: 9 },
          shapeAt: [0, 4.5, 0],
          color: C.club,
          outline: false,
          parts: [
            {
              name: "knob-right",
              at: [0, 10.5, 0],
              shape: { kind: "sphere", size: [2.3, 2.5, 2.2] },
              color: C.club,
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "wing-long-right",
          at: [4.5, 3, 5],
          turn: [0, 0, -1.95],
          parts: [
            {
              name: "blade-long-right",
              at: [0, 28, 0],
              shape: { kind: "sphere", size: [7.4, 28, 0.7] },
              color: C.wing,
              surface: "wing",
            },
            {
              // The dark mark at the front edge of the wing.
              name: "mark-long-right",
              at: [4.4, 41, 0.6],
              turn: [0, 0, 0.16],
              shape: { kind: "sphere", size: [1.5, 5, 0.5] },
              color: C.mark,
              outline: false,
            },
          ],
        }),
        {
          name: "chest",
          at: [0, 3, 2],
          shape: { kind: "sphere", size: [7.6, 10, 8] },
          color: C.body,
          parts: [
            ...pair({
              name: "stripe-right",
              at: [2.6, 0.6, 6.9],
              turn: [0, 0.3, -0.06],
              shape: { kind: "sphere", size: [1.2, 6.6, 0.9] },
              color: C.dark,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 15, 1],
          shape: { kind: "sphere", size: [5.2, 4.8, 4.6] },
          color: C.head,
          parts: [
            {
              name: "snout",
              at: [0, 3.4, 0],
              shape: { kind: "cone", radius: 2, length: 9 },
              shapeAt: [0, 3.4, 0],
              color: C.snout,
              outline: false,
            },
            ...pair({
              name: "eye-right",
              at: [4, 0.8, 2],
              shape: { kind: "sphere", size: [2.8, 3.1, 2.7] },
              color: C.eye,
              shine: 1,
              shines: true,
              outline: false,
              parts: [
                {
                  name: "iris-right",
                  at: [-0.2, 0.7, 2.1],
                  shape: { kind: "sphere", size: [1.4, 1.6, 0.8] },
                  color: C.iris,
                  surface: "flat",
                  shines: true,
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [2, 4, 1],
              turn: [0, 0, -0.75],
              shape: { kind: "capsule", radius: 0.7, length: 10 },
              shapeAt: [0, 5, 0],
              color: C.dark,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The parts of a leg in the order of the sim: the right side, then the left one. */
const SIDES = ["right", "left"] as const;
const LEG_NAMES = SIDES.flatMap((side) => NAMES.map((name) => ({ name, side })));

const SMALL: Vec3 = [0.001, 0.001, 0.001];

/** Hides the legs that are gone. */
function lostLegs(legs: readonly boolean[] | undefined): Pose {
  const pose: Pose = {};
  LEG_NAMES.forEach(({ name, side }, index) => {
    if (legs?.[index] === false) pose[`leg-${name}-${side}`] = { grow: SMALL };
  });
  return pose;
}

/** The feet: how hot they are, from 0 to 1. */
function heat(amount: number): Pose {
  return addPoses(
    ...NAMES.map((name) => bothSides(`heat-${name}-right`, { grow: Math.max(amount, 0.001) })),
  );
}

/** It tumbles in the air: the long legs dangle behind, each one in its own time. `loose`: how much they swing. */
function dancing(time: number, loose = 1): Pose {
  const beat = wave(time, 11) * 0.3;
  const legs = NAMES.map((name, index) =>
    addPoses(
      bothSides(
        `leg-${name}-right`,
        { turn: [0, 0, wave(time, 0.9, index * 0.27) * 0.1 * loose] },
        { turn: [0, 0, wave(time, 0.8, index * 0.31 + 0.4) * 0.1 * loose] },
      ),
      bothSides(
        `shin-${name}-right`,
        { turn: [0, 0, wave(time, 1.3, index * 0.4) * 0.16 * loose] },
        { turn: [0, 0, wave(time, 1.2, index * 0.35 + 0.2) * 0.16 * loose] },
      ),
    ),
  );
  return addPoses(
    ...legs,
    {
      torso: { turn: [0, 0, wave(time, 1.1) * 0.14] },
      tail: { turn: [0, 0, wave(time, 1.4, 0.3) * 0.2] },
    },
    bothSides("wing-long-right", { turn: [0, beat * 0.6, beat] }),
    bothSides("club-right", { turn: [0, 0, wave(time, 11, 0.5) * 0.3] }),
  );
}

/** Before it shakes its feet: the legs are straight and tremble. `far` from 0 to 1. */
function spreading(time: number, far: number): Pose {
  const shake = wave(time, 19) * 0.045 * far;
  const legs = NAMES.map((name, index) =>
    addPoses(
      bothSides(`leg-${name}-right`, {
        turn: [0, 0, -(LEG_BENDS[index] ?? 1) * KNEE * 0.6 * far + shake],
      }),
      bothSides(`shin-${name}-right`, {
        turn: [0, 0, 2 * (LEG_BENDS[index] ?? 1) * KNEE * 0.6 * far],
      }),
    ),
  );
  return addPoses(...legs, { torso: { grow: 1 + 0.1 * far } });
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t, legs } = input;
  const gone = lostLegs(legs);
  switch (input.motion) {
    case "spread": {
      const far = ease(t / 0.35);
      return {
        parts: addPoses(
          dancing(time, 1 - far),
          spreading(time, far),
          heat(far * (1 + 0.25 * wave(time, 7))),
          gone,
        ),
        flash: 0,
      };
    }
    case "dart":
      return {
        parts: addPoses(dancing(time * 1.6), heat(0), gone, {
          torso: { grow: [0.92, 1.1, 1], turn: [0, 0, wave(time, 5) * 0.12] },
        }),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(dancing(time), heat(0), gone, {
          torso: { grow: [1 + 0.2 * dent, 1 - 0.1 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It spins like a maple seed, and gets small.
      const size = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.6, 0],
        ],
        t,
      );
      return {
        parts: addPoses(dancing(time, 2), heat(0), gone, {
          body: { turn: [0, 0, t * 11], grow: Math.max(size, 0.001) },
        }),
        flash: 1 - ease(t / 0.14),
      };
    }
    default:
      return { parts: addPoses(dancing(time), heat(0), gone), flash: 0 };
  }
}

export const cranefly: Figure = {
  name: "cranefly",
  label: "Schnake",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "dance", label: "Tanzen", seconds: null },
    { name: "spread", label: "Beine spreizen", seconds: null },
    { name: "dart", label: "Schnellflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.6 },
  ],
  pose,
};
