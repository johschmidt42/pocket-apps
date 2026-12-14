import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave } from "./pose.ts";

// A plant in the level of the water pearl, for the gallery: a lotus bud from above. In the game, `render/pearl-view.ts`
// draws all plants and the snails itself, as painted pictures.

const PETAL = "#e8edff";
const PETAL_DARK = "#a9b8ea";
const GREEN = "#5fa34a";
const TIP = "#ffffff";

const root: Part = {
  name: "body",
  parts: [
    {
      name: "bud",
      shape: { kind: "sphere", size: [33, 33, 20] },
      color: PETAL_DARK,
      parts: [
        ...[0, 1, 2, 3, 4].map((index): Part => {
          const angle = (index / 5) * 2 * Math.PI;
          return {
            name: `petal-${String(index + 1)}`,
            at: [Math.sin(angle) * 11, Math.cos(angle) * 11, 12],
            turn: [0, 0, -angle + 0.3],
            shape: { kind: "sphere", size: [12.5, 17, 9] },
            color: PETAL,
          };
        }),
        ...[0, 1, 2, 3].map((index): Part => {
          const angle = 0.4 + (index / 4) * 2 * Math.PI;
          return {
            name: `leaf-${String(index + 1)}`,
            at: [Math.sin(angle) * 29, Math.cos(angle) * 29, 9],
            turn: [0, 0, -angle],
            shape: { kind: "sphere", size: [13, 11, 8] },
            color: GREEN,
          };
        }),
        {
          name: "tip",
          at: [0, 0, 22],
          shape: { kind: "sphere", size: [6, 6, 4] },
          color: TIP,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const turn = wave(input.time, 0.3) * 0.06;
  switch (input.motion) {
    case "hit": {
      const dent = (1 - ease(t / 0.4)) * Math.cos(t * 24) * 0.22;
      return {
        parts: { bud: { grow: [1 + dent, 1 - dent, 1] } },
        flash: 0.4 * (1 - ease(t / 0.1)),
      };
    }
    case "death": {
      const size = keys(
        [
          [0, 1],
          [0.12, 1.4],
          [0.5, 0],
        ],
        t,
      );
      return { parts: { body: { grow: size, turn: [0, 0, t * 2] } }, flash: 0 };
    }
    default:
      return { parts: { bud: { turn: [0, 0, turn] } }, flash: 0 };
  }
}

export const pondTile: Figure = {
  name: "pondtile",
  label: "Lotusknospe",
  spec: { root },
  motions: [
    { name: "float", label: "Schwimmen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.4 },
    { name: "death", label: "Aufblühen", seconds: 0.5 },
  ],
  pose,
};
