import { KNIGHT_SHIELD_SIZE } from "../content/greenknight.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, wave, type Pose } from "./pose.ts";

// The shield of the Green Knight: his breastplate, a round old shield of dark green iron with a rim of dull gold and the sun
// flower of his house. It gets cracks (the input `wear`, from 0 to 1). In the throw it turns around itself.

const STAGES = ["0", "1", "2"] as const;
const HIT_SECONDS = 0.2;

const root: Part = {
  name: "figure",
  parts: STAGES.map((stage): Part => ({
    name: `shield-${stage}`,
    at: [0, 0, Number(stage) * 0.2],
    shape: {
      kind: "picture",
      picture: `knight-shield-${stage}`,
      width: KNIGHT_SHIELD_SIZE,
      height: KNIGHT_SHIELD_SIZE,
    },
  })),
};

/** The state of the shield for the picture. */
function stageOf(wear: number): 0 | 1 | 2 {
  if (wear >= 0.66) return 2;
  return wear >= 0.3 ? 1 : 0;
}

function pose(input: FigureInput): FigurePose {
  const { time, motion, motionTime } = input;
  // A stone rings on it: it trembles and flashes a little.
  const hurt = motion === "hit" ? 1 - Math.min(motionTime / HIT_SECONDS, 1) : 0;
  const now = stageOf(input.wear ?? 0);
  const parts: Pose = {};
  for (const stage of STAGES) if (Number(stage) !== now) parts[`shield-${stage}`] = { grow: 0 };
  const moved: Pose =
    motion === "spin"
      ? { figure: { turn: [0, 0, motionTime * 14], grow: 1 + 0.03 * wave(time, 6) } }
      : motion === "death"
        ? // The pieces of the effects cover it, and then it is gone.
          { figure: { grow: motionTime < 0.14 ? 1 + motionTime : 0 } }
        : // He holds it across his way, a little on the slant: it looks narrow and heavy.
          { figure: { grow: [1, 0.72, 1], move: [0.8 * hurt * wave(time, 21), 2 * hurt, 0] } };
  return { parts: addPoses(parts, moved), flash: 0.45 * hurt * hurt };
}

export const knightShield: Figure = {
  name: "knightshield",
  label: "Schild des Ritters",
  spec: { root },
  motions: [
    { name: "hold", label: "Gehalten", seconds: null },
    { name: "spin", label: "Wurf", seconds: null },
    { name: "hit", label: "Treffer", seconds: HIT_SECONDS },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
