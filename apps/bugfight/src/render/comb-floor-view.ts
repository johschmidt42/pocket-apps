import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { COMB_FLOOR_PICTURE, paintCombFloor } from "./comb-floor-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The floor of the hall of combs, the arena of the wasp queen (the form "comb" of the picnic). Its cells are the board of
 * the fight. It lies on the floor and comes with the ground in the arrival of the boss fight; then it stays. Its picture
 * is painted one time (`comb-floor-painter.ts`).
 */
export type CombFloorView = {
  object: Group;
  /** `show`: true in the form "comb". `arrival`: the way of the ground that is still to come, in field units. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

export function createCombFloorView(): CombFloorView {
  const object = new Group();
  object.name = "comb-floor";
  object.visible = false;
  object.position.z = LAYER.mark - 5;
  /** The picture is painted when the floor shows the first time: most games do not have it. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    material: MeshBasicMaterial;
  } | null = null;
  const paint = () => {
    const { width, height, wide, high } = COMB_FLOOR_PICTURE;
    const texture = canvasTexture(width, height, paintCombFloor);
    const plane = new PlaneGeometry(wide, high);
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
      object.position.y = arrival;
    },
    dispose() {
      picture?.texture.dispose();
      picture?.plane.dispose();
      picture?.material.dispose();
    },
  };
}
