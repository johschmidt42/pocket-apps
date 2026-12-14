import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLYLORD } from "../content/flylord.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { flylordOf } from "../sim/flylord.ts";
import { createState } from "../sim/state.ts";
import { createCreamCakeView } from "./cream-cake-view.ts";

/**
 * A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. The painter sets some fields
 * (`fillStyle`): the fake keeps them.
 */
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

describe("the giant cream cake", () => {
  it("shows only in the fight with the Lord of the Flies, and paints nothing in other games", () => {
    const view = createCreamCakeView();
    view.update(createState(1, FIRST_WAVE), 0);
    expect(view.object.visible).toBe(false);
    view.update(createState(1, BOSS_WAVES.flylord), 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("comes with the ground, and sends all its pictures to the graphics card in the first frames", () => {
    const state = createState(1, BOSS_WAVES.flylord);
    flylordOf(state)!.state = "entering";
    const view = createCreamCakeView();
    const shown = () => view.object.children.map(({ visible }) => visible);
    view.update(state, 300);
    expect(view.object.position.y).toBe(FLYLORD.cake.y + 300);
    expect(shown()).toEqual([true, false, false]);
    view.update(state, 290);
    expect(shown()).toEqual([true, true, false]);
    view.update(state, 280);
    expect(shown()).toEqual([true, false, true]);
    view.update(state, 270);
    expect(shown()).toEqual([true, false, false]);
    view.dispose();
  });

  it("a piece is gone after each cry of rage. The cake stays so when he is dead, and is whole in a new game", () => {
    const state = createState(1, BOSS_WAVES.flylord);
    const boss = flylordOf(state)!;
    const view = createCreamCakeView();
    const stageAt = (changes: Partial<typeof boss>) => {
      Object.assign(boss, changes);
      for (let frame = 0; frame < 4; frame++) view.update(state, 0);
      return view.object.children.findIndex(({ visible }) => visible);
    };
    expect(stageAt({ state: "hovering", phase: 1 })).toBe(0);
    expect(stageAt({ state: "raging", phase: 2, stateTicks: 1 })).toBe(0);
    expect(stageAt({ stateTicks: ticksOf(FLYLORD.rageSeconds) - 1 })).toBe(1);
    expect(stageAt({ state: "hovering", phase: 3 })).toBe(2);
    state.enemies = [];
    expect(stageAt({})).toBe(2);
    view.reset();
    expect(stageAt({})).toBe(0);
    view.dispose();
  });
});
