import { ARRIVAL } from "../content/tuning.ts";
import { FIELD } from "../sim/field.ts";
import type { InstancedMesh, Mesh, MeshBasicMaterial, ShaderMaterial } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ANT_QUEEN } from "../content/enemies.ts";
import { FLEE_SECONDS, courtiers } from "./court.ts";
import { createCourtView, type CourtScene } from "./court-view.ts";

/** jsdom has no 2D canvas. The pictures of the hall paint into this fake. */
function fakeCanvas() {
  const gradient = () => ({ addColorStop: vi.fn() });
  const context = new Proxy(
    { filter: "none", createRadialGradient: gradient, createLinearGradient: gradient },
    { get: (target, key) => (key in target ? target[key as keyof typeof target] : vi.fn()) },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}

const FIGHT: CourtScene = {
  show: true,
  arrival: 0,
  queen: { x: 0, y: 200 },
  rise: 1,
  drum: 0,
  frenzy: 0,
  seconds: 0.25,
};

type View = ReturnType<typeof createCourtView>;

const meshesOf = (view: View) =>
  view.object.children.filter(
    (child): child is InstancedMesh<never, ShaderMaterial> =>
      "isInstancedMesh" in child && child.isInstancedMesh === true,
  );
/** How clear the whole court is now (it fades after her death). */
const fadeOf = (view: View): unknown => meshesOf(view)[0]!.material.uniforms.fade?.value;
const shown = (view: View) => meshesOf(view).reduce((sum, mesh) => sum + mesh.count, 0);
const ground = (view: View, name: "hill" | "road") =>
  (view.object.getObjectByName(name) as Mesh<never, MeshBasicMaterial>).material;

describe("the view of the hall of the queen", () => {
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

  it("comes with the ground in the arrival: nothing fades in, and all workers are there", () => {
    fakeCanvas();
    const view = createCourtView();
    view.update({ ...FIGHT, arrival: 900 });
    expect(view.object.visible).toBe(true);
    expect(shown(view)).toBe(courtiers().length);
    // The whole hall is still far up, out of the field: it lies on the ground, which brings it.
    expect(view.object.position.y).toBe(900);
    expect(ground(view, "hill").opacity).toBe(1);
    expect(ground(view, "road").opacity).toBe(1);
    // The end of the road is under the bottom edge of the field, also at the start of the arrival.
    const road = view.object.getObjectByName("road")!;
    expect(road.position.y - road.scale.y / 2 + ARRIVAL.distance).toBeLessThan(-FIELD.height / 2);
    view.update(FIGHT);
    expect(view.object.position.y).toBe(0);
    expect(fadeOf(view)).toBe(1);
    view.dispose();
  });

  it("lets the court run away and fade after her death, and keeps the hill and the road", () => {
    fakeCanvas();
    const view = createCourtView();
    for (let index = 0; index < 8; index++) view.update(FIGHT);
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS / 2 });
    expect(view.object.visible).toBe(true);
    expect(fadeOf(view)).toBe(1);
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS / 2 - 0.3 });
    expect(fadeOf(view) as number).toBeCloseTo(0.5);
    view.update({ ...FIGHT, queen: null, seconds: FLEE_SECONDS });
    expect(shown(view)).toBe(0);
    expect(view.object.visible).toBe(true);
    expect(ground(view, "hill").opacity).toBe(1);
    // She comes again (a new game): the court comes again too.
    view.update(FIGHT);
    expect(shown(view)).toBe(courtiers().length);
    view.dispose();
  });

  it("lays her shade on the floor while she comes up out of her tunnel: farther from her and paler as she rises", () => {
    fakeCanvas();
    const view = createCourtView();
    const shade = view.object.getObjectByName("shade") as Mesh<never, MeshBasicMaterial>;
    view.update({ ...FIGHT, rise: 0 });
    expect(shade.visible).toBe(false);
    view.update({ ...FIGHT, rise: ANT_QUEEN.hall.crawl.rise });
    expect(shade.visible).toBe(true);
    const low = { at: shade.position.clone(), dark: shade.material.opacity };
    view.update({ ...FIGHT, rise: 0.8 });
    expect(shade.position.x).toBeGreaterThan(low.at.x + 50);
    expect(shade.position.y).toBeLessThan(low.at.y - 50);
    expect(shade.material.opacity).toBeLessThan(low.dark);
    view.update(FIGHT);
    expect(shade.visible).toBe(false);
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
