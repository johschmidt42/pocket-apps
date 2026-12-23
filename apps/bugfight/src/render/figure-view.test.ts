import type { MeshToonMaterial } from "three";
import { Color, Group, Matrix4, Mesh, Quaternion, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { ant } from "../models/ant.ts";
import { crabspider } from "../models/crabspider.ts";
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

describe("the programs of a figure", () => {
  it("keeps its materials after a fade and after dispose: three.js then keeps their programs for the next figure", () => {
    const view = createFigureView(ant);
    view.fade(0.5);
    const materials = new Set(
      all(view.object).flatMap((part) =>
        part instanceof Mesh ? [part.material as Mesh["material"]].flat() : [],
      ),
    );
    const disposed = vi.fn();
    for (const material of materials) material.addEventListener("dispose", disposed);
    view.fade(1);
    view.fade(0.3);
    view.dispose();
    expect(materials.size).toBeGreaterThan(3);
    expect(disposed).not.toHaveBeenCalled();
  });
});

describe("the dye of a figure", () => {
  /** The color of the material of a part now. */
  const colorOf = (root: Object3D, name: string): Color => {
    const mesh = root.getObjectByName(name)!.children.find((part) => part instanceof Mesh) as Mesh;
    return (mesh.material as MeshToonMaterial).color.clone();
  };
  const step = { lean: [0, 0] as [number, number], look: [0, 0] as [number, number], spots: 0 };

  it("takes the first color at once and the next one softly, and an eye keeps its color", () => {
    const view = createFigureView(crabspider);
    const built = colorOf(view.object, "belly-back");
    const eye = colorOf(view.object, "eye-right");
    view.dye(new Color("#d48f8d"), 1);
    const rose = colorOf(view.object, "belly-back");
    expect(rose.equals(built)).toBe(false);
    view.dye(new Color("#d48f8d"), 1);
    expect(colorOf(view.object, "belly-back").equals(rose)).toBe(true);
    const white = new Color("#ffffff");
    view.update(0.1, step);
    view.dye(white, 1);
    const pale = colorOf(view.object, "belly-back");
    expect(pale.g).toBeGreaterThan(rose.g);
    view.update(2, step);
    view.dye(white, 1);
    expect(colorOf(view.object, "belly-back").g).toBeGreaterThan(pale.g + 0.1);
    expect(colorOf(view.object, "eye-right").equals(eye)).toBe(true);
    view.dispose();
  });
});
