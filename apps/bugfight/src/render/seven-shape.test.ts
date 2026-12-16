import { describe, expect, it } from "vitest";
import {
  CapsuleGeometry,
  Matrix4,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Object3D,
} from "three";
import type { FigureInput } from "../models/model.ts";
import { seven } from "../models/seven.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";

// Parts of Seven must not go through each other: the user saw the wings in the open wing covers, and the strap of
// the goggles through his eyes, and the reviewer saw his arms in the wings. A picture shows this only from some sides.
// This test measures it in all motions.

const INPUT: FigureInput = {
  time: 0,
  motion: "hover",
  motionTime: 0,
  lean: [0, 0],
  look: [0, 0],
  spots: 7,
  weapon: "seeds",
};

/** The shape of a part: the first mesh in its group (the second one is its outline). */
function shapeOf(view: FigureView, name: string): Mesh {
  const group = view.object.getObjectByName(name);
  const mesh = group?.children.find((child: Object3D): child is Mesh => child instanceof Mesh);
  if (mesh === undefined) throw new Error(`No shape ${name}.`);
  return mesh;
}

/** The corners of the shape of a part, in the field. */
function pointsOf(mesh: Mesh): Vector3[] {
  const positions = mesh.geometry.getAttribute("position");
  return Array.from({ length: positions.count }, (_, index) =>
    new Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld),
  );
}

/** True if the point is deep in the shape: more than `margin` (a part of the size) inside its surface. */
function isInside(mesh: Mesh, point: Vector3, margin: number): boolean {
  const local = point.clone().applyMatrix4(new Matrix4().copy(mesh.matrixWorld).invert());
  if (mesh.geometry instanceof TorusGeometry) {
    const { radius, tube } = mesh.geometry.parameters;
    const ring = Math.hypot(local.x, local.y) - radius;
    return Math.hypot(ring, local.z) < tube * (1 - margin);
  }
  if (mesh.geometry instanceof CapsuleGeometry) {
    const { radius, height } = mesh.geometry.parameters;
    const along = Math.max(Math.abs(local.y) - height / 2, 0);
    return Math.hypot(local.x, along, local.z) < radius * (1 - margin);
  }
  // A ball, a half ball on the side of +x, or a shell of a half ball (a wing cover): its shape is a ball of radius 1,
  // scaled. A shell goes from its top (+z) around its side down to the angle `phiStart + phiLength`.
  if (!(mesh.geometry instanceof SphereGeometry))
    throw new Error(`No test for the shape of ${mesh.name}.`);
  const { phiStart, phiLength } = mesh.geometry.parameters;
  if (phiLength >= 2 * Math.PI) return local.length() < 1 - margin;
  const angle = Math.atan2(local.z, -local.x);
  const around = angle < 0 ? angle + 2 * Math.PI : angle;
  return local.length() < 1 - margin && local.x > margin && around < phiStart + phiLength;
}

/**
 * The number of corners of one part that are deep in another part. Corners nearer than `skip` to the joint of the part
 * do not count.
 */
function overlap(view: FigureView, part: string, other: string, margin = 0.03, skip = 0): number {
  const target = shapeOf(view, other);
  const joint = view.object.getObjectByName(part)?.getWorldPosition(new Vector3()) ?? new Vector3();
  return pointsOf(shapeOf(view, part)).filter(
    (point) => point.distanceTo(joint) >= skip && isInside(target, point, margin),
  ).length;
}

/**
 * The motions in which his wing covers stay open. While they close (death, land) or are closed (perch), the wings lie
 * under them, where nobody sees them.
 */
const OPEN = seven.motions.filter((motion) => !["death", "land", "perch"].includes(motion.name));
/** The root of a wing lies under the front of its open wing cover, where nobody sees it. */
const WING_ROOT = 10;

const WINGS = ["wing-right", "wing-left", "wing-ghost-right", "wing-ghost-left"];
const COVERS = ["elytron-right", "elytron-left"];
/** The parts of his arms (his front legs). */
const ARMS = [
  "leg-right-1",
  "shin-right-1",
  "hand-right",
  "leg-left-1",
  "shin-left-1",
  "hand-left",
];

describe("the shape of Seven", () => {
  it.each(OPEN)(
    "keeps his wings out of his open wing covers and his arms in the motion $name",
    (motion) => {
      const length = motion.seconds ?? 1;
      const lost: string[] = [];
      for (const lean of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        for (let step = 0; step <= 16; step++) {
          const motionTime = (length * step) / 16;
          const view = createFigureView(seven);
          view.show({
            ...INPUT,
            motion: motion.name,
            motionTime,
            time: 0.37 * step,
            lean: [...lean],
          });
          view.object.updateMatrixWorld(true);
          for (const wing of WINGS) {
            for (const cover of COVERS) {
              const count = overlap(view, wing, cover, 0.03, WING_ROOT);
              if (count > 0)
                lost.push(
                  `${wing} in ${cover} at ${String(motionTime)}, lean ${lean.join(" ")} (${String(count)})`,
                );
            }
            for (const arm of ARMS) {
              const count =
                overlap(view, arm, wing, 0.02) + overlap(view, wing, arm, 0.02, WING_ROOT);
              if (count > 0)
                lost.push(
                  `${arm} in ${wing} at ${String(motionTime)}, lean ${lean.join(" ")} (${String(count)})`,
                );
            }
          }
          view.dispose();
        }
      }
      expect(lost).toEqual([]);
    },
  );

  it("keeps the strap and the goggles out of his face", () => {
    const view = createFigureView(seven);
    view.show(INPUT);
    view.object.updateMatrixWorld(true);
    const face = ["eye", "pupil", "lid"].flatMap((name) => [`${name}-right`, `${name}-left`]);
    const strap: string[] = [];
    view.object.traverse((child) => {
      if (child.name.startsWith("strap-")) strap.push(child.name);
    });
    expect(strap.length).toBeGreaterThan(0);
    const gear = [...strap, "goggle-right", "goggle-left"];
    const hits = face.flatMap((part) =>
      gear
        .filter((other) => overlap(view, part, other, 0) > 0)
        .map((other) => `${part} in ${other}`),
    );
    expect(hits).toEqual([]);
    view.dispose();
  });
});
