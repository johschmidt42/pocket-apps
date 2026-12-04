import { describe, expect, test } from "vitest";
import { BIG_CATERPILLAR as BOSS, BOSS_RULES } from "../content/enemies.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { bossBar } from "./boss-bar.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { createState, type BigCaterpillar, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const bossOf = (state: GameState): BigCaterpillar =>
  state.enemies.find((enemy): enemy is BigCaterpillar => enemy.kind === "bigcaterpillar")!;

describe("the bar of a boss", () => {
  test("is not there without a boss, and not during its entrance", () => {
    expect(bossBar(createState(1, WAVES.ants))).toBeNull();
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    expect(bossBar(state)).toBeNull();
    runUntil(state, () => bossOf(state).state === "entering");
    expect(bossBar(state)).toBeNull();
  });

  test("shows its full life, its name card and its cry at its roar", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "roaring");
    const bar = bossBar(state)!;
    expect(bar).toMatchObject({ boss: "bigcaterpillar", life: 100, phase: 1, card: true });
    expect(bar.notches.map(Math.round)).toEqual([67, 33]);
    expect(bar.cry).toMatchObject({ length: BOSS.roarSeconds });
    // The mouth is over the middle of the boss.
    expect(bar.cry!.y).toBeGreaterThan(boss.y);
    // The time of the cry goes on.
    runUntil(state, () => boss.stateTicks > TICKS_PER_SECOND / 2);
    expect(bossBar(state)!.cry!.seconds).toBeCloseTo(0.5, 1);
  });

  test("hides the name card a short time after the roar, and has no cry while the boss eats", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "eating");
    expect(bossBar(state)).toMatchObject({ card: true, cry: null });
    runUntil(
      state,
      () =>
        state.tick >
        (BOSS.approachSeconds + BOSS.entrySeconds + BOSS.roarSeconds + BOSS_RULES.cardSeconds) *
          TICKS_PER_SECOND,
    );
    expect(bossBar(state)!.card).toBe(false);
  });

  test("shows its life in whole percents, its phase, the part that a hit took, and its cry of rage", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    state.player.immortal = true;
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "eating");
    hurt(state, boss, BOSS.hitPoints * 0.405, []);
    // The bar flashes, and it shows the lost part light for a moment.
    expect(bossBar(state)).toMatchObject({ life: 60, trail: 100, hit: true, phase: 2 });
    expect(bossBar(state)!.cry).toMatchObject({ length: BOSS.rageSeconds });
    runUntil(state, () => bossBar(state)!.trail === 60);
    expect(bossBar(state)!.hit).toBe(false);
    // Its cry that calls the small caterpillars looks the same.
    runUntil(state, () => boss.state === "calling");
    expect(bossBar(state)!.cry).toMatchObject({ length: BOSS.callSeconds });
  });
});
