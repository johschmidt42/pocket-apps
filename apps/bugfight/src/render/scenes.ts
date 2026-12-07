import type { NestForm, SceneName } from "../content/scenes.ts";
import { ANTNEST_ART, NEST_ARTS } from "./antnest-painter.ts";
import { AUTUMN_ART } from "./autumn-painter.ts";
import { CAVE_ART } from "./cave-painter.ts";
import { CELLAR_ART } from "./cellar-painter.ts";
import { FOREST_ART } from "./forest-painter.ts";
import { GARDEN_ART } from "./garden-painter.ts";
import { GREENHOUSE_ART } from "./greenhouse-painter.ts";
import { NIGHT_ART } from "./night-painter.ts";
import { PICNIC_ART } from "./picnic-painter.ts";
import { POND_ART } from "./pond-painter.ts";
import type { SceneArt } from "./scene-art.ts";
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

/** The picture of a scene in a form (only the ant nest has forms), or of the scene itself with no form. */
export function artOf(scene: SceneName, form: NestForm | null): SceneArt {
  return scene === "antnest" && form !== null ? NEST_ARTS[form] : SCENE_ARTS[scene];
}
