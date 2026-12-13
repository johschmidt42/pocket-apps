import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { paintSapStump, SAP_STUMP_PICTURE } from "./sap-stump-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The stump of the old oak, the arena of the stag beetle (the form "sapstump" of the forest). Its cut disc fills the
 * field. It lies on the floor and comes with the ground in the arrival of the boss fight; then it stays. Its picture is
 * painted one time (`sap-stump-painter.ts`).
 */
export type SapStumpView = {
  object: Group;
  /** `show`: true in the form "sapstump". `arrival`: the way of the ground that is still to come, in field units. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

export function createSapStumpView(): SapStumpView {
  const object = new Group();
  object.name = "sap-stump";
  object.visible = false;
  object.position.z = LAYER.mark - 5;
  /** The picture is painted when the stump shows the first time: most games have no stump. */
  let picture: {
    texture: CanvasTexture;
    plane: PlaneGeometry;
    material: MeshBasicMaterial;
  } | null = null;
  const paint = () => {
    const { width, height, units } = SAP_STUMP_PICTURE;
    const texture = canvasTexture(width, height, paintSapStump);
    const plane = new PlaneGeometry(units, units);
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
