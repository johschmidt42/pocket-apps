import type { InstancedMesh, MeshBasicMaterial } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FLEE_SECONDS, courtiers } from "./court.ts";
import { createCourtView, type CourtScene } from "./court-view.ts";

/** jsdom has no 2D canvas. The pictures of the workers paint into this fake. */
function fakeCanvas() {
  const context = new Proxy(
    { filter: "none", createRadialGradient: () => ({ addColorStop: vi.fn() }) },
    { get: (target, key) => (key in target ? target[key as keyof typeof target] : vi.fn()) },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}

const FIGHT: CourtScene = {
  show: true,
  queen: { x: 0, y: 200 },
  drum: 0,
  frenzy: 0,
  seconds: 0.25,
};

const meshesOf = (view: ReturnType<typeof createCourtView>) =>
  view.object.children as InstancedMesh<never, MeshBasicMaterial>[];
const shown = (view: ReturnType<typeof createCourtView>) =>
  meshesOf(view).reduce((sum, mesh) => sum + mesh.count, 0);

describe("the view of the court of the queen", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows nothing without the queen, and paints nothing", () => {
    const paint = fakeCanvas();
    const view = createCourtView();
    view.update({ ...FIGHT, queen: null });
    expect(view.object.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("comes with the queen, shows all workers, and runs away and fades after her death", () => {
    fakeCanvas();
    const view = createCourtView();
    view.update(FIGHT);
    expect(view.object.visible).toBe(true);
    expect(shown(view)).toBe(courtiers().length);
    const half = meshesOf(view)[0]!.material.opacity;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    for (let index = 0; index < 4; index++) view.update(FIGHT);
    expect(meshesOf(view)[0]!.material.opacity).toBe(1);
    // She dies: the court runs away and fades, then it is gone.
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS / 2 });
    expect(view.object.visible).toBe(true);
    expect(meshesOf(view)[0]!.material.opacity).toBe(1);
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS / 2 - 0.3 });
    expect(meshesOf(view)[0]!.material.opacity).toBeCloseTo(0.5);
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS });
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("goes at once when the scene is not the ant nest, and a reset hides it", () => {
    fakeCanvas();
    const view = createCourtView();
    view.update(FIGHT);
    view.update({ ...FIGHT, show: false });
    expect(view.object.visible).toBe(false);
    view.update(FIGHT);
    view.reset();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});
