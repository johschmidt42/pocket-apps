import type { PicnicForm } from "../content/scenes.ts";
import { COMB_ART } from "./picnic-comb-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/** The picture of each form of the picnic (`PICNIC_FORMS`): each level of chapter 3 shows its own place. */
export const PICNIC_ARTS: Record<PicnicForm, SceneArt> = {
  comb: COMB_ART,
};
