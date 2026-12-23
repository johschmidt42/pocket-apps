import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// An old shell of the chorus of the Diva: the empty skin of a cicada nymph. A real one still holds its stalk for weeks,
// with its thick digging arms, and a crack along its back. It hangs on a long blade of grass that comes from the edge of
// the field. A cold light glows in its empty eyes. Its front is at +y, the blade goes to -y. `ripe` in the input is its
// ring: it swells when it sings.

const SIZE = 2.6;
const SHELL = "#9a7544";
const SHELL_LIT = "#bf9a62";
const SHELL_DARK = "#6d4e2a";
const CRACK = "#2a1a10";
const EYE = "#ffd3c4";
const PUPIL = "#8a1c1c";
const BROW = "#3a2614";
const GRASS = "#7f8f4c";

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "blade",
      at: [0, 9, -6],
      turn: [0, 0, -Math.PI / 2],
      shape: {
        kind: "leaf",
        length: 118,
        width: 4.4,
        fold: 0.25,
        curl: 0,
        bites: [{ at: 0.42, side: 1, radius: 2.2, depth: 0.7 }],
      },
      color: GRASS,
      outline: false,
    },
    {
      name: "body",
      parts: [
        {
          name: "belly",
          at: [0, -8, 2],
          shape: { kind: "sphere", size: [7.4, 10.5, 6] },
          color: SHELL,
          surface: "soft",
          shine: 0.35,
          parts: [-4.5, -0.5, 3.5].map((y, index): Part => ({
            name: `ring-${String(index)}`,
            at: [0, y, 0.4],
            shape: { kind: "sphere", size: [7 * Math.sqrt(1 - (y / 10.5) ** 2) + 0.4, 0.8, 5.9] },
            color: SHELL_DARK,
            outline: false,
          })),
        },
        {
          name: "chest",
          at: [0, 2.5, 3.4],
          shape: { kind: "sphere", size: [7.8, 7, 6.4] },
          color: SHELL_LIT,
          surface: "soft",
          shine: 0.35,
          parts: [
            {
              // The crack along its back: the insect came out here.
              name: "crack",
              at: [0, -1.6, 6],
              shape: { kind: "sphere", size: [1.5, 5.6, 0.8] },
              color: CRACK,
              surface: "flat",
              outline: false,
            },
          ],
        },
        {
          name: "head",
          at: [0, 9.6, 3],
          shape: { kind: "sphere", size: [6.2, 4.2, 4.6] },
          color: SHELL,
          surface: "soft",
          shine: 0.35,
          parts: [
            ...pair({
              name: "eye-right",
              at: [4.6, 0.8, 2.6],
              shape: { kind: "sphere", size: [2.2, 2.2, 1.8] },
              color: EYE,
              surface: "flat",
              shines: true,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 0.4, 1.5],
                  shape: { kind: "sphere", size: [1.1, 1.2, 0.6] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "brow-right",
              at: [4.4, -0.8, 5],
              turn: [0, 0, 1.15],
              shape: { kind: "capsule", radius: 0.7, length: 3.6 },
              color: BROW,
              outline: false,
            }),
            {
              name: "mouth",
              at: [0, 2.8, 2.8],
              shape: { kind: "sphere", size: [1.7, 1, 0.8] },
              color: CRACK,
              surface: "flat",
              outline: false,
            },
          ],
        },
        ...pair({
          // Its thick digging arms.
          name: "arm-right",
          at: [6, 5.4, 1.6],
          turn: [0, 0, -0.75],
          shape: { kind: "capsule", radius: 1.8, length: 5 },
          shapeAt: [0, 3, 0],
          color: SHELL_DARK,
          parts: [
            {
              name: "claw-right",
              at: [0, 6.4, 0],
              turn: [0, 0, 1.3],
              shape: { kind: "cone", radius: 1.6, length: 5 },
              shapeAt: [0, 2.4, 0],
              color: SHELL_DARK,
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "leg-right",
          at: [6, -1, 1],
          turn: [0, 0, -2],
          shape: { kind: "capsule", radius: 0.9, length: 7 },
          shapeAt: [0, 3.8, 0],
          color: SHELL_DARK,
        }),
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const sings = input.motion === "aria" ? (input.ripe ?? 1) : 0;
  const sway = wave(input.time, 0.42);
  const parts: Pose = addPoses(
    {
      figure: { grow: SIZE, turn: [0, 0, 0.05 * sway] },
      body: { grow: [1 + 0.16 * sings, 1 + 0.08 * sings, 1], turn: [0, 0, 0.05 * sway] },
      mouth: { grow: [1, 1 + 1.6 * sings, 1] },
      head: { move: [0, 1.4 * sings, 0] },
    },
    bothSides("arm-right", { turn: [0, 0, 0.12 * wave(input.time, 0.7) - 0.4 * sings] }),
  );
  const t = input.motionTime;
  if (input.motion === "hit") return { parts, flash: 0.7 * (1 - ease(t / 0.2)) };
  if (input.motion !== "death") return { parts, flash: 0 };
  // The dry shell swells for a moment and cracks. The free blade springs back to its edge.
  const gone = keys(
    [
      [0, 1],
      [0.08, 1.15],
      [0.3, 0],
    ],
    t,
  );
  return {
    parts: addPoses(parts, {
      body: { grow: Math.max(gone, 0.001) },
      figure: { move: [0, -90 * ease(t / 0.5) ** 2, 0] },
    }),
    flash: 1 - ease(t / 0.12),
  };
}

export const divaChoir: Figure = {
  name: "divachoir",
  label: "Chor der Diva",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "hang", label: "Hängen", seconds: null },
    { name: "aria", label: "Singen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
