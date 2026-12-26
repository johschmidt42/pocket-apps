import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { createState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createTomatoesView } from "./tomatoes-view.ts";

describe("the picture of the tomatoes", () => {
  test("shows nothing without a tomato", () => {
    const view = createTomatoesView();
    view.update(createState(1), 1, 0.016);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  test("a tomato grows in the hands of its beetle, turns red, and glows in its smash", () => {
    const view = createTomatoesView();
    const state = createState(1, { potatobeetles: { count: 3, top: 330 } });
    state.player.immortal = true;
    const tomato = () => state.attacks.potatobeetle.tomatoes[0];
    const { geometry } = view.object.children[0] as Mesh<InstancedBufferGeometry>;
    const show = () => {
      view.update(state, 0.5, 0.016);
      const look = geometry.getAttribute("look");
      const size = geometry.getAttribute("place").getZ(0);
      return { size, ripe: look.getX(0), danger: look.getZ(0) };
    };
    runUntil(state, () => tomato() !== undefined, 4);
    const fresh = show();
    expect(view.object.visible).toBe(true);
    expect(fresh).toMatchObject({ ripe: 0, danger: 0 });
    runUntil(state, () => tomato()?.state === "passed" && tomato()!.ticks > 30, 4);
    expect(show().size).toBeGreaterThan(fresh.size * 2);
    runUntil(state, () => tomato()?.state === "set" && tomato()!.ticks > 40, 12);
    const high = show();
    expect(high.ripe).toBe(1);
    runUntil(state, () => tomato()?.state === "smashed", 3);
    const smashed = show();
    expect(smashed.danger).toBe(1);
    expect(smashed.size).toBeLessThan(high.size);
    view.dispose();
  });
});
