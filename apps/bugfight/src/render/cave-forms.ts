import type { CaveForm } from "../content/scenes.ts";
import { BURROWS_ART } from "./cave-burrows-painter.ts";
import { CRYSTALS_ART } from "./cave-crystals-painter.ts";
import { DRIPSTONES_ART } from "./cave-dripstones-painter.ts";
import { GLOWTHREADS_ART } from "./cave-glowthreads-painter.ts";
import { LAIR_ART } from "./cave-lair-painter.ts";
import { LAKE_ART } from "./cave-lake-painter.ts";
import { LARDER_ART } from "./cave-larder-painter.ts";
import { MOUTH_ART } from "./cave-mouth-painter.ts";
import { ROOST_ART } from "./cave-roost-painter.ts";
import { SILK_ART } from "./cave-silk-painter.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The art of each form of the cave (see `CAVE_FORMS` in `content/scenes.ts`): the places of chapter 8 of the campaign. The
 * way goes from the daylight at the mouth down into the dark: the pale wet dripstones, the hall of crystals, the galleries
 * of gray silk, the threads of the glowworms, the warm sand of the trapdoor spiders, the roost of the bats in the moonlight,
 * the black lake, the larder of the giant spider, and her shaft. The free play shows the cave with no form
 * (`cave-painter.ts`).
 */
export const CAVE_ARTS: Record<CaveForm, SceneArt> = {
  mouth: MOUTH_ART,
  dripstones: DRIPSTONES_ART,
  crystals: CRYSTALS_ART,
  silk: SILK_ART,
  glowthreads: GLOWTHREADS_ART,
  burrows: BURROWS_ART,
  roost: ROOST_ART,
  lake: LAKE_ART,
  larder: LARDER_ART,
  lair: LAIR_ART,
};
