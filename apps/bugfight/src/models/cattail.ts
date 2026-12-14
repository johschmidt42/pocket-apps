import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave, type Vec3 } from "./pose.ts";

// A cattail ("Rohrkolben") from above, as the camera over the pond sees it: far under the camera, its long green leaves stand
// as a star on the water. The stalk comes up to the camera, and it carries the brown velvet head with the thin spike of the
// male flowers. Its head is one of the highest points of a pond: a lightning rod.

const VELVET = "#6e3f22";
const LIGHT = "#a8683a";
const DARK = "#3d2112";
const SPIKE = "#f1d27c";
const LEAVES = ["#4c7a3a", "#5f9043", "#3c6532"];
const FLUFF = "#f7ecd4";

/** Where the plant comes out of the water, from the middle of its head. */
const FOOT: Vec3 = [-9, -50, -40];

/** One long narrow leaf of the star at its foot. */
function leaf(index: number): Part {
  const length = 78 - (index % 3) * 13;
  return {
    name: `leaf-${String(index)}`,
    at: [FOOT[0], FOOT[1], FOOT[2] - index],
    turn: [0, 0, index * 0.9 + 0.35 + (index % 2) * 0.2],
    shape: { kind: "leaf", length, width: 4.4 - (index % 2) * 0.6, fold: 3, curl: -6, bites: [] },
    color: LEAVES[index % LEAVES.length] ?? "#5f8f3c",
    shine: 0,
  };
}

/** Short pale hairs of the velvet at the edge of the head. */
function tuft(index: number): Part {
  const side = index % 2 === 0 ? 1 : -1;
  return {
    name: `tuft-${String(index)}`,
    at: [side * 10.5, -17 + Math.floor(index / 2) * 11, 9],
    turn: [0, 0, side * -0.5],
    shape: { kind: "capsule", radius: 1, length: 5 },
    color: LIGHT,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    { name: "leaves", parts: [0, 1, 2, 3, 4, 5, 6].map(leaf) },
    {
      name: "stem",
      parts: [
        {
          name: "stalk",
          at: [-4.5, -36, -18],
          turn: [0, 0, -0.18],
          shape: { kind: "capsule", radius: 4, length: 34 },
          color: "#86a84c",
        },
        {
          name: "head",
          at: [0, 0, 4],
          turn: [0, 0, -0.18],
          shape: { kind: "capsule", radius: 15, length: 25 },
          color: VELVET,
          shine: 0.3,
          parts: [
            ...[0, 1, 2, 3, 4, 5, 6, 7].map(tuft),
            {
              name: "shade",
              at: [5, -14, 8],
              shape: { kind: "sphere", size: [8.5, 12, 8] },
              color: DARK,
              outline: false,
            },
            {
              name: "bloom",
              at: [-5, 6, 11.5],
              shape: { kind: "sphere", size: [4.6, 14, 4] },
              color: LIGHT,
              outline: false,
            },
            {
              // The bare spike at the tip, where the male flowers were.
              name: "spike",
              at: [0, 26, 2],
              shape: { kind: "capsule", radius: 3, length: 15 },
              shapeAt: [0, 8, 0],
              color: SPIKE,
            },
            // The fluff that looks out of the velvet after a hit.
            {
              name: "fluff",
              at: [8, 6, 10],
              shape: { kind: "sphere", size: [8, 9, 6] },
              color: FLUFF,
              shine: 0,
              parts: [
                {
                  name: "fluff-2",
                  at: [-15, -12, 1],
                  shape: { kind: "sphere", size: [7, 7, 5] },
                  color: FLUFF,
                  shine: 0,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const { time, motion, motionTime } = input;
  const wear = input.wear ?? 0;
  const bend = input.hurt ?? (motion === "hit" ? 1 - ease(motionTime / 0.25) : 0);
  const sway: Vec3 = [wave(time, 0.7) * 2.2, wave(time, 0.53, 0.3) * 1.8 + bend * 5, 0];
  const grow =
    motion === "death"
      ? keys(
          [
            [0, 1.15],
            [0.22, 0],
          ],
          motionTime,
        )
      : 1;
  return {
    parts: {
      leaves: { turn: [0, 0, wave(time, 0.4) * 0.05], grow: motion === "death" ? grow : 1 },
      stem: { move: sway, grow: [grow * (1 + bend * 0.1), grow * (1 - bend * 0.08), grow] },
      fluff: { grow: Math.max(wear * 1.25, 0.001) },
      spike: { turn: [0, 0, wave(time, 0.9) * 0.1 + bend * 0.3] },
    },
    flash: motion === "death" ? 1 - ease(motionTime / 0.1) : bend * 0.35,
  };
}

export const cattail: Figure = {
  name: "cattail",
  label: "Rohrkolben",
  spec: { root },
  motions: [
    { name: "stand", label: "Stehen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.25 },
  ],
  pose,
};
