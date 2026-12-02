import { describe, expect, test } from "vitest";
import { ANT_QUEEN as QUEEN, SOLDIER } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { antQueenCry, isQueenOpen, queenDamage } from "./antqueen.ts";
import { bossBar } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { damageOf, hurt } from "./hits.ts";
import { specialHits } from "./specials.ts";
import { createState, type AntQueen, type GameState, type Soldier } from "./state.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.antqueen.antQueen!.top;

const queenOf = (state: GameState): AntQueen =>
  state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
const soldiersOf = (state: GameState): Soldier[] =>
  state.enemies.filter((enemy): enemy is Soldier => enemy.kind === "soldier");

/** A fight with the queen. Nothing can hurt Seven. */
function fight(): { state: GameState; queen: AntQueen } {
  const state = createState(1, BOSS_WAVES.antqueen);
  state.player.immortal = true;
  return { state, queen: queenOf(state) };
}

/** A fight after her entrance: she waits for her first attack. */
function afterEntrance(): { state: GameState; queen: AntQueen } {
  const { state, queen } = fight();
  runUntil(state, () => queen.state === "idle");
  return { state, queen };
}

/** Takes hit points from her until her hit points are at this part of the full hit points. */
function hurtTo(state: GameState, queen: AntQueen, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, queen, queen.hitPoints - QUEEN.hitPoints * part, events);
  return events;
}

describe("the ant queen", () => {
  test("is carried in from the top, cries out, and then waits: nothing hurts her before", () => {
    const { state, queen } = fight();
    expect(state.enemies).toHaveLength(1);
    const events = runUntil(state, () => queen.state === "roaring");
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(queen.y).toBeCloseTo(TOP);
    expect(queenDamage(queen, 10)).toBe(0);
    expect(damageOf(queen, "blast", 50)).toBe(0);
    expect(antQueenCry(queen)).toBe(QUEEN.roarSeconds);
    // The displays show her bar and her name card from her roar on.
    expect(bossBar(state)).toMatchObject({ boss: "antqueen", life: 100, card: true });
    runUntil(state, () => queen.state === "idle");
    expect(antQueenCry(queen)).toBeNull();
    expect(queenDamage(queen, 10)).toBeCloseTo(10 * QUEEN.closedDamage);
  });

  test("bends her back part before she sprays a sweep of acid at Seven: its open skin is her weak spot", () => {
    const { state, queen } = afterEntrance();
    runUntil(state, () => queen.state === "bending");
    expect(isQueenOpen(queen)).toBe(true);
    expect(queenDamage(queen, 10)).toBeCloseTo(10 * QUEEN.openDamage);
    expect(state.drops).toHaveLength(0);
    runUntil(state, () => queen.state === "idle");
    expect(state.drops).toHaveLength(QUEEN.phases[1].shots);
    // The sweep goes from one side to the other: the drops fly in different directions, all down at Seven.
    const angles = state.drops.map((drop) => Math.atan2(drop.speedY, drop.speedX));
    expect(new Set(angles.map((angle) => angle.toFixed(3))).size).toBe(QUEEN.phases[1].shots);
    expect(state.drops.every((drop) => drop.speedY < 0)).toBe(true);
  });

  test("cries out and commands her soldiers by turns, and only while fewer of them live", () => {
    const { state, queen } = afterEntrance();
    const events = runUntil(state, () => queen.state === "commanding");
    expect(events.some((event) => event.type === "boss-call")).toBe(true);
    expect(antQueenCry(queen)).toBe(QUEEN.commandSeconds);
    // Her cry that commands shields her, as her other cries.
    expect(queenDamage(queen, 10)).toBe(0);
    expect(soldiersOf(state)).toHaveLength(QUEEN.phases[1].soldiers);
    // Her next attacks are sprays while her soldiers live.
    runUntil(state, () => queen.state === "idle");
    runUntil(state, () => queen.state === "bending");
    runUntil(state, () => queen.state === "idle");
    runUntil(state, () => queen.state === "bending");
    expect(soldiersOf(state)).toHaveLength(QUEEN.phases[1].soldiers);
  });

  test("lets her soldiers fly out, aim, dive at Seven, and come back from the top", () => {
    const { state, queen } = afterEntrance();
    runUntil(state, () => queen.state === "commanding");
    const [first] = soldiersOf(state);
    runUntil(state, () => first!.state === "aiming");
    expect(first!.y).toBeCloseTo(SOLDIER.placeY);
    state.player.x = first!.x;
    runUntil(state, () => first!.state === "diving");
    // It dives at Seven: straight down to him.
    expect(first!.aimY).toBeLessThan(-0.9);
    runUntil(state, () => first!.state === "returning");
    expect(first!.y).toBeGreaterThan(FIELD.height / 2);
    runUntil(state, () => first!.state === "aiming");
    expect(first!.dives).toBeGreaterThan(0);
  });

  test("glides to and fro from phase 2 on, and sprays two crossing sweeps in phase 3", () => {
    const { state, queen } = afterEntrance();
    const events = hurtTo(state, queen, 0.6);
    expect(queen.phase).toBe(2);
    expect(queen.state).toBe("raging");
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    let farthest = 0;
    runUntil(state, () => {
      farthest = Math.max(farthest, Math.abs(queen.x));
      return state.tick > 25 * TICKS_PER_SECOND;
    });
    expect(farthest).toBeGreaterThan(QUEEN.glideX * 0.8);
    runUntil(state, () => queen.state === "idle");
    hurtTo(state, queen, 0.3);
    expect(queen.phase).toBe(3);
    runUntil(state, () => queen.state === "bending");
    state.drops = [];
    runUntil(state, () => queen.state === "idle");
    expect(state.drops).toHaveLength(2 * QUEEN.phases[3].shots);
  });

  test("takes no damage from a chestnut rocket in her cries, and the silk of a silk bomb does not wrap her then", () => {
    const { state, queen } = fight();
    const shotAt = (kind: "rocket" | "silk") => ({
      kind,
      x: queen.x,
      y: queen.y,
      prevX: queen.x,
      prevY: queen.y,
      startY: queen.y - 2000,
      speedY: 0,
      age: 100000,
    });
    for (const cry of ["roaring", "commanding"] as const) {
      runUntil(state, () => queen.state === cry, 60);
      const full = queen.hitPoints;
      state.specials.push(shotAt("rocket"));
      specialHits(state, []);
      expect(queen.hitPoints).toBe(full);
      state.specials.push(shotAt("silk"));
      specialHits(state, []);
      expect(state.cocoons.filter((cocoon) => cocoon.id === queen.id)).toHaveLength(0);
    }
    // When she waits, a blast hurts her armor.
    runUntil(state, () => queen.state === "idle");
    expect(damageOf(queen, "blast", 50)).toBeCloseTo(50 * QUEEN.closedDamage);
  });

  test("bursts into a shower of pollen and a weapon capsule when she dies", () => {
    const { state, queen } = afterEntrance();
    state.loot = [];
    expect(hurt(state, queen, queen.hitPoints + 1, [])).toBe(true);
    expect(state.loot.filter((loot) => loot.kind === "capsule").length).toBeGreaterThanOrEqual(1);
    expect(state.loot.filter((loot) => loot.kind === "pollen").length).toBeGreaterThanOrEqual(
      QUEEN.lootClumps,
    );
  });
});
