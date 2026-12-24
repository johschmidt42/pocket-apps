import { Mesh, type Object3D } from "three";
import { vi } from "vitest";

/** jsdom has no canvas: a fake one that takes each call and each property. */
export function fakeCanvas() {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  return (
    vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the fake canvas has no type of its own
      .mockImplementation((() => context) as never)
  );
}

/** How many pictures the batch with this name shows. */
export function countOf(root: Object3D, name: string): number {
  const mesh = root.getObjectByName(name);
  return mesh instanceof Mesh ? mesh.count : 0;
}
