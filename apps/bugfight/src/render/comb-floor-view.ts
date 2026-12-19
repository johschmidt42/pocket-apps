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

/** A pixel with this alpha hides all that is behind it. */
const SOLID = 0.998;

export function createCombFloorView(): CombFloorView {
  const object = new Group();
  object.name = "comb-floor";
  object.visible = false;
  object.position.z = LAYER.mark - 5;
  /** The picture is painted when the floor shows the first time: most games do not have it. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    materials: MeshBasicMaterial[];
  } | null = null;
  const paint = () => {
    const { width, height, wide, high } = COMB_FLOOR_PICTURE;
    const texture = canvasTexture(width, height, paintCombFloor);
    const plane = new PlaneGeometry(wide, high);
    // The solid part draws first and keeps its depth: the graphics chip then skips each pixel of the ground behind it. The
    // floor covers nearly the whole field, and the ground has three or more full layers.
    const solid = new MeshBasicMaterial({ map: texture, alphaTest: SOLID });
    // The soft edges lie behind it: only they draw here.
    const soft = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const edges = new Mesh(plane, soft);
    edges.position.z = -0.1;
    object.add(new Mesh(plane, solid), edges);
    return { texture, plane, materials: [solid, soft] };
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
      for (const material of picture?.materials ?? []) material.dispose();
    },
  };
}
