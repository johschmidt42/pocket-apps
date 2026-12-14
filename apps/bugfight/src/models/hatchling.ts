import { recolorParts, type Figure, type FigureInput, type FigurePose } from "./model.ts";
import { mosquito } from "./mosquito.ts";
import { addPoses, bothSides, ease, wave } from "./pose.ts";

// A young mosquito that just climbed out of its larva: the mosquito in the pale, soft colors of its first minutes. It stands
// on its old skin and its crumpled wings unfold. Then it flies as each mosquito.

const root = recolorParts(mosquito.spec.root, {
  "#2a3142": "#7f86b8",
  "#eef0e6": "#ffffff",
  "#d4dae4": "#ffd0d6",
});

/** The seconds in which its wings unfold. */
const DRY_SECONDS = 0.6;

function pose(input: FigureInput): FigurePose {
  if (input.motion !== "dry") return mosquito.pose(input);
  const wet = 1 - ease(input.motionTime / DRY_SECONDS);
  const { parts } = mosquito.pose({ ...input, motion: "hover" });
  return {
    parts: addPoses(
      parts,
      { body: { grow: 0.75 + 0.25 * (1 - wet), turn: [0, 0, wave(input.time, 6) * 0.1 * wet] } },
      bothSides("wing-right", {
        grow: [1 - 0.5 * wet, 1 - 0.65 * wet, 1],
        turn: [0, 0, -0.5 * wet],
      }),
    ),
    flash: 0.5 * wet,
  };
}

export const hatchling: Figure = {
  name: "hatchling",
  label: "Jungmücke",
  spec: { root },
  motions: [...mosquito.motions, { name: "dry", label: "Flügel trocknen", seconds: DRY_SECONDS }],
  pose,
};
