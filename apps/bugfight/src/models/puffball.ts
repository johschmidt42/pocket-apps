import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, wave, type Pose } from "./pose.ts";

// A ripe puffball ("Bovist") that the wind blows through the field: a ball with a thin skin like paper. The white outer
// skin flakes off, and the brown inner skin shows. At the top it has a torn hole: there the dark spores come out. It
// rolls as it flies (inputs `rollX` and `rollY`). It has no face: it is a mushroom, not an enemy. The figure is the big
// one; the view draws the smaller ones smaller. +z is to the camera.

const SKIN = "#b98d5c";
const WHITE = "#f4ecdb";
const WHITE_SHADE = "#e2d2b4";
const HOLE = "#3a2414";
const RIM = "#8a5f36";
const SPORES = "#5a3a20";

/** The ball itself. The flakes lie on it. */
const RADIUS = 62;

/** A flake of the white outer skin: its direction from the middle of the ball (two angles), and its size. */
type Flake = { around: number; up: number; size: number; shade: boolean };

/** The flakes lie even over the ball (the spiral of a sunflower), but not over the hole at the top. */
const FLAKES: Flake[] = Array.from({ length: 34 }, (_, index) => {
  const up = Math.asin(1 - (2 * (index + 0.5)) / 34);
  return {
    around: index * 2.39996,
    up,
    size: [21, 14, 24, 17, 11][index % 5] ?? 17,
    shade: index % 4 === 1,
  };
}).filter(({ up }) => up < 1.15);

/** A part on the ball: a frame that turns its own +z to the direction. */
function onBall(name: string, around: number, up: number, out: number, part: Omit<Part, "name">) {
  return {
    name: `${name}-turn`,
    turn: [0, around, 0],
    parts: [
      { name: `${name}-lift`, turn: [-up, 0, 0], parts: [{ name, at: [0, 0, out], ...part }] },
    ],
  } satisfies Part;
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "ball",
      shape: { kind: "sphere", size: [RADIUS, RADIUS, RADIUS] },
      color: SKIN,
      shine: 0.15,
      parts: [
        ...FLAKES.map(({ around, up, size, shade }, index) =>
          onBall(`flake-${String(index + 1)}`, around, up, RADIUS - 2.5, {
            turn: [0, 0, index * 1.3],
            shape: { kind: "sphere", size: [size, size * 0.74, 5] },
            color: shade ? WHITE_SHADE : WHITE,
            shine: 0.1,
            outline: false,
          }),
        ),
        // The torn hole at the top, with lobes of its rim.
        ...Array.from({ length: 7 }, (_, index) => {
          const angle = (index / 7) * 2 * Math.PI;
          return onBall(`lobe-${String(index + 1)}`, angle, Math.PI / 2 - 0.3, RADIUS, {
            turn: [0.5, 0, 0],
            shape: { kind: "sphere", size: [8, 11, 3] },
            color: RIM,
            outline: false,
          });
        }),
        onBall("hole", 0, Math.PI / 2, RADIUS - 3, {
          shape: { kind: "sphere", size: [16, 16, 5] },
          color: HOLE,
          shine: 0,
          outline: false,
        }),
        onBall("spores", 0, Math.PI / 2, RADIUS + 0.5, {
          shape: { kind: "sphere", size: [9, 8, 3] },
          color: SPORES,
          shine: 0,
          outline: false,
        }),
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  // It rolls, and its thin skin trembles in the wind.
  const tremble = wave(input.time, 1.7) * 0.018;
  const rolling: Pose = {
    ball: { turn: [input.rollX ?? input.time * 0.8, input.rollY ?? input.time * 0.5, 0] },
    body: { grow: [1 + tremble, 1 - tremble, 1] },
  };
  switch (input.motion) {
    case "hit": {
      // A stone dents it: it gets flat for a moment.
      const dent = 1 - ease(t / 0.22);
      return {
        parts: addPoses(rolling, { body: { grow: [1 + 0.12 * dent, 1 - 0.14 * dent, 1] } }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // It swells and is gone: the pieces and the cloud of spores take its place.
      const swell = keys(
        [
          [0, 1],
          [0.06, 1.25],
          [0.14, 0],
        ],
        t,
      );
      return { parts: { ...rolling, body: { grow: swell } }, flash: 1 - ease(t / 0.1) };
    }
    default:
      return { parts: rolling, flash: 0 };
  }
}

export const puffball: Figure = {
  name: "puffball",
  label: "Bovist",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose,
};
