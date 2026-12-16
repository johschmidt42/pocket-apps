import type { PrimaryWeapon } from "../content/weapons.ts";
import type { Figure, FigurePose } from "./model.ts";
import { CLOCK_PART, DRUM, LENS } from "./seven.ts";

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

/** The "Kernspucker": its revolver drum with the cherry stones, as on the back of Seven (the picture of the user). */
const seeds: Figure = {
  name: "armory-seeds",
  label: "Kernspucker",
  spec: { root: { name: "body", parts: [DRUM] } },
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
