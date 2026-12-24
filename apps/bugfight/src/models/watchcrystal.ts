import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, clamp, ease, wave } from "./pose.ts";
import { WATCH_CRYSTAL_PICTURE } from "./watchmanframes.ts";

// A large crystal in the hall of the Blind Watchman, seen from above: a cluster of pale teal prisms that grow out of the
// floor to all sides (`render/watchman-painter.ts` paints it), and the stump that is left when he broke it. All lengths are
// in field units. In the input, `open` is how far it grew (0 to 1), and `light` how loud it rings (0 to 1).

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "stump",
      at: [0, 0, 1],
      shape: { kind: "picture", picture: "watchcrystal-stump", ...WATCH_CRYSTAL_PICTURE },
      outline: false,
    },
    {
      name: "cluster",
      at: [0, 0, 6],
      shape: { kind: "picture", picture: "watchcrystal", ...WATCH_CRYSTAL_PICTURE },
      outline: false,
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  const grown = clamp(input.open ?? 1, 0, 1);
  const ring = input.light ?? (input.motion === "ring" ? 1 : 0);
  const hit = input.motion === "hit" ? 1 - ease(motionTime / 0.14) : 0;
  if (input.motion === "death") {
    // The last cry of the Watchman breaks it: it falls into itself, and only the stump stays for a moment.
    const gone = 1 - ease(motionTime / 0.25);
    return {
      parts: { cluster: { grow: Math.max(gone, 0.001) }, stump: { grow: 0.9 + 0.1 * gone } },
      flash: Math.max(0.5 - 3 * motionTime, 0),
    };
  }
  // It trembles while it rings: fast and small, as a glass.
  const tremble = 1.1 * ring;
  // A new one shoots up with a small jump at its end.
  const size = grown <= 0 ? 0.001 : 0.25 + 0.75 * grown + 0.06 * wave(grown, 0.5);
  return {
    parts: addPoses(
      {
        cluster: {
          grow: size * (1 + 0.012 * ring * wave(time, 9) + 0.02 * hit),
          move: [tremble * wave(time, 27) + 1.6 * hit, tremble * wave(time, 23, 0.3), 0],
        },
      },
      { stump: { grow: 1 - 0.25 * grown } },
    ),
    flash: 0.16 * hit + 0.1 * ring * (0.5 + 0.5 * wave(time, 3.2)),
  };
}

export const watchCrystal: Figure = {
  name: "watchcrystal",
  label: "Klingender Kristall",
  spec: { root, shine: 0 },
  motions: [
    { name: "stand", label: "Stehen", seconds: null },
    { name: "ring", label: "Klingen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.14 },
    { name: "death", label: "Zerbrechen", seconds: 0.6 },
  ],
  pose,
};
