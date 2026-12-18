import { Group, Matrix4, Mesh, Quaternion, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { ant } from "../models/ant.ts";
import type { FigureInput } from "../models/model.ts";
import { createFigureView } from "./figure-view.ts";

const START: FigureInput = {
  time: 0,
  motion: ant.motions[0]!.name,
  motionTime: 0,
  lean: [0, 0],
  look: [0, 0],
  spots: 7,
};

function all(root: Object3D): Object3D[] {
  const found: Object3D[] = [];
  root.traverse((part) => found.push(part));
  return found;
}

describe("the work of a figure in each frame", () => {
  it("makes the matrix of each shape once: a shape never moves in its joint", () => {
    const view = createFigureView(ant);
    const meshes = all(view.object).filter((part) => part instanceof Mesh);
    expect(meshes.length).toBeGreaterThan(20);
    for (const mesh of meshes) {
      expect(mesh.matrixAutoUpdate).toBe(false);
      const made = new Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale);
      expect(mesh.matrix.equals(made)).toBe(true);
    }
    view.dispose();
  });

  it("turns only the joints that change their turn, and their angles stay right", () => {
    const view = createFigureView(ant);
    const joints = all(view.object).filter((part) => part instanceof Group);
    const turns = joints.map((joint) => vi.spyOn(joint.quaternion, "copy"));
    // The same pose again: no joint turns. Each turn makes three.js compute the angles of the joint again.
    view.show(START);
    expect(turns.every((turn) => turn.mock.calls.length === 0)).toBe(true);
    // A moment later in the motion, some joints turn.
    view.show({ ...START, time: 0.4, motionTime: 0.4 });
    const turned = turns.filter((turn) => turn.mock.calls.length > 0).length;
    expect(turned).toBeGreaterThan(0);
    expect(turned).toBeLessThan(joints.length);
    for (const joint of joints) {
      const fromAngles = new Quaternion().setFromEuler(joint.rotation);
      expect(Math.abs(fromAngles.dot(joint.quaternion))).toBeCloseTo(1, 6);
    }
    view.dispose();
  });
});
