import {
  BoxGeometry,
  type BufferAttribute,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { describe, expect, it } from "vitest";
import { createInstanceUploads } from "./instance-uploads.ts";
import { createInstances } from "./mark-instances.ts";

const ROOM = 100;

function effect() {
  const geometry = new BoxGeometry();
  const heat = new InstancedBufferAttribute(new Float32Array(ROOM * 2), 2);
  geometry.setAttribute("heat", heat);
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial(), ROOM);
  const root = new Group();
  root.add(mesh);
  return { mesh, heat, root };
}

/** Acts like three.js: returns the numbers that go to the graphics chip since the last call, or null for none. */
function chip(attribute: BufferAttribute) {
  let version: number | null = null;
  return () => {
    if (version === attribute.version) return null;
    const first = version === null;
    version = attribute.version;
    const [range] = attribute.updateRanges;
    if (first || range === undefined) return attribute.array.length;
    attribute.clearUpdateRanges();
    return range.start + range.count;
  };
}

describe("the uploads of the instances", () => {
  it("sends all instances first, then only the ones that show", () => {
    const { mesh, heat, root } = effect();
    const uploads = createInstanceUploads();
    uploads.collect(root);
    const places = chip(mesh.instanceMatrix);
    const heats = chip(heat);
    uploads.sync();
    expect([places(), heats()]).toEqual([1600, 200]);
    mesh.count = 3;
    mesh.instanceMatrix.needsUpdate = true;
    heat.needsUpdate = true;
    uploads.sync();
    expect([places(), heats()]).toEqual([48, 6]);
    // Without a change, nothing goes there.
    uploads.sync();
    expect([places(), heats()]).toEqual([null, null]);
  });

  it("sends nothing while nothing shows, and all that shows later, also without a new change", () => {
    const { mesh, root } = effect();
    const uploads = createInstanceUploads();
    uploads.collect(root);
    const places = chip(mesh.instanceMatrix);
    uploads.sync();
    places();
    mesh.count = 0;
    mesh.setMatrixAt(4, new Matrix4());
    mesh.instanceMatrix.needsUpdate = true;
    uploads.sync();
    expect(places()).toBeNull();
    mesh.count = 5;
    uploads.sync();
    expect(places()).toBe(80);
    // Fewer, then more than the last time.
    mesh.count = 2;
    uploads.sync();
    expect(places()).toBeNull();
    mesh.count = 9;
    uploads.sync();
    expect(places()).toBe(144);
  });

  it("counts the instances of all meshes that share their places", () => {
    const { mesh, root } = effect();
    const outline = new InstancedMesh(mesh.geometry, new MeshBasicMaterial(), ROOM);
    outline.instanceMatrix = mesh.instanceMatrix;
    mesh.setColorAt(0, new Color());
    root.add(outline);
    const uploads = createInstanceUploads();
    uploads.collect(root);
    const places = chip(mesh.instanceMatrix);
    uploads.sync();
    places();
    mesh.count = 2;
    outline.count = 7;
    mesh.instanceMatrix.needsUpdate = true;
    uploads.sync();
    expect(places()).toBe(112);
  });

  it("knows the marks with a geometry of instances, and leaves a normal mesh alone", () => {
    const marks = createInstances(new PlaneGeometry(), 20, "", "", { value: 0 });
    const box = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    const root = new Group();
    root.add(marks.mesh, box);
    const uploads = createInstanceUploads();
    uploads.collect(root);
    const places = chip(marks.mesh.geometry.getAttribute("place") as BufferAttribute);
    uploads.sync();
    places();
    marks.clear();
    marks.add([1, 2, 3, 4], 0, [0, 0, 0, 0]);
    marks.done();
    uploads.sync();
    expect(places()).toBe(4);
  });

  it("gives the last range when an effect changes more often than it shows", () => {
    const { mesh, root } = effect();
    const uploads = createInstanceUploads();
    uploads.collect(root);
    const places = chip(mesh.instanceMatrix);
    uploads.sync();
    places();
    for (const count of [50, 4]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      uploads.sync();
    }
    expect(places()).toBe(64);
  });
});
