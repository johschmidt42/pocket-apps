import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave } from "./pose.ts";

// A lump of coal, for the gallery. In the game, `render/coal-view.ts` draws all lumps itself: they have flat faces that shine
// as they roll.

const DARK = "#39425a";
const FACE = "#5a6785";
const LIGHT = "#93a3c4";

const root: Part = {
  name: "body",
  parts: [
    {
      name: "lump",
      shape: { kind: "sphere", size: [35, 31, 24] },
      color: DARK,
      shine: 0.8,
      parts: [
        ...[0.4, 1.5, 2.7, 3.9, 5.2].map((turn, index): Part => ({
          name: `corner-${String(index + 1)}`,
          at: [Math.cos(turn) * 17, Math.sin(turn) * 15, 10],
          turn: [0, 0, turn],
          shape: { kind: "sphere", size: [15, 13, 13] },
          color: index % 2 === 0 ? FACE : DARK,
          shine: 0.8,
        })),
        {
          name: "light",
          at: [-9, 9, 21],
          turn: [0, 0, 0.6],
          shape: { kind: "sphere", size: [9, 5, 3] },
          color: LIGHT,
          outline: false,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const turn: FigurePose["parts"] = { lump: { turn: [0, 0, input.time * 0.8] } };
  switch (input.motion) {
    case "hit": {
      const dent = 1 - ease(t / 0.18);
      const grow: [number, number, number] = [1 + 0.1 * dent, 1 - 0.1 * dent, 1];
      return { parts: { ...turn, body: { grow } }, flash: dent * 0.7 };
    }
    case "death": {
      const grow = keys(
        [
          [0, 1],
          [0.06, 1.25],
          [0.12, 0],
        ],
        t,
      );
      return { parts: { ...turn, body: { grow } }, flash: 1 - ease(t / 0.1) };
    }
    default:
      return { parts: { ...turn, body: { grow: 1 + 0.01 * wave(input.time, 2) } }, flash: 0 };
  }
}

export const lump: Figure = {
  name: "lump",
  label: "Kohlebrocken",
  spec: { root },
  motions: [
    { name: "roll", label: "Rollen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Zerbrechen", seconds: 0.5 },
  ],
  pose,
};
