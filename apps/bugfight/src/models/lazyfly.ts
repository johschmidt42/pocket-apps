import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The lazy fly of the picnic: a fly that ate too much cake. The player sees it from above: +y is its head, +z is up to the
// camera. It has the marks of a real fly: two large red eyes, a grey back with four dark lines, two clear wings (a fly has
// only two) and six legs. But its back part is as round as a ball, its eyelids hang down, and it has cream on its mouth.
// When it sits, it rubs its front legs, as each fly does: it cleans the taste organs on its feet.

const GREY = "#8d94a6";
const DARK = "#3a3d4c";
const BELLY = "#5f7396";
const BAND = "#3c4a68";
const EYE = "#c2452f";
const EYE_SHADE = "#7e2418";
const LID = "#7d8498";
const WING = "#dfeaf2";
const LEG = "#2c2c38";
const CREAM = "#fff6e4";
const GLINT = "#ffffff";

/** A leg with a knee. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, turn: number, length: number, knee: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.15, length },
    shapeAt: [0, length / 2, 0],
    color: LEG,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, length, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 0.85, length: length * 0.95 },
        shapeAt: [0, length * 0.48, 0],
        color: LEG,
      },
    ],
  };
}

const ABDOMEN: Vec3 = [13.5, 14.5, 11];

/** A dark band over the round back part, at the height `y` from its middle. */
function band(number: number, y: number): Part {
  const part = Math.sqrt(Math.max(1 - (y / ABDOMEN[1]) ** 2, 0.05));
  return {
    name: `band-${String(number)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [ABDOMEN[0] * part + 0.3, 1.7, ABDOMEN[2] * part + 0.3] },
    color: BAND,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [5, 10, -3], -0.5, 9, 0.55)),
        ...pair(leg("mid", [7, 4, -3], -1.5, 11, -0.6)),
        ...pair(leg("rear", [6, -1, -3], -2.3, 12, -0.5)),
        {
          name: "abdomen",
          at: [0, -3, -1],
          shape: { kind: "sphere", size: ABDOMEN },
          shapeAt: [0, -11, 0],
          color: BELLY,
          shine: 0.6,
          parts: [
            {
              name: "bands",
              at: [0, -11, 0],
              parts: [band(1, 4.5), band(2, -1.5), band(3, -7.5)],
            },
          ],
        },
        {
          name: "thorax",
          at: [0, 5, 1],
          shape: { kind: "sphere", size: [9.6, 9, 8] },
          color: GREY,
          parts: [
            // The four dark lines on the back of a house fly.
            ...pair({
              name: "line-inner-right",
              at: [1.9, 0.2, 7.2],
              shape: { kind: "capsule", radius: 0.75, length: 8 },
              color: DARK,
              outline: false,
            }),
            ...pair({
              name: "line-outer-right",
              at: [5.2, 0, 5.8],
              turn: [0, 0, 0.12],
              shape: { kind: "capsule", radius: 0.75, length: 6.4 },
              color: DARK,
              outline: false,
            }),
          ],
        },
        ...pair({
          // The only pair of wings. At rest, they lie back over the belly and stand a little apart.
          name: "wing-right",
          at: [4.5, 6, 8.5],
          turn: [0, 0, -2.75],
          shape: { kind: "sphere", size: [6.6, 13.5, 0.5] },
          shapeAt: [0, 13, 0],
          color: WING,
          surface: "wing",
          parts: [
            {
              name: "vein-right",
              at: [1.8, 12, 0.6],
              turn: [0, 0, 0.08],
              shape: { kind: "capsule", radius: 0.4, length: 18 },
              color: "#9fb2c4",
              surface: "flat",
              outline: false,
            },
          ],
        }),
        {
          name: "head",
          at: [0, 14.5, 1],
          shape: { kind: "sphere", size: [8.5, 5.6, 6] },
          color: DARK,
          parts: [
            ...pair({
              name: "eye-right",
              at: [5.2, 0.8, 1.6],
              turn: [0, 0, -0.25],
              shape: { kind: "sphere", size: [4.8, 6, 5] },
              color: EYE,
              shine: 0.9,
              parts: [
                {
                  name: "shade-right",
                  at: [0.6, -2.4, 2.6],
                  shape: { kind: "sphere", size: [3.2, 2.8, 2] },
                  color: EYE_SHADE,
                  outline: false,
                },
                {
                  // The heavy eyelid: the fly is tired after so much cake.
                  name: "lid-right",
                  at: [0, -2.3, 2],
                  shape: { kind: "sphere", size: [5, 4, 4.2] },
                  color: LID,
                  outline: false,
                },
                {
                  name: "glint-right",
                  at: [-1, 2.6, 4.2],
                  shape: { kind: "sphere", size: [1.2, 1.4, 0.6] },
                  color: GLINT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            {
              name: "snout",
              at: [0, 5.4, -0.5],
              shape: { kind: "sphere", size: [2.6, 3, 2.4] },
              color: DARK,
              parts: [
                {
                  name: "cream",
                  at: [0.6, 2, 1.4],
                  shape: { kind: "sphere", size: [3, 2.1, 1.8] },
                  color: CREAM,
                  outline: false,
                  shine: 0.4,
                },
                {
                  name: "crumb",
                  at: [-1.6, 1, 2],
                  shape: { kind: "sphere", size: [1.3, 1.2, 1] },
                  color: CREAM,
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

/** The fly is this much bigger than its parts. */
const SIZE = 1.28;

/** All motions lie on top of this one: it breathes, and its belly swings. */
function base({ time }: FigureInput): Pose {
  return {
    torso: { grow: SIZE },
    abdomen: {
      turn: [0, 0, wave(time, 0.5) * 0.04],
      grow: [1 + 0.03 * wave(time, 0.8), 1 - 0.02 * wave(time, 0.8), 1],
    },
  };
}

/** In the air: the wings stand out and beat so fast that they flicker, the legs hang down, and the belly swings behind. */
function flying(input: FigureInput, hurry: number): Pose {
  const { time } = input;
  return addPoses(
    {
      torso: { move: [wave(time, 1.3) * 1.5, wave(time, 2.1) * 1.5, 0] },
      abdomen: { turn: [0, 0, wave(time, 1.1 + hurry) * 0.16] },
    },
    bothSides(
      "wing-right",
      { turn: [0, wave(time, 34) * 0.8, 1.15 + wave(time, 34, 0.25) * 0.3] },
      { turn: [0, wave(time, 34) * 0.8, 1.15 + wave(time, 34, 0.25) * 0.3] },
    ),
    bothSides("leg-rear-right", { turn: [0, 0, -0.35 + wave(time, 1.6) * 0.08] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.4 + wave(time, 1.6, 0.3) * 0.08] }),
    bothSides("lid-right", { grow: [1, 1 - 0.75 * hurry, 1 - 0.6 * hurry] }),
  );
}

/** On the food: it rubs its front legs, then it eats with its snout, and its eyes nearly close. */
function sitting({ time }: FigureInput): Pose {
  const part = (time * 0.31) % 1;
  const rub = clamp(Math.sin(part * 2 * Math.PI) * 3, 0, 1);
  const eat = clamp(-Math.sin(part * 2 * Math.PI) * 3, 0, 1);
  const stroke = wave(time, 5.5) * rub;
  return addPoses(
    bothSides(
      "leg-front-right",
      { turn: [0, 0, 0.5 * rub + 0.1 * stroke], move: [0, 1.6 * stroke, 0] },
      { turn: [0, 0, 0.5 * rub - 0.1 * stroke], move: [0, -1.6 * stroke, 0] },
    ),
    bothSides("foot-front-right", { turn: [0, 0, 0.35 * rub] }),
    bothSides("lid-right", { grow: [1, 1 + 0.3 * rub, 1] }),
    {
      head: { move: [0, wave(time, 3.2) * 0.9 * eat, 0] },
      snout: { grow: [1, 1 + 0.35 * eat + 0.2 * wave(time, 3.2) * eat, 1] },
    },
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "sit":
      return { parts: addPoses(base(input), sitting(input)), flash: 0 };
    case "leave":
      return { parts: addPoses(base(input), flying(input, 1)), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(base(input), flying(input, 1), {
          torso: { grow: [1 + 0.14 * dent, 1 - 0.12 * dent, 1] },
        }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // The stone makes it spin like a top, its legs fold in, and it is gone.
      const fold = ease(t / 0.2);
      const small = keys(
        [
          [0, 1],
          [0.08, 1.2],
          [0.45, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          base(input),
          { torso: { turn: [0, 0, t * 26], grow: small } },
          bothSides("leg-front-right", { turn: [0, 0, 0.9 * fold] }),
          bothSides("leg-rear-right", { turn: [0, 0, -0.6 * fold] }),
          bothSides("wing-right", { turn: [0, 0, 0.9 * fold] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: addPoses(base(input), flying(input, 0)), flash: 0 };
  }
}

export const lazyfly: Figure = {
  name: "lazyfly",
  label: "Faule Fliege",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "leave", label: "Wegfliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
