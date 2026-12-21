import { Mesh, type MeshBasicMaterial, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GAIN_DELAY } from "../models/model.ts";
import { FIELD } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState } from "../sim/state.ts";
import { CHARGE_FLIGHT, catchWord, createCatchSigns } from "./catch-signs.ts";

/** jsdom has no canvas: a fake one that takes each call and each property. */
function fakeCanvas() {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}

/** The meshes that show. */
function meshes(object: Object3D): Mesh[] {
  return object.children.filter(
    (child): child is Mesh =>
      child instanceof Mesh && (child.material as MeshBasicMaterial).opacity > 0.01,
  );
}

const caught = (
  kind: "spot" | "charge" | "shield" | "heart",
  gained: number,
  x = 0,
  y = 0,
): SimEvent => ({
  type: "drop-caught",
  kind,
  x,
  y,
  gained,
});

describe("the signs of a catch", () => {
  beforeEach(() => {
    fakeCanvas();
  });

  it("words the catch: the number that it gave, or MAX", () => {
    expect(catchWord(1)).toBe("+1");
    expect(catchWord(2)).toBe("+2");
    expect(catchWord(0)).toBe("MAX");
  });

  it("flies a spot into Seven and a charge to the cockpit, and shows the word over Seven", () => {
    const signs = createCatchSigns();
    const { player } = createState();
    player.x = 100;
    player.y = -200;
    player.charges = 2;
    signs.update(player, 0, [
      caught("spot", 1, 120, -190),
      caught("charge", 1),
      caught("shield", 1),
    ]);
    // Two words and two flyers: the shield has no sign.
    expect(meshes(signs.object)).toHaveLength(4);
    signs.update(player, 0.1, []);
    const words = meshes(signs.object).filter((mesh) => mesh.scale.x > 100);
    expect(words).toHaveLength(2);
    expect(words[0]!.position.y).toBeGreaterThan(player.y);
    // The spot rose over the bubble.
    const [spot, charge] = meshes(signs.object).filter((mesh) => mesh.scale.x < 100);
    expect(spot!.position.y).toBeGreaterThan(-190);
    // Just before it arrives, the spot is near Seven, and the charge near the cockpit at the bottom left.
    signs.update(player, GAIN_DELAY - 0.11, []);
    expect(Math.hypot(spot!.position.x - player.x, spot!.position.y - player.y)).toBeLessThan(10);
    signs.update(player, CHARGE_FLIGHT - GAIN_DELAY - 0.01, []);
    expect(charge!.position.x).toBeLessThan(-FIELD.width / 2 + 200);
    expect(charge!.position.y).toBeLessThan(-FIELD.height / 2 + 100);
    // Then the flyers are gone, and the words later.
    signs.update(player, 0.1, []);
    expect(meshes(signs.object)).toHaveLength(2);
    signs.update(player, 2, []);
    expect(signs.object.children).toHaveLength(0);
    signs.dispose();
  });

  it("shows only MAX when Seven had all of them, and forgets all at a reset", () => {
    const signs = createCatchSigns();
    const { player } = createState();
    signs.update(player, 0.05, [caught("heart", 0), caught("charge", 0)]);
    expect(meshes(signs.object)).toHaveLength(2);
    // The same word again: the same picture.
    signs.update(player, 0.05, [caught("spot", 0)]);
    const maps = new Set(
      meshes(signs.object).map((mesh) => (mesh.material as MeshBasicMaterial).map),
    );
    expect(maps.size).toBe(1);
    signs.reset();
    expect(signs.object.children).toHaveLength(0);
    signs.dispose();
  });
});
