import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createState, type GameState, type WalkingLeaf } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createWalkingLeafMarksView } from "./walkingleaf-marks-view.ts";

/** The children of the view that show now. */
function shown(view: ReturnType<typeof createWalkingLeafMarksView>) {
  return view.object.children.filter((child) => child.visible);
}

describe("the marks of the attacks of the Walking Leaf", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the glow paints into this fake.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as never);
  });

  it("shows the shadows of her eggs in their flight, and the shadow and the ring of her glide", () => {
    const view = createWalkingLeafMarksView();
    const state: GameState = createState(1, BOSS_WAVES.walkingleaf);
    state.player.immortal = true;
    const boss = state.enemies.find((enemy): enemy is WalkingLeaf => enemy.kind === "walkingleaf")!;
    view.update(state);
    expect(shown(view)).toHaveLength(0);

    runUntil(state, () => boss.state === "flicking", 40);
    runUntil(state, () => boss.fired > 0);
    view.update(state);
    expect(shown(view).length).toBeGreaterThan(0);

    runUntil(state, () => boss.state === "gliding", 40);
    view.update(state);
    // The shadow and the ring of dots.
    expect(shown(view)).toHaveLength(15);
    runUntil(state, () => boss.stateTicks > 150);
    view.update(state);
    expect(shown(view)).toHaveLength(15);
    runUntil(state, () => boss.state === "landed");
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });

  it("shows nothing without her", () => {
    const view = createWalkingLeafMarksView();
    const state = createState(1, BOSS_WAVES.walkingleaf);
    state.enemies = [];
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });
});
