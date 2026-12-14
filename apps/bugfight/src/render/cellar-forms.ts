import type { CellarForm } from "../content/scenes.ts";
import { CELLAR_ART } from "./cellar-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the cellar (see `CELLAR_FORMS` in `content/scenes.ts`): the stations of chapter 5 of the
 * campaign. Today, each form shows the cellar of the free play (`cellar-painter.ts`).
 */
export const CELLAR_ARTS: Record<CellarForm, SceneArt> = {
  stairs: CELLAR_ART,
  pantry: CELLAR_ART,
  wine: CELLAR_ART,
  coal: CELLAR_ART,
  boiler: CELLAR_ART,
  drain: CELLAR_ART,
  vault: CELLAR_ART,
  well: CELLAR_ART,
};
