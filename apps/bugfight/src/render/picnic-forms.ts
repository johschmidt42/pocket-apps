import type { PicnicForm } from "../content/scenes.ts";
import { BLANKET_ART } from "./picnic-blanket-painter.ts";
import { CAKE_ART } from "./picnic-cake-painter.ts";
import { COMB_ART } from "./picnic-comb-painter.ts";
import { GRILL_ART } from "./picnic-grill-painter.ts";
import { JARS_ART } from "./picnic-jars-painter.ts";
import { LAWN_ART } from "./picnic-lawn-painter.ts";
import { MELON_ART } from "./picnic-melon-painter.ts";
import { PAPER_ART } from "./picnic-paper-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the picnic (see `PICNIC_FORMS` in `content/scenes.ts`): the stations of chapter 3 of the
 * campaign. Each form has its own floor, its own things, its own light and its own haze: the day passes from noon to the
 * night with the levels. The free play has the picnic with no form (`picnic-painter.ts`).
 */
export const PICNIC_ARTS: Record<PicnicForm, SceneArt> = {
  lawn: LAWN_ART,
  blanket: BLANKET_ART,
  cake: CAKE_ART,
  melon: MELON_ART,
  grill: GRILL_ART,
  jars: JARS_ART,
  paper: PAPER_ART,
  comb: COMB_ART,
};
