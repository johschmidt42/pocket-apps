import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, type Pose } from "./pose.ts";

// A big clod of a cave-in, the hazard level of the tunnels of chapter 1: a lump of packed loam with some pebbles in it
// and the cut end of a root. It has no face: it is earth, not an enemy. It falls from the roof to the floor, away from
// the camera: at the roof it is near the camera and big, and it gets smaller until it lands (input `fall`). It turns
// slowly in its fall. +y is up, +z is to the camera.

const LOAM = "#6e5038";
const LOAM_LIGHT = "#8c6a4c";
const LOAM_DARK = "#4a3424";
const PEBBLE = "#8e8a82";
const ROOT = "#3a2618";

/** A lump of the clod: a soft sphere. */
function lump(
  name: string,
  at: [number, number, number],
  size: [number, number, number],
  color: string,
): Part {
  return { name, at, shape: { kind: "sphere", size }, color, surface: "soft" };
}

const root: Part = {
  name: "body",
  parts: [
    lump("lump-big", [0, 0, 0], [30, 26, 22], LOAM),
    lump("lump-left", [-18, 8, 4], [16, 15, 14], LOAM_LIGHT),
    lump("lump-right", [17, -6, 2], [18, 16, 15], LOAM_DARK),
    lump("lump-top", [4, 16, 6], [14, 12, 12], LOAM_LIGHT),
    {
      name: "pebble-1",
      at: [-10, -12, 18],
      shape: { kind: "sphere", size: [5, 4, 3] },
      color: PEBBLE,
      outline: false,
    },
    {
      name: "pebble-2",
      at: [12, 10, 18],
      shape: { kind: "sphere", size: [3.5, 3, 2.5] },
      color: PEBBLE,
      outline: false,
    },
    {
      // The cut end of a root that grew through the earth.
      name: "root-end",
      at: [20, 14, 8],
      turn: [0, 0, -0.9],
      shape: { kind: "capsule", radius: 2.6, length: 16 },
      shapeAt: [0, 8, 0],
      color: ROOT,
    },
  ],
};

/** The size of the clod near the roof, as a factor of its size on the floor. */
const ROOF_SIZE = 2.4;

/** Its fall: big near the camera, smaller and smaller to the floor, and it turns slowly. */
function falling(input: FigureInput): Pose {
  const part = input.fall ?? 1;
  const size = ROOF_SIZE + (1 - ROOF_SIZE) * ease(part);
  return { body: { grow: size, turn: [0.3 * (1 - part), 0, input.time * 0.9] } };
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
      return { parts: { body: { grow: [wide, wide, wide * 0.5] } }, flash: 1 - ease(t / 0.12) };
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
