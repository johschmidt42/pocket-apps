import type { PicnicForm } from "../content/scenes.ts";
import { BLANKET_ART } from "./picnic-blanket-painter.ts";
import { CAKE_ART } from "./picnic-cake-painter.ts";
import { GRILL_ART } from "./picnic-grill-painter.ts";
import { JARS_ART } from "./picnic-jars-painter.ts";
import { LAWN_ART } from "./picnic-lawn-painter.ts";
import { MELON_ART } from "./picnic-melon-painter.ts";
import type { SceneArt } from "./scene-art.ts";

export const PICNIC_ARTS: Record<PicnicForm, SceneArt> = {
  lawn: LAWN_ART,
  blanket: BLANKET_ART,
  cake: CAKE_ART,
  melon: MELON_ART,
  grill: GRILL_ART,
  jars: JARS_ART,
  paper: LAWN_ART,
};
