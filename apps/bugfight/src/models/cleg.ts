import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A cleg ("Regenbremse", Haematopota pluvialis) from above: +y is its head. The marks of the real fly: large green eyes
// with wavy red bands, short thick horns, a long grey body with pale spots, and two smoky wings with a marble pattern. It
// flies without a sound, and it bites most in the sultry air before a thunderstorm. Its mouth is a short thick blade.

const GREY = "#75604a";
const PALE = "#cfc7b4";
const DARK = "#34302f";
const EYE = "#3fae5a";
const BAND = "#c8442f";
const WING = "#5d5148";
const SPOT = "#cdbfa4";
const LEG = "#2f2a2a";
const BLADE = "#ff5a86";

function leg(name: string, at: Vec3, turn: number, length: number, knee: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.5, length },
    shapeAt: [0, length / 2, 0],
    color: LEG,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, length, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 1.1, length },
        shapeAt: [0, length / 2, 0],
        color: PALE,
        outline: false,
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
        ...pair(leg("front", [5, 9, -4], -0.6, 9, 0.8)),
        ...pair(leg("mid", [7, 3, -4], -1.6, 10, -0.5)),
        ...pair(leg("rear", [6, -2, -4], -2.4, 12, -0.4)),
        {
          name: "belly",
          at: [0, -3, -1],
          shape: { kind: "sphere", size: [9.5, 18, 8] },
          shapeAt: [0, -14, 0],
          color: GREY,
          parts: [-6, -14, -22].flatMap((y, index) => [
            {
              name: `ring-${String(index)}`,
              at: [0, y - 3.5, 0.3] satisfies Vec3,
              shape: { kind: "sphere", size: [9.4 - index * 1.1, 1.5, 8.4 - index] },
              color: DARK,
              outline: false,
            } satisfies Part,
            ...pair({
              name: `spot-${String(index)}-right`,
              at: [4, y, 7 - index * 0.8],
              shape: { kind: "sphere", size: [2, 2, 1] },
              color: PALE,
              outline: false,
            }),
          ]),
        },
        {
          name: "back",
          at: [0, 5, 1],
          shape: { kind: "sphere", size: [10.5, 11, 9] },
          color: GREY,
          parts: [-4.5, 0, 4.5].map((x, index) => ({
            name: `stripe-${String(index)}`,
            at: [x, 0, 8.4 - Math.abs(x) * 0.25] satisfies Vec3,
            shape: { kind: "capsule", radius: 1, length: 11 },
            color: PALE,
            outline: false,
          })),
        },
        ...pair({
          name: "wing-right",
          at: [6, 7, 7],
          turn: [0, 0, -2.2],
          shape: { kind: "sphere", size: [7.2, 18.5, 0.6] },
          shapeAt: [0, 18, 0],
          color: WING,
          parts: (
            [
              [2.5, 9, 2.6],
              [-3, 14, 2.2],
              [3, 19, 2.9],
              [-2.5, 24, 2.4],
              [2, 29.5, 2.6],
            ] satisfies Vec3[]
          ).map(([x, y, size], index) => ({
            name: `marble-${String(index)}-right`,
            at: [x, y, 0.7] satisfies Vec3,
            shape: { kind: "sphere", size: [size * 0.85, size * 0.5, 0.3] },
            color: SPOT,
            outline: false,
          })),
        }),
        {
          name: "head",
          at: [0, 17, 1],
          shape: { kind: "sphere", size: [9.5, 5.5, 6.5] },
          color: PALE,
          parts: [
            ...pair({
              name: "eye-right",
              at: [5.6, 0.6, 2],
              turn: [0, 0, -0.2],
              shape: { kind: "sphere", size: [6, 7, 5.6] },
              color: EYE,
              shine: 0.9,
              parts: [-2.6, 0.6, 3.6].map((y, index) => ({
                name: `iris-${String(index)}-right`,
                at: [0.3, y, 4.2 - Math.abs(y) * 0.25] satisfies Vec3,
                turn: [0, 0, 1.35] satisfies Vec3,
                shape: { kind: "capsule", radius: 0.85, length: 6.4 },
                color: BAND,
                outline: false,
              })),
            }),
            ...pair({
              name: "horn-right",
              at: [2, 4.6, 2],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 1.4, length: 6 },
              shapeAt: [0, 3, 0],
              color: DARK,
              outline: false,
            }),
            {
              name: "blade",
              at: [0, 4.5, -0.5],
              shape: { kind: "cone", radius: 2.6, length: 10 },
              shapeAt: [0, 4, 0],
              color: BLADE,
            },
          ],
        },
      ],
    },
  ],
};

/** In the air: the wings flicker, the legs hang back, and the blade twitches: it looks for a bite. */
function flying({ time }: FigureInput): Pose {
  const beat = 1.05 + wave(time, 27, 0.25) * 0.3;
  return addPoses(
    {
      torso: { turn: [0, 0, wave(time, 2.6) * 0.07] },
      belly: { turn: [0, 0, wave(time, 2.6, 0.3) * 0.1] },
      blade: { grow: [1, 1 + wave(time, 4) * 0.15, 1] },
    },
    bothSides(
      "wing-right",
      { turn: [0, wave(time, 27) * 0.7, beat - 0.45] },
      { turn: [0, wave(time, 27) * 0.7, beat - 0.45] },
    ),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 + wave(time, 2) * 0.08] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.5 + wave(time, 2, 0.4) * 0.08] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  if (input.motion === "hit") {
    const dent = 1 - ease(t / 0.2);
    return {
      parts: addPoses(flying(input), { torso: { grow: [1 + 0.16 * dent, 1 - 0.12 * dent, 1] } }),
      flash: dent * 0.8,
    };
  }
  if (input.motion !== "death") return { parts: flying(input), flash: 0 };
  // It tumbles over its head, its legs fold in, and it is gone.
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
      flying(input),
      { torso: { turn: [t * 9, 0, t * 15], grow: small } },
      bothSides("leg-front-right", { turn: [0, 0, 0.9 * fold] }),
      bothSides("leg-rear-right", { turn: [0, 0, -0.6 * fold] }),
      bothSides("wing-right", { turn: [0, 0, -0.8 * fold] }),
    ),
    flash: 1 - ease(t / 0.12),
  };
}

export const cleg: Figure = {
  name: "cleg",
  label: "Regenbremse",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
