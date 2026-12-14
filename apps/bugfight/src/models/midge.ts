import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A midge of the pond ("Zuckmücke", a non-biting midge) from above: +y is its head. It is small and delicate: two large
// feathers (the antennae of a male, he hears the females with them), a high round back, a long thin belly, two narrow
// wings and six long legs, the front pair stretched out to the front. A swarm has many of them: the figure has few parts.

const BODY = "#c8d46a";
const BELLY = "#9fbf52";
const STRIPE = "#5c6b2c";
const HEAD = "#4a4f2c";
const EYE = "#1c1f16";
const FEATHER = "#e9d9a6";
const WING = "#eef6f2";
const LEG = "#4d5430";

function leg(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.75, length },
    shapeAt: [0, length / 2, 0],
    color: LEG,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [2.5, 6, -2], -0.4, 15)),
        ...pair(leg("mid", [3.5, 2, -2], -1.6, 14)),
        ...pair(leg("rear", [3, -1, -2], -2.5, 17)),
        {
          name: "belly",
          at: [0, -3, 0],
          shape: { kind: "capsule", radius: 2.6, length: 17 },
          shapeAt: [0, -9, 0],
          color: BELLY,
          parts: [-4, -9, -14].map((y, index) => ({
            name: `band-${String(index)}`,
            at: [0, y, 0.5] satisfies Vec3,
            shape: { kind: "sphere", size: [2.9, 1, 2.9] },
            color: STRIPE,
            outline: false,
          })),
        },
        {
          name: "back",
          at: [0, 2, 2],
          shape: { kind: "sphere", size: [5.2, 6.4, 5] },
          color: BODY,
          parts: [
            {
              name: "back-line",
              at: [0, 0, 4.4],
              shape: { kind: "capsule", radius: 0.9, length: 6 },
              color: STRIPE,
              outline: false,
            },
          ],
        },
        ...pair({
          name: "wing-right",
          at: [3, 3, 4],
          turn: [0, 0, -1.9],
          shape: { kind: "sphere", size: [3.8, 10.5, 0.4] },
          shapeAt: [0, 10.5, 0],
          color: WING,
          surface: "wing",
        }),
        {
          name: "head",
          at: [0, 9.5, 1],
          shape: { kind: "sphere", size: [3.8, 3, 3] },
          color: HEAD,
          parts: [
            ...pair({
              name: "eye-right",
              at: [2.9, 0.6, 1],
              shape: { kind: "sphere", size: [1.9, 2.2, 1.9] },
              color: EYE,
              shine: 1,
              outline: false,
            }),
            ...pair({
              name: "feather-right",
              at: [1.4, 2.4, 0.8],
              turn: [0, 0, -0.62],
              shape: { kind: "sphere", size: [2.9, 5.8, 0.8] },
              shapeAt: [0, 5.4, 0],
              color: FEATHER,
              surface: "wing",
              parts: [
                {
                  name: "quill-right",
                  at: [0, 5, 0.8],
                  shape: { kind: "capsule", radius: 0.55, length: 9 },
                  color: HEAD,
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

function flying({ time }: FigureInput): Pose {
  return addPoses(
    {
      torso: { turn: [0, 0, wave(time, 2.3) * 0.12] },
      belly: { turn: [0, 0, wave(time, 2.9, 0.2) * 0.2] },
    },
    bothSides(
      "wing-right",
      { turn: [0, wave(time, 31) * 0.8, 0.5 + wave(time, 31, 0.25) * 0.35] },
      { turn: [0, wave(time, 31) * 0.8, 0.5 + wave(time, 31, 0.25) * 0.35] },
    ),
    bothSides("leg-rear-right", { turn: [0, 0, wave(time, 2.2) * 0.12] }),
    bothSides("leg-mid-right", { turn: [0, 0, wave(time, 2.2, 0.3) * 0.1] }),
    bothSides("feather-right", { turn: [0, 0, wave(time, 3.4) * 0.08] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  if (input.motion !== "death" && input.motion !== "hit") return { parts: flying(input), flash: 0 };
  if (input.motion === "hit") {
    const dent = 1 - ease(t / 0.15);
    return {
      parts: addPoses(flying(input), { torso: { grow: [1 + 0.2 * dent, 1 - 0.15 * dent, 1] } }),
      flash: dent * 0.8,
    };
  }
  // Its legs and wings fold, and it falls in a spiral.
  const fold = ease(t / 0.15);
  const small = keys(
    [
      [0, 1.2],
      [0.35, 0],
    ],
    t,
  );
  return {
    parts: addPoses(
      flying(input),
      { torso: { turn: [0, 0, t * 20], grow: clamp(small, 0.001, 2) } },
      bothSides("wing-right", { turn: [0, 0, -0.9 * fold] }),
      bothSides("leg-front-right", { turn: [0, 0, 0.5 * fold] }),
      bothSides("leg-rear-right", { turn: [0, 0, -0.5 * fold] }),
    ),
    flash: 1 - ease(t / 0.1),
  };
}

export const midge: Figure = {
  name: "midge",
  label: "Zuckmücke",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.15 },
    { name: "death", label: "Tod", seconds: 0.35 },
  ],
  pose,
};
