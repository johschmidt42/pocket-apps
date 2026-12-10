import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { BULLET_ANT } from "../content/minibosses.ts";
import { BURROW_PICTURE, paintBurrow } from "./burrow-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The burrow of the bullet ant (`BULLET_ANT.entrance`): a dark hole in the floor of the tunnel at the top of the field,
 * with a rim of dug earth. It comes with the ground in the arrival of the boss fight, as the piles of the other mini
 * bosses. She lurks in it in her entrance, then she bursts out; the hole stays. Its picture is painted one time
 * (`burrow-painter.ts`).
 */
export type BurrowView = {
  object: Group;
  /** `show`: true in the fight with the bullet ant. `arrival`: the way of the ground that is still to come. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

/** The width of the picture in field units. Its height follows the picture. */
const WIDTH = 330;

export function createBurrowView(): BurrowView {
  const object = new Group();
  object.name = "burrow";
  object.position.z = LAYER.mark - 5;
  object.visible = false;
  /** The picture is painted when the hole shows the first time: painting it costs time, and most games have none. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    material: MeshBasicMaterial;
  } | null = null;
  const paint = () => {
    const { width, height } = BURROW_PICTURE;
    const texture = canvasTexture(width, height, paintBurrow);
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
      object.position.set(0, BULLET_ANT.entrance.floorY + arrival, LAYER.mark - 5);
    },
    dispose() {
      picture?.texture.dispose();
      picture?.plane.dispose();
      picture?.material.dispose();
    },
  };
}
