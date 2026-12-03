import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { keys, wave, type Pose } from "./pose.ts";

// A glowing flower of a lesson of the tutorial: Seven flies to it. A daisy that faces the camera, as the daisies of
// the garden do: white petals around a golden middle. Its light is a glow behind it (`render/lesson-view.ts`).

/** The number of its petals. */
const PETALS = 10;

const PETAL = "#fffaf0";
const PETAL_TIP = "#ffd6e8";
const MIDDLE = "#ffcf3a";
const MIDDLE_DARK = "#e89a1a";

const petals: Part[] = Array.from({ length: PETALS }, (_, index) => {
  const angle = (index / PETALS) * Math.PI * 2;
  return {
    name: `petal-${String(index + 1)}`,
    turn: [0, 0, angle],
    shape: { kind: "sphere", size: [5, 14, 2.5] },
    shapeAt: [0, 14, 0],
    color: PETAL,
    surface: "soft",
    parts: [
      {
        name: `petal-tip-${String(index + 1)}`,
        at: [0, 24, 0.8],
        shape: { kind: "sphere", size: [3.2, 4, 1.5] },
        color: PETAL_TIP,
        surface: "soft",
        outline: false,
      },
    ],
  };
});

const root: Part = {
  name: "flower",
  parts: [
    { name: "petals", parts: petals },
    {
      name: "middle",
      at: [0, 0, 2],
      shape: { kind: "sphere", size: [9, 9, 4.5] },
      color: MIDDLE,
      surface: "soft",
      parts: [
        {
          name: "middle-dots",
          at: [0, -2, 3.2],
          shape: { kind: "sphere", size: [5, 3.5, 1.5] },
          color: MIDDLE_DARK,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The flower is this much bigger than a daisy of the garden: the player must not take it for a part of the scene. */
const SIZE = 1.6;

/** At rest it turns slowly and breathes: it waits for Seven. */
function bloom(input: FigureInput): Pose {
  const breathe = 1 + wave(input.time, 1.2) * 0.08;
  return { flower: { turn: [0, 0, input.time * 0.6], grow: SIZE * breathe } };
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "pop") {
    // Seven reached it: it swells and bursts into petals (the effects make the petals).
    const size = keys(
      [
        [0, 1],
        [0.12, 1.5],
        [0.3, 0],
      ],
      input.motionTime,
    );
    return {
      parts: { flower: { turn: [0, 0, input.time * 0.6], grow: SIZE * size } },
      flash: 0.6,
    };
  }
  return { parts: bloom(input), flash: 0 };
}

export const flower: Figure = {
  name: "flower",
  label: "Leuchtblüte",
  spec: { root },
  motions: [
    { name: "bloom", label: "Blühen", seconds: null },
    // A little longer than the flower stays (`POP_SECONDS` in `render/lesson-view.ts`): it never blooms again.
    { name: "pop", label: "Ploppen", seconds: 0.4 },
  ],
  pose,
};
