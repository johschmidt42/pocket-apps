import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh, MeshBasicMaterial, ShaderMaterial } from "three";
import { CENTIPEDE } from "../content/centipede.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { trackOf } from "../sim/centipede-ways.ts";
import { createState, type Centipede } from "../sim/state.ts";
import { createCentipedeMarksView } from "./centipede-marks-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. */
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

/** The view of a fight with the boss in this state. */
function show(changes: Partial<Centipede>) {
  const state = createState(1, BOSS_WAVES.centipede);
  const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede")!;
  Object.assign(boss, { state: "crawling" }, changes);
  const view = createCentipedeMarksView();
  /** Shows the picture after this many ticks. */
  const go = (ticks: number, arrival = 0) => {
    state.tick += ticks;
    view.update(state, arrival);
  };
  go(60);
  const children = view.object.children as Mesh[];
  const [heap] = children;
  return {
    state,
    boss,
    view,
    go,
    heap: heap!,
    holes: children.slice(1, 6),
    bulges: children.slice(6, 18),
    way: children[18] as Mesh<never, ShaderMaterial>,
    ring: children[19] as Mesh<never, ShaderMaterial>,
    wayOut: children[20]!,
    burst: children[21]!,
    loose: children.slice(22),
  };
}

const visible = (things: readonly { visible: boolean }[]) =>
  things.filter((thing) => thing.visible).length;
const opacityOf = (mesh: Mesh) => (mesh.material as MeshBasicMaterial).opacity;

describe("the marks of the giant centipede", () => {
  it("show only in its fight, and paint nothing in other games", () => {
    const view = createCentipedeMarksView();
    view.update(createState(1, FIRST_WAVE), 0);
    expect(view.object.visible).toBe(false);
    // It waits behind the map of the campaign: no heap there.
    view.update(createState(1, BOSS_WAVES.centipede), 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("its heap comes with the ground, with loose leaves over its body: they slide off when it runs out", () => {
    const { boss, go, heap, loose } = show({ state: "entering" });
    go(1, 300);
    expect(heap.position.y).toBe(CENTIPEDE.entrance.heapY + 300);
    expect(visible(loose)).toBe(loose.length);
    const { x } = loose[0]!.position;
    Object.assign(boss, { state: "rising", stateTicks: 40 });
    go(1);
    expect(loose[0]!.position.x).toBeGreaterThan(x + 50);
    expect(opacityOf(loose[0]!)).toBeLessThan(1);
    boss.state = "crawling";
    go(1);
    expect(visible(loose)).toBe(0);
    expect(heap.visible).toBe(true);
  });

  it("the footprints show the whole way before its run, and none in its weak moments", () => {
    const track = trackOf([
      { x: 0, y: 165, up: 1 },
      { x: 500, y: -200, up: 1 },
      { x: -900, y: -200, up: 1 },
    ]);
    const { boss, go, way } = show({ state: "tensing", stateTicks: 12, track, crawled: 0 });
    expect(way.visible).toBe(true);
    const shown = () => way.material.uniforms.to!.value as number;
    const early = shown();
    boss.stateTicks = 100;
    go(1);
    expect(shown()).toBeGreaterThan(early);
    expect(shown()).toBeGreaterThan(track.at(-1)!.at);
    boss.state = "crawling";
    go(60);
    expect(way.material.uniforms.strength!.value).toBeLessThan(0.6);
    boss.state = "running";
    go(1);
    expect(shown()).toBeGreaterThan(track.at(-1)!.at);
    boss.state = "spitting";
    go(1);
    expect(way.visible).toBe(false);
  });

  it("the ring shows with pale arrows at its gap. They go when the gap closes", () => {
    const { boss, go, ring, wayOut } = show({
      state: "eyeing",
      stateTicks: 40,
      markX: 50,
      markY: -200,
      ring: { radius: 140, turn: 1, angle: 2, gap: 0 },
    });
    expect([ring.visible, wayOut.visible]).toEqual([true, true]);
    expect(wayOut.position.x).toBeGreaterThan(150);
    Object.assign(boss, { state: "circling" });
    go(60);
    expect([ring.visible, wayOut.visible]).toEqual([false, true]);
    Object.assign(boss, { state: "biting" });
    go(1);
    expect(wayOut.visible).toBe(false);
  });

  it("the leaves rise over its body while it crawls under them, and the mark of its burst pulses", () => {
    const under = trackOf([
      { x: -400, y: 0, up: 1 },
      { x: -200, y: 0, up: 0 },
      { x: 200, y: 0, up: 0 },
    ]);
    const { boss, go, bulges, burst } = show({ state: "hunting", track: under, crawled: 600 });
    expect(visible(bulges)).toBeGreaterThan(5);
    expect(visible(bulges)).toBeLessThan(bulges.length + 1);
    expect(burst.visible).toBe(false);
    Object.assign(boss, { state: "lurking", stateTicks: 60, markX: 200, markY: 0 });
    go(1);
    expect(burst.visible).toBe(true);
    expect(Math.abs(burst.position.x - 200)).toBeLessThan(6);
    boss.track = trackOf([
      { x: 0, y: 900, up: 1 },
      { x: 0, y: 165, up: 1 },
    ]);
    boss.state = "spitting";
    go(1);
    expect(visible([...bulges, burst])).toBe(0);
  });

  it("its holes fade, also after its death. A new game starts without them", () => {
    const { state, go, view, holes, heap } = show({ holes: [{ x: 10, y: 20, ticks: 60 }] });
    expect(visible(holes)).toBe(1);
    expect(opacityOf(holes[0]!)).toBe(1);
    state.enemies = [];
    go(240);
    expect(opacityOf(holes[0]!)).toBeLessThan(1);
    expect(heap.visible).toBe(true);
    go(240);
    expect(visible(holes)).toBe(0);
    view.reset();
    view.dispose();
  });
});
