import {
  CAVE_FORMS,
  AUTUMN_FORMS,
  CELLAR_FORMS,
  FOREST_FORMS,
  GREENHOUSE_FORMS,
  NEST_FORMS,
  PICNIC_FORMS,
  POND_FORMS,
  SUNFLOWER_FORMS,
  type SceneForm,
  type SceneName,
} from "../content/scenes.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import { ANTNEST_ART } from "./antnest-painter.ts";
import { AUTUMN_ARTS } from "./autumn-forms.ts";
import { AUTUMN_ART } from "./autumn-painter.ts";
import { CAVE_ARTS } from "./cave-forms.ts";
import { CAVE_ART } from "./cave-painter.ts";
import { CELLAR_ARTS } from "./cellar-forms.ts";
import { CELLAR_ART } from "./cellar-painter.ts";
import { NEST_ARTS } from "./nest-forms.ts";
import { FOREST_ARTS } from "./forest-forms.ts";
import { FOREST_ART } from "./forest-painter.ts";
import { GARDEN_ART } from "./garden-painter.ts";
import { GREENHOUSE_ARTS } from "./greenhouse-forms.ts";
import { GREENHOUSE_ART } from "./greenhouse-painter.ts";
import { NIGHT_ART } from "./night-painter.ts";
import { PICNIC_ARTS } from "./picnic-forms.ts";
import { PICNIC_ART } from "./picnic-painter.ts";
import { POND_ARTS } from "./pond-forms.ts";
import { POND_ART } from "./pond-painter.ts";
import type { SceneArt } from "./scene-art.ts";
import { SUNFLOWER_ARTS } from "./sunflower-forms.ts";
import { SUNFLOWER_ART } from "./sunflower-painter.ts";

/**
 * The picture of each scene. A new scene in `content/scenes.ts` needs one entry here: the compiler asks for it.
 * The painter of the scene gives the entry, for example `GARDEN_ART` of `garden-painter.ts`.
 */
export const SCENE_ARTS: Record<SceneName, SceneArt> = {
  garden: GARDEN_ART,
  pond: POND_ART,
  sunflowers: SUNFLOWER_ART,
  autumn: AUTUMN_ART,
  greenhouse: GREENHOUSE_ART,
  cellar: CELLAR_ART,
  antnest: ANTNEST_ART,
  picnic: PICNIC_ART,
  forest: FOREST_ART,
  cave: CAVE_ART,
  night: NIGHT_ART,
};

/**
 * The picture of a scene in a form (the ant nest, the forest, the picnic, the pond, the cellar, the greenhouse,
 * the sunflower field, the cave and the autumn garden have forms), or of the scene itself with no form.
 */
export function artOf(scene: SceneName, form: SceneForm | null): SceneArt {
  if (form === null) return SCENE_ARTS[scene];
  if (scene === "antnest" && isOneOf(NEST_FORMS, form)) return NEST_ARTS[form];
  if (scene === "forest" && isOneOf(FOREST_FORMS, form)) return FOREST_ARTS[form];
  if (scene === "picnic" && isOneOf(PICNIC_FORMS, form)) return PICNIC_ARTS[form];
  if (scene === "pond" && isOneOf(POND_FORMS, form)) return POND_ARTS[form];
  if (scene === "cellar" && isOneOf(CELLAR_FORMS, form)) return CELLAR_ARTS[form];
  if (scene === "greenhouse" && isOneOf(GREENHOUSE_FORMS, form)) return GREENHOUSE_ARTS[form];
  if (scene === "sunflowers" && isOneOf(SUNFLOWER_FORMS, form)) return SUNFLOWER_ARTS[form];
  if (scene === "cave" && isOneOf(CAVE_FORMS, form)) return CAVE_ARTS[form];
  if (scene === "autumn" && isOneOf(AUTUMN_FORMS, form)) return AUTUMN_ARTS[form];
  return SCENE_ARTS[scene];
}
