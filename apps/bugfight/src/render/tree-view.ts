import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { FIELD } from "../sim/field.ts";
import { PACE_SECONDS } from "./background.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { WIDTH } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";
import {
  paintBough,
  paintCrownLight,
  paintRoots,
  PART_PLACES,
  type TreePainting,
} from "./tree-painter.ts";

/**
 * The old tree over the arena of the big caterpillar (the user's wish: the player must see that the fight is under a
 * tree, and that the caterpillar does not float). See `tree-painter.ts` for its parts.
 * - The roots lie on the lawn, under the plants. They move with the ground.
 * - The bough is near to the camera, in front of the enemies and behind their shots. It covers only a strip at the
 *   top edge. The twig of the caterpillar and the small caterpillars on their threads come from under it. It is faster
 *   than the near plants: it slides in over the top edge while the flight stops in the arena.
 * - The light of a lightning falls through the gaps of the crown: for a moment, a lightning shows the dappled shadow
 *   of the whole crown. The clouds give no sharp shadow. Under the tree, the weather lets only `OPEN_SKY` of the light
 *   of a lightning reach the whole picture (`weather-view.ts`).
 * At the start of the fight, Seven flies to the tree (`arrival`): the tree comes with the ground from out of the
 * field, and nothing fades in (the user's wish, 2026-12-09). A fight with no arrival (a new try after a death) fades
 * the tree in, before the caterpillar comes (`fadeInSeconds`). After the fight, the tree moves away with the flight and
 * fades out (`FADE_OUT_SECONDS`): the roots start behind the top edge, and their cut ends must not show.
 */
export type TreeView = {
  /** The roots: they go into the scene after the background. */
  ground: Group;
  /** The bough: it goes into the scene after the enemies. */
  bough: Group;
  /** The light of a lightning through the crown: it goes into the scene after the weather. */
  light: Group;
  update: (moment: TreeMoment) => void;
  reset: () => void;
  dispose: () => void;
};

/**
 * `show`: a big caterpillar is in the game. `pace`: the pace of the flight now (0 to 1). `groundSpeed`: the speed of
 * the ground of the scene at full pace. `flash`: the light of a lightning (0 to 1). `light`: the light of the figures
 * (`figureLight()` of the weather): the bough gets it too. `arrival`: the way of the ground to the tree that is still
 * to come, in field units (`arrival.ts`), 0 without an arrival. `fadeInSeconds`: without an arrival, the tree fades in
 * in this time, before the leaf of the caterpillar comes. `seconds`: the time since the last update.
 */
export type TreeMoment = {
  show: boolean;
  pace: number;
  groundSpeed: number;
  flash: number;
  light: number;
  arrival: number;
  fadeInSeconds: number;
  seconds: number;
};

/** Under the tree, this part of the light of a lightning reaches the whole picture. The rest falls through the crown. */
export const OPEN_SKY = 0.3;

/** The seed of the pictures of the tree. The tree looks the same in each fight. */
const SEED = 41;

/** The speed of the bough at full pace, in field units per second: between the near plants and the blurred leaves. */
const BOUGH_SPEED = 150;

/** The light through the gaps of the crown at the brightest moment of a lightning. */
const CROWN_LIGHT = 0.32;

/** The cool white of a lightning (as in `weather-view.ts`). */
const FLASH_COLOR = "#dfe8ff";

/** After the fight, the tree fades out in this time. */
const FADE_OUT_SECONDS = 1.5;

/** The scene is a little larger than the field (see `backgroundOf()` in `view.ts`): the parts on the ground are too. */
const GROUND_SCALE = 1.05;

type Part = {
  mesh: Mesh;
  material: MeshBasicMaterial;
  texture: CanvasTexture;
  place: { top: number; height: number };
};

/** A painted part as a plane. A light adds to the picture under it (`additive`): it does not cover it. */
function createPart(
  painting: TreePainting,
  place: { top: number; height: number },
  z: number,
  additive = false,
): Part {
  const texture = new CanvasTexture(painting.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.premultiplyAlpha = !additive;
  // The field shows each part at about its own size: it needs no smaller copies (mipmaps).
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    premultipliedAlpha: !additive,
    depthWrite: false,
  });
  if (additive) {
    material.blending = AdditiveBlending;
    material.color.set(FLASH_COLOR);
    material.opacity = 0;
  }
  const mesh = new Mesh(new PlaneGeometry(WIDTH, place.height), material);
  mesh.position.z = z;
  return { mesh, material, texture, place };
}

/** Puts a part at its place: `ahead` is the way that it still has to go down, in field units. */
function placePart(part: Part, ahead: number): void {
  const top = part.place.top + ahead;
  part.mesh.position.y = top - part.place.height / 2;
  const reach = (FIELD.height / 2) * GROUND_SCALE;
  part.mesh.visible = top > -reach && top - part.place.height < reach;
}

export function createTreeView(): TreeView {
  const ground = new Group();
  ground.name = "tree";
  ground.scale.setScalar(GROUND_SCALE);
  const bough = new Group();
  bough.name = "bough";
  const light = new Group();
  light.name = "crown-light";
  light.scale.setScalar(GROUND_SCALE);
  /** The parts, painted the first time that the tree shows. */
  let parts: { roots: Part; bough: Part; light: Part } | null = null;
  /** The way of the flight that is still to come, in seconds at full pace. Null while the tree does not show. */
  let ahead: number | null = null;
  /** How much the tree shows, from 0 to 1: it fades in and out. */
  let shown = 0;

  const paint = () => {
    const random = cosmeticRandom(SEED);
    const made = {
      roots: createPart(paintRoots(random), PART_PLACES.roots, LAYER.treeRoots),
      bough: createPart(paintBough(random), PART_PLACES.bough, LAYER.bough),
      light: createPart(paintCrownLight(random), PART_PLACES.shadow, LAYER.crownLight, true),
    };
    ground.add(made.roots.mesh);
    bough.add(made.bough.mesh);
    light.add(made.light.mesh);
    return made;
  };

  const show = (visible: boolean) => {
    ground.visible = visible;
    bough.visible = visible;
    light.visible = visible;
  };
  show(false);

  return {
    ground,
    bough,
    light,
    update(moment) {
      if (ahead === null) {
        if (!moment.show) return;
        parts ??= paint();
        // In the arrival, the tree is out of the field: it shows at once and comes with the ground. Else the flight
        // still goes a little until it stops (the pace falls as `paceToward()` lets it fall), and the tree fades in.
        ahead =
          moment.arrival > 0 ? moment.arrival / moment.groundSpeed : PACE_SECONDS * moment.pace;
        shown = moment.arrival > 0 ? 1 : 0;
        show(true);
      } else if (moment.show && moment.arrival > 0) {
        ahead = moment.arrival / moment.groundSpeed;
      } else {
        ahead -= moment.pace * moment.seconds;
      }
      shown = moment.show
        ? Math.min(shown + moment.seconds / moment.fadeInSeconds, 1)
        : Math.max(shown - moment.seconds / FADE_OUT_SECONDS, 0);
      if (parts === null) return;
      if (shown === 0) {
        show(false);
        return;
      }
      parts.roots.material.opacity = shown;
      parts.bough.material.opacity = shown;
      placePart(parts.roots, moment.groundSpeed * ahead);
      placePart(parts.light, moment.groundSpeed * ahead);
      placePart(parts.bough, BOUGH_SPEED * ahead);
      parts.light.material.opacity = CROWN_LIGHT * moment.flash * shown;
      parts.light.mesh.visible &&= moment.flash > 0;
      parts.bough.material.color.setScalar(moment.light);
    },
    reset() {
      ahead = null;
      show(false);
    },
    dispose() {
      if (parts === null) return;
      for (const part of Object.values(parts)) {
        part.mesh.geometry.dispose();
        part.material.dispose();
        part.texture.dispose();
      }
    },
  };
}
