import { caterpillar } from "./caterpillar.ts";
import { addParts, pair, recolorParts, type Figure, type FigureInput, type Part } from "./model.ts";
import { addPoses, bothSides, ease } from "./pose.ts";

// The caterpillar of the peacock butterfly, a variant of the caterpillar: the same figure on its thread, but black
// with small white dots, and with black spines on each segment. The spines stand up when its fuse burns: they fly off
// in its burst. The names of the parts stay the same: it uses the motions of the caterpillar.

/** The colors of the caterpillar, and the colors of the peacock caterpillar in their place. */
const COLORS = {
  "#86cf45": "#1f1c22",
  "#5e9e2f": "#2c2831",
  "#ffd23a": "#f1eff4",
  // The brows and the mouth: light on the black head.
  "#2a1410": "#e4e0ea",
};

const SPINE = "#3b3742";

/** The segments that get spines, with the side of the spines (the radius of the segment). */
const SPINY = [
  { segment: 1, side: 9.5 },
  { segment: 2, side: 10.5 },
  { segment: 3, side: 10 },
  { segment: 4, side: 8.5 },
  { segment: 5, side: 6.5 },
];

/** Two pairs of spines on the sides of a segment: one up and out, one down and out. */
function spines(segment: number, side: number): Part[] {
  const spine = (name: string, turn: number, y: number): Part => ({
    name: `spine-${String(segment)}-${name}-right`,
    at: [side - 1, y, 1.5],
    turn: [0, 0.3, turn],
    shape: { kind: "cone", radius: 1.3, length: 7 },
    shapeAt: [0, 3.5, 0],
    color: SPINE,
  });
  return [...pair(spine("up", -1.05, 1.5)), ...pair(spine("down", -2.1, -1.5))];
}

const root: Part = SPINY.reduce(
  (part, { segment, side }) => addParts(part, `segment-${String(segment)}`, spines(segment, side)),
  recolorParts(caterpillar.spec.root, COLORS),
);

/** The names of all spines on the right side. */
const RIGHT_SPINES = SPINY.flatMap(({ segment }) => [
  `spine-${String(segment)}-up-right`,
  `spine-${String(segment)}-down-right`,
]);

/** In the fuse, the spines stand up and grow. `amount` goes from 0 to 1. */
function bristle(amount: number) {
  return addPoses(...RIGHT_SPINES.map((name) => bothSides(name, { grow: 1 + 0.5 * ease(amount) })));
}

/** The spots of the caterpillar are small white dots on the peacock caterpillar. */
const DOTS = Object.fromEntries(
  SPINY.map(({ segment }) => [`spot-${String(segment)}`, { grow: 0.5 }]),
);

function pose(input: FigureInput) {
  const base = caterpillar.pose(input);
  const fusing = input.motion === "fuse" || input.motion === "chain";
  const amount = fusing ? Math.min(input.motionTime / 0.6, 1) : 0;
  return { ...base, parts: addPoses(base.parts, DOTS, bristle(amount)) };
}

export const peacock: Figure = {
  name: "peacock",
  label: "Tagpfauenaugen-Raupe",
  spec: { root, shine: 0.12 },
  motions: caterpillar.motions,
  pose,
};
