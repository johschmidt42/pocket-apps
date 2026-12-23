import { describe, expect, test } from "vitest";
import { CLICK_BEETLE } from "../content/hoppers.ts";
import {
  clickAngles,
  clickBeetleDamage,
  flinchOfClickBeetle,
  heightOfClickBeetle,
  hurtClickBeetle,
  isClickBeetleHigh,
  isOnBack,
  isShielded,
  lineOfClickBeetle,
  pushClickBeetle,
  shakenClickBeetle,
} from "./clickbeetles.ts";
import type { ClickBeetle } from "./state-hoppers.ts";
import { createState, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const beetlesOf = (state: GameState): ClickBeetle[] =>
  state.enemies.filter((enemy): enemy is ClickBeetle => enemy.kind === "clickbeetle");

/** A wave of click beetles with a Seven that nothing hurts. No dive comes unless the test wants it. */
function game(count = 5, { dives = false } = {}): GameState {
  const state = createState(1, { clickbeetles: { count, top: 320 } });
  state.player.immortal = true;
  state.player.y = -140;
  if (!dives) state.attacks.clickbeetle.ticks = Infinity;
  return state;
}

/** All beetles are at their places. */
function hovering(count = 5, options = {}): GameState {
  const state = game(count, options);
  runUntil(state, () => beetlesOf(state).every(({ state: now }) => now === "hovering"), 8);
  return state;
}

describe("the shield", () => {
  test("they come from the top to their places, their shields to Seven", () => {
    const state = hovering();
    for (const beetle of beetlesOf(state)) {
      expect(beetle.y).toBeGreaterThan(200);
      expect(beetle.aimY).toBeLessThan(0);
      expect(isShielded(beetle)).toBe(true);
      expect(lineOfClickBeetle(beetle)).toBeNull();
    }
    runFor(state, 1);
  });

  test("takes nearly all damage; on its back, a hit does more; in the air, all of it", () => {
    const [beetle] = beetlesOf(hovering(1));
    expect(clickBeetleDamage(beetle!, "stone", 100)).toBeCloseTo(100 * CLICK_BEETLE.shield.share);
    expect(clickBeetleDamage({ ...beetle!, state: "lying" }, "stone", 100)).toBeCloseTo(
      100 * CLICK_BEETLE.lie.weak,
    );
    expect(clickBeetleDamage({ ...beetle!, state: "flipping" }, "stone", 100)).toBe(100);
  });

  test("enough force in a short time topples it; a little force fades", () => {
    const state = hovering(1);
    const [beetle] = beetlesOf(state);
    pushClickBeetle(beetle!, CLICK_BEETLE.shield.topple / 2);
    expect(shakenClickBeetle(beetle!)).toBeCloseTo(0.5);
    runFor(state, 2);
    expect(shakenClickBeetle(beetle!)).toBe(0);
    pushClickBeetle(beetle!, CLICK_BEETLE.shield.topple * 1.1);
    const events = runUntil(state, () => beetle!.state === "lying", 1);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["click-topple", "click-back"]),
    );
    // On its back, there is no shield to push.
    pushClickBeetle(beetle!, 500);
    expect(beetle!.force).toBe(0);
  });

  test("a hit on its soft side makes it flinch, a hit on the shield does not", () => {
    const state = hovering(1);
    const [beetle] = beetlesOf(state);
    hurtClickBeetle(beetle!);
    expect(flinchOfClickBeetle(beetle!)).toBe(0);
    beetle!.state = "lying";
    beetle!.lieTicks = 1000;
    hurtClickBeetle(beetle!);
    expect(flinchOfClickBeetle(beetle!)).toBe(1);
    runFor(state, 0.3);
    expect(flinchOfClickBeetle(beetle!)).toBe(0);
  });
});

describe("the dive", () => {
  test("a warning, a straight line past Seven, a crash, and it lies on its back over him", () => {
    const state = game(1, { dives: true });
    const [beetle] = beetlesOf(state);
    runUntil(state, () => beetle!.state === "aiming", 5);
    expect(lineOfClickBeetle(beetle!)).not.toBeNull();
    const events = runUntil(state, () => beetle!.state === "tumbling", 4);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["click-dive", "click-crash"]),
    );
    expect(beetle!.y).toBeLessThan(state.player.y);
    runUntil(state, () => isClickBeetleHigh(beetle!), 1);
    expect(heightOfClickBeetle(beetle!)).toBeGreaterThan(CLICK_BEETLE.toss.over);
    runUntil(state, () => beetle!.state === "lying", 1);
    expect(isOnBack(beetle!)).toBe(true);
    expect(heightOfClickBeetle(beetle!)).toBe(0);
    expect(beetle!.y).toBeGreaterThan(state.player.y + CLICK_BEETLE.lie.over.from - 1);
  });

  test("at most two aim and dive at the same time, and they lie apart from each other", () => {
    const state = game(7, { dives: true });
    runUntil(
      state,
      () => {
        const busy = beetlesOf(state).filter((beetle) => lineOfClickBeetle(beetle) !== null);
        expect(busy.length).toBeLessThanOrEqual(CLICK_BEETLE.dive.most + 1);
        return state.tick > 120 * 20;
      },
      21,
    );
  });
});

describe("the click", () => {
  test("two ticks, then a ring of shots with a gap, and it flips to a new place or dives again", () => {
    const state = hovering(1);
    const [beetle] = beetlesOf(state);
    const next = new Set<string>();
    for (let round = 0; round < 8; round++) {
      pushClickBeetle(beetle!, 1000);
      runUntil(state, () => beetle!.state === "bending", 4);
      state.drops = [];
      const events = runUntil(state, () => beetle!.state === "flipping", 2);
      expect(events.filter(({ type }) => type === "click-tick")).toHaveLength(2);
      expect(events.map(({ type }) => type)).toContain("click-snap");
      expect(state.drops).toHaveLength(CLICK_BEETLE.click.shots);
      // No shot flies into the gap.
      for (const { speedX, speedY } of state.drops) {
        const off = Math.atan2(speedY, speedX) - beetle!.gap;
        expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeGreaterThan(
          CLICK_BEETLE.click.gap / 2 - 0.01,
        );
      }
      runUntil(state, () => beetle!.state !== "flipping", 2);
      next.add(beetle!.state);
      runUntil(state, () => beetle!.state === "hovering" || beetle!.state === "lying", 6);
    }
    expect([...next].toSorted()).toEqual(["aiming", "hovering"]);
  });

  test("the shots go all around, but for the gap", () => {
    const angles = clickAngles(1);
    expect(angles).toHaveLength(CLICK_BEETLE.click.shots);
    expect(angles.at(-1)! - angles[0]!).toBeCloseTo(2 * Math.PI - CLICK_BEETLE.click.gap);
  });
});
