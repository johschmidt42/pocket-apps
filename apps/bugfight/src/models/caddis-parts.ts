import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { wave } from "./pose.ts";

// The small figures of the Master Builder for the gallery: a part of its soft body, a stone of its house and a piece of its
// net. In the game, `render/caddis-view.ts` draws them as painted pictures.

const SOFT = "#f3e6c6";
const GILL = "#d9f0ea";
const STONE = "#a5977e";
const STONE_LIGHT = "#d2c6ac";
const SILK = "#f6f3e4";

const MOTIONS = [
  { name: "rest", label: "Ruhe", seconds: null },
  { name: "hit", label: "Treffer", seconds: 0.2 },
  { name: "death", label: "Tod", seconds: 0.5 },
];

/** It breathes a little, flashes at a hit, and shrinks at its end. */
function pose({ time, motion, motionTime }: FigureInput): FigurePose {
  const grow = motion === "death" ? Math.max(1 - motionTime / 0.5, 0) : 1 + 0.02 * wave(time, 0.8);
  const flash = motion === "hit" ? Math.max(1 - motionTime / 0.14, 0) * 0.7 : 0;
  return { parts: { figure: { grow } }, flash };
}

const segment: Part = {
  name: "figure",
  parts: [
    ...[-1, 1].flatMap((side) =>
      [-1, 0, 1].map((place): Part => ({
        name: `gill-${String(side)}-${String(place)}`,
        at: [side * 24, place * 9, -2],
        turn: [0, 0, side * (Math.PI / 2 - place * 0.3)],
        shape: { kind: "capsule", radius: 2.2, length: 16 },
        color: GILL,
      })),
    ),
    {
      name: "segment",
      shape: { kind: "sphere", size: [23, 27, 18] },
      color: SOFT,
      surface: "soft",
    },
  ],
};

const stone: Part = {
  name: "figure",
  parts: [
    { name: "stone", shape: { kind: "sphere", size: [27, 23, 16] }, color: STONE, surface: "soft" },
    {
      name: "stone-light",
      at: [-8, 8, 12],
      shape: { kind: "sphere", size: [9, 5, 2] },
      color: STONE_LIGHT,
      outline: false,
    },
  ],
};

const net: Part = {
  name: "figure",
  parts: [-2, -1, 0, 1, 2].flatMap((place): Part[] => [
    {
      name: `across-${String(place)}`,
      at: [0, place * 16, 0],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 1.3, length: 80 },
      color: SILK,
    },
    {
      name: `down-${String(place)}`,
      at: [place * 18, 0, 1],
      shape: { kind: "capsule", radius: 1.3, length: 70 },
      color: SILK,
    },
  ]),
};

const figure = (name: string, label: string, root: Part): Figure => ({
  name,
  label,
  spec: { root },
  motions: MOTIONS,
  pose,
});

export const caddisPart = figure("caddispart", "Köcher des Baumeisters", segment);
export const caddisThing = figure("caddisthing", "Baustein", stone);
export const caddisNet = figure("caddisnet", "Netz des Baumeisters", net);
