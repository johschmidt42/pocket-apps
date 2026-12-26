import { describe, expect, test } from "vitest";
import { ANT_QUEEN as QUEEN, BEARER } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { queenDamage } from "./antqueen.ts";
import { bearersOf, slotOf } from "./bearers.ts";
import { simOf } from "./enemy-kinds.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { damageOf, hurt } from "./hits.ts";
import { createState, type AntQueen, type Bearer, type GameState } from "./state.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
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
    expect(hurt(state, bearer, BEARER.hitPoints / BEARER.armor + 1, [])).toBe(true);
    state.enemies.splice(state.enemies.indexOf(bearer), 1);
  }
}

/** The speed of her flight that just started. */
function flightSpeed(queen: AntQueen): number {
  const distance = Math.hypot(queen.toX - queen.fromX, queen.toY - queen.fromY);
  return distance / (queen.flightTicks / TICKS_PER_SECOND);
}

/** Under the field: where she falls out and where she comes up again. */
const UNDER_FIELD = -FIELD.height / 2;

describe("the carriers of the ant queen", () => {
  test("carry her at the corners of her leaf, and do not hurt Seven", () => {
    const { state, queen } = atFirstPlace();
    const carriers = bearersOf(state);
    expect(carriers).toHaveLength(4);
    // Each carrier is at its corner of her leaf, as far from her as the content says.
    for (const carrier of carriers) {
      const corner = slotOf(carrier.slot);
      const distance = Math.hypot(carrier.x - queen.x, carrier.y - queen.y);
      expect(distance).toBeCloseTo(Math.hypot(corner.x, corner.y));
    }
    expect(() => slotOf(4)).toThrow();
  });

  test("hurt Seven when he touches them, as any enemy, but not while nothing hurts her", () => {
    const { state } = atFirstPlace();
    const [carrier] = bearersOf(state);
    expect(simOf("bearer").harmless?.(carrier!)).toBe(false);
    carrier!.harmless = true;
    expect(simOf("bearer").harmless?.(carrier!)).toBe(true);
  });

  test("a new carrier comes for a dead one after a while, and flies in from the top to its place", () => {
    const { state } = atFirstPlace();
    const [first] = bearersOf(state);
    const empty = first!.slot;
    killCarriers(state, 1);
    const start = state.tick;
    runUntil(state, () => bearersOf(state).length === 4);
    expect((state.tick - start) / TICKS_PER_SECOND).toBeCloseTo(QUEEN.replaceSeconds, 1);
    const fresh = bearersOf(state).find((carrier) => carrier.slot === empty)!;
    expect(fresh.state).toBe("arriving");
    expect(fresh.y).toBeGreaterThan(FIELD.height / 2);
    runUntil(state, () => fresh.state !== "arriving");
    const corner = slotOf(empty);
    const queen = queenOf(state)!;
    expect(Math.hypot(fresh.x - queen.x, fresh.y - queen.y)).toBeCloseTo(
      Math.hypot(corner.x, corner.y),
    );
  });

  test("tilt with her leaf into her flight, and keep to its corners", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "flying" && Math.abs(queen.tilt) > 0.1);
    // She flies to the right: she tilts to the right (clockwise), and the other way to the left.
    expect(Math.sign(queen.tilt)).toBe(-Math.sign(queen.x - queen.prevX));
    expect(Math.abs(queen.tilt)).toBeLessThanOrEqual(QUEEN.tiltMost);
    for (const carrier of bearersOf(state)) {
      const corner = slotOf(carrier.slot);
      const cos = Math.cos(queen.tilt);
      const sin = Math.sin(queen.tilt);
      expect(carrier.x).toBeCloseTo(queen.x + corner.x * cos - corner.y * sin);
      expect(carrier.y).toBeCloseTo(queen.y + corner.x * sin + corner.y * cos);
    }
  });

  test("tilt to the side of her ram while she aims", () => {
    const { state, queen } = atFirstPlace();
    hurt(state, queen, queen.hitPoints - QUEEN.hitPoints * 0.6, []);
    runUntil(state, () => queen.state === "aiming");
    state.player.x = queen.x + 600;
    runUntil(state, () => queen.state === "ramming");
    expect(queen.tilt).toBeLessThan(-0.1);
  });

  test("wear armor: it takes most of the force of a hit, with sparks", () => {
    const { state } = atFirstPlace();
    const [carrier] = bearersOf(state);
    expect(damageOf(carrier!, "stone", 10)).toBeCloseTo(10 * BEARER.armor);
    expect(simOf("bearer").sparks?.(carrier!)).toBe(true);
  });

  test("take no damage in her entrance and her cries: they cannot fall before she fights", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    const queen = queenOf(state)!;
    runUntil(state, () => queen.state === "roaring");
    const [carrier] = bearersOf(state);
    expect(damageOf(carrier!, "stone", 10)).toBe(0);
    expect(simOf("bearer").gasProof?.(carrier!)).toBe(true);
    expect(simOf("bearer").silkProof?.(carrier!)).toBe(true);
    // The bot aims at her, never at her carriers: their armor would take its stones.
    expect(simOf("bearer").botIgnores?.(carrier!)).toBe(true);
    runUntil(state, () => queen.state === "flying");
    runUntil(state, () => !carrier!.shielded);
    expect(damageOf(carrier!, "stone", 10)).toBeCloseTo(10 * BEARER.armor);
  });

  test("beat their wings faster while she aims and rams", () => {
    const { state, queen } = atFirstPlace();
    hurt(state, queen, queen.hitPoints - QUEEN.hitPoints * 0.6, []);
    runUntil(state, () => queen.state === "aiming");
    runUntil(state, () => bearersOf(state)[0]!.state === "rushing");
    runUntil(state, () => queen.state === "idle");
    expect(bearersOf(state)[0]!.state).toBe("carrying");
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

  test("without carriers, she falls out of the field at the bottom, and after a moment she comes up from the bottom with four new carriers", () => {
    const { state, queen } = atFirstPlace();
    killCarriers(state, 4);
    const events = runUntil(state, () => queen.state === "falling");
    // The sound hears that her last carrier is down, once.
    expect(events.filter((event) => event.type === "carriers-down")).toHaveLength(1);
    // She falls through the place of Seven: her body does not hurt him then.
    expect(simOf("antqueen").harmless?.(queen)).toBe(true);
    const start = queen.y;
    runUntil(state, () => queen.state === "away");
    expect(queen.y).toBeLessThan(UNDER_FIELD - QUEEN.radius);
    expect(queen.y).toBeLessThan(start);
    // Out of the field, nothing hurts her.
    expect(queenDamage(queen, 10)).toBe(0);
    const away = state.tick;
    runUntil(state, () => queen.state === "rising");
    expect((state.tick - away) / TICKS_PER_SECOND).toBeCloseTo(QUEEN.awaySeconds, 1);
    expect(queen.y).toBeLessThan(UNDER_FIELD);
    // First she peeks in at the bottom edge: her warning. Her body does not hurt Seven yet.
    expect(simOf("antqueen").harmless?.(queen)).toBe(true);
    expect(bearersOf(state)).toHaveLength(4);
    // Nothing hurts her new carriers while they bring her back: else she would fall again at once.
    runUntil(state, () => bearersOf(state)[0]!.shielded);
    expect(damageOf(bearersOf(state)[0]!, "stone", 10)).toBe(0);
    // Then they fly her up: she and her carriers hurt Seven (the user's wish).
    runUntil(state, () => !simOf("antqueen").harmless?.(queen));
    expect(queen.state).toBe("rising");
    runUntil(state, () => !simOf("bearer").harmless?.(bearersOf(state)[0]!));
    expect(queen.state).toBe("rising");
    expect(bearersOf(state)[0]!.shielded).toBe(true);
    runUntil(state, () => queen.state === "idle");
    expect(queen.y).toBeGreaterThan(QUEEN.placeLow - 1);
    expect(simOf("antqueen").harmless?.(queen)).toBe(false);
  });

  test("her fall takes a tenth of the hit points of her phase, once", () => {
    const { state, queen } = atFirstPlace();
    const before = queen.hitPoints;
    killCarriers(state, 3);
    step(state, NO_INPUT);
    expect(queen.hitPoints).toBe(before);
    killCarriers(state, 1);
    runUntil(state, () => queen.state === "falling");
    const phase = QUEEN.hitPoints * (1 - QUEEN.phases[2].from);
    expect(before - queen.hitPoints).toBeCloseTo(phase * 0.1);
    // She flinches: the player sees that it hurt her.
    expect(queen.hitTicks).toBeGreaterThan(0);
    const after = queen.hitPoints;
    runUntil(state, () => queen.state === "idle");
    expect(queen.hitPoints).toBe(after);
  });

  test("her fall can start her next phase: she cries out, falls on, and loses nothing more", () => {
    const { state, queen } = atFirstPlace();
    queen.hitPoints = QUEEN.hitPoints * QUEEN.phases[2].from + 1;
    killCarriers(state, 4);
    const events = runUntil(state, () => queen.state === "raging");
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(queen.phase).toBe(2);
    const after = queen.hitPoints;
    runUntil(state, () => queen.state === "falling");
    runUntil(state, () => queen.state === "away");
    expect(queen.hitPoints).toBe(after);
  });

  test("her fall never kills her", () => {
    const { state, queen } = atFirstPlace();
    queen.phase = 5;
    queen.hitPoints = 3;
    killCarriers(state, 4);
    runUntil(state, () => queen.state === "falling");
    expect(queen.hitPoints).toBe(1);
  });

  test("after a cry of rage in her fall, she falls on", () => {
    const { state, queen } = atFirstPlace();
    killCarriers(state, 4);
    runUntil(state, () => queen.state === "falling");
    hurt(state, queen, queen.hitPoints - QUEEN.hitPoints * 0.6, []);
    expect(queen.state).toBe("raging");
    runUntil(state, () => queen.state !== "raging");
    expect(queen.state).toBe("falling");
    runUntil(state, () => queen.state === "away");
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
    // A carrier that flies away does not hurt Seven.
    expect(simOf("bearer").harmless?.(carrier!)).toBe(true);
    runUntil(state, () => state.over === "won");
  });

  test("let drops of acid fall from her in her flights, straight down", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "flying");
    state.drops = [];
    runUntil(state, () => state.drops.length > 0);
    const [drop] = state.drops;
    expect(drop!.speedX).toBeCloseTo(0);
    expect(drop!.speedY).toBeCloseTo(-QUEEN.dripSpeed);
  });
});
