import { describe, expect, test } from "vitest";
import { WASP_QUEEN as BOSS, type WaspAttack } from "../content/waspqueen.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type PaperWall, type WaspQueen } from "./state.ts";
import { runUntil } from "./testing.ts";
import { livingGuards } from "./wasp-guard.ts";
import {
  botIgnoresWaspQueen,
  hallGloom,
  isFeint,
  isOutOfBreath,
  isParrying,
  isUnderCap,
  isWaspHarmless,
  isWaspUntouchable,
  waspLane,
  waspQueenDamage,
  waspQueenKeep,
  waspQueenLine,
  waspQueenParts,
} from "./waspqueen.ts";

const PHASE_NUMBERS = [1, 2, 3, 4, 5] as const;
type Phase = (typeof PHASE_NUMBERS)[number];

/** The boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: WaspQueen } {
  const state = createState(1, BOSS_WAVES.waspqueen);
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen")!;
  return { state, boss };
}

/** The fight in a phase: she hovers at her line. */
function inPhase(phase: Phase): { state: GameState; boss: WaspQueen } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "hovering");
  boss.phase = phase;
  boss.hitPoints = BOSS.hitPoints * (BOSS.phases[phase].from - 0.01);
  return { state, boss };
}

/** Starts this attack now. */
function startAttack(state: GameState, boss: WaspQueen, attack: WaspAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly WaspAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "hovering", 1);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the wasp queen", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASE_NUMBERS) {
      const attacks: readonly WaspAttack[] = BOSS.phases[phase].attacks;
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });

  test("each phase starts with its own idea, and each combo ends with a lunge", () => {
    expect(PHASE_NUMBERS.map((phase) => BOSS.phases[phase].attacks[0])).toEqual([
      "combo",
      "cells",
      "walls",
      "guard",
      "cells",
    ]);
    for (const phase of PHASE_NUMBERS) expect(BOSS.phases[phase].combo.at(-1)).toBe("lunge");
  });
});

describe("the entrance of the wasp queen", () => {
  test("she cuts her cap open, climbs out, salutes and cries: nothing can hurt her or Seven", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "entering");
    expect(isUnderCap(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "hovering");
    for (const type of ["cut", "emerge", "salute"] as const)
      expect(countOf(events, `wasp-queen-${type}`)).toBe(1);
    expect(countOf(events, "boss-roar")).toBe(1);
    const again = fight();
    for (const moment of ["noticing", "rising", "saluting", "roaring"] as const) {
      runUntil(again.state, () => again.boss.state === moment);
      expect(isWaspUntouchable(again.boss)).toBe(true);
      expect(isWaspHarmless(again.boss)).toBe(true);
      expect(waspQueenDamage(again.boss, 10)).toBe(0);
      expect(botIgnoresWaspQueen(again.boss)).toBe(true);
    }
    expect(cryLengthOf(again.boss)).toBe(BOSS.roarSeconds);
  });
});

describe("the duel", () => {
  test("a lane shows through Seven, then it is fixed, and she shoots along it", () => {
    const { state, boss } = inPhase(1);
    state.player.x = 200;
    expect(waspLane(boss)).toBeNull();
    expect(waspQueenLine(boss)).toBeNull();
    expect(countOf(startAttack(state, boss, "combo"), "wasp-queen-guard")).toBe(1);
    expect(waspLane(boss)).toMatchObject({ locked: false, feint: false, lunging: false });
    runUntil(state, () => waspLane(boss)!.locked, 2);
    const before = { aimX: boss.aimX, aimY: boss.aimY };
    state.player.x = -300;
    runUntil(state, () => boss.state === "lunging", 1);
    expect(waspQueenLine(boss)).toMatchObject(before);
    expect(waspQueenKeep(boss)).toBeNull();
    // Her sting is in front of her.
    const [sting] = waspQueenParts(boss);
    expect((sting!.x - boss.x) * boss.aimX + (sting!.y - boss.y) * boss.aimY).toBeGreaterThan(90);
    const { y } = boss;
    runUntil(state, () => boss.state === "recovering", 1);
    expect(boss.y).toBeLessThan(y - 250);
  });

  test("a feint only twitches: its lane is no danger", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "combo");
    runUntil(state, () => boss.state === "aiming" && isFeint(boss), 8);
    expect(waspLane(boss)!.feint).toBe(true);
    expect(waspQueenLine(boss)).toBeNull();
    const { x, y } = boss;
    const events = runUntil(state, () => boss.state === "feinting", 2);
    expect(countOf(events, "wasp-queen-feint")).toBe(1);
    runUntil(state, () => boss.state !== "feinting", 1);
    expect(Math.hypot(boss.x - x, boss.y - y)).toBeLessThan(80);
  });

  test("after a full combo she flies back and is out of breath: she takes more damage", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "combo");
    const events = runUntil(state, () => boss.state === "returning", 10);
    expect(countOf(events, "wasp-queen-lunge")).toBe(3);
    expect(isWaspHarmless(boss)).toBe(true);
    expect(waspQueenDamage(boss, 10)).toBeCloseTo(10 * BOSS.closedDamage);
    runUntil(state, () => isOutOfBreath(boss), 2);
    expect(boss.y).toBeGreaterThan(100);
    expect(waspQueenDamage(boss, 10)).toBeCloseTo(10 * BOSS.openDamage);
    runUntil(state, () => boss.state === "hovering", BOSS.breath.comboSeconds + 0.1);
  });

  test("she shoots her fans of stings", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "volley");
    const events = runUntil(state, () => boss.state === "hovering", 5);
    expect(countOf(events, "wasp-queen-volley")).toBe(BOSS.phases[1].fans);
  });
});

describe("the parry", () => {
  test("each hit comes back as a sting, but not faster than her hand", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "parry");
    runUntil(state, () => isParrying(boss), 1);
    state.drops = [];
    expect(waspQueenDamage(boss, 10)).toBe(0);
    expect(botIgnoresWaspQueen(boss)).toBe(true);
    const events: SimEvent[] = [];
    hurt(state, boss, 10, events);
    hurt(state, boss, 10, events);
    expect(countOf(events, "wasp-queen-riposte")).toBe(1);
    expect(state.drops).toHaveLength(1);
    expect(state.drops[0]!.speedY).toBeLessThan(0);
    runUntil(state, () => !isParrying(boss), 2);
    expect(boss.state).toBe("hovering");
  });

  test("if nobody shoots at it, she drops her guard: a short weak moment", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "parry");
    runUntil(state, () => isOutOfBreath(boss), 3);
    expect(boss.breathTicks).toBeLessThan(BOSS.breath.comboSeconds * TICKS_PER_SECOND);
  });
});

describe("the hall plays along", () => {
  test("she conducts the cells, and fences while they burst", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "cells");
    runUntil(state, () => boss.state === "hovering", 2);
    expect(boss.dance).not.toBeNull();
    runUntil(state, () => boss.state === "aiming", 3);
    expect(boss.cells.length).toBeGreaterThan(20);
  });

  test("she builds two walls from side to side, and her lunge tears them", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "walls");
    const events = runUntil(state, () => boss.state === "hovering", 6);
    expect(countOf(events, "wasp-queen-build")).toBe(22);
    const papers = () =>
      state.enemies.filter((enemy): enemy is PaperWall => enemy.kind === "paperwall");
    expect(papers()).toHaveLength(22);
    boss.phase = 1;
    boss.attackTicks = 1;
    boss.attacks = 0;
    runUntil(state, () => papers().length < 22, 4);
    expect(boss.state).toBe("lunging");
    runUntil(state, () => papers().length === 0, 12);
  });

  test("her guard climbs out of the cells around her; a living guard is not called again", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "guard");
    expect(boss.cells).toHaveLength(8);
    expect(livingGuards(state)).toHaveLength(8);
    runUntil(state, () => boss.state === "hovering", 4);
    startAttack(state, boss, "guard");
    expect(livingGuards(state)).toHaveLength(8);
    expect(boss.formation).toBe("fan");
  });

  test("the death of the last wasp of her guard shocks her", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "guard");
    runUntil(state, () => livingGuards(state).every((guard) => guard.state === "flying"), 5);
    boss.state = "hovering";
    boss.attackTicks = 1000;
    for (const guard of livingGuards(state)) {
      expect(isOutOfBreath(boss)).toBe(false);
      hurt(state, guard, 1000, []);
      state.enemies = state.enemies.filter((enemy) => enemy.id !== guard.id);
    }
    expect(isOutOfBreath(boss)).toBe(true);
  });
});

describe("her phases", () => {
  test("a new phase starts with a cry of rage. It ends the pattern and, in phase 3 and 5, a drop falls", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "hovering");
    const events: SimEvent[] = [];
    const helps: boolean[] = [];
    for (const phase of [2, 3, 4, 5] as const) {
      startAttack(state, boss, "combo");
      const before = events.length;
      const loot = state.loot.length;
      hurt(state, boss, boss.hitPoints - BOSS.hitPoints * BOSS.phases[phase].from + 1, events);
      expect(boss.phase).toBe(phase);
      expect(boss.state).toBe("raging");
      expect(boss.dance).toBeNull();
      expect(events.slice(before).some((event) => event.type === "boss-rage")).toBe(true);
      helps.push(state.loot.length > loot);
      runUntil(state, () => boss.state === "hovering", 3);
    }
    expect(helps).toEqual([false, true, false, true]);
  });

  test("the hall gets darker, and in the last phase the day comes in", () => {
    const { boss } = fight();
    const gloom = PHASE_NUMBERS.map((phase) => hallGloom({ ...boss, phase, state: "hovering" }));
    expect(gloom).toEqual(PHASE_NUMBERS.map((phase) => BOSS.gloom[phase]));
    expect(hallGloom({ ...boss, phase: 5, state: "raging", stateTicks: 0 })).toBe(BOSS.gloom[4]);
    expect(hallGloom(boss)).toBe(BOSS.gloom[1]);
  });

  test("she stays in the field", () => {
    const { state, boss } = inPhase(5);
    for (let tick = 0; tick < 20; tick++) {
      state.player.x = tick % 2 === 0 ? -760 : 760;
      state.player.y = -400;
      boss.attackTicks = Math.min(boss.attackTicks, 1);
      const until = state.tick + TICKS_PER_SECOND;
      runUntil(state, () => state.tick >= until, 2);
      expect(Math.abs(boss.x)).toBeLessThan(FIELD.width / 2);
      expect(Math.abs(boss.y)).toBeLessThan(FIELD.height / 2);
    }
  });
});
