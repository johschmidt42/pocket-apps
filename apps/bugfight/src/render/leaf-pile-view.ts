import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { GIANT_CUTTER } from "../content/minibosses.ts";
import { LEAF_PILE_PICTURE, paintLeafPile } from "./leaf-pile-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The pile of cut leaves of the giant leafcutter (`GIANT_CUTTER.entrance`), as the pile of grains of the seed cracker
 * (`seed-pile-view.ts`): it lies on the floor at the top of the field, and it comes with the ground in the arrival of the
 * boss fight. She sits on it in her entrance, then she lifts off; the pile stays. Its picture is painted one time
 * (`leaf-pile-painter.ts`).
 */
export type LeafPileView = {
  object: Group;
  /** `show`: true in the fight with the giant leafcutter. `arrival`: the way of the ground that is still to come. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

/** The width of the picture in field units. Its height follows the picture. */
const WIDTH = 620;

export function createLeafPileView(): LeafPileView {
  const object = new Group();
  object.name = "leaf-pile";
  object.position.z = LAYER.mark - 5;
  object.visible = false;
  /** The picture is painted when the pile shows the first time: painting it costs time, and most games have no pile. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    material: MeshBasicMaterial;
  } | null = null;
  const paint = () => {
    const { width, height } = LEAF_PILE_PICTURE;
    const texture = canvasTexture(width, height, paintLeafPile);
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
      object.position.set(0, GIANT_CUTTER.entrance.floorY - 10 + arrival, LAYER.mark - 5);
    },
    dispose() {
      picture?.texture.dispose();
      picture?.plane.dispose();
      picture?.material.dispose();
    },
  };
}
