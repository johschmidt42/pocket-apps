import {
  type BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  type Object3D,
} from "three";
import { sendFirst } from "./send-first.ts";

/** What the graphics chip has of an attribute: its version, and how many of the first instances are up to date there. */
type Sent = { version: number; count: number };

/** How many instances of a mesh show now. */
type HowMany = () => number;

/**
 * Sends only the instances that show. An effect (the sparks, the gas, the leaves) has one mesh with room for many
 * things, and only the first ones of them show. When an effect changes its things, three.js sends the whole room to the
 * graphics chip, also when one spark is alive.
 *
 * `sync` runs before each picture, before three.js looks for changes. It gives each changed attribute the range of the
 * instances that show. An effect that shows nothing sends nothing. When more instances show than the graphics chip has,
 * they go there too, also when the effect did not mark a change.
 */
export type InstanceUploads = {
  /** Looks for the meshes in `root` again. A mesh that it does not know sends its whole room. */
  collect: (root: Object3D) => void;
  sync: () => void;
};

// `instanceof` alone gives a mesh of `any`.
const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
const isInstanced = (object: Object3D): object is InstancedMesh => object instanceof InstancedMesh;

/** How many instances of this mesh show, or null for a mesh without instances. */
function howMany(mesh: Mesh): HowMany | null {
  const { geometry } = mesh;
  if (isInstanced(mesh)) return () => mesh.count;
  return geometry instanceof InstancedBufferGeometry ? () => geometry.instanceCount : null;
}

/** The attributes of this mesh with one value for each instance. */
function attributesOf(mesh: Mesh): BufferAttribute[] {
  const found: BufferAttribute[] = [];
  if (isInstanced(mesh)) {
    found.push(mesh.instanceMatrix);
    if (mesh.instanceColor !== null) found.push(mesh.instanceColor);
  }
  for (const attribute of Object.values(mesh.geometry.attributes)) {
    if (attribute instanceof InstancedBufferAttribute) found.push(attribute);
  }
  return found;
}

export function createInstanceUploads(): InstanceUploads {
  /** The attributes, each with all meshes that use it: a body and its outline can share their places. */
  let users = new Map<BufferAttribute, HowMany[]>();
  const sent = new WeakMap<BufferAttribute, Sent>();

  return {
    collect(root) {
      users = new Map();
      root.traverse((object) => {
        if (!isMesh(object)) return;
        const shown = howMany(object);
        if (shown === null) return;
        for (const attribute of attributesOf(object)) {
          users.set(attribute, [...(users.get(attribute) ?? []), shown]);
        }
      });
    },
    sync() {
      for (const [attribute, all] of users) {
        let count = 0;
        for (const shown of all) count = Math.max(count, shown());
        const before = sent.get(attribute);
        // The first time, three.js makes the buffer with all instances.
        if (before === undefined) {
          sent.set(attribute, { version: attribute.version, count });
          continue;
        }
        if (attribute.version === before.version && count <= before.count) continue;
        if (count === 0) {
          // Nothing shows: the change waits until something does.
          attribute.version = before.version;
          before.count = 0;
          continue;
        }
        sendFirst(attribute, count);
        before.version = attribute.version;
        before.count = count;
      }
    },
  };
}
