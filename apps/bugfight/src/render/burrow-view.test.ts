import { describe, expect, it, vi } from "vitest";
import { BULLET_ANT } from "../content/minibosses.ts";
import { paintBurrow } from "./burrow-painter.ts";
import { createBurrowView } from "./burrow-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing and counts its calls; a gradient takes its stops. */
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

describe("the burrow of the bullet ant", () => {
  it("paints the ring of soil, the dark hole and many crumbs of earth around it", () => {
    const { context, calls } = fakeContext();
    paintBurrow(context);
    expect(calls.fill).toBeGreaterThan(300);
    expect(calls.lineTo).toBeGreaterThan(1000);
  });

  it("shows in her fight only, comes with the ground, and is painted one time", () => {
    const { context } = fakeContext();
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
    const view = createBurrowView();
    view.update(false, 0);
    expect(view.object.visible).toBe(false);
    view.update(true, 200);
    expect(view.object.position.y).toBe(BULLET_ANT.entrance.floorY + 200);
    view.update(true, 0);
    expect(view.object.position.y).toBe(BULLET_ANT.entrance.floorY);
    expect(getContext).toHaveBeenCalledOnce();
    view.dispose();
  });
});
