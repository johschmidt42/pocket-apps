import { BEETLE, CHAFER } from "../content/enemies.ts";
import { beetle, BLACK, HORN_SHINE, SHELL, SHELL_SHINE, WING } from "./beetle.ts";
import { recolorParts, type Figure, type FigureInput, type FigurePose } from "./model.ts";
import { addPoses, bothSides, ease } from "./pose.ts";

// The rose chafer ("Rosenkäfer"), a variant of the rhinoceros beetle: the same parts and motions, in the metallic green
// of the real rose chafer, with no horn, and a fifth smaller. The bright shine on its covers shows the mirror: the
// beam of the burning glass glances off it. Its own motion is the drop: it folds its wings and falls.

/** The colors of the beetle, and the color of the rose chafer for each of them. */
const COLORS: Record<string, string> = {
  [SHELL]: "#2a9d55",
  [SHELL_SHINE]: "#d4ffe2",
  [BLACK]: "#1f6a3c",
  [HORN_SHINE]: "#a8f5c6",
  [WING]: "#dfe9d6",
};

/** The rose chafer is smaller than the beetle by the same factor as its radius in the sim. */
const SIZE = CHAFER.radius / BEETLE.radius;

/** No horn: it has no size. */
const NO_HORN = { horn: { grow: 0 }, "head-horn": { grow: 0 } };

/** The wings folded under the covers, and the covers closed: the chafer falls like a stone. */
function folded(amount: number) {
  return addPoses(
    bothSides("wing-right", { grow: [1 - 0.85 * amount, 1 - 0.6 * amount, 1] }),
    bothSides("cover-right", { turn: [0, 0.12 * amount, 0] }),
  );
}

function pose(input: FigureInput): FigurePose {
  // Its shell is always whole: it has no plates that break off.
  const full = { ...input, plates: BEETLE.plates };
  const t = input.motionTime;
  const smaller = { torso: { grow: SIZE } };
  if (input.motion === "drop") {
    const base = beetle.pose({ ...full, motion: "hover" });
    return { parts: addPoses(base.parts, smaller, NO_HORN, folded(1)), flash: 0 };
  }
  const base = beetle.pose(full);
  // In its warning, it folds its wings.
  const fold = input.motion === "warn" ? folded(ease(t / 0.4)) : {};
  return { parts: addPoses(base.parts, smaller, NO_HORN, fold), flash: base.flash };
}

export const chafer: Figure = {
  name: "chafer",
  label: "Rosenkäfer",
  spec: { root: recolorParts(beetle.spec.root, COLORS) },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "warn", label: "Blinken", seconds: null },
    { name: "drop", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
