import { describe, expect, it, vi } from "vitest";
import { GIANT_CUTTER } from "../content/minibosses.ts";
import { paintLeafPile } from "./leaf-pile-painter.ts";
import { createLeafPileView } from "./leaf-pile-view.ts";

/**
 * A fake 2D canvas: jsdom has none. Each method does nothing and counts its calls; a gradient takes its stops. The
 * painter sets some fields (`fillStyle`, `filter`): the fake keeps them.
 */
function fakeContext() {
  const calls: Record<string, number> = {};
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => {
        calls[String(name)] = (calls[String(name)] ?? 0) + 1;
        return { addColorStop: vi.fn() };
      };
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  return { context: context as never as CanvasRenderingContext2D, calls };
}

describe("the pile of cut leaves of the giant leafcutter", () => {
  it("paints a mound and many pieces of leaves, each with its veins", () => {
    const { context, calls } = fakeContext();
    paintLeafPile(context);
    // The shade, the mound, the light and more than 200 pieces.
    expect(calls.fill).toBeGreaterThan(400);
    expect(calls.stroke).toBeGreaterThan(400);
    expect(calls.quadraticCurveTo).toBeGreaterThan(200);
  });

  it("shows in her fight only, comes with the ground, and is painted one time", () => {
    const { context } = fakeContext();
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
    const view = createLeafPileView();
    view.update(false, 0);
    expect(view.object.visible).toBe(false);
    view.update(true, 300);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.y).toBe(GIANT_CUTTER.entrance.floorY - 10 + 300);
    view.update(true, 0);
    expect(view.object.position.y).toBe(GIANT_CUTTER.entrance.floorY - 10);
    expect(getContext).toHaveBeenCalledOnce();
    expect(view.object.children).toHaveLength(1);
    view.dispose();
  });
});
