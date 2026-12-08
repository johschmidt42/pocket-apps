import {
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { context2d } from "./paint-canvas.ts";
import type { Point, Tone } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";
import { courtierPose, courtiers, fleeOpacity, FLEE_SECONDS, type CourtMoment } from "./court.ts";
import { paintWorker } from "./workers-view.ts";

/**
 * The court of the queen of the ants in the picture (see `court.ts`): two meshes, one for each step of the legs, each
 * with all workers in one draw call. The court shows only in the ant nest. Its workers walk in with her entrance, and
 * after her death they run away.
 */
export type CourtView = {
  object: Group;
  update: (moment: CourtScene) => void;
  reset: () => void;
  dispose: () => void;
};

/**
 * `show`: the queen is in the game, in the ant nest. `queen`: her place, or `null` when she is not in the game.
 * `drum`: how far the court drums to her now. `frenzy`: from 0 to 1, from her phase. `seconds`: the time since the
 * last update.
 */
export type CourtScene = {
  show: boolean;
  queen: Point | null;
  drum: number;
  frenzy: number;
  seconds: number;
};

/**
 * The side of the square of one worker of the court, in field units (the worker fills about a third of it). It is on
 * the floor, far below Seven: bigger than the workers on the trails, and much smaller than the flying ants.
 */
export const COURTIER_SIZE = 62;

/** The court fades in in this time: its workers walk in from out of the picture, but a wide screen shows more. */
const FADE_IN_SECONDS = 0.5;

/** The number of pixels of one picture of a worker, as the picture of a worker on a trail. */
const CELL = 64;

/** The workers of the court are a dark warm brown, a little lighter than the workers on the trails. */
const COURT_TONE: Tone = { hue: 18, saturation: 34, lightness: 17 };
const COURT_SHINE: Tone = { hue: 24, saturation: 28, lightness: 38 };

/** The picture of a worker of the court with its legs in one step. */
function courtierPicture(step: number): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = CELL;
  canvas.height = CELL;
  const context = context2d(canvas);
  paintWorker(context, 0, step, null, COURT_TONE, COURT_SHINE);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
}

export function createCourtView(): CourtView {
  const object = new Group();
  object.name = "court";
  object.position.z = LAYER.court;
  object.visible = false;
  const court = courtiers();
  const geometry = new PlaneGeometry(1, 1);
  const materials = [0, 1].map(
    () => new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }),
  );
  const meshes = materials.map((material) => {
    const mesh = new InstancedMesh(geometry, material, court.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    object.add(mesh);
    return mesh;
  });
  /** The pictures are painted the first time that the court shows: most games never show it. */
  let painted = false;
  let presence = 0;
  /** The time since the court came. */
  let time = 0;
  /** The time since her death, or `null` while she lives or before she came. */
  let fled: number | null = null;
  /** Her last frenzy: it stays while the court flees. */
  let frenzy = 0;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const scale = new Vector3();

  const paint = () => {
    if (painted) return;
    painted = true;
    materials.forEach((material, step) => {
      material.map = courtierPicture(step);
      material.needsUpdate = true;
    });
  };

  const hide = () => {
    object.visible = false;
    presence = 0;
    fled = null;
    time = 0;
  };

  return {
    object,
    update(scene) {
      if (scene.show && scene.queen !== null) {
        time += scene.seconds;
        presence = Math.min(presence + scene.seconds / FADE_IN_SECONDS, 1);
        fled = null;
        frenzy = scene.frenzy;
      } else if (presence > 0) {
        // She is dead (or the scene changed): the court runs away.
        time += scene.seconds;
        fled = (fled ?? 0) + scene.seconds;
        if (fled >= FLEE_SECONDS || !scene.show) {
          hide();
          return;
        }
      } else {
        object.visible = false;
        return;
      }
      paint();
      object.visible = true;
      const moment: CourtMoment = {
        time,
        queen: scene.queen,
        drum: fled === null ? scene.drum : 0,
        frenzy,
        fled,
      };
      const counts = [0, 0];
      for (const courtier of court) {
        const pose = courtierPose(courtier, moment);
        place.set(pose.x, pose.y, 0);
        turn.setFromAxisAngle(zAxis, pose.turn);
        scale.set(COURTIER_SIZE * pose.size, COURTIER_SIZE * pose.size, 1);
        matrix.compose(place, turn, scale);
        const count = counts[pose.step] ?? 0;
        meshes[pose.step]?.setMatrixAt(count, matrix);
        counts[pose.step] = count + 1;
      }
      meshes.forEach((mesh, step) => {
        mesh.count = counts[step] ?? 0;
        mesh.instanceMatrix.needsUpdate = true;
      });
      for (const material of materials) material.opacity = presence * fleeOpacity(fled);
    },
    reset: hide,
    dispose() {
      geometry.dispose();
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      for (const mesh of meshes) mesh.dispose();
    },
  };
}
