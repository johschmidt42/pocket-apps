import type { ForestForm } from "../content/scenes.ts";
import { DEADWOOD_ART } from "./forest-deadwood-painter.ts";
import { EDGE_ART } from "./forest-edge-painter.ts";
import { GLADE_ART } from "./forest-glade-painter.ts";
import { LEAFROAD_ART } from "./forest-leafroad-painter.ts";
import { LITTER_ART } from "./forest-litter-painter.ts";
import { OAK_ART } from "./forest-oak-painter.ts";
import { SAPSTUMP_ART } from "./forest-sapstump-painter.ts";
import { THICKET_ART } from "./forest-thicket-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The picture of each form of the forest (`FOREST_FORMS`): each level of chapter 2 shows its own part of the forest,
 * darker and deeper from level to level, with its own floor, its own light and its own things in the middle. The free
 * play shows the forest with no form (`FOREST_ART`).
 */
export const FOREST_ARTS: Record<ForestForm, SceneArt> = {
  edge: EDGE_ART,
  deadwood: DEADWOOD_ART,
  leafroad: LEAFROAD_ART,
  glade: GLADE_ART,
  thicket: THICKET_ART,
  litter: LITTER_ART,
  oak: OAK_ART,
  sapstump: SAPSTUMP_ART,
};
