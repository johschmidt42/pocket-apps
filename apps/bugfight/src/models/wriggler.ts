import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose, type Vec3 } from "./pose.ts";

// The larva of a mosquito, seen from above. It swims by jerks: its body strikes from side to side. Then it hangs head down
// under the surface and breathes through the tube at its tail. A big head, a thick breast, a thin back part in rings with
// bristles. +y is forward (its head).

const BODY = "#d9a37c";
const BODY_DARK = "#a8694e";
const HEAD = "#8a4a3a";
const TUBE = "#3a2a38";
const HAIR = "#f5dcc4";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The rings of the back part, one in the other: each one turns against the one before it. */
const RINGS = 5;

function ring(index: number): Part {
  const size = 5 - index * 0.55;
  return {
    name: `ring-${String(index)}`,
    at: index === 0 ? [0, -5, 0] : [0, -6.6, 0],
    shape: { kind: "sphere", size: [size, 4.6, size * 0.9] },
    shapeAt: [0, -3.4, 0],
    color: index % 2 === 0 ? BODY : BODY_DARK,
    parts: [
      ...pair({
        name: `hair-${String(index)}-right`,
        at: [size * 0.8, -3.4, 0],
        turn: [0, 0, -1.9],
        shape: { kind: "capsule", radius: 0.4, length: 5.5 - index * 0.5 },
        shapeAt: [0, 3, 0],
        color: HAIR,
        outline: false,
      }),
      ...(index + 1 < RINGS
        ? [ring(index + 1)]
        : [
            {
              name: "tube",
              at: [0, -6.4, 1] satisfies Vec3,
              turn: [0, 0, 2.7] satisfies Vec3,
              shape: { kind: "capsule", radius: 1.5, length: 8 } satisfies Part["shape"],
              shapeAt: [0, 4, 0] satisfies Vec3,
              color: TUBE,
              parts: [
                {
                  name: "tube-ring",
                  at: [0, 9.4, 0.6] satisfies Vec3,
                  shape: { kind: "torus", radius: 2.4, tube: 0.7 } satisfies Part["shape"],
                  color: "#e9f1ff",
                  outline: false,
                },
              ],
            },
          ]),
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "breast",
      shape: { kind: "sphere", size: [8, 7, 6.5] },
      color: BODY,
      parts: [
        ...pair({
          name: "tuft-right",
          at: [6.6, 0, 1],
          turn: [0, 0, -1.4],
          shape: { kind: "capsule", radius: 0.45, length: 7 },
          shapeAt: [0, 4, 0],
          color: HAIR,
          outline: false,
        }),
      ],
    },
    {
      name: "head",
      at: [0, 8.6, 0],
      shape: { kind: "sphere", size: [6.6, 5.6, 5.4] },
      color: HEAD,
      parts: [
        ...pair({
          name: "eye-right",
          at: [3.4, 1.4, 3.6],
          shape: { kind: "sphere", size: [2.5, 2.8, 1.6] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.3, 0.5, 1.2],
              shape: { kind: "sphere", size: [1.3, 1.5, 0.8] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          // The brush at its mouth: it sweeps its food out of the water.
          name: "brush-right",
          at: [2.4, 4.4, 0.4],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.6, length: 4.5 },
          shapeAt: [0, 2.4, 0],
          color: HAIR,
          outline: false,
        }),
      ],
    },
    ring(0),
  ],
};

/** Its body bends as an S: `size` is the turn of each ring. */
function bend(time: number, perSecond: number, size: number): Pose {
  return Object.fromEntries(
    Array.from({ length: RINGS }, (_, index) => [
      `ring-${String(index)}`,
      { turn: [0, 0, wave(time, perSecond, -index * 0.13) * size] satisfies Vec3 },
    ]),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  const brush = bothSides("brush-right", { turn: [0, 0, wave(time, 5) * 0.3] });
  if (input.motion === "death") {
    const out = ease(motionTime / 0.35);
    return {
      parts: addPoses(bend(time, 8, 0.5), {
        figure: { turn: [0, 0, motionTime * 9], grow: 1 + 0.25 * out - 1.25 * out * out },
      }),
      flash: 1 - ease(motionTime / 0.15),
    };
  }
  if (input.motion === "hang")
    return {
      // Head down: it looks shorter from above, and it swings a little. Near its end, it swells: a mosquito comes.
      parts: addPoses(brush, bend(time, 0.8, 0.09), {
        figure: { grow: [1, 0.8, 1], turn: [0, 0, wave(time, 0.5) * 0.12] },
        breast: { grow: 1 + 0.35 * ease((motionTime - 1.1) / 0.9) },
      }),
      flash: 0,
    };
  return {
    parts: addPoses(brush, bend(time, 2.7, 0.62), {
      head: { turn: [0, 0, wave(time, 2.7, 0.2) * 0.35] },
    }),
    flash: 0,
  };
}

export const wriggler: Figure = {
  name: "wriggler",
  label: "Mückenlarve",
  spec: { root },
  motions: [
    { name: "swim", label: "Zucken", seconds: null },
    { name: "hang", label: "Hängen", seconds: null },
    { name: "death", label: "Tod", seconds: 0.4 },
  ],
  pose,
};
