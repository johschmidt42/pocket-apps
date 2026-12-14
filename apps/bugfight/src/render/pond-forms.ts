import type { PondForm } from "../content/scenes.ts";
import { BROOK_ART } from "./pond-brook-painter.ts";
import { DUSK_ART } from "./pond-dusk-painter.ts";
import { LILIES_ART } from "./pond-lilies-painter.ts";
import { MIRROR_ART } from "./pond-mirror-painter.ts";
import { MIST_ART } from "./pond-mist-painter.ts";
import { REEDS_ART } from "./pond-reeds-painter.ts";
import { STORM_ART } from "./pond-storm-painter.ts";
import { SWAMP_ART } from "./pond-swamp-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the pond (see `POND_FORMS` in `content/scenes.ts`): the stations of chapter 4 of the campaign.
 * Each form has its own water, its own things, its own light and its own haze: the day passes with the levels, from the
 * mist of the morning to the moon in the black water. The free play has the pond with no form (`pond-painter.ts`).
 */
export const POND_ARTS: Record<PondForm, SceneArt> = {
  mist: MIST_ART,
  reeds: REEDS_ART,
  lilies: LILIES_ART,
  storm: STORM_ART,
  brook: BROOK_ART,
  dusk: DUSK_ART,
  swamp: SWAMP_ART,
  mirror: MIRROR_ART,
};
