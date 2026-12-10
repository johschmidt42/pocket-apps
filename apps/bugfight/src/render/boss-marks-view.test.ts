import { beforeEach, describe, expect, it, vi } from "vitest";
import { ANT_QUEEN } from "../content/enemies.ts";
import { GIANT_CUTTER } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import {
  createState,
  type AntQueen,
  type BulletAnt,
  type GameState,
  type GiantCutter,
} from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createBossMarksView } from "./boss-marks-view.ts";

/** The children of the view that show now. */
function shown(view: ReturnType<typeof createBossMarksView>) {
  return view.object.children.filter((child) => child.visible);
}

describe("the marks of the attacks of the mini bosses and of the queen", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the glow paints into this fake.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as never);
  });

  it("shows the mark of a throw of the giant leafcutter while she winds up, then the pieces of her whirl", () => {
    const view = createBossMarksView();
    const state: GameState = createState(1, BOSS_WAVES.giantcutter);
    state.player.immortal = true;
    const boss = state.enemies.find((enemy): enemy is GiantCutter => enemy.kind === "giantcutter")!;
    view.update(state);
    expect(shown(view)).toHaveLength(0);

    runUntil(state, () => boss.state === "winding");
    view.update(state);
    // The shadow and the ring of blades.
    expect(shown(view)).toHaveLength(9);
    runUntil(state, () => boss.state === "whetting", 10);
    view.update(state);
    expect(shown(view)).toHaveLength(0);

    boss.state = "whirling";
    boss.ring = 1;
    view.update(state);
    expect(shown(view)).toHaveLength(GIANT_CUTTER.phases[1].pieces);
    view.dispose();
  });

  it("shows the lane of the sprint of the bullet ant while she aims: its shadow and its chevrons", () => {
    const view = createBossMarksView();
    const state: GameState = createState(1, BOSS_WAVES.bulletant);
    state.player.immortal = true;
    const boss = state.enemies.find((enemy): enemy is BulletAnt => enemy.kind === "bulletant")!;
    runUntil(state, () => boss.state === "aiming", 30);
    view.update(state);
    // The shadow and the first chevron.
    expect(shown(view).length).toBeGreaterThanOrEqual(2);
    const early = shown(view).length;
    runUntil(state, () => boss.state === "sprinting");
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    // A lane that is locked shows all its chevrons.
    boss.state = "aiming";
    boss.stateTicks = 1000;
    view.update(state);
    expect(shown(view).length).toBeGreaterThan(early);
    // A lane of no length (from the edge of the field, out of it) shows nothing.
    boss.fromX = 800;
    boss.fromY = 0;
    boss.aimX = 1;
    boss.aimY = 0;
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });

  it("shows the mark of the smash of the queen while she aims and rams to it, and the lines of her whirl", () => {
    const view = createBossMarksView();
    const state: GameState = createState(1, BOSS_WAVES.antqueen);
    const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
    runUntil(state, () => queen.state === "idle");
    queen.state = "aiming";
    queen.stateTicks = 0;
    view.update(state);
    // A plain ram has no mark.
    expect(shown(view)).toHaveLength(0);
    // Her smash: the shadow and a dotted ring, while she aims and when her aim is fixed.
    queen.smashLeft = ANT_QUEEN.smashReach;
    view.update(state);
    expect(shown(view)).toHaveLength(1 + 2 * ANT_QUEEN.smashShots);
    queen.stateTicks = 1000;
    view.update(state);
    expect(shown(view)).toHaveLength(1 + 2 * ANT_QUEEN.smashShots);
    queen.state = "ramming";
    view.update(state);
    expect(shown(view)).toHaveLength(1 + 2 * ANT_QUEEN.smashShots);
    queen.state = "halting";
    queen.smashLeft = null;
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    // The warning of her whirl: a line and its outline for each jet.
    queen.state = "winding";
    view.update(state);
    expect(shown(view)).toHaveLength(2 * ANT_QUEEN.whirlJets);
    queen.state = "whirling";
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });
});
