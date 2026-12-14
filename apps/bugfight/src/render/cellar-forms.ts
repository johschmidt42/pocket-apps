import type { CellarForm } from "../content/scenes.ts";
import { BOILER_ART } from "./cellar-boiler-painter.ts";
import { COAL_ART } from "./cellar-coal-painter.ts";
import { DRAIN_ART } from "./cellar-drain-painter.ts";
import { PANTRY_ART } from "./cellar-pantry-painter.ts";
import { VAULT_ART } from "./cellar-vault-painter.ts";
import { WELL_ART } from "./cellar-well-painter.ts";
import { WINE_ART } from "./cellar-wine-painter.ts";
import { STAIRS_ART } from "./cellar-stairs-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the cellar (see `CELLAR_FORMS` in `content/scenes.ts`): the stations of chapter 5 of the
 * campaign. The way goes down, and each place has its own floor, light and haze: worn steps in the last daylight, a warm
 * checkerboard of tiles, cobbles between barrels, black coal, iron over the fire, a green drain, carved flagstones and the
 * round cover of the old well. The free play shows the cellar with no form (`cellar-painter.ts`).
 */
export const CELLAR_ARTS: Record<CellarForm, SceneArt> = {
  stairs: STAIRS_ART,
  pantry: PANTRY_ART,
  wine: WINE_ART,
  coal: COAL_ART,
  boiler: BOILER_ART,
  drain: DRAIN_ART,
  vault: VAULT_ART,
  well: WELL_ART,
};
