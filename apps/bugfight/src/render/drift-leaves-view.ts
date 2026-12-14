import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { DRIFT_LEAF } from "../content/ambush.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { DriftLeaf } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { LEAF_PICTURE, LEAF_SIZE, paintDriftLeaves } from "./drift-leaf-painter.ts";

/**
 * The dead leaves that drift over the pond with the water scorpions (`sim/drift-leaves.ts`): one mesh of copies for each of
 * the five pictures. A shot leaf turns fast, tips over and goes down: it gets smaller and takes the color of the deep water.
 */
export type DriftLeavesView = {
  object: Group;
  update: (leaves: DriftLeaf[], alpha: number) => void;
  dispose: () => void;
};

/** The leaves lie under all figures, but over the shade of a diving beetle. */
const DEPTH = -12;
/** The color of a thing deep in the pond, as a part of the colors of the picture. */
const DEEP = new Color("#2c6a70");
const DRY = new Color("#ffffff");
/** The place of a copy that nobody sees. */
const NOTHING = new Matrix4().makeScale(0, 0, 0);

export type LeafPlace = { turn: number; wide: number; high: number; deep: number };

/** The turn, the size and the depth (0 to 1) of a leaf: it rocks on the water, or it goes down. */
export function leafPlace(leaf: DriftLeaf, alpha: number): LeafPlace {
  if (leaf.sunkTicks === null) {
    // It rocks a little on the small waves: one side is nearer, then the other one.
    const rock = 0.97 + 0.03 * Math.sin(leaf.y * 0.05 + leaf.phase * 20);
    return { turn: leaf.turn, wide: rock, high: 1, deep: 0 };
  }
  const part = Math.min(((leaf.sunkTicks + alpha) * TICK_SECONDS) / DRIFT_LEAF.sinkSeconds, 1);
  const side = leaf.spin < 0 ? -1 : 1;
  const size = 1 - 0.75 * part ** 1.6;
  return {
    turn: leaf.turn + side * 3.4 * (1 - (1 - part) ** 2),
    wide: size * (0.25 + 0.75 * Math.abs(Math.cos(part * Math.PI * 1.5))),
    high: size,
    deep: part,
  };
}

export function createDriftLeavesView(): DriftLeavesView {
  const object = new Group();
  object.name = "drift-leaves";
  object.position.z = DEPTH;
  const geometry = new PlaneGeometry(LEAF_PICTURE * LEAF_SIZE, LEAF_PICTURE * LEAF_SIZE);
  const looks = paintDriftLeaves().map((canvas, look) => {
    const map = textureOf(canvas);
    // The light of the figures falls on them: at night they are as dark as the water scorpions between them.
    const material = new MeshLambertMaterial({
      map,
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
    });
    const mesh = new InstancedMesh(geometry, material, DRIFT_LEAF.most);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.position.z = look * 0.2;
    object.add(mesh);
    return { mesh, map, material };
  });
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const axis = new Vector3(0, 0, 1);
  const at = new Vector3();
  const size = new Vector3();
  const color = new Color();

  return {
    object,
    update(leaves, alpha) {
      looks.forEach(({ mesh }, look) => {
        let count = 0;
        for (const leaf of leaves) {
          if (leaf.look !== look) continue;
          const { x, y } = between(leaf, alpha);
          const place = leafPlace(leaf, alpha);
          turn.setFromAxisAngle(axis, place.turn);
          matrix.compose(at.set(x, y, 0), turn, size.set(place.wide, place.high, 1));
          mesh.setMatrixAt(count, matrix);
          mesh.setColorAt(count, color.copy(DRY).lerp(DEEP, place.deep));
          count += 1;
        }
        // With no leaf, one copy with no size stays: the graphics card gets the picture and its shader before the wave. The
        // first leaf made a frame of up to 133 ms without it.
        if (count === 0) {
          mesh.setMatrixAt(0, NOTHING);
          mesh.setColorAt(0, DRY);
        }
        mesh.count = Math.max(count, 1);
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      });
    },
    dispose() {
      geometry.dispose();
      for (const { mesh, map, material } of looks) {
        mesh.dispose();
        map.dispose();
        material.dispose();
      }
    },
  };
}
