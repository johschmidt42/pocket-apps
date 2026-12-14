import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave, type Vec3 } from "./pose.ts";

// The bottle of the bottle run, for the gallery and the title screen. In the game, `render/bottles-view.ts` draws all
// things of the run itself, as glass and with a perspective. Here, the bottle lies, so that the player knows its shape.

const GLASS = "#2c6b46";
const DARK = "#173d2b";
const LABEL = "#efe6cf";
const INK = "#5a2636";
const CAPSULE = "#4f5d8f";
const GLINT = "#dff6ff";

const round = (name: string, y: number, size: Vec3, color: string): Part => ({
  name,
  at: [0, y, 0],
  shape: { kind: "sphere", size },
  color,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "glass",
      turn: [0, 0, -0.5],
      parts: [
        {
          name: "belly",
          at: [0, -18, 0],
          shape: { kind: "capsule", radius: 17, length: 36 },
          color: GLASS,
          shine: 0.35,
        },
        round("foot", -51, [14, 4, 14], DARK),
        round("shoulder", 10, [14.5, 19, 14.5], GLASS),
        {
          name: "neck",
          at: [0, 32, 0],
          shape: { kind: "capsule", radius: 5.6, length: 24 },
          color: GLASS,
          shine: 0.9,
        },
        {
          name: "capsule",
          at: [0, 43, 0],
          shape: { kind: "capsule", radius: 6.8, length: 10 },
          color: CAPSULE,
        },
        {
          name: "label",
          at: [0, -19, 0],
          shape: { kind: "cylinder", radius: 17.4, length: 25 },
          color: LABEL,
          outline: false,
          parts: [
            {
              name: "seal",
              at: [0, 3.5, 16.6],
              shape: { kind: "sphere", size: [5, 5, 1.6] },
              color: INK,
              outline: false,
            },
            {
              name: "line",
              at: [0, -7, 16.6],
              shape: { kind: "sphere", size: [7, 1.1, 1.2] },
              color: INK,
              outline: false,
            },
          ],
        },
        {
          name: "glint",
          at: [-9, 6, 12],
          turn: [0, 0, -0.3],
          shape: { kind: "sphere", size: [1.8, 7, 1.5] },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const swing = wave(input.time, 0.4) * 0.06;
  switch (input.motion) {
    case "hit": {
      const left = 1 - ease(t / 0.25);
      return { parts: { glass: { turn: [0, 0, wave(t, 9) * 0.16 * left] } }, flash: left * 0.6 };
    }
    case "death": {
      const size = keys(
        [
          [0, 1],
          [0.06, 1.15],
          [0.12, 0],
        ],
        t,
      );
      return { parts: { body: { grow: size } }, flash: 1 - ease(t / 0.1) };
    }
    default:
      return { parts: { glass: { turn: [0, 0, swing] } }, flash: 0 };
  }
}

export const bottle: Figure = {
  name: "bottle",
  label: "Flasche",
  spec: { root },
  motions: [
    { name: "stand", label: "Schwanken", seconds: null },
    { name: "hit", label: "Klirren", seconds: 0.25 },
    { name: "death", label: "Zerbrechen", seconds: 0.5 },
  ],
  pose,
};
