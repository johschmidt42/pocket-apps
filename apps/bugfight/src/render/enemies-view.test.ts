import { describe, expect, it } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createState, type AntQueen } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createEnemiesView } from "./enemies-view.ts";

describe("the figures of the enemies", () => {
  it("draws the queen of the ants at her full size in her fight, and smaller while she comes up out of her tunnel", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    state.player.immortal = true;
    const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
    runUntil(state, () => queen.state === "roaring");
    const view = createEnemiesView();
    view.update(state, 1, 0.016, []);
    const figure = view.object.children[0]!;
    const full = figure.scale.x;
    // A boss grows in its pose: her figure is bigger than 1.
    expect(full).toBeGreaterThan(1);
    view.update(state, 1, 0.016, []);
    expect(figure.scale.x).toBeCloseTo(full, 5);
    queen.rise = 0.5;
    view.update(state, 1, 0.016, []);
    expect(figure.scale.x).toBeCloseTo(full / 2, 5);
  });
});
