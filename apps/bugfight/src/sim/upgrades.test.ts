import { describe, expect, it } from "vitest";
import { magazineOf, NO_UPGRADES } from "../content/upgrades.ts";
import { MAX_LEVEL } from "../content/tuning.ts";
import { DANDELION, SEED_SHOOTER } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { shoot } from "./seeds.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { applyUpgrades, magazineOfPlayer } from "./upgrades.ts";

describe("the upgrades in a game", () => {
  it("start the fire power higher and fill larger magazines", () => {
    const state = createState();
    const upgrades = { strength: 1, magazine: 1 };
    applyUpgrades(state, upgrades);
    expect(state.player.level).toBe(2);
    expect(state.player.gauges.seeds.rounds).toBe(
      magazineOf(SEED_SHOOTER.magazine, upgrades).rounds,
    );
    expect(state.player.gauges.dandelion.rounds).toBe(
      magazineOf(DANDELION.magazine, upgrades).rounds,
    );
    const top = createState();
    top.player.level = MAX_LEVEL;
    applyUpgrades(top, upgrades);
    expect(top.player.level).toBe(MAX_LEVEL);
  });

  it("let the drum shoot all its stones before it locks, and fill it again to its new size", () => {
    const state = createState();
    const upgrades = { ...NO_UPGRADES, magazine: 1 };
    applyUpgrades(state, upgrades);
    const full = state.player.gauges.seeds.rounds;
    let shots = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND && !state.player.gauges.seeds.locked; tick++) {
      const events = [] as Parameters<typeof shoot>[2];
      shoot(state, true, events);
      shots += events.filter((event) => event.type === "seed-shot").length;
    }
    expect(shots).toBe(full);
    for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(state.player.gauges.seeds).toMatchObject({ rounds: full, locked: false });
  });
});

describe("the drums of the Kernspucker (a prototype of the upgrades)", () => {
  /** The stones that Seven shoots until the drum locks, and the seconds until it is full again. */
  function emptyAndFill(drum: "plain" | "big" | "fast") {
    const state = createState();
    state.player.drum = drum;
    applyUpgrades(state, NO_UPGRADES);
    const full = state.player.gauges.seeds.rounds;
    let shots = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND && !state.player.gauges.seeds.locked; tick++) {
      const events = [] as Parameters<typeof shoot>[2];
      shoot(state, true, events);
      shots += events.filter((event) => event.type === "seed-shot").length;
    }
    let ticks = 0;
    while (state.player.gauges.seeds.locked && ticks < 20 * TICKS_PER_SECOND) {
      shoot(state, false, []);
      ticks += 1;
    }
    return { full, shots, seconds: ticks / TICKS_PER_SECOND };
  }

  it("a big drum holds more stones; a fast drum fills again in half the time", () => {
    const plain = emptyAndFill("plain");
    const big = emptyAndFill("big");
    const fast = emptyAndFill("fast");
    expect(plain.shots).toBe(SEED_SHOOTER.magazine.rounds);
    expect(big.shots).toBe(
      Math.round(SEED_SHOOTER.magazine.rounds * SEED_SHOOTER.drums.big.rounds),
    );
    expect(fast.shots).toBe(plain.shots);
    expect(fast.seconds).toBeCloseTo(plain.seconds * SEED_SHOOTER.drums.fast.refill, 1);
  });

  it("change only the magazine of the Kernspucker, also with the upgrades of the workshop", () => {
    const upgrades = { ...NO_UPGRADES, magazine: 2 };
    expect(magazineOfPlayer("dandelion", { upgrades, drum: "big" })).toEqual(
      magazineOf(DANDELION.magazine, upgrades),
    );
    expect(magazineOfPlayer("seeds", { upgrades, drum: "big" }).rounds).toBe(
      Math.round(
        magazineOf(SEED_SHOOTER.magazine, upgrades).rounds * SEED_SHOOTER.drums.big.rounds,
      ),
    );
    expect(magazineOfPlayer("seeds", { upgrades, drum: "plain" })).toEqual(
      magazineOf(SEED_SHOOTER.magazine, upgrades),
    );
  });
});
