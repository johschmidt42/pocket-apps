import type { Figure, FigureInput, FigurePose, LeafShape, Part } from "./model.ts";
import { ease, keys } from "./pose.ts";

// A leaf blade that the giant leafcutter throws: a long, narrow, sharp piece of a green leaf with a pale midrib, on a
// thin rim in the hot pink of the enemy shots (it hurts). The player sees it from above: the view turns it with its
// spin (`seenFromAbove` in `render/enemy-looks.ts`), and it whirls as a propeller.

const BLADE = "#8fcf52";
const VEIN = "#e2f5c4";
const RIM = "#ff2e88";

/** The shape of the blade: along +x, its base at the joint. */
function bladeShape(length: number, width: number): LeafShape {
  return { kind: "leaf", length, width, fold: 0.25, curl: 0.15, bites: [] };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "rim",
      at: [-29, 0, -1],
      shape: bladeShape(58, 13.5),
      color: RIM,
      surface: "flat",
      outline: false,
      flash: false,
    },
    {
      name: "blade",
      at: [-28, 0, 0],
      shape: bladeShape(56, 11),
      color: BLADE,
      parts: [
        {
          name: "midrib",
          at: [28, 0, 2],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 0.9, length: 44 },
          color: VEIN,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return { parts: { body: { grow: [1 - 0.1 * squash, 1 + 0.2 * squash, 1] } }, flash: squash };
    }
    case "death": {
      // It tears: it spreads for a moment and is gone.
      const wide = keys(
        [
          [0, 1],
          [0.08, 1.3],
          [0.2, 0],
        ],
        t,
      );
      return { parts: { body: { grow: [wide, wide, 1] } }, flash: 1 - ease(t / 0.15) };
    }
    default:
      return { parts: {}, flash: 0 };
  }
}

export const leafBlade: Figure = {
  name: "leafblade",
  label: "Blattklinge",
  spec: { root },
  motions: [
    { name: "fly", label: "Flug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
