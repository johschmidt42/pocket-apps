import { Mesh, Texture, type MeshBasicMaterial } from "three";
import { describe, expect, it } from "vitest";
import { createSprites, pulled } from "./sprites.ts";

const PLACE = { x: 10, y: 20, z: 3, wide: 40, high: 30 };

describe("the sprites of a view", () => {
  it("shows only the pictures of this frame, and uses the meshes again", () => {
    const sprites = createSprites("test");
    const map = new Texture();
    sprites.begin();
    sprites.show(map, PLACE);
    sprites.show(map, { ...PLACE, shining: true, color: "#ff0000", light: 2, opacity: 0.5 });
    sprites.show(map, { ...PLACE, opacity: 0 });
    sprites.show(map, { ...PLACE, wide: 0 });
    sprites.end();
    expect(sprites.object.children).toHaveLength(2);
    sprites.begin();
    sprites.show(map, PLACE);
    sprites.end();
    expect(sprites.object.children.map(({ visible }) => visible)).toEqual([true, false]);
    const [mesh] = sprites.object.children;
    expect(mesh).toBeInstanceOf(Mesh);
    expect(((mesh as Mesh).material as MeshBasicMaterial).color.getHexString()).toBe("ffffff");
    // The place and the size are in the matrix.
    expect(mesh?.matrix.elements[0]).toBeCloseTo(40);
    expect(mesh?.matrix.elements[5]).toBeCloseTo(30);
    expect(mesh?.matrix.elements.slice(12, 15)).toEqual([10, 20, 3]);
    sprites.dispose();
  });

  it("pulls a picture in one direction, and it gets thinner across", () => {
    const [a, b, c, d] = pulled({ angle: 0, along: 2 });
    expect([a, b, c, d]).toEqual([2, 0, 0, 0.5]);
    const up = pulled({ angle: Math.PI / 2, along: 2 });
    expect(up[0]).toBeCloseTo(0.5);
    expect(up[3]).toBeCloseTo(2);
  });
});
