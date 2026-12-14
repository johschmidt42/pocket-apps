import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, clamp, ease, wave, type PartPose } from "./pose.ts";

// A raft of eggs of the giant mosquito, seen from above: the eggs of a mosquito stand side by side, stick together and swim
// as a little boat. The dark eggs show their round tops, and through the ripe ones the larvae shine pale.

const EGG_DARK = "#4b4463";
const EGG_MID = "#6d6690";
const CAP = "#c9c3e6";
const RIM = "#e9f1ff";
const LARVA = "#ffb0a0";

/** The eggs: in rows, as a boat that is pointed at both ends. */
const ROWS = [
  { y: -22, eggs: 2 },
  { y: -13, eggs: 3 },
  { y: -4, eggs: 4 },
  { y: 5, eggs: 4 },
  { y: 14, eggs: 3 },
  { y: 23, eggs: 2 },
] as const;
const EGGS = ROWS.flatMap(({ y, eggs }, row) =>
  Array.from({ length: eggs }, (_, index) => ({
    x: (index - (eggs - 1) / 2) * 10.4,
    y,
    dark: (row + index) % 2 === 0,
  })),
);

const root: Part = {
  name: "figure",
  parts: [
    // The skin of the water bends around the raft: a light rim.
    {
      name: "rim",
      at: [0, 0, -8],
      shape: { kind: "sphere", size: [27, 36, 1] },
      color: RIM,
      surface: "wing",
    },
    ...EGGS.map(({ x, y, dark }, index): Part => ({
      name: `egg-${String(index)}`,
      at: [x, y, 0],
      shape: { kind: "sphere", size: [6.2, 6.4, 9] },
      color: dark ? EGG_DARK : EGG_MID,
      shine: 1,
      parts: [
        {
          name: `cap-${String(index)}`,
          at: [-1.4, 1.6, 7.4],
          shape: { kind: "sphere", size: [2.1, 1.7, 1.4] },
          color: CAP,
          surface: "flat",
          outline: false,
        },
        {
          name: `larva-${String(index)}`,
          at: [0, 0, 8.2],
          shape: { kind: "sphere", size: [4, 4.2, 1.4] },
          color: LARVA,
          surface: "flat",
          outline: false,
        },
      ],
    })),
  ],
};

function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  if (input.motion === "death") {
    const out = ease(motionTime / 0.45);
    return {
      parts: addPoses(
        { figure: { grow: 1 - 0.5 * out }, rim: { grow: 1 + 0.8 * out } },
        Object.fromEntries(
          EGGS.map(({ x, y }, index) => [
            `egg-${String(index)}`,
            { move: [x * 1.6 * out, y * 1.2 * out, -10 * out], grow: 1 - out },
          ]),
        ),
      ),
      flash: 1 - ease(motionTime / 0.15),
    };
  }
  const ripe = input.ripe ?? 0;
  const tremble = ripe ** 2 * 1.6;
  const pulse = ripe > 0.6 ? Math.max(wave(time, 3 + 5 * ripe), 0) : 0;
  const landed = input.motion === "fall" ? ease(motionTime / 0.35) : 1;
  return {
    parts: addPoses(
      {
        figure: {
          move: [wave(time, 19) * tremble, wave(time, 0.7) * 1.2, 0],
          turn: [0, 0, wave(time, 15) * 0.025 * tremble],
          grow: (0.5 + 0.5 * landed) * (1 + 0.04 * pulse),
        },
        rim: { grow: landed * (1 + 0.05 * wave(time, 1.1)) },
      },
      Object.fromEntries(
        EGGS.map((_, index) => {
          const own = clamp(ripe * 1.5 - 0.35 - (index % 5) * 0.06, 0, 1);
          return [
            `larva-${String(index)}`,
            { grow: own * (1 + 0.15 * wave(time, 5, index * 0.31)) },
          ];
        }),
      ),
      Object.fromEntries(
        EGGS.map((_, index): [string, PartPose] => [
          `egg-${String(index)}`,
          { move: [0, 0, wave(time, 1.4, index * 0.19) * 0.8] },
        ]),
      ),
    ),
    flash: 0.35 * pulse * clamp((ripe - 0.75) * 4, 0, 1),
  };
}

export const eggRaft: Figure = {
  name: "eggraft",
  label: "Eierfloß",
  spec: { root },
  motions: [
    { name: "swim", label: "Schwimmen", seconds: null },
    { name: "fall", label: "Fallen", seconds: 0.35 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
