import { describe, expect, test } from "vitest";
import { ANT_QUEEN as QUEEN, BEARER } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { queenDamage } from "./antqueen.ts";
import { bearersOf, slotOf } from "./bearers.ts";
import { simOf } from "./enemy-kinds.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { damageOf, hurt } from "./hits.ts";
import { createState, type AntQueen, type Bearer, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const queenOf = (state: GameState): AntQueen | undefined =>
  state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen");

/** A fight with the queen at her first place. Nothing can hurt Seven. */
function atFirstPlace(): { state: GameState; queen: AntQueen } {
  const state = createState(1, BOSS_WAVES.antqueen);
  state.player.immortal = true;
  const queen = queenOf(state)!;
  runUntil(state, () => queen.state === "idle");
  return { state, queen };
}

/** A weapon kills `count` of her carriers, as `shotHits` does: the dead carriers leave the list. */
function killCarriers(state: GameState, count: number): void {
  for (const bearer of bearersOf(state).slice(0, count)) {
    expect(hurt(state, bearer, BEARER.hitPoints + 1, [])).toBe(true);
    state.enemies.splice(state.enemies.indexOf(bearer), 1);
  }
}

/** The speed of her flight that just started. */
function flightSpeed(queen: AntQueen): number {
  const distance = Math.hypot(queen.toX - queen.fromX, queen.toY - queen.fromY);
  return distance / (queen.flightTicks / TICKS_PER_SECOND);
}

describe("the carriers of the ant queen", () => {
  test("carry her at the corners of her leaf, and do not hurt Seven", () => {
    const { state, queen } = atFirstPlace();
    const carriers = bearersOf(state);
    expect(carriers).toHaveLength(4);
    for (const carrier of carriers) {
      const corner = slotOf(carrier.slot);
      expect(carrier.x).toBeCloseTo(queen.x + corner.x);
      expect(carrier.y).toBeCloseTo(queen.y + corner.y);
    }
    expect(simOf("bearer").harmless?.(carriers[0]!)).toBe(true);
    expect(() => slotOf(4)).toThrow();
  });

  test("take no damage in her entrance and her cries: they cannot fall before she fights", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    const queen = queenOf(state)!;
    runUntil(state, () => queen.state === "roaring");
    const [carrier] = bearersOf(state);
    expect(damageOf(carrier!, "stone", 10)).toBe(0);
    expect(simOf("bearer").gasProof?.(carrier!)).toBe(true);
    expect(simOf("bearer").botIgnores?.(carrier!)).toBe(true);
    runUntil(state, () => queen.state === "flying");
    runUntil(state, () => !carrier!.shielded);
    expect(damageOf(carrier!, "stone", 10)).toBe(10);
  });

  test("beat their wings faster while she aims and rams", () => {
    const { state, queen } = atFirstPlace();
    hurt(state, queen, queen.hitPoints - QUEEN.hitPoints * 0.6, []);
    runUntil(state, () => queen.state === "aiming");
    runUntil(state, () => bearersOf(state)[0]!.state === "rushing");
    runUntil(state, () => queen.state === "idle");
    expect(bearersOf(state)[0]!.state).toBe("carrying");
  });

  test("a new carrier comes for a dead one after a while: the player must kill all four fast", () => {
    const { state } = atFirstPlace();
    const [first] = bearersOf(state);
    const empty = first!.slot;
    killCarriers(state, 1);
    const start = state.tick;
    runUntil(state, () => bearersOf(state).length === 4);
    expect((state.tick - start) / TICKS_PER_SECOND).toBeCloseTo(QUEEN.replaceSeconds, 1);
    const fresh = bearersOf(state).find((carrier) => carrier.slot === empty);
    expect(fresh!.state).toBe("arriving");
  });

  test("with fewer carriers, she flies slower", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "flying");
    expect(flightSpeed(queen)).toBeCloseTo(QUEEN.phases[1].flySpeed, -1);
    killCarriers(state, 3);
    runUntil(state, () => queen.state === "idle");
    runUntil(state, () => queen.state === "flying");
    expect(flightSpeed(queen)).toBeCloseTo(QUEEN.phases[1].flySpeed * QUEEN.oneCarrierSpeed, -1);
  });

  test("without carriers, she falls and lies stunned: harmless, and each hit does much damage, until new carriers lift her", () => {
    const { state, queen } = atFirstPlace();
    killCarriers(state, 4);
    runUntil(state, () => queen.state === "falling");
    expect(simOf("antqueen").harmless?.(queen)).toBe(true);
    runUntil(state, () => queen.state === "stunned");
    expect(queen.y).toBeCloseTo(QUEEN.fallY);
    expect(queenDamage(queen, 10)).toBeCloseTo(10 * QUEEN.stunDamage);
    // New carriers come from the top.
    const arriving = bearersOf(state);
    expect(arriving).toHaveLength(4);
    expect(arriving.every((carrier) => carrier.state === "arriving")).toBe(true);
    runUntil(state, () => queen.state === "flying");
    expect(bearersOf(state).every((carrier) => carrier.state === "carrying")).toBe(true);
  });

  test("when a weapon kills her new carriers too, she stays down, and more carriers come", () => {
    const { state, queen } = atFirstPlace();
    killCarriers(state, 4);
    runUntil(state, () => queen.state === "stunned");
    killCarriers(state, 4);
    const ticks = state.tick;
    // Her stun starts again at its end.
    runUntil(state, () => queen.stateTicks === 1 && state.tick > ticks + TICKS_PER_SECOND);
    expect(queen.state).toBe("stunned");
    expect(bearersOf(state)).toHaveLength(4);
  });

  test("fly up and away when she dies: then the fight is won", () => {
    const { state, queen } = atFirstPlace();
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "soldier");
    expect(hurt(state, queen, queen.hitPoints + 1, [])).toBe(true);
    state.enemies.splice(state.enemies.indexOf(queen), 1);
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "fleeing"));
    expect(bearersOf(state)).toHaveLength(0);
    const carrier = state.enemies.find((enemy): enemy is Bearer => enemy.kind === "bearer");
    expect(simOf("bearer").botIgnores?.(carrier!)).toBe(true);
    runUntil(state, () => state.over === "won");
  });

  test("let drops of acid fall from her in her flights, straight down", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "flying");
    state.drops = [];
    runUntil(state, () => state.drops.length > 0);
    const [drop] = state.drops;
    expect(drop!.speedX).toBeCloseTo(0);
    expect(drop!.speedY).toBeCloseTo(-QUEEN.eggSpeed);
  });
});
