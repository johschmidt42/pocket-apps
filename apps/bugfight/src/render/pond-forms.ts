import type { PondForm } from "../content/scenes.ts";
import { POND_ART } from "./pond-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the pond (see `POND_FORMS` in `content/scenes.ts`): the stations of chapter 4 of the campaign.
 * The free play has the pond with no form (`pond-painter.ts`).
 */
export const POND_ARTS: Record<PondForm, SceneArt> = {
  mist: POND_ART,
  reeds: POND_ART,
  lilies: POND_ART,
  storm: POND_ART,
  brook: POND_ART,
  dusk: POND_ART,
  swamp: POND_ART,
  mirror: POND_ART,
};
