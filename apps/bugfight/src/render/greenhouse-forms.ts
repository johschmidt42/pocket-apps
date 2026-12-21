import type { GreenhouseForm } from "../content/scenes.ts";
import { CACTI_ART } from "./greenhouse-cacti-painter.ts";
import { CARNIVORES_ART } from "./greenhouse-carnivores-painter.ts";
import { DOME_ART } from "./greenhouse-dome-painter.ts";
import { ORCHIDS_ART } from "./greenhouse-orchids-painter.ts";
import { PALMHOUSE_ART } from "./greenhouse-palmhouse-painter.ts";
import { POTTING_ART } from "./greenhouse-potting-painter.ts";
import { TOMATOES_ART } from "./greenhouse-tomatoes-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the greenhouse (see `GREENHOUSE_FORMS` in `content/scenes.ts`): the places of chapter 6 of the
 * campaign. The way goes from the cool potting bench in the morning to the hot middle of the greenhouse: the tomatoes,
 * the misty orchids, the dry cacti, the green palm house, the bog of the carnivorous plants and the crown of the giant
 * bromeliad under the glass dome. All forms have the same glass roof at the edges. The free play shows the greenhouse with
 * no form (`greenhouse-painter.ts`).
 */
export const GREENHOUSE_ARTS: Record<GreenhouseForm, SceneArt> = {
  potting: POTTING_ART,
  tomatoes: TOMATOES_ART,
  orchids: ORCHIDS_ART,
  cacti: CACTI_ART,
  palmhouse: PALMHOUSE_ART,
  carnivores: CARNIVORES_ART,
  dome: DOME_ART,
};
