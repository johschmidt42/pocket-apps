import { describe, expect, it } from "vitest";
import type { InstancedMesh, Mesh, MeshBasicMaterial } from "three";
import { ATLAS_MOTH } from "../content/atlasmoth.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { createState, type AtlasMoth } from "../sim/state.ts";
import { createAtlasMothMarksView } from "./atlasmoth-marks-view.ts";

/** The view of a fight with the moth in this state. */
function show(changes: Partial<AtlasMoth>) {
  const state = createState(1, BOSS_WAVES.atlasmoth);
  const boss = state.enemies.find((enemy): enemy is AtlasMoth => enemy.kind === "atlasmoth")!;
  Object.assign(boss, { x: 0, y: 190, aimX: 0, aimY: -1, up: 1, state: "hovering" }, changes);
  const view = createAtlasMothMarksView();
  view.update(state, 1 / 60);
  const [strokes, dots, ring, shadow, rim] = view.object.children;
  return {
    view,
    state,
    boss,
    strokes: strokes as InstancedMesh,
    dots: dots as InstancedMesh,
    ring: ring as Mesh<never, MeshBasicMaterial>,
    shadow: shadow as Mesh<never, MeshBasicMaterial>,
    rim: rim as Mesh<never, MeshBasicMaterial>,
  };
}

describe("the marks of the Atlas Moth", () => {
  it("show only in its fight, and not while it waits", () => {
    const view = createAtlasMothMarksView();
    view.update(createState(1, FIRST_WAVE), 0.1);
    expect(view.object.visible).toBe(false);
    expect(show({ state: "waiting" }).view.object.visible).toBe(false);
    const { view: fight, strokes, dots, ring, shadow } = show({});
    expect(fight.object.visible).toBe(true);
    for (const mark of [strokes, dots, ring, shadow]) expect(mark.visible).toBe(false);
    fight.reset();
    fight.dispose();
  });

  it("show the wind as strokes over the field, the stronger the clearer", () => {
    const weak = show({ wind: 0.3 });
    const strong = show({ wind: -1 });
    expect(weak.strokes.visible).toBe(true);
    expect(strong.strokes.material).toHaveProperty("opacity");
    const opacity = (mesh: InstancedMesh) => (mesh.material as MeshBasicMaterial).opacity;
    expect(opacity(strong.strokes)).toBeGreaterThan(opacity(weak.strokes));
  });

  it("show the mark of a snake head: a ring that closes, and a row of dots to it", () => {
    const early = show({ state: "rearing", side: 1, markX: 100, markY: -300, stateTicks: 10 });
    expect(early.ring.visible).toBe(true);
    expect(early.ring.position.x).toBe(100);
    expect(early.dots.count).toBeGreaterThan(2);
    const late = show({
      ...{ state: "rearing", side: 1, markX: 100, markY: -300 },
      stateTicks: ticksOf(ATLAS_MOTH.phases[1].rearSeconds - 0.05),
    });
    expect(late.ring.scale.x).toBeLessThan(early.ring.scale.x);
  });

  it("show the line of the dive, and the shadow of the threat display", () => {
    const dive = show({ state: "aiming", x: 300, y: 0, markX: 0, markY: -300, stateTicks: 30 });
    expect(dive.ring.visible).toBe(true);
    expect(dive.dots.count).toBeGreaterThan(3);
    const shadow = show({ state: "shadowing", markX: -50, markY: -280, stateTicks: 40 });
    expect(shadow.shadow.visible).toBe(true);
    expect(shadow.shadow.position.x).toBe(-50);
    const falling = show({ state: "falling", markX: -50, markY: -280 });
    expect(falling.rim.material.opacity).toBeGreaterThan(0.3);
    expect(falling.shadow.scale.x).toBeCloseTo(ATLAS_MOTH.display.slamRadius);
  });
});
