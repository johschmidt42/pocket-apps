import { BIKER_POST } from "../content/blackbiker.ts";
import { HOLE_PICTURE, POST_PICTURE } from "./bikerwings.ts";
import type { Figure, FigureInput, FigurePose, Part, PictureName } from "./model.ts";
import { addPoses, clamp, ease, wave, type Pose } from "./pose.ts";

// The post of the old fence in the field of the Black Biker, seen from above: gray, weathered wood with a rusty wire, as a
// painted picture (`render/blackbiker-painter.ts`) in two halves. It breaks in the middle at its end. In the input, `wear`
// is the part of its life that is gone (more than 0.5: long cracks), `earth` holds its gnawed holes as bits, `ripe` is how
// strong the biker shakes it from inside, and `rollX` how far it rolls in.

const { half, high } = POST_PICTURE;

function side(name: "right" | "left"): Part {
  const mirror = name === "right" ? 1 : -1;
  const picture = (of: string, shown: PictureName): Part => ({
    name: `${of}-${name}`,
    shape: { kind: "picture", picture: shown, width: half, height: high },
    shapeAt: [(mirror * half) / 2, 0, 0],
    outline: false,
  });
  return {
    name: `half-${name}`,
    parts: [picture("whole", `biker-post-${name}`), picture("worn", `biker-post-worn-${name}`)],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    side("right"),
    side("left"),
    ...BIKER_POST.holes.map((x, hole): Part => ({
      name: `hole-${String(hole)}`,
      at: [x, 0, 2],
      shape: { kind: "picture", picture: "biker-hole", ...HOLE_PICTURE },
      outline: false,
    })),
  ],
};

/** The holes that are open, and the look of the wood for its life. */
function wood(input: FigureInput): Pose {
  const worn = (input.wear ?? 0) > 0.5;
  const pose: Pose = {
    "whole-right": { grow: worn ? 0 : 1 },
    "whole-left": { grow: worn ? 0 : 1 },
    "worn-right": { grow: worn ? 1 : 0 },
    "worn-left": { grow: worn ? 1 : 0 },
  };
  BIKER_POST.holes.forEach((_, hole) => {
    const open = Math.floor((input.earth ?? 0) / 2 ** hole) % 2 === 1;
    pose[`hole-${String(hole)}`] = { grow: open ? 1 : 0 };
  });
  return pose;
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  if (input.motion === "death") {
    // It breaks: the halves fly apart, turn and sink into the grass.
    const part = clamp(t / 0.6, 0, 1);
    const away = 1 - (1 - part) ** 2;
    const small = 1 - 0.35 * part;
    const gone = 1 - ease((part - 0.55) / 0.45);
    const half = { grow: small * gone };
    const holes: Pose = {};
    BIKER_POST.holes.forEach((_, hole) => {
      holes[`hole-${String(hole)}`] = { grow: 0 };
    });
    return {
      parts: addPoses(wood({ ...input, wear: 1, earth: 0 }), holes, {
        "half-right": { ...half, move: [70 * away, 24 * away, 0], turn: [0, 0, 0.6 * away] },
        "half-left": { ...half, move: [-70 * away, -14 * away, 0], turn: [0, 0, -0.45 * away] },
      }),
      flash: Math.max(0.5 - 2 * t, 0),
    };
  }
  const shake = (input.ripe ?? 0) * 2.4;
  const hurt = input.motion === "hit" ? 1 - ease(t / 0.12) : 0;
  return {
    parts: addPoses(wood(input), {
      figure: {
        move: [shake * wave(time, 17), shake * wave(time, 13, 0.3) - 2 * hurt, 0],
        // In its roll, it turns around its long side: it looks thinner and thicker.
        grow: [1, 1 - 0.14 * Math.abs(Math.sin(input.rollX ?? 0)), 1],
      },
    }),
    flash: 0.22 * hurt,
  };
}

export const bikerPost: Figure = {
  name: "bikerpost",
  label: "Zaunpfosten",
  spec: { root, shine: 0 },
  motions: [
    { name: "lie", label: "Liegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.12 },
    { name: "death", label: "Zerbrechen", seconds: 0.6 },
  ],
  pose,
};
