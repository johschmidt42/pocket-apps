import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Group, Mesh, Object3D, ShaderMaterial } from "three";
import type { PhaseNumber } from "../content/enemies.ts";
import { GIANT_MOSQUITO as BOSS, WATER_MOON } from "../content/giantmosquito.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { inPhase } from "../sim/giantmosquito-testing.ts";
import { createState } from "../sim/state.ts";
import { createMosquitoMirrorView, mistOf } from "./mosquito-mirror-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. The painter sets some fields. */
function fakeContext(): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  return context as never;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext());
});

const uniformsOf = (object: Object3D) => (object as Mesh<never, ShaderMaterial>).material.uniforms;

function show(phase: PhaseNumber) {
  const { state, boss } = inPhase(phase);
  const view = createMosquitoMirrorView();
  const draw = (events: Parameters<typeof view.update>[1] = [], seconds = 1 / 60, ground = 0) => {
    view.update(state, events, seconds, ground);
  };
  draw();
  const { children } = view.object;
  const [moon, image] = children;
  const [mist, ripple] = children.slice(-2);
  const pads = children.slice(2, -2) as Group[];
  return {
    ...{ state, boss, view, draw, pads },
    ...{ moon: moon!, image: image!, mist: mist!, ripple: ripple! },
  };
}

describe("the mirror image of the giant mosquito", () => {
  it("shows only in her fight, and paints nothing in other games", () => {
    const view = createMosquitoMirrorView();
    view.update(createState(1, FIRST_WAVE), [], 0, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.reset();
    view.dispose();
  });

  it("is there before her, and lies under her in the fight", () => {
    const { boss, draw, image, view } = show(1);
    expect(image.position.y).toBeLessThan(boss.y - 100);
    Object.assign(boss, { state: "entering", stateTicks: 0 });
    draw();
    expect(image.visible).toBe(false);
    boss.stateTicks = ticksOf(BOSS.entrance.stillSeconds + BOSS.entrance.glideSeconds);
    draw();
    expect(image.visible).toBe(true);
    expect(image.position.x).toBeCloseTo(WATER_MOON.x);
    view.dispose();
  });

  it("glides to the other side for a duet, and is clearer there", () => {
    const { boss, draw, image, view } = show(3);
    boss.x = 370;
    draw([], 5);
    const before = Number(uniformsOf(image).part!.value);
    boss.state = "singing";
    draw([], 5);
    expect(image.position.x).toBeCloseTo(-370, 0);
    expect(Number(uniformsOf(image).part!.value)).toBeGreaterThan(before);
    view.dispose();
  });

  it("trembles at a stab and at a sip, and the moon gets red while she drinks", () => {
    const { boss, draw, image, moon, view } = show(5);
    draw([{ type: "giant-mosquito-stab", x: 0, y: 0, kind: "stab" }]);
    expect(Number(uniformsOf(image).tremble!.value)).toBeGreaterThan(0.8);
    boss.state = "drinking";
    draw([{ type: "giant-mosquito-sip", x: 0, y: 0 }], 1);
    expect(Number(uniformsOf(moon).sip!.value)).toBeLessThan(2);
    const red = Number(uniformsOf(moon).drunk!.value);
    expect(red).toBeGreaterThan(0.2);
    boss.state = "hovering";
    draw([], 0.5);
    expect(Number(uniformsOf(moon).drunk!.value)).toBeLessThan(red);
    view.dispose();
  });

  it("the mist comes with the fourth phase and gets thin in the last one", () => {
    const { boss } = show(4);
    expect(mistOf(boss)).toBe(1);
    Object.assign(boss, { state: "raging", stateTicks: 0 });
    expect(mistOf(boss)).toBe(0);
    Object.assign(boss, { phase: 3 });
    expect(mistOf(boss)).toBe(0);
    Object.assign(boss, { phase: 5, state: "hovering" });
    expect(mistOf(boss)).toBeGreaterThan(0.2);
    expect(mistOf(boss)).toBeLessThan(0.7);
  });

  it("draws the mist only while it shows: it covers the whole field", () => {
    const { mist, boss, state, draw } = show(4);
    expect(mist.visible).toBe(true);
    const death = { type: "enemy-died", kind: "giantmosquito", x: boss.x, y: boss.y } as const;
    expect(show(1).mist.visible).toBe(false);
    // After her death, it goes away slowly.
    state.enemies = [];
    draw([death as never]);
    expect(mist.visible).toBe(true);
    for (let picture = 0; picture < 60; picture++) draw([], 0.1);
    expect(mist.visible).toBe(false);
  });

  it("shows the leaves, with the hole of her needle", () => {
    const { boss, draw, pads, view } = show(1);
    expect(pads.every(({ visible }) => !visible)).toBe(true);
    boss.pads = [
      { id: 1, x: 50, y: -100, speedX: 0, ticks: 1000, sinkTicks: 0, hole: null },
      { id: 2, x: 300, y: -100, speedX: 0, ticks: 1000, sinkTicks: 10, hole: { x: 5, y: 5 } },
    ];
    draw();
    const shown = pads.filter(({ visible }) => visible);
    expect(shown).toHaveLength(2);
    const holes = pads.filter((pad) => pad.visible && pad.children[1]!.visible);
    expect(holes.map(({ position }) => position.x)).toEqual([300]);
    view.dispose();
  });

  it("at her death, she sinks into it: then only rings are on the water", () => {
    const { state, boss, draw, image, ripple, view } = show(5);
    state.enemies = [];
    const died = { type: "enemy-died", x: 120, y: 150, kind: "giantmosquito" };
    draw([{ ...boss, ...died } as never]);
    expect(image.visible).toBe(true);
    expect(ripple.visible).toBe(false);
    draw([], 2);
    expect(image.visible).toBe(false);
    expect(ripple.visible).toBe(true);
    expect(ripple.position.x).toBe(120);
    draw([], 5);
    expect(ripple.visible).toBe(false);
    view.reset();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("comes with the ground and stays behind with it after the fight: the glints never fly with Seven", () => {
    const { state, draw, moon, ripple, pads, view } = show(1);
    draw([], 1 / 60, 500);
    expect(moon.position.y).toBe(WATER_MOON.y + 500);
    // The light gets strong only after a moment: in a journey, the picture changes after the start of the fight.
    expect(uniformsOf(moon).shine!.value).toBeLessThan(0.01);
    draw([], 3);
    expect(uniformsOf(moon).shine!.value).toBe(1);
    const death = { type: "enemy-died", id: 1, kind: "giantmosquito", x: 10, y: 20 } as const;
    state.enemies = [];
    draw([death]);
    const pad = pads[0]!.position.y;
    draw([], 1, -100);
    draw([], 1, -300);
    expect(moon.position.y).toBe(WATER_MOON.y - 300);
    expect(ripple.position.y).toBe(20 - 300);
    expect(pads[0]!.position.y).toBe(pad - 300);
    draw([], 1, -4000);
    expect(view.object.visible).toBe(false);
  });

  it("draws its figure into a picture only while it shows, and leaves the renderer as it was", () => {
    const renderer = {
      getRenderTarget: () => "before",
      getClearColor: vi.fn(),
      getClearAlpha: () => 0.5,
      autoClear: false,
      setRenderTarget: vi.fn(),
      setClearColor: vi.fn(),
      render: vi.fn(),
    };
    createMosquitoMirrorView().drawImage(renderer as never);
    const { image, view } = show(1);
    image.visible = false;
    view.drawImage(renderer as never);
    expect(renderer.render).not.toHaveBeenCalled();
    image.visible = true;
    view.drawImage(renderer as never);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(renderer.setRenderTarget).toHaveBeenLastCalledWith("before");
    expect(renderer.autoClear).toBe(false);
    view.dispose();
  });
});
