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

// The firefly: a flat, long beetle that the player sees from above, as the mosquito: +y is forward (its head), +z is
// up to the camera. Its marks: the round shield over its head (pink with a dark spot and a yellow rim), dark wing
// covers with a pale rim, open in the flight, and the lantern at the end of its back part. The view turns the whole
// figure to the direction of its flight. Thus no pose moves the top part "body".

const BODY = "#3a2a22";
const COVER = "#2c231f";
const RIM = "#ecd27c";
const SHIELD = "#ef8a72";
const SPOT = "#1d1513";
/** The lantern in the dark: pale, with a faint green. */
const LANTERN = "#e4e7b0";
/** The lantern in the flash: bright yellow-green. */
const LIT = "#e8ff6a";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The size of the figure, relative to the size of the sketch. */
const SIZE = 1.05;

/** A short leg under the body, of two parts. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.7, length: 6 },
    shapeAt: [0, 3.5, 0],
    color: BODY,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 7, 0],
        turn: [0, 0, 0.5],
        shape: { kind: "capsule", radius: 0.55, length: 6 },
        shapeAt: [0, 3.5, 0],
        color: BODY,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair({
          // The thin wing under the cover. It flickers in the flight.
          name: "wing-right",
          at: [2, 1, 1.5],
          turn: [0, 0, 0.95],
          shape: { kind: "sphere", size: [4.2, 15, 0.4] },
          shapeAt: [0, -13, 0],
          color: "#e9e3d2",
          surface: "wing",
        }),
        ...pair(leg("front", [2.5, 5, -2], -1.25)),
        ...pair(leg("mid", [3, 1, -2], -1.7)),
        ...pair(leg("rear", [2.8, -3, -2], -2.4)),
        {
          // The long back part. The lantern is at its end.
          name: "abdomen",
          at: [0, -2, 0],
          shape: { kind: "sphere", size: [4.8, 12, 3.4] },
          shapeAt: [0, -9, 0],
          color: BODY,
          parts: [
            {
              name: "lantern",
              at: [0, -16, 1],
              shape: { kind: "sphere", size: [4.2, 5, 2.8] },
              color: LANTERN,
              surface: "flat",
              parts: [
                {
                  // The light of the flash. Without light, it has no size.
                  name: "lantern-lit",
                  at: [0, 0, 0.6],
                  shape: { kind: "sphere", size: [4.6, 5.4, 2.9] },
                  color: LIT,
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
        ...pair({
          // A wing cover, dark with a pale rim. In the flight it is open: its back end points out to the side.
          name: "cover-right",
          at: [1.6, 3, 3],
          turn: [0, 0.2, 0.42],
          shape: { kind: "sphere", size: [3.8, 12, 1.8] },
          shapeAt: [0, -10, 0],
          color: COVER,
          parts: [
            {
              name: "cover-rim-right",
              at: [3.4, -10, 0.2],
              shape: { kind: "capsule", radius: 0.6, length: 18 },
              color: RIM,
              outline: false,
            },
          ],
        }),
        {
          name: "head",
          at: [0, 11.5, 0],
          shape: { kind: "sphere", size: [3.8, 3.4, 2.8] },
          color: BODY,
          parts: [
            ...pair({
              name: "eye-right",
              at: [2.8, 1.6, 1.4],
              shape: { kind: "sphere", size: [2.4, 2.6, 2] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 1, 1.4],
                  shape: { kind: "sphere", size: [1.2, 1.3, 0.7] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [2.9, 4.4, 3.4],
              turn: [0, 0, -1.1],
              shape: { kind: "capsule", radius: 0.7, length: 3 },
              color: PUPIL,
              outline: false,
            }),
            ...pair({
              // A long thin antenna. It points forward and to the side.
              name: "antenna-right",
              at: [1.4, 2.6, 1],
              turn: [0, 0, -0.4],
              shape: { kind: "capsule", radius: 0.45, length: 14 },
              shapeAt: [0, 7.5, 0],
              color: BODY,
            }),
          ],
        },
        {
          // The round shield over the head: a yellow rim, pink inside, and a dark spot in the middle.
          name: "shield",
          at: [0, 7, 3],
          shape: { kind: "sphere", size: [7, 5.6, 2.6] },
          color: RIM,
          parts: [
            {
              name: "shield-pink",
              at: [0, -0.4, 0.9],
              shape: { kind: "sphere", size: [5.6, 4.4, 2] },
              color: SHIELD,
              outline: false,
              parts: [
                {
                  // A long dark spot from the middle to the back edge, as on a real firefly.
                  name: "shield-spot",
                  at: [0, -1.6, 0.8],
                  shape: { kind: "sphere", size: [1.3, 3.4, 1.4] },
                  color: SPOT,
                  outline: false,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** The flight. All other motions lie on top of it. */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    {
      torso: {
        move: [0, wave(time, 1.1) * 1, 0],
        turn: [0, 0, wave(time, 0.6) * 0.05],
        grow: SIZE,
      },
      abdomen: { turn: [wave(time, 1.1, 0.3) * 0.12, 0, wave(time, 0.8) * 0.1] },
    },
    // The thin wings beat fast. The covers only shake a little.
    bothSides("wing-right", { turn: [0, wave(time, 24) * 0.9, wave(time, 24, 0.25) * 0.1] }),
    bothSides("cover-right", swing(12, 0, 0.03), swing(12, 0.5, 0.03)),
    bothSides("antenna-right", swing(1.3, 0, 0.14), swing(1.3, 0.45, 0.14)),
    bothSides("leg-front-right", swing(1, 0, 0.1), swing(1, 0.5, 0.1)),
    bothSides("leg-mid-right", swing(1, 0.25, 0.1), swing(1, 0.75, 0.1)),
    bothSides("leg-rear-right", swing(1, 0.5, 0.1), swing(1, 1, 0.1)),
  );
}

/** The lantern: the light of the flash grows over it. `light` goes from 0 (dark) to 1 (the peak). */
function lantern(light: number): Pose {
  return {
    lantern: { grow: 1 + 0.12 * light },
    "lantern-lit": { grow: light },
    // In the flash, it lifts its back part a little.
    abdomen: { turn: [0.15 * light, 0, 0] },
  };
}

/** In the gallery, the motion "glow" shows one flash each 1.8 seconds. In the game, the sim gives the light. */
function lightOf(input: FigureInput): number {
  if (input.light !== undefined) return input.light;
  if (input.motion !== "glow") return 0;
  const part = (input.motionTime % 1.8) / 1.8;
  return part < 0.5 ? Math.sin((Math.PI * part) / 0.5) : 0;
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const base = addPoses(hover(input), lantern(lightOf(input)));
  switch (input.motion) {
    case "hit": {
      // It tumbles: it turns and squashes for a moment.
      const squash = 1 - ease(t / 0.3);
      return {
        parts: addPoses(base, {
          torso: { turn: [0, 0, 0.6 * squash], grow: [1 + 0.2 * squash, 1 - 0.18 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It spins, gets big for a moment and is gone. Its light goes out.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.3],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(hover(input), lantern(0), { torso: { turn: [0, 0, t * 14], grow: size } }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const firefly: Figure = {
  name: "firefly",
  label: "Glühwürmchen",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "glow", label: "Leuchten", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.3 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
