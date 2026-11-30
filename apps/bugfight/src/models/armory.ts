import type { PrimaryWeapon } from "../content/weapons.ts";
import type { Figure, FigurePose, Part } from "./model.ts";
import { BRASS, CLOCK_PART, DRUM, FEED, GUNMETAL, LENS } from "./seven.ts";

// The primary weapons alone, for the setup screen: the player sees the weapon that Seven takes into the next game.
// They are the same parts as on Seven (`seven.ts`). +z is up to the camera, +y is forward. The view turns them.

/** The still pose: a weapon has no motion of its own. The view turns it. */
function still(): FigurePose {
  return { parts: {}, flash: 0 };
}

/** The "Brennglas": the glass in its brass ring on its arm. The middle of the glass is the middle of the figure. */
const lens: Figure = {
  name: "armory-lens",
  label: "Brennglas",
  spec: { root: { name: "body", parts: [{ ...LENS, at: [0, -19, 0] }] } },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** The barrel of the "Kernspucker", with its brass muzzle. It is where the barrel of Seven is. */
const barrel: Part = {
  name: "barrel",
  at: [0, 26, -1],
  shape: { kind: "cylinder", radius: 2.6, length: 18 },
  shapeAt: [0, 9, 0],
  color: GUNMETAL,
  parts: [
    {
      name: "muzzle",
      at: [0, 18, 0],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "torus", radius: 3, tube: 1.1 },
      color: BRASS,
      outline: false,
    },
  ],
};

/**
 * The "Kernspucker" as Seven wears it: the revolver drum with its cherry stones, the feed tube, and the barrel. The
 * parts are in their places on Seven: thus the weapon is one piece, as on him.
 */
const seeds: Figure = {
  name: "armory-seeds",
  label: "Kernspucker",
  spec: { root: { name: "body", parts: [DRUM, FEED, barrel] } },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** The "Pusteblume": the dandelion clock on its stalk. The middle of the ball is the middle of the figure. */
const dandelion: Figure = {
  name: "armory-dandelion",
  label: "Pusteblume",
  spec: { root: { name: "body", parts: [{ ...CLOCK_PART, at: [0, -23, 0] }] } },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** The figure of each primary weapon. */
export const ARMORY: Record<PrimaryWeapon, Figure> = { lens, seeds, dandelion };
