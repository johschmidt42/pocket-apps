import { ANT } from "../content/enemies.ts";
import { HERDER } from "../content/mealybugs.ts";
import { ant, antHover, DARK_RUST, LEG, RUST } from "./ant.ts";
import { recolorParts, type Figure, type FigureInput, type FigurePose } from "./model.ts";
import { addPoses, bothSides, keys, wave, type Pose } from "./pose.ts";

// The black garden ant ("Schwarze Wegameise", Lasius niger) that carries a mealybug: a variant of the flying ant, a
// quarter smaller, all in black brown with gray brown legs. Real garden ants keep mealybugs as cattle for their
// honeydew, and they carry them to new plants. Its own motion is "carry": its legs reach down and hold the bug under
// it, and its wings stand out wide to the sides. Without its bug, it moves as the flying ant: rage, dive and spit.

/** The colors of the flying ant, and the color of the garden ant for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#3a3236",
  [DARK_RUST]: "#2a2428",
  [LEG]: "#5c4e48",
};

/** The garden ant is smaller than the flying ant by the same factor as its radius in the sim. */
const SIZE = HERDER.radius / ANT.radius;

const spec = { root: recolorParts(ant.spec.root, COLORS) };

/** Its look in all motions: smaller. */
const LOOK: Pose = { body: { grow: SIZE } };

/** It holds its bug: the legs reach down and close around it, and the wings stand out wide (the sim aims at them). */
function carrying(input: FigureInput): Pose {
  const grip = wave(input.time, 2.4) * 0.06;
  return addPoses(
    antHover(input, 24),
    bothSides("leg-front-right", { turn: [0, 0, -0.35 + grip] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.5] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.75 - grip] }),
    bothSides("shin-mid-right", { turn: [0, 0, 1.4] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.45 + grip] }),
    bothSides("shin-rear-right", { turn: [0, 0, 0.9] }),
    bothSides("wing-right", { turn: [0, 0, -0.45], grow: [1, 1.35, 1] }),
    bothSides("wing-small-right", { turn: [0, 0, -0.1], grow: [1, 1.2, 1] }),
    // It strains a little under its load: the back part hangs down.
    { gaster: { turn: [0.25, 0, 0] } },
  );
}

function pose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "carry":
      return { parts: addPoses(carrying(input), LOOK), flash: 0 };
    case "rage": {
      // Its bug is gone: it shakes and opens its jaws.
      const open = keys(
        [
          [0, 0],
          [0.15, 1],
        ],
        input.motionTime,
      );
      return {
        parts: addPoses(
          antHover(input, 22),
          LOOK,
          { body: { move: [wave(input.time, 22) * 1.4, 0, 0] } },
          bothSides("mandible-right", { turn: [0, 0, 0.7 * open] }),
          bothSides("brow-right", { turn: [0, 0, 0.3 * open] }),
        ),
        flash: 0,
      };
    }
    case "plunge":
      return {
        parts: addPoses(
          antHover(input, 24),
          LOOK,
          { body: { turn: [0.7, 0, 0] }, head: { turn: [-0.4, 0, 0] } },
          bothSides("mandible-right", { turn: [0, 0, 0.7] }),
        ),
        flash: 0,
      };
    default: {
      const base = ant.pose(input);
      return { parts: addPoses(base.parts, LOOK), flash: base.flash };
    }
  }
}

export const herder: Figure = {
  name: "herder",
  label: "Schwarze Wegameise",
  spec,
  motions: [
    { name: "carry", label: "Tragen", seconds: null },
    { name: "hover", label: "Schweben", seconds: null },
    { name: "enter", label: "Einfliegen", seconds: null },
    { name: "spit", label: "Spucken", seconds: ANT.spit.seconds },
    { name: "rage", label: "Wut", seconds: HERDER.rageSeconds },
    { name: "plunge", label: "Sturzflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
