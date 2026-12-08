import { CLOD } from "../content/enemies.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, type Pose } from "./pose.ts";

// A big clod of a cave-in, the hazard level of the tunnels of chapter 1: a painted chunk of packed loam with pebbles,
// cracks and fibres of roots. It has no face: it is earth, not an enemy. It falls from the roof to the floor, away from
// the camera: at the roof it is near the camera and big, and it gets smaller until it lands (input `fall`). It turns
// slowly in its fall. +y is up, +z is to the camera.

/** The picture is this wide: the chunk in it is about as wide as the shadow of a clod of the size 1 (`CLOD.radius`). */
const PICTURE_SIZE = CLOD.radius * 2.6;

const root: Part = {
  name: "body",
  parts: [
    {
      // A painted chunk of loam, in the style of the crumbs that fall with it (`render/clod-painter.ts`). (A first
      // clod of 3D spheres looked as smooth balls: the user found them not good.)
      name: "chunk",
      shape: { kind: "picture", picture: "earth-clod", width: PICTURE_SIZE, height: PICTURE_SIZE },
      surface: "soft",
      shine: 0,
    },
  ],
};

/**
 * The turn of a falling clod or crumb after `seconds` of its fall, in radians: each one, by its `look`, has its own
 * start, its own direction and its own speed, from 0.6 to 3 radians per second. (All turned the same way at the same
 * speed: the user did not like it.)
 */
export function fallTurn(look: number, seconds: number): number {
  const direction = look < 0.5 ? -1 : 1;
  const speed = 0.6 + 2.4 * ((look * 7.31) % 1);
  return look * Math.PI * 2 + direction * speed * seconds;
}

/** The size of the clod near the roof, as a factor of its size on the floor. */
const ROOF_SIZE = 2.4;

/** Its fall: big near the camera, smaller and smaller to the floor, and it turns (input `turn`). */
function falling(input: FigureInput): Pose {
  const part = input.fall ?? 1;
  const size = (ROOF_SIZE + (1 - ROOF_SIZE) * ease(part)) * (input.size ?? 1);
  return { body: { grow: size, turn: [0, 0, input.turn ?? input.time * 0.9] } };
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      // A stone knocks crumbs off it: it shakes and flashes.
      const shake = 1 - ease(t / 0.25);
      return {
        parts: addPoses(falling(input), { body: { move: [Math.sin(t * 90) * 3 * shake, 0, 0] } }),
        flash: shake,
      };
    }
    case "death": {
      // It falls apart: it gets wide and flat, and it is gone. The splinters are its crumbs.
      const wide = keys(
        [
          [0, 1],
          [0.08, 1.4],
          [0.2, 0],
        ],
        t,
      );
      const size = input.size ?? 1;
      return {
        parts: { body: { grow: [wide * size, wide * size, size] } },
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: falling(input), flash: 0 };
  }
}

export const clod: Figure = {
  name: "clod",
  label: "Erdbrocken",
  spec: { root },
  motions: [
    { name: "fall", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
