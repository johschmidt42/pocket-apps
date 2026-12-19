import {
  AdditiveBlending,
  BatchedMesh,
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshToonMaterial,
  SphereGeometry,
  Texture,
  Vector4,
} from "three";
import { describe, expect, it } from "vitest";
import { createFigureBatch } from "./figure-batch.ts";
import { fadingOutlineMaterial, outlineMaterial } from "./outline.ts";
import { toonMaterial } from "./toon.ts";

const ball = new SphereGeometry(1, 8, 6);

function batchesOf(batch: ReturnType<typeof createFigureBatch>): BatchedMesh[] {
  return batch.object.children.filter((child) => child instanceof BatchedMesh);
}

/** A small figure: a toon body, its outline, a flat eye and a see-through wing. */
function figure() {
  const root = new Group();
  const body = new Mesh(ball, toonMaterial("#aa3322", { shine: 0.3 }));
  body.position.set(10, 20, 5);
  body.scale.set(2, 3, 2);
  const outline = new Mesh(ball, outlineMaterial());
  const eye = new Mesh(ball, new MeshBasicMaterial({ color: "#000000" }));
  const wing = new Mesh(
    ball,
    new MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false }),
  );
  root.add(body, outline, eye, wing);
  root.updateMatrixWorld(true);
  return { root, body, outline, eye, wing };
}

describe("the batches of the figures", () => {
  it("draw the plain parts in a few batches, and the camera no longer draws these parts alone", () => {
    const { root, body, outline, eye, wing } = figure();
    const batch = createFigureBatch([root]);
    batch.sync();
    const batches = batchesOf(batch);
    // One batch for the toon parts, one for the outlines, one for the flat parts, one for the wings.
    expect(batches.map((mesh) => mesh.name).sort()).toEqual([
      "figure-batch flat 0",
      "figure-batch outline",
      "figure-batch toon false 0 0.3",
      "figure-batch wing 0 false",
    ]);
    for (const part of [body, outline, eye, wing]) expect(part.layers.mask).toBe(0);
    // Only the see-through wings need an order from the back to the front.
    const sorted = batches.filter((mesh) => mesh.sortObjects).map((mesh) => mesh.name);
    expect(sorted).toEqual(["figure-batch wing 0 false"]);
    // The matrix of the instance is the place of the part in the scene.
    const toon = batches.find((mesh) => mesh.name.startsWith("figure-batch toon"))!;
    expect(toon.instanceCount).toBe(1);
    expect(toon.getMatrixAt(0, new Matrix4()).equals(body.matrixWorld)).toBe(true);
    batch.dispose();
  });

  it("give each part its color, a toon part the flash of a hit as the alpha, and a wing its opacity", () => {
    const { root, body, eye, wing } = figure();
    const batch = createFigureBatch([root]);
    const material = body.material;
    material.emissive.setScalar(0.6);
    material.color.setRGB(0.2, 0.4, 0.8);
    batch.sync();
    const [toon, flat, wings] = ["toon", "flat", "wing"].map((kind) =>
      batchesOf(batch).find((mesh) => mesh.name.startsWith(`figure-batch ${kind}`))!,
    );
    const color = toon!.getColorAt(0, new Vector4());
    expect(color.toArray().map((value) => Number(value.toFixed(3)))).toEqual([0.2, 0.4, 0.8, 0.6]);
    expect(flat!.getColorAt(0, new Vector4()).w).toBe(1);
    expect(wings!.getColorAt(0, new Vector4()).w).toBeCloseTo(0.42, 6);
    expect(wings!.material).toMatchObject({ transparent: true, depthWrite: false });
    // The color of each frame: the cellar makes it darker, the pond takes it to its teal.
    material.color.setRGB(0.1, 0.1, 0.1);
    eye.material.color.setRGB(0.5, 0.5, 0.5);
    wing.material.opacity = 0.2;
    batch.sync();
    expect(wings!.getColorAt(0, new Vector4()).w).toBeCloseTo(0.2, 6);
    expect(toon!.getColorAt(0, new Vector4()).x).toBeCloseTo(0.1, 6);
    expect(flat!.getColorAt(0, new Vector4()).x).toBeCloseTo(0.5, 6);
    // The toon material of the batch reads the flash.
    expect(toon!.material).toMatchObject({ defines: { BATCH_FLASH: "" } });
    batch.dispose();
  });

  it("give a part its own draw call again when it fades, when it hides and when it leaves", () => {
    const { root, body, outline, eye } = figure();
    const batch = createFigureBatch([root]);
    batch.sync();
    // A figure that fades has see-through materials, and an outline of its own.
    body.material.transparent = true;
    outline.material = fadingOutlineMaterial({ value: 0.5 });
    batch.sync();
    expect(body.layers.mask).toBe(1);
    expect(outline.layers.mask).toBe(1);
    // Back to clear: into the batch again.
    body.material.transparent = false;
    batch.sync();
    expect(body.layers.mask).toBe(0);
    // A hidden part (a leg that a hit tore off), and a part that left the figure.
    body.visible = false;
    root.remove(eye);
    batch.sync();
    expect(body.layers.mask).toBe(1);
    expect(eye.layers.mask).toBe(1);
    const instances = batchesOf(batch).reduce((sum, mesh) => sum + mesh.instanceCount, 0);
    // Only the wing is in a batch still.
    expect(instances).toBe(1);
    batch.dispose();
  });

  it("leave a mirrored part, a part with its own order and a part with a picture to three.js", () => {
    const root = new Group();
    const mirrored = new Mesh(ball, toonMaterial("#ffffff"));
    mirrored.scale.set(-1, 1, 1);
    const ordered = new Mesh(ball, toonMaterial("#ffffff"));
    ordered.renderOrder = 1;
    // A painted picture on a toon part and on a flat part.
    const painted = toonMaterial("#ffffff");
    painted.map = new Texture();
    const picture = new Mesh(ball, painted);
    const sign = new Mesh(ball, new MeshBasicMaterial({ map: new Texture() }));
    // Another depth: a shift (polygon offset), and no write into the depth buffer.
    const shifted = new Mesh(ball, new MeshBasicMaterial({ polygonOffset: true }));
    const flat = new Mesh(ball, new MeshBasicMaterial({ depthWrite: false }));
    // See-through, but it writes into the depth buffer; and a glow that adds its light.
    const glass = new Mesh(ball, new MeshBasicMaterial({ transparent: true }));
    const glow = new Mesh(
      ball,
      new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending }),
    );
    const leaf = new Mesh(ball, toonMaterial("#ffffff", { vertexColors: true }));
    const several = new Mesh(ball, [toonMaterial("#ffffff")]);
    // A toon material that `toonMaterial` did not make, and another kind of material.
    const other = new Mesh(ball, new MeshToonMaterial());
    const lambert = new Mesh(ball, new MeshLambertMaterial());
    const parts: Mesh[] = [mirrored, ordered, picture, sign, shifted, flat, glass, glow];
    parts.push(leaf, several, other, lambert);
    root.add(...parts);
    root.updateMatrixWorld(true);
    const batch = createFigureBatch([root]);
    batch.sync();
    for (const part of parts) expect(part.layers.mask).toBe(1);
    expect(batchesOf(batch)).toHaveLength(0);
    batch.dispose();
  });

  it("put parts with another shine or another surface into other batches, and move a part that changes", () => {
    const root = new Group();
    const shiny = new Mesh(ball, toonMaterial("#ffffff", { shine: 0.8 }));
    const soft = new Mesh(ball, toonMaterial("#ffffff", { soft: true }));
    const inside = new Mesh(ball, toonMaterial("#ffffff"));
    inside.material.side = 1;
    root.add(shiny, soft, inside);
    root.updateMatrixWorld(true);
    const batch = createFigureBatch([root]);
    batch.sync();
    expect(
      batchesOf(batch)
        .map((mesh) => mesh.name)
        .sort(),
    ).toEqual([
      "figure-batch toon false 0 0.8",
      "figure-batch toon false 1 0.3",
      "figure-batch toon true 0 0.3",
    ]);
    // The new look of Seven: the same mesh, another material.
    shiny.material = toonMaterial("#ffffff", { soft: true });
    batch.sync();
    const counts = Object.fromEntries(
      batchesOf(batch).map((mesh) => [mesh.name, mesh.instanceCount]),
    );
    expect(counts).toEqual({
      "figure-batch toon false 0 0.8": 0,
      "figure-batch toon false 1 0.3": 1,
      "figure-batch toon true 0 0.3": 2,
    });
    batch.dispose();
  });

  it("give a small round part a shape with fewer segments, and more when it grows", () => {
    const root = new Group();
    const full = new SphereGeometry(1, 28, 18);
    const body = new Mesh(full, toonMaterial("#aa3322"));
    root.add(body);
    root.updateMatrixWorld(true);
    // 3 pixels for each unit of the scene: the ball is 6 pixels wide.
    const batch = createFigureBatch([root], () => 3);
    batch.sync();
    const toon = batchesOf(batch)[0]!;
    const corners = () => toon.getGeometryRangeAt(toon.getGeometryIdAt(0)).indexCount;
    expect(corners()).toBeLessThan(full.index!.count / 8);
    // The same instance, with the full shape: the ball is now 300 pixels wide.
    body.scale.setScalar(50);
    root.updateMatrixWorld(true);
    batch.sync();
    expect(toon.instanceCount).toBe(1);
    expect(corners()).toBe(full.index!.count);
    batch.dispose();
  });

  it("grow with many parts and with large shapes", () => {
    const root = new Group();
    const material = toonMaterial("#ffffff");
    for (let index = 0; index < 300; index++) root.add(new Mesh(ball, material));
    // More points than the first room of a batch.
    root.add(new Mesh(new SphereGeometry(1, 200, 100), material));
    root.updateMatrixWorld(true);
    const batch = createFigureBatch([root]);
    batch.sync();
    const [toon] = batchesOf(batch);
    expect(toon!.instanceCount).toBe(301);
    expect(root.children.every((part) => part.layers.mask === 0)).toBe(true);
    batch.dispose();
  });

  it("leave a shape to three.js that does not fit the other shapes of its batch", () => {
    const root = new Group();
    const material = toonMaterial("#ffffff");
    const first = new Mesh(ball, material);
    // Other attributes: a color for each point.
    const colored = ball.clone();
    colored.setAttribute(
      "color",
      new BufferAttribute(new Float32Array(colored.attributes.position!.count * 3), 3),
    );
    const other = new Mesh(colored, material);
    // No list of corners.
    const loose = new BufferGeometry();
    loose.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    const unindexed = new Mesh(loose, material);
    root.add(first, other, unindexed);
    root.updateMatrixWorld(true);
    const batch = createFigureBatch([root]);
    batch.sync();
    expect([first, other, unindexed].map((part) => part.layers.mask)).toEqual([0, 1, 1]);
    // The next frame does not try them again: they stay with three.js.
    batch.sync();
    expect([first, other, unindexed].map((part) => part.layers.mask)).toEqual([0, 1, 1]);
    batch.dispose();
  });

  it("do not batch themselves, and give all parts back when they are disposed", () => {
    const { root, body } = figure();
    const batch = createFigureBatch([root]);
    root.add(batch.object);
    batch.sync();
    batch.sync();
    expect(batchesOf(batch)).toHaveLength(4);
    expect(body.layers.mask).toBe(0);
    batch.dispose();
    expect(body.layers.mask).toBe(1);
  });

  it("draw the figures in another way for the self-test, also in a batch that comes later", () => {
    const { root } = figure();
    const batch = createFigureBatch([root], () => 100);
    const find = (kind: string) =>
      batchesOf(batch).find((mesh) => mesh.name.startsWith(`figure-batch ${kind}`))!;
    const together = (kind: string) => {
      const { material } = find(kind);
      return "SHAPES_TOGETHER" in (material.defines ?? {});
    };
    batch.setTest("noOutlines");
    batch.sync();
    expect([find("toon").visible, find("outline").visible]).toEqual([true, false]);
    // The wings have an order: their copies cannot come together.
    expect(["toon", "outline", "flat", "wing"].map(together)).toEqual([true, true, true, false]);
    const toon = find("toon").material;
    batch.setTest("plain");
    expect(find("outline").visible).toBe(true);
    expect(find("toon").material).toBeInstanceOf(MeshBasicMaterial);
    batch.setTest("apart");
    expect(find("toon").material).toBe(toon);
    expect(["toon", "outline", "flat", "wing"].some(together)).toBe(false);
    batch.setTest(null);
    expect(together("toon")).toBe(true);
    batch.dispose();
  });

  it("take the fewest segments for the coarse figures of the self-test", () => {
    const root = new Group();
    root.add(new Mesh(new SphereGeometry(1, 28, 18), toonMaterial("#aa3322")));
    const batch = createFigureBatch([root], () => 100);
    const corners = () => {
      batch.sync();
      const [mesh] = batchesOf(batch);
      return mesh!.getGeometryRangeAt(mesh!.getGeometryIdAt(0)).indexCount;
    };
    const normal = corners();
    batch.setTest("coarse");
    expect(corners()).toBeLessThan(normal / 3);
    batch.dispose();
  });

  it("leave each part alone in a browser that cannot make many draws with one call", () => {
    const { root } = figure();
    const batch = createFigureBatch([root], () => 100, false);
    batch.sync();
    for (const { material } of batchesOf(batch))
      expect(material.defines ?? {}).not.toHaveProperty("SHAPES_TOGETHER");
    batch.dispose();
  });
});
