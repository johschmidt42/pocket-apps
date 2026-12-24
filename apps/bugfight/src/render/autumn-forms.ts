import type { AutumnForm } from "../content/scenes.ts";
import { CHESTNUTS_ART } from "./autumn-chestnuts-painter.ts";
import { FEAST_ART } from "./autumn-feast-painter.ts";
import { FOG_ART } from "./autumn-fog-painter.ts";
import { FROST_ART } from "./autumn-frost-painter.ts";
import { IVY_ART } from "./autumn-ivy-painter.ts";
import { LEAFPILE_ART } from "./autumn-leafpile-painter.ts";
import { MEADOW_ART } from "./autumn-meadow-painter.ts";
import { AUTUMN_OAK_ART } from "./autumn-oak-painter.ts";
import { ORCHARD_ART } from "./autumn-orchard-painter.ts";
import { PUMPKINS_ART } from "./autumn-pumpkins-painter.ts";
import { WOODPILE_ART } from "./autumn-woodpile-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the autumn garden (see `AUTUMN_FORMS` in `content/scenes.ts`): the places of chapter 9 of the
 * campaign. The autumn passes with the forms: the golden windfall under the apple trees, the green shade of the oak, the
 * gravel way under the horse chestnut, the wall of ivy in the light of honey, the great pile of logs (an arena), the
 * pumpkins on the wet earth, the mown meadow in the storm, the bare bed in the fog (an arena), the first night of frost,
 * the compost heap at dusk, and the heap of leaves in the last red light (an arena). The free play shows the garden with
 * no form (`autumn-painter.ts`).
 */
export const AUTUMN_ARTS: Record<AutumnForm, SceneArt> = {
  orchard: ORCHARD_ART,
  oak: AUTUMN_OAK_ART,
  chestnuts: CHESTNUTS_ART,
  ivy: IVY_ART,
  woodpile: WOODPILE_ART,
  pumpkins: PUMPKINS_ART,
  meadow: MEADOW_ART,
  fog: FOG_ART,
  frost: FROST_ART,
  feast: FEAST_ART,
  leafpile: LEAFPILE_ART,
};
