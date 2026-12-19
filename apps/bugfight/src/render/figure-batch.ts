import {
  BatchedMesh,
  type BufferGeometry,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NormalBlending,
  type Object3D,
  Vector4,
} from "three";
import { outlineMaterial } from "./outline.ts";
import { detailOf } from "./part-detail.ts";
import { drawTogether, ShapeBatch } from "./shape-batch.ts";
import { isSoftToon, toonMaterial, toonShine } from "./toon.ts";

/**
 * Draws the parts of the figures under `roots` in a few draw calls: one for each kind of material.
 *
 * Each part of a figure is a mesh of its own (`figure-view.ts`), and its outline is a second mesh. A level with many
 * enemies had about 1,560 draw calls for the figures alone (measured 2026-12-17), and each draw call costs time on the
 * CPU, most of all on the iPad. A batch (`BatchedMesh` of three.js) draws many shapes with one material in one call:
 * each shape has its own matrix and its own color. All copies of a shape are one draw (`shape-batch.ts`).
 *
 * The figures stay as they are: their meshes stay in the scene and keep their places, their materials and their
 * names. `sync` copies them into the batches before each picture, and the camera does not draw them itself (their
 * layer mask is 0). A part that a batch cannot draw keeps its own draw call, frame by frame:
 * - a see-through toon part (a figure that fades), a part with a picture and a leaf with the colors of its veins;
 * - a mesh with its own `renderOrder`, and a material with other depth settings;
 * - a part that a mirror turned inside out (a negative scale): a batch has one side for all its shapes.
 */
export type FigureBatch = {
  /** The batches. Put this object at the root of the scene: the matrices of the parts are those of the scene. */
  object: Group;
  /** Copies the parts into the batches. Call it after three.js updated the matrices, before it draws. */
  sync: () => void;
  /** Draws the figures in another way, for the self-test (`game/self-test.ts`). Null: the normal way. */
  setTest: (test: FigureTest | null) => void;
  dispose: () => void;
};

/**
 * What the self-test asks about the figures: is it the number of the draws (`apart`: one draw for each part), the
 * triangles (`coarse`: the fewest segments), the color of each pixel (`plain`: no light), or the outlines?
 */
export type FigureTest = "apart" | "coarse" | "plain" | "noOutlines";

/** The coarse parts: as if the figures were so small on the screen. */
const COARSE = 0.01;

/** The layer mask of a mesh that the camera draws: layer 0, as three.js gives each object. */
const DRAWN = 1;

/** The first size of a batch: its number of shapes, and the number of points of all its geometries. */
const FIRST = { instances: 256, vertices: 16_384 };

type Batch = {
  mesh: ShapeBatch;
  /** Its material, and the one without light for the self-test. */
  material: Material;
  plain: Material | null;
  /** The id of each geometry in the batch. */
  geometries: Map<BufferGeometry, number>;
  /** The names of the attributes: all geometries of a batch must have the same ones. */
  attributes: string | null;
  /** The geometries that the batch cannot hold: they are not tried again in each frame. */
  rejected: Set<BufferGeometry>;
  /** The points and the corners that the geometries use, and the room for them. */
  vertices: { used: number; room: number };
  indices: { used: number; room: number };
};

/** The place of a part in its batch: its instance, its geometry (the shape with its detail), and its last frame. */
type Slot = { batch: Batch; instance: number; geometry: number; frame: number };

/** The kind of batch for a material, or null if no batch can draw it. */
function batchKey(material: Material): string | null {
  if (material === outlineMaterial()) return "outline";
  // A batch has the depth test and the blending of three.js, and no picture.
  const plain =
    material.depthTest &&
    !material.polygonOffset &&
    !material.vertexColors &&
    material.blending === NormalBlending;
  if (!plain) return null;
  if (material instanceof MeshBasicMaterial) {
    if (material.map !== null) return null;
    // A wing: see-through, and it does not hide what is behind it from the depth buffer.
    if (material.transparent)
      return material.depthWrite
        ? null
        : `wing ${String(material.side)} ${String(material.forceSinglePass)}`;
    return material.depthWrite ? `flat ${String(material.side)}` : null;
  }
  if (!(material instanceof MeshToonMaterial) || material.transparent || !material.depthWrite)
    return null;
  const shine = toonShine(material);
  if (shine === undefined || material.map !== null) return null;
  return `toon ${String(isSoftToon(material))} ${String(material.side)} ${String(shine)}`;
}

/** The kind of batch of each material, for the version of the material and its see-through as they were then. */
const keys = new WeakMap<Material, { version: number; transparent: boolean; key: string | null }>();

/**
 * `batchKey` once for each material, not for each part in each frame: a wave of ants has about 2,500 parts. A change
 * of the material that needs a new program (`needsUpdate`, `Material.version`) or of its see-through makes a new key.
 */
function keyOf(material: Material): string | null {
  const known = keys.get(material);
  if (known?.version === material.version && known.transparent === material.transparent)
    return known.key;
  const key = batchKey(material);
  keys.set(material, { version: material.version, transparent: material.transparent, key });
  return key;
}

/** A mesh of a figure. A guard: `instanceof` alone gives the generic types of three.js as `any`. */
function isMesh(part: Object3D): part is Mesh {
  return part instanceof Mesh && !(part instanceof BatchedMesh);
}

/** One material (not a list). */
function isMaterial(value: Material | Material[]): value is Material {
  return value instanceof Material;
}

function attributesOf(geometry: BufferGeometry): string {
  return Object.keys(geometry.attributes).sort().join(" ");
}

/**
 * `pixels` gives the device pixels of one unit of the scene on the screen. A small round part then gets a shape with
 * fewer segments (`detailOf`). Without it, each part keeps its shape. `together` is false for a browser without
 * `WEBGL_multi_draw`: three.js then draws each part alone.
 */
export function createFigureBatch(
  roots: readonly Object3D[],
  pixels: () => number = () => Number.POSITIVE_INFINITY,
  together = true,
): FigureBatch {
  const object = new Group();
  object.name = "figure-batch";
  const batches = new Map<string, Batch>();
  const slots = new Map<Mesh, Slot>();
  const color = new Vector4();
  let frame = 0;
  /** The pixels of one unit of the scene in this frame. */
  let unit = 1;
  let test: FigureTest | null = null;

  /** Gives a batch the material and the draws that the self-test wants now, or the normal ones. */
  const applyTest = ({ mesh, material, plain }: Batch) => {
    // The wings have an order from the back to the front: their copies cannot come together.
    const joined = together && test !== "apart" && !mesh.sortObjects;
    mesh.material = test === "plain" && plain !== null ? plain : material;
    for (const one of [material, plain]) if (one !== null) drawTogether(one, joined);
    mesh.visible = test !== "noOutlines" || material !== outlineMaterial();
  };

  const create = (key: string, source: Material): Batch => {
    let material: Material = outlineMaterial();
    let plain: Material | null = null;
    const wings = source instanceof MeshBasicMaterial && source.transparent;
    if (source instanceof MeshBasicMaterial) {
      // The color of each part is the color of its instance. A wing: its alpha is the opacity of the part.
      material = new MeshBasicMaterial({
        side: source.side,
        transparent: wings,
        depthWrite: !wings,
        forceSinglePass: source.forceSinglePass,
      });
    } else if (source instanceof MeshToonMaterial) {
      // White: the color of each part is the color of its instance.
      const toon = toonMaterial("#ffffff", {
        soft: isSoftToon(source),
        shine: toonShine(source) ?? 0,
        batched: true,
      });
      toon.side = source.side;
      plain = new MeshBasicMaterial({ side: source.side });
      material = toon;
    }
    const mesh = new ShapeBatch(FIRST.instances, FIRST.vertices, FIRST.vertices * 2, material);
    mesh.name = `figure-batch ${key}`;
    // The parts move in each frame: the bounds of the whole batch would be old. Each shape is culled alone.
    mesh.frustumCulled = false;
    // The opaque parts need no order: the depth buffer sorts them. The wings are drawn from the back to the front.
    mesh.sortObjects = wings;
    object.add(mesh);
    const batch: Batch = {
      mesh,
      material,
      plain,
      geometries: new Map(),
      attributes: null,
      rejected: new Set(),
      vertices: { used: 0, room: FIRST.vertices },
      indices: { used: 0, room: FIRST.vertices * 2 },
    };
    applyTest(batch);
    batches.set(key, batch);
    return batch;
  };

  /** The id of `geometry` in `batch`: it adds the geometry the first time. Null if the batch cannot hold it. */
  const geometryIn = (batch: Batch, geometry: BufferGeometry): number | null => {
    const known = batch.geometries.get(geometry);
    if (known !== undefined) return known;
    if (batch.rejected.has(geometry)) return null;
    const attributes = attributesOf(geometry);
    if (geometry.index === null || (batch.attributes !== null && batch.attributes !== attributes)) {
      batch.rejected.add(geometry);
      return null;
    }
    batch.attributes = attributes;
    const vertices = geometry.attributes.position?.count ?? 0;
    const indices = geometry.index.count;
    const { vertices: v, indices: i } = batch;
    if (v.used + vertices > v.room || i.used + indices > i.room) {
      v.room = Math.max(v.room * 2, v.used + vertices);
      i.room = Math.max(i.room * 2, i.used + indices);
      batch.mesh.setGeometrySize(v.room, i.room);
    }
    v.used += vertices;
    i.used += indices;
    const id = batch.mesh.addGeometry(geometry);
    batch.geometries.set(geometry, id);
    return id;
  };

  const drop = (part: Mesh, slot: Slot) => {
    slot.batch.mesh.deleteInstance(slot.instance);
    part.layers.mask = DRAWN;
    slots.delete(part);
  };

  const add = (part: Mesh, batch: Batch, geometry: number): Slot => {
    const { mesh } = batch;
    if (mesh.instanceCount >= mesh.maxInstanceCount)
      mesh.setInstanceCount(mesh.maxInstanceCount * 2);
    const slot = { batch, instance: mesh.addInstance(geometry), geometry, frame };
    slots.set(part, slot);
    part.layers.mask = 0;
    return slot;
  };

  const visit = (part: Object3D) => {
    if (!isMesh(part)) return;
    const { material } = part;
    let slot = slots.get(part);
    // A mesh with its own order keeps its own draw call: a batch has one order for all its shapes.
    const key = isMaterial(material) && part.renderOrder === 0 ? keyOf(material) : null;
    if (key === null || !isMaterial(material) || part.matrixWorld.determinant() < 0) {
      if (slot !== undefined) drop(part, slot);
      return;
    }
    const batch = batches.get(key) ?? create(key, material);
    // The largest scale of the part in the scene: a ball that is stretched gets the segments of its long side.
    const e = part.matrixWorld.elements;
    const scale = Math.sqrt(
      Math.max(
        e[0] * e[0] + e[1] * e[1] + e[2] * e[2],
        e[4] * e[4] + e[5] * e[5] + e[6] * e[6],
        e[8] * e[8] + e[9] * e[9] + e[10] * e[10],
      ),
    );
    const geometry = geometryIn(batch, detailOf(part.geometry, scale * unit));
    if (slot !== undefined && (slot.batch !== batch || geometry === null)) {
      drop(part, slot);
      slot = undefined;
    }
    if (geometry === null) return;
    slot ??= add(part, batch, geometry);
    if (slot.geometry !== geometry) {
      slot.batch.mesh.setGeometryIdAt(slot.instance, geometry);
      slot.geometry = geometry;
    }
    slot.frame = frame;
    slot.batch.mesh.setMatrixAt(slot.instance, part.matrixWorld);
    if (material instanceof MeshToonMaterial) {
      const { r, g, b } = material.color;
      slot.batch.mesh.setColorAt(slot.instance, color.set(r, g, b, material.emissive.r));
    } else if (material instanceof MeshBasicMaterial) {
      const { r, g, b } = material.color;
      const alpha = material.transparent ? material.opacity : 1;
      slot.batch.mesh.setColorAt(slot.instance, color.set(r, g, b, alpha));
    }
  };

  return {
    object,
    sync() {
      frame++;
      unit = pixels() * (test === "coarse" ? COARSE : 1);
      for (const root of roots) root.traverseVisible(visit);
      // A part that is hidden now, or that left the figures.
      for (const [part, slot] of slots) if (slot.frame !== frame) drop(part, slot);
      for (const { mesh, geometries } of batches.values()) mesh.makeRoom(geometries.size);
    },
    setTest(next) {
      test = next;
      for (const batch of batches.values()) applyTest(batch);
    },
    dispose() {
      for (const [part, slot] of slots) drop(part, slot);
      for (const batch of batches.values()) {
        batch.mesh.dispose();
        if (batch.material !== outlineMaterial()) batch.material.dispose();
        batch.plain?.dispose();
      }
    },
  };
}
