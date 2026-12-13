import { describe, expect, test } from "vitest";
import { STAG_BEETLE as BOSS, type StagAttack } from "../content/stagbeetle.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import {
  botIgnoresStag,
  isSnapLocked,
  isStagArmored,
  isStagOpen,
  isStagUntouchable,
  snapHurts,
  snapMark,
  stagCry,
  stagDamage,
  stagDusk,
  stagKeep,
  stagLane,
  stagLine,
  stagParts,
} from "./stagbeetle.ts";
import { createState, type GameState, type StagBeetle } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3, 4, 5] as const;

const TOP = BOSS_WAVES.stagbeetle.stagBeetle!.top;

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: StagBeetle } {
  const state = createState(1, BOSS_WAVES.stagbeetle);
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
  return { state, boss };
}

/** A boss fight after the entrance and the cry. */
function afterEntrance(): { state: GameState; boss: StagBeetle } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "walking");
  return { state, boss };
}

/** Takes hit points from him until they are at this part of the full hit points. */
function hurtTo(state: GameState, boss: StagBeetle, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, after his cry of rage. */
function inPhase(phase: 2 | 3 | 4 | 5): { state: GameState; boss: StagBeetle } {
  const { state, boss } = afterEntrance();
  for (const next of PHASE_NUMBERS.filter((each) => each > 1 && each <= phase)) {
    hurtTo(state, boss, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "walking");
  }
  return { state, boss };
}

/** Starts this attack now: he is at the place of it in the order of his phase. */
function startAttack(state: GameState, boss: StagBeetle, attack: StagAttack): void {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly StagAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  runUntil(state, () => boss.state !== "walking", 1);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the stag beetle", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASE_NUMBERS) {
      const attacks: readonly StagAttack[] = BOSS.phases[phase].attacks;
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });

  test("each new phase brings more: the sap, then the rings, then the flight", () => {
    const has = (phase: 1 | 2 | 3 | 4 | 5, attack: StagAttack) =>
      (BOSS.phases[phase].attacks as readonly StagAttack[]).includes(attack);
    expect([has(1, "sap"), has(2, "sap")]).toEqual([false, true]);
    expect([has(2, "rings"), has(3, "rings")]).toEqual([false, true]);
    expect([has(3, "flight"), has(4, "flight")]).toEqual([false, true]);
  });

  test("the first snap shows its mark for at least 0.8 s in each phase", () => {
    for (const phase of PHASE_NUMBERS)
      expect(BOSS.phases[phase].openSeconds).toBeGreaterThanOrEqual(0.8);
  });
});

describe("the entrance of the stag beetle", () => {
  test("he licks the sap, sees Seven, walks to his line and cries out: nothing hurts him before", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "entering");
    // His back is to Seven.
    expect(boss.aimY).toBe(1);
    expect(isStagUntouchable(boss)).toBe(true);
    expect(stagDusk(boss)).toBe(0);
    runUntil(state, () => boss.state === "noticing");
    expect(boss.y).toBe(BOSS.entrance.floorY);
    expect(boss.aimY).toBeLessThan(0);
    runUntil(state, () => boss.state === "rising");
    expect(stagDamage(boss, 10)).toBe(0);
    expect(stagKeep(boss)).toBeNull();
    const events = runUntil(state, () => boss.state === "roaring");
    expect(countOf(events, "boss-roar")).toBe(1);
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(stagCry(boss)).toBe(BOSS.roarSeconds);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "walking");
    expect(stagCry(boss)).toBeNull();
    expect(stagKeep(boss)).toBe(BOSS.walk.keep);
    expect(stagDamage(boss, 10)).toBeCloseTo(10 * BOSS.closedDamage);
  });
});

describe("the snap", () => {
  test("the mark follows Seven, then it is fixed. He misses: his antlers stick, and he takes more damage", () => {
    const { state, boss } = afterEntrance();
    startAttack(state, boss, "snap");
    expect(boss.state).toBe("opening");
    expect(snapMark(boss)).toMatchObject({ x: state.player.x, locked: false });
    state.player.x = 120;
    runUntil(state, () => isSnapLocked(boss));
    expect(snapMark(boss)?.x).toBe(120);
    state.player.x = -300;
    runUntil(state, () => boss.state === "lunging");
    expect(snapMark(boss)).toMatchObject({ x: 120, part: 1, locked: true });
    const events = runUntil(state, () => boss.state === "biting");
    expect(countOf(events, "stag-snap")).toBe(1);
    expect(snapMark(boss)).toBeNull();
    expect(snapHurts(state)).toBe(false);
    const after = runUntil(state, () => boss.state === "stuck");
    expect(countOf(after, "stag-stuck")).toBe(1);
    expect(isStagOpen(boss)).toBe(true);
    expect(stagDamage(boss, 10)).toBeCloseTo(10 * BOSS.openDamage);
    // His antlers do not hurt while they stick.
    expect(stagParts(boss)).toHaveLength(1);
    runUntil(state, () => boss.state === "walking");
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(stagParts(boss)).toHaveLength(2);
  });

  test("the antlers hurt Seven in their reach. Then they do not stick", () => {
    const { state, boss } = afterEntrance();
    startAttack(state, boss, "snap");
    runUntil(state, () => boss.state === "biting");
    expect(snapHurts(state)).toBe(true);
    state.player.immortal = false;
    const { spots } = state.player;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - 1);
    runUntil(state, () => boss.state !== "biting");
    expect(boss.state).toBe("returning");
  });

  test("from phase 3 on, he lunges two times, and only the last one can stick", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "snap");
    const far = () => {
      state.player.x = boss.markX > 0 ? boss.markX - 300 : boss.markX + 300;
    };
    runUntil(state, () => isSnapLocked(boss));
    far();
    runUntil(state, () => boss.state === "biting");
    runUntil(state, () => boss.state !== "biting");
    expect(boss.state).toBe("opening");
    runUntil(state, () => isSnapLocked(boss));
    far();
    runUntil(state, () => boss.state === "stuck");
    expect(boss.fired).toBe(2);
  });
});

describe("the toss", () => {
  test("he hooks the pieces of bark one after the other and throws them at Seven", () => {
    const { state, boss } = afterEntrance();
    startAttack(state, boss, "toss");
    const events = runUntil(state, () => boss.state === "walking");
    expect(countOf(events, "stag-toss")).toBe(BOSS.phases[1].branches);
  });
});

describe("the armor of phase 2", () => {
  test("shots glance off, the weak moments break the plates, at most two of them in one", () => {
    const { state, boss } = inPhase(2);
    expect(boss.plates).toBe(BOSS.armor.plates);
    expect(isStagArmored(boss)).toBe(true);
    expect(stagDamage(boss, 10)).toBeCloseTo(10 * BOSS.armoredDamage);
    const events: SimEvent[] = [];
    // Out of a weak moment, no plate breaks.
    hurt(state, boss, BOSS.armor.plateHitPoints, events);
    expect(boss.plates).toBe(3);
    startAttack(state, boss, "snap");
    runUntil(state, () => isSnapLocked(boss));
    state.player.x = 400;
    runUntil(state, () => boss.state === "stuck");
    expect(isStagArmored(boss)).toBe(false);
    hurt(state, boss, BOSS.armor.plateHitPoints, events);
    expect(boss.plates).toBe(2);
    // The next plate needs some time.
    hurt(state, boss, BOSS.armor.plateHitPoints, events);
    expect(boss.plates).toBe(2);
    const since = state.tick;
    runUntil(state, () => state.tick >= since + BOSS.armor.plateSeconds * TICKS_PER_SECOND);
    hurt(state, boss, 10, events);
    expect(boss.plates).toBe(1);
    expect(countOf(events, "stag-plate")).toBe(2);
  });

  test("at the start of phase 3, the plates that are left break off", () => {
    const { state, boss } = inPhase(2);
    const events = hurtTo(state, boss, BOSS.phases[3].from - 0.001);
    expect(countOf(events, "stag-plate")).toBe(BOSS.armor.plates);
    expect(countOf(events, "boss-rage")).toBe(1);
    expect(boss.plates).toBe(0);
    expect(stagCry(boss)).toBe(BOSS.rageSeconds);
  });

  test("with his broken armor and his broken antler, one drop falls for Seven", () => {
    const { state, boss } = inPhase(2);
    hurtTo(state, boss, BOSS.phases[3].from - 0.001);
    expect(state.loot.map(({ kind }) => kind)).toEqual(["drop"]);
    hurtTo(state, boss, BOSS.phases[4].from - 0.001);
    expect(state.loot).toHaveLength(1);
    hurtTo(state, boss, BOSS.phases[5].from - 0.001);
    expect(state.loot).toHaveLength(2);
  });

  test("no help falls in a game without drops", () => {
    const { state, boss } = inPhase(2);
    state.round.drops = 0;
    hurtTo(state, boss, BOSS.phases[3].from - 0.001);
    expect(state.loot).toHaveLength(0);
  });
});

describe("the rose chafers at his sap", () => {
  const chafersOf = (state: GameState) => state.enemies.filter((enemy) => enemy.kind === "chafer");

  test("none comes in phase 1", () => {
    const { state } = afterEntrance();
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(chafersOf(state)).toHaveLength(0);
  });

  test("from phase 2, a few come while he walks, and the next ones only some time after their death", () => {
    const { state, boss } = inPhase(2);
    runUntil(state, () => chafersOf(state).length > 0, 60);
    expect(boss.state).toBe("walking");
    expect(chafersOf(state)).toHaveLength(BOSS.chafers.count[2]);
    // They drop on Seven when he is under them.
    state.player.x = chafersOf(state)[0]!.x;
    runUntil(state, () => chafersOf(state).some((enemy) => enemy.state === "dropping"), 20);
    expect(chafersOf(state)).toHaveLength(BOSS.chafers.count[2]);
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "chafer");
    const start = state.tick;
    // The time runs in his attacks too: the next ones come in his first walk after it.
    runUntil(state, () => chafersOf(state).length > 0, BOSS.chafers.againSeconds + 12);
    expect(state.tick - start).toBeGreaterThanOrEqual(BOSS.chafers.againSeconds * TICKS_PER_SECOND);
  });
});

describe("the sap", () => {
  test("he flings it up, and heavy drops fall: some at the column of Seven", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "sap");
    const events = runUntil(state, () => boss.state === "flinging");
    expect(countOf(events, "stag-sap")).toBe(1);
    runUntil(state, () => boss.sapLeft <= BOSS.phases[2].drops - 4);
    const drops = state.drops.filter((drop) => drop.look === "sap");
    expect(drops.length).toBeGreaterThanOrEqual(3);
    expect(drops.some((drop) => drop.x === state.player.x)).toBe(true);
    for (const drop of drops) expect(drop.speedX).toBe(0);
  });

  test("the other drops fall by turns at the left and the right half of the field", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "sap");
    runUntil(state, () => boss.state === "flinging");
    const sides: number[] = [];
    runUntil(state, () => {
      const newest = state.drops.at(-1);
      if (newest?.look === "sap" && newest.prevY > 420 && newest.x !== state.player.x) {
        sides.push(Math.sign(newest.x));
      }
      return boss.sapLeft === 0;
    });
    expect(sides).toContain(-1);
    expect(sides).toContain(1);
  });
});

describe("the stamps", () => {
  test("he walks to the middle and stamps: waves run out, by turns with a gap at the left and the right of Seven", () => {
    const { state, boss } = inPhase(3);
    boss.x = 300;
    startAttack(state, boss, "rings");
    runUntil(state, () => boss.state === "rearing");
    expect(boss.x).toBeCloseTo(0, 0);
    const events = runUntil(state, () => boss.state === "walking");
    expect(countOf(events, "stag-stamp")).toBe(2);
    expect(boss.rings).toHaveLength(2);
    const [first, second] = boss.rings.map((ring) => ring.gap - -Math.PI / 2);
    expect(Math.sign(first!)).toBe(-Math.sign(second!));
  });

  test("near a side of the field, the gap is on the side of the middle", () => {
    const { state, boss } = inPhase(3);
    for (const side of [1, -1]) {
      boss.rings = [];
      boss.state = "walking";
      state.player.x = side * 720;
      startAttack(state, boss, "rings");
      runUntil(state, () => boss.rings.length === 2);
      for (const ring of boss.rings) {
        const toSeven = Math.atan2(state.player.y - ring.y, state.player.x - ring.x);
        expect(Math.sign(ring.gap - toSeven)).toBe(-side);
      }
    }
  });

  test("his cry of rage ends his waves and his sap", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "rings");
    runUntil(state, () => boss.rings.length > 0);
    boss.sapLeft = 5;
    hurtTo(state, boss, BOSS.phases[4].from - 0.001);
    expect(boss.rings).toEqual([]);
    expect(boss.sapLeft).toBe(0);
  });
});

describe("the flight", () => {
  test("he flies up, charges along each lane that shows before, and lands over Seven. His back is bare all the time", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "flight");
    expect(boss.state).toBe("unfolding");
    expect(isStagOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "aiming");
    expect(boss.prevX).toBe(boss.x);
    expect(stagLane(boss)).toMatchObject({ charging: false });
    expect(stagLine(boss)).not.toBeNull();
    expect(botIgnoresStag(boss)).toBe(true);
    expect(stagKeep(boss)).toBeNull();
    const lane = stagLane(boss)!;
    // The lane goes through the place of Seven, from out of the field to out of the field.
    expect(Math.abs(lane.from.x)).toBeGreaterThan(FIELD.width / 2);
    const events = runUntil(state, () => boss.state === "charging");
    expect(countOf(events, "stag-charge")).toBe(1);
    expect(stagLane(boss)).toMatchObject({ charging: true, part: 1 });
    runUntil(state, () => boss.state !== "charging");
    // Drops of sap fall behind him.
    expect(state.drops.length).toBeGreaterThanOrEqual(BOSS.phases[4].trail - 1);
    const rest = runUntil(state, () => boss.state === "folding");
    expect(countOf(rest, "stag-charge")).toBe(BOSS.phases[4].lanes - 1);
    expect(countOf(rest, "stag-land")).toBe(1);
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(isStagOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "walking");
    expect(stagLane(boss)).toBeNull();
    expect(stagLine(boss)).toBeNull();
  });

  test("with Seven at the right, he comes from the left", () => {
    const { state, boss } = inPhase(4);
    state.player.x = 300;
    startAttack(state, boss, "flight");
    runUntil(state, () => boss.state === "aiming");
    expect(boss.x).toBeLessThan(0);
    expect(boss.aimX).toBeGreaterThan(0);
  });
});

describe("his phases and his death", () => {
  test("the forest gets darker from phase to phase, slowly in his cry", () => {
    const { state, boss } = afterEntrance();
    expect(stagDusk(boss)).toBe(0);
    for (const phase of [2, 3, 4, 5] as const) {
      const before = stagDusk(boss);
      hurtTo(state, boss, BOSS.phases[phase].from - 0.001);
      expect(stagDusk(boss)).toBeCloseTo(before, 2);
      runUntil(state, () => boss.state === "walking");
      expect(stagDusk(boss)).toBe(BOSS.dusk[phase]);
    }
  });

  test("a new phase at the end of a lane brings him back into the field", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "flight");
    runUntil(state, () => boss.state === "aiming");
    hurtTo(state, boss, BOSS.phases[5].from - 0.001);
    runUntil(state, () => boss.state === "returning");
    expect(Math.abs(boss.x)).toBeLessThan(FIELD.width / 2 - BOSS.walk.edge + 1);
    expect(Math.abs(boss.y)).toBeLessThan(FIELD.height / 2);
  });

  test("his death is a shower of pollen", () => {
    const { state, boss } = inPhase(5);
    hurt(state, boss, boss.hitPoints, []);
    expect(state.showers).toContainEqual(expect.objectContaining({ clumps: BOSS.lootClumps }));
  });
});
