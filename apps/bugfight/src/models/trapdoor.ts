import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The trapdoor spider ("Falltürspinne", Ctenizidae) from above: +y is its head. Its marks: a stout, shining body, a broad
// chest shield as polished leather, very thick jaws with long fangs that point to the front, short, strong legs, a round dull
// belly with chevrons, and eight eyes close together on a small hill. Its lid is not a part of the figure: see
// `render/cave-jumpers-view.ts`.

export const TRAPDOOR_COLORS = {
  chest: "#8a4630",
  chestLight: "#b3684a",
  belly: "#7d5a4a",
  chevron: "#c49a78",
  jaw: "#5e2c22",
  fang: "#e9b98a",
  leg: "#94503a",
  legLight: "#c07a58",
  foot: "#4a241c",
  eye: "#ff5236",
  eyeDark: "#2a0f0e",
  brow: "#33140f",
};
const C = TRAPDOOR_COLORS;

/** A strong leg of three parts, bent to the front or to the back. */
function leg(name: string, at: Vec3, arm: number, bend: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, arm],
    shape: { kind: "sphere", size: [4.6, long * 0.6, 4.4] },
    shapeAt: [0, long * 0.5, 0],
    color: C.leg,
    parts: [
      {
        name: `knee-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, bend],
        shape: { kind: "sphere", size: [3.9, long * 0.5, 3.8] },
        shapeAt: [0, long * 0.42, 0],
        color: C.legLight,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, long * 0.8, 0],
            turn: [0, 0, bend * 0.6],
            shape: { kind: "sphere", size: [2.6, long * 0.38, 2.6] },
            shapeAt: [0, long * 0.3, 0],
            color: C.foot,
          },
        ],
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
        ...pair(leg("two", [10, 9, -2], -1.2, 0.75, 17)),
        ...pair(leg("three", [11, 3, -2], -1.75, -0.6, 15)),
        ...pair(leg("four", [9, -3, -2], -2.3, -0.4, 19)),
        ...pair(leg("one", [8, 14, -1], -0.75, 0.6, 18)),
        {
          name: "belly",
          at: [0, -20, 1],
          shape: { kind: "sphere", size: [18.5, 19.5, 13] },
          color: C.belly,
          shine: 0.15,
          parts: [
            ...[8, 1, -6].flatMap((y, index) =>
              pair({
                // The pale chevrons on its back.
                name: `chevron-${String(index)}-right`,
                at: [5 - index * 0.5, y, 11.8 - Math.abs(index - 1) * 0.9],
                turn: [0, 0.3, 1.05],
                shape: { kind: "sphere", size: [1.5, 6.4 - index, 1.2] },
                color: C.chevron,
                outline: false,
              }),
            ),
            ...pair({
              name: "spinneret-right",
              at: [3, -18, 0],
              turn: [0, 0, -2.9],
              shape: { kind: "cone", radius: 2, length: 8 },
              shapeAt: [0, 3, 0],
              color: C.jaw,
              outline: false,
            }),
          ],
        },
        {
          name: "chest",
          at: [0, 6, 3],
          shape: { kind: "sphere", size: [15.5, 15, 10] },
          color: C.chest,
          shine: 0.95,
          parts: [
            {
              // The hollow in the middle of its chest shield, and two pale folds.
              name: "hollow",
              at: [0, -4.6, 9],
              shape: { kind: "sphere", size: [1.4, 3.6, 1.2] },
              color: C.jaw,
              outline: false,
            },
            ...pair({
              name: "fold-right",
              at: [8.6, 0.4, 7.4],
              turn: [0, 0.5, -0.45],
              shape: { kind: "sphere", size: [1.4, 6.6, 1] },
              color: C.chestLight,
              outline: false,
            }),
            {
              // The hill with its eyes.
              name: "eye-hill",
              at: [0, 8, 7.6],
              shape: { kind: "sphere", size: [6.4, 4.4, 3.4] },
              color: C.jaw,
              outline: false,
              parts: [
                ...pair({
                  name: "eye-right",
                  at: [3.1, 1.6, 2.1],
                  shape: { kind: "sphere", size: [2.3, 2.3, 1.9] },
                  color: C.eye,
                  shine: 0.9,
                  outline: false,
                  shines: true,
                  parts: [
                    {
                      name: "pupil-right",
                      at: [0, 0.5, 1.5],
                      shape: { kind: "sphere", size: [0.9, 1.5, 0.7] },
                      color: C.eyeDark,
                      surface: "flat",
                      outline: false,
                      shines: true,
                    },
                  ],
                }),
                ...pair({
                  name: "side-eye-right",
                  at: [5.6, -0.4, 1.4],
                  shape: { kind: "sphere", size: [1.4, 1.4, 1.2] },
                  color: C.eye,
                  shine: 0.9,
                  outline: false,
                  shines: true,
                }),
              ],
            },
            ...pair({
              // Its brows. It looks down to Seven: the inner ends are the low ones on the screen, an angry look.
              name: "brow-right",
              at: [4.6, 7.4, 10.4],
              turn: [0, 0, -0.5],
              shape: { kind: "sphere", size: [4.8, 1.6, 1.4] },
              color: C.brow,
              outline: false,
            }),
          ],
        },
        ...pair({
          // A thick jaw with a long fang.
          name: "jaw-right",
          at: [5.6, 18, 1],
          turn: [0, 0, 0.06],
          shape: { kind: "sphere", size: [5.6, 9.4, 6.4] },
          shapeAt: [0, 4, 0],
          color: C.jaw,
          shine: 0.8,
          parts: [
            {
              name: "fang-right",
              at: [0.6, 11.6, 1],
              turn: [0, 0, 0.42],
              shape: { kind: "cone", radius: 2.5, length: 15 },
              shapeAt: [0, 5.4, 0],
              color: C.fang,
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "palp-right",
          at: [10.4, 17, -1],
          turn: [0, 0, -0.5],
          shape: { kind: "sphere", size: [2.7, 8, 2.7] },
          shapeAt: [0, 6, 0],
          color: C.legLight,
        }),
      ],
    },
  ],
};

/** It lurks: it breathes, and one front foot taps. */
function lurking(time: number): Pose {
  return addPoses(
    { belly: { grow: 1 + wave(time, 0.6) * 0.025 } },
    bothSides(
      "leg-one-right",
      { turn: [0, 0, wave(time, 1.7) * 0.07] },
      { turn: [0, 0, wave(time, 1.1, 0.4) * 0.05] },
    ),
    bothSides("palp-right", { turn: [0, 0, wave(time, 2.3) * 0.12] }),
  );
}

/** It shoots out of its hole: long, the front legs and the fangs wide open. */
function lunging(): Pose {
  return addPoses(
    { torso: { grow: [0.92, 1.14, 1] } },
    bothSides("leg-one-right", { turn: [0, 0, 0.3] }),
    bothSides("knee-one-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-two-right", { turn: [0, 0, 0.35] }),
    bothSides("leg-three-right", { turn: [0, 0, -0.6] }),
    bothSides("leg-four-right", { turn: [0, 0, -0.5] }),
    bothSides("jaw-right", { turn: [0, 0, -0.4], grow: 1.15 }),
    bothSides("fang-right", { turn: [0, 0, -0.5], grow: 1.25 }),
    bothSides("eye-right", { grow: 1.3 }),
  );
}

/** It rears up: the front legs are high and wide, and its body jerks back with each fan. */
function shooting(time: number, t: number): Pose {
  // Three fans, one each 0.17 seconds.
  const kick = t < 0.55 ? 1 - ease((t % 0.17) / 0.15) : 0;
  return addPoses(
    lurking(time),
    { torso: { move: [0, -5 * kick, 0], grow: [1 + 0.08 * kick, 1 - 0.08 * kick, 1] } },
    bothSides("leg-one-right", { turn: [0, 0, -0.28 + wave(time, 6) * 0.04], grow: 1.1 }),
    bothSides("knee-one-right", { turn: [0, 0, -0.35] }),
    bothSides("jaw-right", { turn: [0, 0, -0.22 - 0.2 * kick] }),
    bothSides("fang-right", { turn: [0, 0, -0.35] }),
    bothSides("brow-right", { turn: [0, 0, -0.18] }),
  );
}

/** It missed: it lies flat with its legs spread, its head turns, and it does not know where it is. */
function dazed(time: number, t: number): Pose {
  const crash = 1 - ease(t / 0.2);
  const row = (each: number, phase: number) => wave(time, each, phase) * 0.22;
  return addPoses(
    {
      torso: {
        grow: [1.08 + 0.16 * crash, 0.96 - 0.14 * crash, 1],
        turn: [0, 0, wave(time, 1.3) * 0.2],
      },
      belly: { turn: [0, 0, wave(time, 1.3, 0.2) * 0.14] },
    },
    bothSides(
      "leg-one-right",
      { turn: [0, 0, -0.4 + row(2.2, 0)] },
      { turn: [0, 0, -0.4 + row(1.9, 0.4)] },
    ),
    bothSides("knee-one-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-two-right", { turn: [0, 0, row(2.4, 0.6)] }, { turn: [0, 0, row(2.7, 0.1)] }),
    bothSides("leg-four-right", { turn: [0, 0, row(2.1, 0.3)] }, { turn: [0, 0, row(2.5, 0.8)] }),
    bothSides("jaw-right", { turn: [0, 0, 0.1] }),
    bothSides("brow-right", { turn: [0, 0, 0.9], move: [0, -1.2, 0] }),
    bothSides("eye-right", { grow: 1.2 }),
  );
}

/** Back into its hole: its legs row fast. */
function retreating(time: number): Pose {
  const step = wave(time, 5.5);
  return addPoses(
    bothSides("leg-one-right", { turn: [0, 0, step * 0.32] }, { turn: [0, 0, -step * 0.32] }),
    bothSides("leg-two-right", { turn: [0, 0, -step * 0.32] }, { turn: [0, 0, step * 0.32] }),
    bothSides("leg-three-right", { turn: [0, 0, step * 0.32] }, { turn: [0, 0, -step * 0.32] }),
    bothSides("leg-four-right", { turn: [0, 0, -step * 0.32] }, { turn: [0, 0, step * 0.32] }),
    { torso: { turn: [0, 0, step * 0.05] } },
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "lunge":
      return { parts: lunging(), flash: 0 };
    case "shoot":
      return { parts: shooting(time, t), flash: 0 };
    case "dazed":
      return { parts: dazed(time, t), flash: clamp(wave(t, 2.4), 0, 1) * 0.12 };
    case "retreat":
      return { parts: retreating(time), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(lurking(time), {
          torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1], turn: [0, 0, 0.1 * dent] },
        }),
        flash: dent * 0.75,
      };
    }
    case "death": {
      // It turns on its back, its legs curl in, and it shrinks.
      const curl = ease(t / 0.3);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.5, 0.96],
          [0.8, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          { torso: { turn: [0, Math.PI * curl, t * 1.5], grow: Math.max(small, 0.001) } },
          ...["one", "two", "three", "four"].flatMap((name) => [
            bothSides(`leg-${name}-right`, { turn: [0, 0, 0.35 * curl] }),
            bothSides(`knee-${name}-right`, { turn: [0, 0, 1.1 * curl] }),
          ]),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: lurking(time), flash: 0 };
  }
}

export const trapdoor: Figure = {
  name: "trapdoor",
  label: "Falltürspinne",
  spec: { root, shine: 0.5 },
  motions: [
    { name: "lurk", label: "Lauern", seconds: null },
    { name: "lunge", label: "Hervorschießen", seconds: null },
    { name: "shoot", label: "Schießen", seconds: null },
    { name: "dazed", label: "Benommen", seconds: null },
    { name: "retreat", label: "Zurück ins Loch", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.8 },
  ],
  pose,
};
