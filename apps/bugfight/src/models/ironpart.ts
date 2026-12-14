import { IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, wave, type Pose } from "./pose.ts";

// A plate of the Iron Woodlouse that flies as a disc, and one half of its old shell on the floor. The player sees them from
// above. Both are painted pictures (`render/iron-painter.ts`). The view turns the disc.

const DISC = 2.5 * IRON_WOODLOUSE.discs.radius;
const HUSK = 2.9 * IRON_WOODLOUSE.shell.radius;

const picture = (name: string, shape: "disc" | "husk-front" | "husk-back", size: number): Part => ({
  name,
  shape: { kind: "picture", picture: `iron-${shape}`, width: size, height: size },
});

const root: Part = {
  name: "body",
  parts: [
    picture("disc", "disc", DISC),
    picture("husk-front", "husk-front", HUSK),
    picture("husk-back", "husk-back", HUSK),
  ],
};

/** Shows one of the three pictures at this size. */
function only(name: "disc" | "husk-front" | "husk-back", size: number): Pose {
  return {
    disc: { grow: 0 },
    "husk-front": { grow: 0 },
    "husk-back": { grow: 0 },
    [name]: { grow: size },
  };
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const hurt = input.hurt ?? 0;
  switch (input.motion) {
    case "shellfront":
    case "shellback": {
      // It slips off and falls on the floor.
      const size = 1.35 - 0.35 * ease(t / 0.35) + 0.04 * hurt;
      return {
        parts: only(input.motion === "shellfront" ? "husk-front" : "husk-back", size),
        flash: 0.5 * hurt,
      };
    }
    case "hit": {
      const flash = 1 - ease(t / 0.15);
      return { parts: only("disc", 1 + 0.1 * flash), flash };
    }
    case "death": {
      const gone = 1 - ease(t / 0.12);
      return { parts: { body: { grow: gone } }, flash: 1 };
    }
    default:
      return { parts: only("disc", 1 + 0.04 * wave(input.time, 3)), flash: 0.4 * hurt };
  }
}

export const ironPart: Figure = {
  name: "ironpart",
  label: "Platte und alte Schale",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegende Platte", seconds: null },
    { name: "shellfront", label: "Alte Schale vorn", seconds: null },
    { name: "shellback", label: "Alte Schale hinten", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.15 },
    { name: "death", label: "Tod", seconds: 0.12 },
  ],
  pose,
};
