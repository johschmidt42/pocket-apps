import { CROW_THING, CROW_TREASURE } from "../content/fogcrow.ts";
import { CROW_FRAMES } from "./fogcrow-pictures.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, wave, type Pose } from "./pose.ts";

// A shiny thing of the Fog Crow, seen from above, as a painted picture (`render/fogcrow-painter.ts`): a bottle cap, a coin, a
// shard of a mirror or a key. In the input, `earth` is its number in `CROW_TREASURE` (from 0), `turn` its turn in radians,
// and `hurt` how hard a stone hit it a moment ago.

const { width, height } = CROW_FRAMES.thing;

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "thing",
      parts: CROW_TREASURE.map((thing): Part => ({
        name: `thing-${thing}`,
        shape: { kind: "picture", picture: `crow-thing-${thing}`, width, height },
        outline: false,
      })),
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  // In the gallery, each thing shows for a time.
  const shown = input.earth ?? Math.floor(input.time / 2) % CROW_TREASURE.length;
  const turn = input.turn ?? input.time * 0.8;
  const parts: Pose = {
    figure: { grow: CROW_THING.size },
    thing: { turn: [0, 0, turn], grow: 1 + 0.03 * wave(input.time, 0.8) },
  };
  CROW_TREASURE.forEach((thing, number) => {
    parts[`thing-${thing}`] = { grow: number === shown ? 1 : 0 };
  });
  if (input.motion === "death")
    parts.figure = { grow: CROW_THING.size * (1 - ease(input.motionTime / 0.3)) };
  return { parts, flash: 0 };
}

export const crowThing: Figure = {
  name: "crowthing",
  label: "Glitzerding",
  spec: { root, shine: 0 },
  motions: [
    { name: "lie", label: "Liegen", seconds: null },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
