import { describe, expect, it } from "vitest";
import { MANTIS_NYMPH as NYMPH, OOTHECA } from "../content/mantis.ts";
import { TICK_SECONDS } from "./field.ts";
import { hopSpeed, isTrembling, oothecasOf, ripeOf } from "./mantis-brood.ts";
import { mantisAttack } from "./mantis-testing.ts";
import type { GameState, MantisNymph } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const nymphsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is MantisNymph => enemy.kind === "mantisnymph");

/** Her fight with a fresh egg case. She waits for a long time. */
function withEgg() {
  const fight = mantisAttack(3, "eggs");
  fight.boss.stateTicks = -100_000;
  const egg = oothecasOf(fight.state)[0];
  if (egg === undefined) throw new Error("No egg case.");
  return { ...fight, egg };
}

describe("the egg case of the praying mantis", () => {
  it("gets hard while she lays it, ripens, trembles at the end and hatches", () => {
    const { state, egg } = withEgg();
    expect(egg.state).toBe("growing");
    expect(ripeOf(egg)).toBe(0);
    runUntil(state, () => egg.state === "ripening", 2);
    expect(isTrembling(egg)).toBe(false);
    runFor(state, OOTHECA.hatchSeconds - OOTHECA.trembleSeconds / 2);
    expect(isTrembling(egg)).toBe(true);
    expect(ripeOf(egg)).toBeGreaterThan(0.8);
    runUntil(state, () => oothecasOf(state).length === 0, 2);
    expect(nymphsOf(state).length).toBeGreaterThan(0);
  });
});

describe("her nymphs", () => {
  it("come out one after the other, hop at Seven, then run on and leave the field", () => {
    const { state, egg } = withEgg();
    egg.state = "ripening";
    egg.stateTicks = 100_000;
    runFor(state, TICK_SECONDS * 2);
    const nymphs = nymphsOf(state);
    expect(nymphs.map((nymph) => nymph.delayTicks)).toEqual(
      [...nymphs.map((nymph) => nymph.delayTicks)].sort((a, b) => a - b),
    );
    const [first] = nymphs;
    expect(hopSpeed(first!)).toBeGreaterThan(NYMPH.speed);
    state.player.x = 700;
    runUntil(state, () => first!.state === "running", NYMPH.huntSeconds + 1);
    const aim = { x: first!.aimX, y: first!.aimY };
    runFor(state, 0.5);
    expect([first!.aimX, first!.aimY]).toEqual([aim.x, aim.y]);
    runUntil(state, () => nymphsOf(state).length === 0, 10);
  });

  it("one that touches Seven costs a spot, and then it is gone", () => {
    const { state, egg } = withEgg();
    state.player.immortal = false;
    egg.state = "ripening";
    egg.stateTicks = 100_000;
    runFor(state, TICK_SECONDS * 2);
    const [first] = nymphsOf(state);
    const spots = state.player.spots;
    first!.delayTicks = 0;
    first!.x = state.player.x;
    first!.y = state.player.y + 5;
    runFor(state, TICK_SECONDS * 3);
    expect(state.player.spots).toBe(spots - 1);
    expect(nymphsOf(state)).not.toContain(first);
  });
});
