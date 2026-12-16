import type { NestForm } from "../content/scenes.ts";
import { ANTHILL_ART } from "./nest-anthill-painter.ts";
import { BROOKSIDE_ART } from "./nest-brookside-painter.ts";
import { BURROW_ART } from "./nest-burrow-painter.ts";
import { GRANARY_ART } from "./nest-granary-painter.ts";
import { HOLLOW_ART } from "./nest-hollow-painter.ts";
import { MEADOW_ART } from "./nest-meadow-painter.ts";
import { NURSERY_ART } from "./nest-nursery-painter.ts";
import { STORES_ART } from "./nest-stores-painter.ts";
import { TRAILS_ART } from "./nest-trails-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the ant nest (see `NEST_FORMS` in `content/scenes.ts`): the stations of chapter 1 of the
 * campaign, on the places of its painted map. The day passes with the levels, from the morning at the trails to the
 * evening at the hill of the queen. Each form has its own floor, its own things, its own light and its own haze. The
 * tools that all of them use are in `nest-form-kit.ts`. The free play shows the nest under the earth with no form
 * (`antnest-painter.ts`).
 */
export const NEST_ARTS: Record<NestForm, SceneArt> = {
  trails: TRAILS_ART,
  brookside: BROOKSIDE_ART,
  meadow: MEADOW_ART,
  burrow: BURROW_ART,
  stores: STORES_ART,
  hollow: HOLLOW_ART,
  granary: GRANARY_ART,
  nursery: NURSERY_ART,
  anthill: ANTHILL_ART,
};
