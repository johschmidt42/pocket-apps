import { beforeEach, describe, expect, it, vi } from "vitest";
import { GIANT_CUTTER } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { createState, type BulletAnt, type GameState, type GiantCutter } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createBossMarksView } from "./boss-marks-view.ts";

/** The children of the view that show now. */
function shown(view: ReturnType<typeof createBossMarksView>) {
  return view.object.children.filter((child) => child.visible);
}

describe("the marks of the attacks of the mini boss prototypes", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the glow paints into this fake.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as never);
  });

  it("show the line of a cut while the giant leafcutter aims, then its slash, then the pieces of her whirl", () => {
    const view = createBossMarksView();
    const state: GameState = createState(1, BOSS_WAVES.giantcutter);
    state.player.immortal = true;
    const boss = state.enemies.find((enemy): enemy is GiantCutter => enemy.kind === "giantcutter")!;
    view.update(state);
    expect(shown(view)).toHaveLength(0);

    runUntil(state, () => boss.state === "aiming");
    view.update(state);
    // The band and the line on the floor.
    expect(shown(view)).toHaveLength(2);
    runUntil(state, () => boss.state === "cutting");
    view.update(state);
    // The slash.
    expect(shown(view)).toHaveLength(1);

    boss.state = "whirling";
    boss.ring = 1;
    view.update(state);
    expect(shown(view)).toHaveLength(GIANT_CUTTER.phases[1].pieces);
    view.dispose();
  });

  it("shows the lane of the sprint of the bullet ant while she aims, and hides it in her sprint", () => {
    const view = createBossMarksView();
    const state: GameState = createState(1, BOSS_WAVES.bulletant);
    state.player.immortal = true;
    const boss = state.enemies.find((enemy): enemy is BulletAnt => enemy.kind === "bulletant")!;
    runUntil(state, () => boss.state === "aiming", 30);
    view.update(state);
    expect(shown(view)).toHaveLength(2);
    runUntil(state, () => boss.state === "sprinting");
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    // A lane of no length shows nothing.
    boss.state = "aiming";
    boss.toX = boss.fromX;
    boss.toY = boss.fromY;
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });
});
