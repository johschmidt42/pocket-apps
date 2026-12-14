import { PAPER_WALL } from "../content/waspqueen.ts";
import type { Figure, FigureInput, FigurePose, Part, PictureName } from "./model.ts";
import { addPoses, clamp, ease, wave, type Pose } from "./pose.ts";

// A hexagon of the walls that the wasp queen builds: chewed wood, pressed to gray paper in bands. It is a painted
// picture (`render/paper-hex-painter.ts`), as the floor of her hall, but it is lighter and has a thick edge, so that it
// stands out from the floor. After each hit, it has more holes (`wear` 0 to 2).

/** The pictures of a hexagon: whole, with a hole, and in rags. */
const PICTURES = [
  "paper-hex-1",
  "paper-hex-2",
  "paper-hex-3",
] as const satisfies readonly PictureName[];

/** The width of the picture in field units. The hexagon stands on a corner: it fills the height of the picture. */
const WIDE = 182;

const root: Part = {
  name: "body",
  parts: PICTURES.map((picture): Part => ({
    name: picture,
    shape: { kind: "picture", picture, width: WIDE, height: WIDE },
    outline: false,
  })),
};

/** The length of its flutter at a hit. */
const HIT_SECONDS = 0.2;

function motionPose({ motion, motionTime }: FigureInput): Pose {
  switch (motion) {
    case "unfold": {
      const out = ease(clamp(motionTime / PAPER_WALL.growSeconds, 0, 1));
      const over = Math.sin(clamp(motionTime / 0.45, 0, 1) * Math.PI) * 0.12;
      return {
        body: { grow: [out + over, 0.1 + 0.9 * out + over, 1], turn: [0, 0, (1 - out) * 0.5] },
      };
    }
    case "death":
      // It is gone at once: its scraps fly.
      return { body: { grow: motionTime < 0.08 ? 1 + 2 * motionTime : 0 } };
    default:
      return {};
  }
}

function pose(input: FigureInput): FigurePose {
  const wear = clamp(Math.round(input.wear ?? 0), 0, PICTURES.length - 1);
  const hurt = input.motion === "hit" ? 1 - clamp(input.motionTime / HIT_SECONDS, 0, 1) : 0;
  return {
    parts: addPoses(
      motionPose(input),
      { body: { move: [wave(input.time, 18) * 3 * hurt, 4 * hurt, 0] } },
      Object.fromEntries(PICTURES.map((name, index) => [name, { grow: index === wear ? 1 : 0 }])),
    ),
    flash: input.motion === "death" ? 0.4 : 0.16 * hurt,
  };
}

export const paperWall: Figure = {
  name: "paperwall",
  label: "Papierwand",
  spec: { root },
  motions: [
    { name: "idle", label: "Sinken", seconds: null },
    { name: "unfold", label: "Entfalten", seconds: 0.45 },
    { name: "hit", label: "Treffer", seconds: HIT_SECONDS },
    { name: "death", label: "Zerreißen", seconds: 0.5 },
  ],
  pose,
};
