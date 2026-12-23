import { describe, expect, it, vi } from "vitest";
import { createPassageView } from "./passage-view.ts";

describe("the passage to the next picture of a place", () => {
  it("gets dark, changes the picture while it is dark, and gets light again", () => {
    const view = createPassageView();
    const change = vi.fn();
    expect(view.object.visible).toBe(false);
    view.start(change);
    view.update(0.2);
    const darker = view.object.material;
    expect(view.object.visible).toBe(true);
    expect(darker).toHaveProperty("opacity");
    const opacity = () => (view.object.material as { opacity: number }).opacity;
    const before = opacity();
    expect(before).toBeGreaterThan(0);
    expect(change).not.toHaveBeenCalled();
    view.update(0.3);
    expect(change).toHaveBeenCalledOnce();
    expect(opacity()).toBeGreaterThan(before);
    view.update(0.5);
    expect(opacity()).toBeLessThan(0.9);
    view.update(1);
    expect(view.object.visible).toBe(false);
    expect(change).toHaveBeenCalledOnce();
    view.dispose();
  });

  it("is dark at once when the camera turns", () => {
    const view = createPassageView();
    const change = vi.fn();
    view.start(change, true);
    expect(change).toHaveBeenCalledOnce();
    expect((view.object.material as { opacity: number }).opacity).toBeGreaterThan(0.9);
    view.update(2);
    expect(change).toHaveBeenCalledOnce();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("changes the picture at once when it ends early, and not at all when it is cancelled", () => {
    const view = createPassageView();
    const first = vi.fn();
    const second = vi.fn();
    view.start(first);
    // A new passage ends the one before: its change comes now.
    view.start(second);
    expect(first).toHaveBeenCalledOnce();
    view.finish();
    expect(second).toHaveBeenCalledOnce();
    expect(view.object.visible).toBe(false);
    const third = vi.fn();
    view.start(third);
    view.cancel();
    view.update(1);
    expect(third).not.toHaveBeenCalled();
    view.dispose();
  });
});
