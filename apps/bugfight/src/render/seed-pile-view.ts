import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { SEED_CRACKER } from "../content/enemies.ts";
import { paintSeedPile, PILE_PICTURE } from "./seed-pile-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The pile of grains of the seed cracker (`SEED_CRACKER.entrance`): its store in the storerooms of the nest. It lies on
 * the floor at the top of the field, and it comes with the ground in the arrival of the boss fight (as the tree of the
 * big caterpillar). The boss sits on it in its entrance, then it lifts off; the pile stays. Its picture is painted one
 * time (`seed-pile-painter.ts`).
 */
export type SeedPileView = {
  object: Group;
  /** `show`: true in the fight with the seed cracker. `arrival`: the way of the ground that is still to come. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

/** The width of the picture in field units. Its height follows the picture. */
const WIDTH = 600;

export function createSeedPileView(): SeedPileView {
  const object = new Group();
  object.name = "seed-pile";
  object.position.z = LAYER.mark - 5;
  object.visible = false;
  /** The picture is painted when the pile shows the first time: painting it costs time, and most games have no pile. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    material: MeshBasicMaterial;
  } | null = null;
  const paint = () => {
    const { width, height } = PILE_PICTURE;
    const texture = canvasTexture(width, height, paintSeedPile);
    const plane = new PlaneGeometry(WIDTH, (WIDTH * height) / width);
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    object.add(new Mesh(plane, material));
    return { texture, plane, material };
  };

  return {
    object,
    update(show, arrival) {
      object.visible = show;
      if (!show) return;
      picture ??= paint();
      object.position.set(0, SEED_CRACKER.entrance.pileY - 10 + arrival, LAYER.mark - 5);
    },
    dispose() {
      picture?.texture.dispose();
      picture?.plane.dispose();
      picture?.material.dispose();
    },
  };
}
