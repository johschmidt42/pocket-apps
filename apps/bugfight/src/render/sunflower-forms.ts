import type { SunflowerForm } from "../content/scenes.ts";
import type { SceneArt } from "./scene-art.ts";
import { BLOSSOMS_ART } from "./sunflower-blossoms-painter.ts";
import { EDGE_ART } from "./sunflower-edge-painter.ts";
import { GALE_ART } from "./sunflower-gale-painter.ts";
import { ROWS_ART } from "./sunflower-rows-painter.ts";
import { SCARECROW_ART } from "./sunflower-scarecrow-painter.ts";
import { STUBBLE_ART } from "./sunflower-stubble-painter.ts";
import { SUNSET_ART } from "./sunflower-sunset-painter.ts";
import { WILDFLOWERS_ART } from "./sunflower-wildflowers-painter.ts";

/**
 * The art of each form of the sunflower field (see `SUNFLOWER_FORMS` in `content/scenes.ts`): the places of chapter 7 of
 * the campaign. The day passes with the forms: the dew at the edge of the field, the long rows in the forenoon, the great
 * blossoms, the slope of wheat in the storm (its levels play from the side), the strip of wild flowers at noon, the cut
 * field in the hot afternoon, the scarecrow in the first long shades, and the largest flower in the last light. The free
 * play shows the field with no form (`sunflower-painter.ts`).
 */
export const SUNFLOWER_ARTS: Record<SunflowerForm, SceneArt> = {
  edge: EDGE_ART,
  rows: ROWS_ART,
  blossoms: BLOSSOMS_ART,
  gale: GALE_ART,
  wildflowers: WILDFLOWERS_ART,
  stubble: STUBBLE_ART,
  scarecrow: SCARECROW_ART,
  sunset: SUNSET_ART,
};
