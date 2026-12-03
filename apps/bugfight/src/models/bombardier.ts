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

// The bombardier beetle, the sixth enemy: a small ground beetle with an orange-red head and neck shield and dark
// blue-black wing covers. It shoots a boiling spray from the tip of its back part, with a bang. The player sees
// it from above, as the mosquito: +z is up to the camera.
// The view turns the figure so that +y points in the direction of its attack. For the bombardier, that is the
// tip of its back part: it turns its back to Seven to shoot. Thus in this figure, +y is the back, and the head is
// at -y. No pose moves the top part "body". The poses move "torso" and the parts under it.

const ORANGE = "#e0621c";
const COVER = "#1b2446";
const RIB = "#4a6aa8";
const LEG = "#d9702a";
const DARK = "#2a1810";
const TIP = "#f0a030";
const HOT = "#fff1a8";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** A leg of two parts. The angles are for the right side: a positive angle points out to the right and back. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.8, length: 7 },
    shapeAt: [0, 4, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 8, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.65, length: 8 },
        shapeAt: [0, 4.5, 0],
        color: LEG,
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
        ...pair(leg("front", [3.5, -5, -1.5], -2.6, 0.4)),
        ...pair(leg("mid", [4, 0, -1.5], -1.6, -0.3)),
        ...pair(leg("rear", [3.8, 4, -1.5], -0.6, -0.3)),
        ...pair({
          // The thin wing under the cover. It flickers when the beetle flies.
          name: "wing-right",
          at: [3, 2, 2],
          turn: [0, 0, -0.5],
          shape: { kind: "sphere", size: [5, 15, 0.4] },
          shapeAt: [0, 14, 0],
          color: "#e9ddc6",
          surface: "wing",
        }),
        {
          // The tip of the back part: the nozzle of the hot spray. It swells and glows before the bang.
          name: "nozzle",
          at: [0, 19, 1],
          shape: { kind: "sphere", size: [3.2, 3.4, 2.6] },
          color: TIP,
          parts: [
            {
              name: "nozzle-glow",
              at: [0, 1.5, 1.8],
              shape: { kind: "sphere", size: [2, 2, 1] },
              color: HOT,
              surface: "flat",
              outline: false,
            },
          ],
        },
        ...pair({
          // A wing cover, dark blue-black with a shine.
          name: "cover-right",
          at: [0.2, -2, 3],
          turn: [0, 0, -0.04],
          shape: { kind: "sphere", size: [5.4, 12.5, 4.2] },
          shapeAt: [5, 9, 0],
          color: COVER,
          parts: [
            {
              name: "rib-right",
              at: [4.5, 9, 4],
              shape: { kind: "capsule", radius: 0.5, length: 15 },
              color: RIB,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        {
          name: "neck-shield",
          at: [0, -6, 2],
          shape: { kind: "sphere", size: [6, 4.8, 3.6] },
          color: ORANGE,
        },
        {
          name: "head",
          at: [0, -11.5, 1.5],
          shape: { kind: "sphere", size: [4.8, 4.6, 3.5] },
          color: ORANGE,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.4, -2, 1.8],
              shape: { kind: "sphere", size: [2.2, 2.4, 1.8] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.2, -0.8, 1.3],
                  shape: { kind: "sphere", size: [1.1, 1.2, 0.6] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // A mean brow: low at the middle, high at the side.
              name: "brow-right",
              at: [2.8, -4.4, 3.2],
              turn: [0, 0, 1.15],
              shape: { kind: "capsule", radius: 0.7, length: 3.2 },
              color: PUPIL,
              outline: false,
            }),
            ...pair({
              name: "jaw-right",
              at: [1.3, -4.6, 0],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.6, length: 2.6 },
              shapeAt: [0, -1.4, 0],
              color: DARK,
            }),
            ...pair({
              // A long antenna: it points forward, to the head side.
              name: "antenna-right",
              at: [2, -4, 1],
              turn: [0, 0, 0.4],
              shape: { kind: "capsule", radius: 0.45, length: 14 },
              shapeAt: [0, -7.5, 0],
              color: DARK,
            }),
          ],
        },
      ],
    },
  ],
};

/** The beetle is this much bigger than its parts. All poses build on `hover()`, which gives this size. */
const SIZE = 1.5;

/** The motion in the air: the thin wings flicker, the legs and the antennae swing. The nozzle is cool. */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The beetle closes its eyes for a moment, about each 3.9 seconds.
  const blink = (time + 1.7) % 3.9 < 0.11 ? 0.15 : 1;
  return addPoses(
    { torso: { move: [0, wave(time, 1.2) * 1, 0], grow: SIZE }, "nozzle-glow": { grow: 0 } },
    bothSides("wing-right", { turn: [0, wave(time, 28) * 0.4, wave(time, 28, 0.25) * 0.1] }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(1.3, 0, 0.15), swing(1.3, 0.5, 0.15)),
    bothSides("leg-front-right", swing(1, 0, 0.08), swing(1, 0.5, 0.08)),
    bothSides("leg-rear-right", swing(1, 0.5, 0.08), swing(1, 1, 0.08)),
  );
}

/** The nozzle swells and glows hot. `amount` goes from 0 (cool) to 1 (ready for the bang). */
function heat(amount: number): Pose {
  return addPoses(
    { nozzle: { grow: 1 + 0.6 * amount }, "nozzle-glow": { grow: amount } },
    bothSides("eye-right", { grow: [1, 1 - 0.3 * amount, 1] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "aim": {
      // The heat grows, and the flash blinks faster and faster: the bang comes.
      const amount = ease(Math.min(t / 0.6, 1));
      const on = wave(t, 4 + 10 * amount, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(hover(input), heat(amount), {
          torso: { move: [wave(input.time, 19) * 0.6 * amount, 0, 0] },
        }),
        flash: on * 0.5 * amount,
      };
    }
    case "recoil": {
      // The bang kicks the beetle forward, to its head. The nozzle cools down.
      const kick = keys(
        [
          [0, 0],
          [0.05, 1],
          [0.4, 0],
        ],
        t,
      );
      return {
        parts: addPoses(hover(input), heat(1 - ease(t / 0.4)), {
          torso: { move: [0, -4 * kick, 0], grow: [1 + 0.08 * kick, 1 - 0.08 * kick, 1] },
        }),
        flash: 0.6 * kick,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(hover(input), {
          torso: { grow: [1 + 0.2 * squash, 1 - 0.15 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The beetle spins, gets big for a moment and is gone.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.35],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(hover(input), { torso: { turn: [0, 0, t * 15], grow: size } }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

export const bombardier: Figure = {
  name: "bombardier",
  label: "Bombardierkäfer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "recoil", label: "Knall", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
  // A bombardier turns its back to its target: its head is at -y.
  headTurn: Math.PI,
};
