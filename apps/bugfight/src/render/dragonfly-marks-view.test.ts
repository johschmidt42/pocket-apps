import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Group, InstancedMesh, Mesh, ShaderMaterial } from "three";
import { DRAGONFLY } from "../content/dragonfly.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { createState, type Dragonfly } from "../sim/state.ts";
import { createDragonflyMarksView } from "./dragonfly-marks-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing; the fake keeps the fields that the painter sets. */
function fakeContext(): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {};
  return new Proxy(fields, {
    get: (target, name) =>
      name in target ? target[name] : () => ({ addColorStop: vi.fn(), data: [] }),
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  }) as never;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext());
});

/** The view of a fight with the boss in this state. */
function show(changes: Partial<Dragonfly>) {
  const state = createState(1, BOSS_WAVES.dragonfly);
  const boss = state.enemies.find((enemy): enemy is Dragonfly => enemy.kind === "dragonfly")!;
  Object.assign(boss, { x: 0, y: 230, aimX: 0, aimY: -1, deep: 0, state: "floating" }, changes);
  const view = createDragonflyMarksView();
  const draw = (arrival = 0, seconds = 1) => {
    view.update(state, arrival, seconds);
  };
  draw();
  const [arm, flight, hooks, boil, dots, hunt, strokes, ...rest] = view.object.children;
  const [left, right, middle, skin] = rest as [Mesh, Mesh, Mesh, Group];
  // The first picture draws each mark far away: the graphics card gets its shaders before the fight.
  const marks = [arm, flight, hooks, boil, dots, hunt, strokes];
  let warm = marks.every((mark) => mark!.visible && mark!.position.x > 5000);
  // Out of the picture, three.js draws only what it does not cull.
  for (const mark of marks)
    mark!.traverse((part) => {
      warm &&= !part.frustumCulled;
    });
  draw();
  return {
    ...{ state, boss, view, draw, warm, left, right, middle, skin },
    arm: arm as Mesh<never, ShaderMaterial>,
    flight: flight as Mesh<never, ShaderMaterial>,
    hooks: hooks as Mesh,
    boil: boil as Group,
    dots: dots as InstancedMesh,
    hunt: hunt as Group,
    strokes: strokes as InstancedMesh,
  };
}

describe("the marks of the Emperor Dragonfly", () => {
  it("show only in its fight, and paint nothing in other games", () => {
    const view = createDragonflyMarksView();
    view.update(createState(1, FIRST_WAVE), 0, 0);
    expect(view.object.visible).toBe(false);
    const marks = view.object.children.length;
    view.update(createState(1, BOSS_WAVES.dragonfly), 0, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(marks);
    view.dispose();
  });

  it("all marks warm up in the first picture; then only the marks of its state show", () => {
    const { warm, arm, hooks, boil, dots, hunt, strokes } = show({});
    expect(warm).toBe(true);
    for (const mark of [arm, hooks, boil, dots, hunt, strokes]) expect(mark.visible).toBe(false);
  });

  it("the pads come with the ground, the larva pushes them away, and they come back", () => {
    const { draw, boss, middle, left } = show({});
    const pad = DRAGONFLY.pads[2]!;
    expect(middle.position.y - pad.y).toBeGreaterThan(80);
    expect(left.position.x).toBeCloseTo(DRAGONFLY.pads[0]!.x, -1);
    boss.state = "climbing";
    draw(300);
    expect(middle.position.y - pad.y - 300).toBeLessThan(5);
    const { x } = middle.scale;
    Object.assign(boss, { state: "unfolding" });
    draw();
    expect(middle.scale.x).toBeLessThan(x);
    boss.deep = 1;
    boss.state = "stalking";
    draw();
    expect(Math.abs(middle.position.y - pad.y)).toBeLessThan(5);
  });

  it("the lane of the mask runs along the arm, and lights up when it is fixed", () => {
    const { boss, draw, arm, hooks } = show({ state: "masking", armReach: 500 });
    expect(arm.visible).toBe(true);
    expect(arm.material.uniforms.locked!.value).toBe(0);
    const { x } = hooks.scale;
    boss.stateTicks = 90;
    draw();
    expect(arm.material.uniforms.locked!.value).toBe(1);
    expect(hooks.scale.x).toBeLessThan(x);
    expect(hooks.position.y).toBeCloseTo(230 - 570);
    boss.state = "shooting";
    draw();
    expect(arm.material.uniforms.part!.value).toBe(1);
  });

  it("the fan of the jet grows, and the ring of the boiling water closes", () => {
    const { boss, draw, dots, boil } = show({ state: "sucking", stateTicks: 12 });
    const few = dots.count;
    boss.stateTicks = 120;
    draw();
    expect(dots.count).toBeGreaterThan(few);
    Object.assign(boss, { state: "boiling", stateTicks: 0, markX: 70, markY: -90 });
    draw();
    expect(dots.visible).toBe(false);
    expect(boil.position).toMatchObject({ x: 70, y: -90 });
    const ring = boil.children[2]!;
    const { x } = ring.scale;
    boss.stateTicks = 80;
    draw();
    expect(ring.scale.x).toBeLessThan(x);
  });

  it("the hexagons of the hunt come together; then the lane of the flight shows", () => {
    const { boss, draw, hunt, flight } = show({
      state: "tracking",
      phase: 2,
      hunts: 1,
      markY: -200,
    });
    const first = hunt.children[0]!;
    const far = first.position.length();
    expect(flight.visible).toBe(false);
    boss.stateTicks = 100;
    draw();
    expect(first.position.length()).toBeLessThan(far);
    Object.assign(boss, { state: "locked", stateTicks: 3, toX: 0, toY: -380 });
    draw();
    expect(flight.visible).toBe(true);
    expect(flight.scale.x).toBeCloseTo(610);
    expect(hunt.position.y).toBe(-200);
  });

  it("the strokes of the wind show as long as it blows", () => {
    const { boss, draw, strokes } = show({ state: "beating", wind: 1 });
    expect(strokes.visible).toBe(true);
    boss.wind = 0;
    draw();
    expect(strokes.visible).toBe(false);
  });

  it("the empty skin follows the sim, flinches at a caught drop, and is gone when it is torn", () => {
    const skinNow = { x: 40, y: -60, homeX: 40, turn: 0.2, ticks: 9, caught: 0 };
    const { state, boss, draw, skin, view, arm } = show({ state: "hovering", skin: skinNow });
    expect(skin.visible).toBe(true);
    expect(skin.position).toMatchObject({ x: 40, y: -60 });
    skinNow.caught = 1;
    draw(0, 0.05);
    expect(skin.rotation.z).toBe(0.2);
    boss.skin = null;
    draw();
    expect(skin.visible).toBe(false);
    // After its death, the pads stay, the marks are gone.
    boss.state = "shooting";
    draw();
    expect(arm.visible).toBe(true);
    state.enemies = [];
    draw();
    expect(view.object.visible).toBe(true);
    expect(arm.visible).toBe(false);
    view.reset();
    view.dispose();
  });
});
