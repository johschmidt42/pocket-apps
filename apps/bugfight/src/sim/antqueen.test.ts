import { describe, expect, test } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import {
  ANT_QUEEN as QUEEN,
  SOLDIER,
  SQUAD_KINDS,
  type PhaseNumber,
  type QueenAttack,
  type SquadKind,
} from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import {
  antQueenAlarm,
  antQueenCry,
  isQueenHarmless,
  isQueenPeeking,
  isQueenOpen,
  queenDamage,
  queenKeep,
  queenLine,
  queenPlace,
  queenSeat,
  smashMark,
  whirlWarning,
} from "./antqueen.ts";
import { bossBar } from "./boss-bar.ts";
import { lineOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { damageOf, hurt, playerHits } from "./hits.ts";
import { freeTurn, newSoldier } from "./soldiers.ts";
import { specialHits } from "./specials.ts";
import { createState, type AntQueen, type GameState, type Soldier } from "./state.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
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

/** A fight after her entrance and her first flight: she waits at her first place for her first attack. */
function atFirstPlace(): { state: GameState; queen: AntQueen } {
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

/**
 * Takes hit points from her, phase by phase, until her phase `phase` starts: one hit starts one phase at most. After
 * each cry of rage, she goes on.
 */
function hurtToPhase(state: GameState, queen: AntQueen, phase: PhaseNumber): void {
  for (let next = queen.phase + 1; next <= phase; next++) {
    hurtTo(state, queen, QUEEN.phases[next as PhaseNumber].from - 0.02);
    expect(queen.phase).toBe(next);
    runUntil(state, () => queen.state !== "raging");
  }
}

/** The state at the start of each attack. */
const STARTS: Record<QueenAttack, string> = {
  fan: "bending",
  ring: "swelling",
  ram: "aiming",
  command: "commanding",
  smash: "aiming",
  whirl: "winding",
};

/** The states at the start of her attacks `from` to `from + count` in the order of a phase. */
function orderOf(phase: PhaseNumber, from: number, count: number): string[] {
  const { attacks } = QUEEN.phases[phase];
  return Array.from(
    { length: count },
    (_, index) => STARTS[attacks[(from + index) % attacks.length]!],
  );
}

/** The states of her attacks, in their order, until `count` attacks came. Seven keeps her soldiers away. */
function attackOrder(state: GameState, queen: AntQueen, count: number): string[] {
  const starts = ["bending", "swelling", "aiming", "commanding", "winding"];
  const order: string[] = [];
  let last = queen.state;
  runUntil(
    state,
    () => {
      if (queen.state !== last && starts.includes(queen.state)) order.push(queen.state);
      last = queen.state;
      return order.length >= count;
    },
    90,
  );
  return order;
}

describe("the ant queen", () => {
  test("is carried in from the top, cries out, and then flies to her first place: nothing hurts her before", () => {
    const { state, queen } = fight();
    // She and her four carriers.
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual([
      "antqueen",
      "bearer",
      "bearer",
      "bearer",
      "bearer",
    ]);
    const events = runUntil(state, () => queen.state === "roaring");
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(queen.y).toBeCloseTo(TOP);
    expect(queenDamage(queen, 10)).toBe(0);
    expect(damageOf(queen, "blast", 50)).toBe(0);
    expect(antQueenCry(queen)).toBe(QUEEN.roarSeconds);
    // The displays show her bar and her name card from her roar on.
    expect(bossBar(state)).toMatchObject({ boss: "antqueen", life: 100, card: true });
    runUntil(state, () => queen.state === "flying");
    expect(antQueenCry(queen)).toBeNull();
    expect(queenDamage(queen, 10)).toBeCloseTo(10 * QUEEN.closedDamage);
    runUntil(state, () => queen.state === "idle");
    expect(queen.y).toBeCloseTo(queenPlace(1).y);
    expect(Math.abs(queen.x - queenPlace(1).x)).toBeLessThanOrEqual(QUEEN.swayX);
  });

  test("has her places in the upper part of the field, and two places one after the other are far apart", () => {
    for (let index = 1; index < 20; index++) {
      const place = queenPlace(index);
      const next = queenPlace(index + 1);
      expect(Math.abs(place.x)).toBeLessThanOrEqual(QUEEN.placeWidth / 2);
      expect(place.y).toBeGreaterThanOrEqual(QUEEN.placeLow);
      expect(place.y).toBeLessThanOrEqual(QUEEN.placeHigh);
      expect(Math.hypot(next.x - place.x, next.y - place.y)).toBeGreaterThan(300);
    }
  });

  test("flies to her next place after each attack", () => {
    const { state, queen } = atFirstPlace();
    for (let attack = 0; attack < 3; attack++) {
      const places = queen.places;
      runUntil(state, () => queen.state !== "idle");
      runUntil(state, () => queen.state === "idle");
      expect(queen.places).toBe(places + 1);
      expect(queen.y).toBeCloseTo(queenPlace(queen.places).y);
    }
  });

  test("attacks in the order of her phase", () => {
    const { state, queen } = atFirstPlace();
    expect(attackOrder(state, queen, 6)).toEqual(orderOf(1, 0, 6));
  });

  test("bends her back part before she sprays a fan of acid at Seven: its open skin is her weak spot", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "bending");
    expect(isQueenOpen(queen)).toBe(true);
    expect(queenDamage(queen, 10)).toBeCloseTo(10 * QUEEN.openDamage);
    // Only the drops of her fan: not the drops of her flight before, and not the spits of her ants.
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    state.drops = [];
    runUntil(state, () => queen.state === "flying");
    expect(state.drops).toHaveLength(QUEEN.phases[1].shots);
    // The sweep goes from one side to the other: the drops fly in different directions, over the arc of the sweep.
    const angles = state.drops.map((drop) => Math.atan2(drop.speedY, drop.speedX));
    expect(new Set(angles.map((angle) => angle.toFixed(3))).size).toBe(QUEEN.phases[1].shots);
    expect(Math.max(...angles) - Math.min(...angles)).toBeCloseTo(QUEEN.sprayArc);
  });

  test("swells her back part, then bursts out a ring of acid in all directions: one drop flies at Seven", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "swelling");
    expect(isQueenOpen(queen)).toBe(true);
    runUntil(state, () => queen.state === "bursting");
    state.drops = [];
    const at = { x: queen.x, y: queen.y + QUEEN.sprayY / 2 };
    runUntil(state, () => queen.state === "flying");
    const { ringShots } = QUEEN.phases[1];
    expect(state.drops).toHaveLength(ringShots);
    expect(state.drops.some((drop) => drop.speedY > 0)).toBe(true);
    expect(state.drops.some((drop) => drop.speedX > 0)).toBe(true);
    expect(state.drops.some((drop) => drop.speedX < 0)).toBe(true);
    const toSeven = Math.atan2(state.player.y - at.y, state.player.x - at.x);
    const aimed = state.drops.some(
      (drop) => Math.abs(Math.atan2(drop.speedY, drop.speedX) - toSeven) < 0.05,
    );
    expect(aimed).toBe(true);
  });

  test("commands her soldiers without a cry, and skips that while enough of them live", () => {
    const { state, queen } = atFirstPlace();
    const events = runUntil(state, () => queen.state === "commanding", 60);
    expect(events.some((event) => event.type === "queen-command")).toBe(true);
    // A command is no cry: a boss cries out only at its entrance and at a new phase.
    expect(antQueenCry(queen)).toBeNull();
    // Her command shields her, as her cries.
    expect(queenDamage(queen, 10)).toBe(0);
    expect(soldiersOf(state)).toHaveLength(QUEEN.phases[1].soldiers);
    // Her soldiers live: her next turn to command is skipped.
    runUntil(state, () => queen.state === "flying");
    const { attacks } = QUEEN.phases[1];
    const turns = attacks.length;
    expect(attackOrder(state, queen, turns - 1)).not.toContain("commanding");
  });

  test("each phase calls its kinds of ants by turns, the next ones a moment after the last ones are dead: all kinds come", () => {
    const { state, queen } = fight();
    const squadOf = () => state.enemies.filter((enemy) => isOneOf(SQUAD_KINDS, enemy.kind));
    const called = new Set<string>();
    for (const phase of [1, 2, 3, 4, 5] as const) {
      if (phase > 1) hurtTo(state, queen, QUEEN.phases[phase].from - 0.01);
      expect(queen.phase).toBe(phase);
      for (const kind of QUEEN.phases[phase].squadKinds) {
        // Her first ants come soon after her entrance, the next ones a moment after the last ones are dead.
        runUntil(state, () => squadOf().length > 0, 12);
        const squad = squadOf();
        expect(squad.length).toBeGreaterThanOrEqual(QUEEN.phases[phase].squadColumns - 2);
        expect(squad.every((enemy) => enemy.kind === kind)).toBe(true);
        called.add(kind);
        // A weapon kills them: for a moment, no ants come.
        state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
        for (let tick = 0; tick < TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
        expect(squadOf()).toHaveLength(0);
      }
    }
    expect([...called].sort()).toEqual([...SQUAD_KINDS].sort());
  });

  test("calls the next kind also while one of her ants lives: after some time, and sooner in a new phase", () => {
    const { state, queen } = fight();
    const kinds = () =>
      [...new Set(state.enemies.map((enemy) => enemy.kind))].filter((kind) =>
        isOneOf(SQUAD_KINDS, kind),
      );
    /** The player shoots all her ants of this kind but one. */
    const leaveOne = (kind: string | undefined) => {
      const [one] = state.enemies.filter((enemy) => enemy.kind === kind);
      state.enemies = state.enemies.filter((enemy) => enemy.kind !== kind || enemy === one);
    };
    const [first, second] = QUEEN.phases[1].squadKinds;
    runUntil(state, () => kinds().length > 0, 12);
    leaveOne(first);
    for (let tick = 0; tick < (QUEEN.squadLatestSeconds - 1) * TICKS_PER_SECOND; tick++)
      step(state, NO_INPUT);
    expect(kinds()).toEqual([first]);
    runUntil(state, () => kinds().length === 2, 2);
    expect(kinds()).toContain(second);
    leaveOne(second);
    // The new phase: its first kind comes some seconds after her cry.
    hurtTo(state, queen, QUEEN.phases[2].from - 0.01);
    runUntil(state, () => kinds().includes("fireant"), QUEEN.squadPhaseSeconds + 1);
    expect(kinds()).toHaveLength(3);
  });

  test("calls the other kind of a new phase while an ant of its first kind lives", () => {
    const { state, queen } = fight();
    hurtToPhase(state, queen, 3);
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    queen.squads = 0;
    const [first, second] = QUEEN.phases[4].squadKinds;
    const alive = (kind: string | undefined) =>
      state.enemies.filter((enemy) => enemy.kind === kind);
    // The army ants come in phase 3 and again as the first kind of phase 4.
    expect(QUEEN.phases[3].squadKinds).toContain(first);
    for (const kind of QUEEN.phases[3].squadKinds) {
      runUntil(state, () => alive(kind).length > 0, 15);
      if (kind !== first) state.enemies = state.enemies.filter((enemy) => enemy.kind !== kind);
    }
    const [one, ...rest] = alive(first);
    state.enemies = state.enemies.filter((enemy) => !rest.includes(enemy));
    hurtToPhase(state, queen, 4);
    runUntil(state, () => alive(second).length > 0, QUEEN.squadPhaseSeconds + 1);
    expect(alive(first)).toEqual([one]);
  });

  test("her rows never stand one on the other: a new row takes the first free place, and she waits without one", () => {
    const { state, queen } = fight();
    const rowsOf = () =>
      state.enemies.filter((enemy) => isOneOf(SQUAD_KINDS, enemy.kind)).map((enemy) => enemy.kind);
    /** The next row comes, and one ant of it stays. Returns its height. */
    const nextRow = (kind: SquadKind) => {
      queen.squadAge = QUEEN.squadLatestSeconds * TICKS_PER_SECOND;
      runUntil(state, () => rowsOf().includes(kind), 12);
      const [one] = state.enemies.filter((enemy) => enemy.kind === kind);
      state.enemies = state.enemies.filter((enemy) => enemy.kind !== kind || enemy === one);
      return state.wave[`${kind as "ant" | "leafcutter" | "fireant" | "carpenter"}s`]?.top;
    };
    const { top, spacingY } = QUEEN.squad;
    expect(nextRow("ant")).toBe(top);
    expect(nextRow("leafcutter")).toBe(top - spacingY);
    // The first row is dead: the next ants come there, not on the leafcutter ants.
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "ant");
    hurtToPhase(state, queen, 2);
    expect(nextRow("fireant")).toBe(top);
    expect(nextRow("carpenter")).toBe(top - 2 * spacingY);
    // No row is free: no new ants come.
    hurtToPhase(state, queen, 3);
    queen.squadAge = QUEEN.squadLatestSeconds * TICKS_PER_SECOND;
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(rowsOf().sort()).toEqual(["carpenter", "fireant", "leafcutter"]);
  });

  test("two soldiers never wait at the same place", () => {
    const { state } = atFirstPlace();
    // One flies to the place of turn 2: the next soldier skips it.
    state.enemies.push(newSoldier(900, { x: 0, y: 0 }, 2, 0));
    expect(freeTurn(state, 2)).toBe(3);
    expect(freeTurn(state, 1)).toBe(1);
  });

  test("waits with her next ants while many of the last ones live", () => {
    const { state, queen } = fight();
    hurtToPhase(state, queen, 3);
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    queen.squads = 0;
    const [first, second] = QUEEN.phases[3].squadKinds;
    const alive = (kind: string | undefined) =>
      state.enemies.filter((enemy) => enemy.kind === kind);
    runUntil(state, () => alive(first).length > 0, 15);
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== first);
    runUntil(state, () => alive(second).length > 0, 15);
    expect(alive(second).length).toBeGreaterThan(QUEEN.squadLeftMost);
    for (let tick = 0; tick < (QUEEN.squadLatestSeconds + 1) * TICKS_PER_SECOND; tick++)
      step(state, NO_INPUT);
    expect(alive(first)).toHaveLength(0);
    const left = alive(second).slice(0, QUEEN.squadLeftMost);
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== second || left.includes(enemy));
    runUntil(state, () => alive(first).length > 0, 2);
  });

  test("lets her soldiers fly out, aim, dive at Seven, and come back from the top", () => {
    const { state, queen } = atFirstPlace();
    runUntil(state, () => queen.state === "commanding", 60);
    const [first] = soldiersOf(state);
    runUntil(state, () => first!.state === "aiming");
    expect(first!.y).toBeCloseTo(SOLDIER.placeY);
    state.player.x = first!.x;
    const events = runUntil(state, () => first!.state === "diving");
    expect(events).toContainEqual({ type: "enemy-dive", id: first!.id });
    // It dives at Seven: straight down to him.
    expect(first!.aimY).toBeLessThan(-0.9);
    runUntil(state, () => first!.state === "returning");
    expect(first!.y).toBeGreaterThan(FIELD.height / 2);
    runUntil(state, () => first!.state === "aiming");
    expect(first!.dives).toBeGreaterThan(0);
  });

  test("starts phase 2 with a cry of rage and a ram: she aims at Seven, rams through the field, and comes back from the bottom", () => {
    const { state, queen } = atFirstPlace();
    const events = hurtTo(state, queen, 0.75);
    expect(queen.phase).toBe(2);
    expect(queen.state).toBe("raging");
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    runUntil(state, () => queen.state === "aiming");
    // The bot sees the line of her ram.
    expect(lineOf(queen)).toBe(queen);
    state.player.x = queen.x + 150;
    // Her aim follows Seven until her aim is fixed for the last moment.
    runUntil(
      state,
      () => queen.stateTicks > (QUEEN.aimSeconds - QUEEN.lockSeconds) * TICKS_PER_SECOND,
    );
    const toSeven = Math.atan2(state.player.y - queen.y, state.player.x - queen.x);
    expect(Math.atan2(queen.aimY, queen.aimX)).toBeCloseTo(toSeven, 1);
    const aim = { x: queen.aimX, y: queen.aimY };
    state.player.x -= 300;
    runUntil(state, () => queen.state === "ramming");
    expect({ x: queen.aimX, y: queen.aimY }).toEqual(aim);
    let lowest = queen.y;
    runUntil(state, () => {
      lowest = Math.min(lowest, queen.y);
      return queen.state === "returning";
    });
    expect(lowest).toBeLessThan(state.player.y);
    expect(queen.y).toBeLessThan(-FIELD.height / 2);
    // The bot sees the line up to her next place.
    expect(queenLine(queen)).toMatchObject({ aimX: 0, aimY: 1 });
    // First she only peeks in at the bottom edge, under her next place: her warning. Her body does not hurt Seven yet.
    expect(isQueenPeeking(queen)).toBe(true);
    expect(isQueenHarmless(queen)).toBe(true);
    runUntil(state, () => queen.stateTicks === QUEEN.peekSeconds * TICKS_PER_SECOND);
    expect(queen.y).toBeCloseTo(-FIELD.height / 2 - QUEEN.radius + QUEEN.peekShows);
    // Then she flies up through the field, and her body hurts Seven (the user's wish).
    runUntil(state, () => !isQueenPeeking(queen));
    expect(isQueenHarmless(queen)).toBe(false);
    runUntil(state, () => queen.state === "idle");
    expect(queen.y).toBeCloseTo(queen.toY);
    expect(queenLine(queen)).toBeNull();
  });

  test.each([
    { where: "beside her, to the right", x: 700, y: 200, side: 1 },
    { where: "over her, to the left", x: -100, y: 400, side: -1 },
  ])("rams always down: with Seven $where, she rams down at his side", ({ x, y, side }) => {
    const { state, queen } = atFirstPlace();
    hurtTo(state, queen, 0.75);
    runUntil(state, () => queen.state === "aiming");
    state.player.x = queen.x + x;
    state.player.y = queen.y + y;
    runUntil(state, () => queen.state === "ramming");
    expect(queen.aimY).toBeCloseTo(-Math.sin(QUEEN.ramDown));
    expect(Math.sign(queen.aimX)).toBe(side);
  });

  test("rams on after her cry of rage when her rage found her in the middle of a ram", () => {
    const { state, queen } = atFirstPlace();
    hurtTo(state, queen, 0.75);
    // Her rage comes at the start of her ram, still high in the field.
    runUntil(state, () => queen.state === "ramming");
    expect(queen.y).toBeGreaterThan(QUEEN.placeLow);
    const aim = { x: queen.aimX, y: queen.aimY };
    hurtTo(state, queen, 0.55);
    expect(queen.state).toBe("raging");
    runUntil(state, () => queen.state !== "raging");
    expect(queen.state).toBe("ramming");
    expect({ x: queen.aimX, y: queen.aimY }).toEqual(aim);
    runUntil(state, () => queen.state === "returning");
  });

  test("has 5 phases, as the boss of a chapter: her bar has 4 notches, and in phase 4 and 5 it throbs", () => {
    const { state, queen } = atFirstPlace();
    expect(bossBar(state)!.notches.map(Math.round)).toEqual([80, 60, 40, 20]);
    expect(bossBar(state)!.desperate).toBe(false);
    for (const [part, phase] of [
      [0.75, 2],
      [0.55, 3],
      [0.35, 4],
      [0.15, 5],
    ] as const) {
      const events = hurtTo(state, queen, part);
      // Each new phase starts with her cry of rage.
      expect(queen.phase).toBe(phase);
      expect(events).toContainEqual(
        expect.objectContaining({ type: "boss-rage", boss: "antqueen" }),
      );
      expect(antQueenCry(queen)).toBe(QUEEN.rageSeconds);
      expect(bossBar(state)!.desperate).toBe(phase >= 4);
      runUntil(state, () => queen.state !== "raging");
    }
    // Her last phase has no next phase.
    hurtTo(state, queen, 0.01);
    expect(queen.phase).toBe(5);
    expect(queen.state).not.toBe("raging");
  });

  test("smashes in phase 4: a mark shows where she stops, she rams to it, swells there, bursts a ring and rams on", () => {
    const { state, queen } = atFirstPlace();
    hurtToPhase(state, queen, 4);
    runUntil(state, () => queen.state === "aiming");
    // The mark lies along her line, as far as she rams before she stops. It shows only for her smash.
    const mark = smashMark(queen)!;
    expect(Math.hypot(mark.x - queen.x, mark.y - queen.y)).toBeCloseTo(QUEEN.smashReach);
    expect(mark.locked).toBe(false);
    // She aims longer than for a ram: her aim is fixed for the last moment, and the mark too.
    runUntil(state, () => smashMark(queen)!.locked);
    expect(queen.stateTicks).toBe((QUEEN.smashAimSeconds - QUEEN.lockSeconds) * TICKS_PER_SECOND);
    const fixed = smashMark(queen)!;
    const aim = { x: queen.aimX, y: queen.aimY };
    state.player.x -= 300;
    runUntil(state, () => queen.state === "halting");
    // Her carriers sway her a little while her aim is fixed.
    expect(Math.hypot(queen.x - fixed.x, queen.y - fixed.y)).toBeLessThan(10);
    expect(smashMark(queen)).toBeNull();
    // There her skin is open: her weak spot. The bot keeps away from her body.
    expect(isQueenOpen(queen)).toBe(true);
    expect(queenKeep(queen)).toBeGreaterThan(QUEEN.radius);
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    state.drops = [];
    runUntil(state, () => queen.state === "blasting");
    runUntil(state, () => queen.state === "ramming");
    expect(state.drops).toHaveLength(QUEEN.smashShots);
    expect(Math.hypot(state.drops[0]!.speedX, state.drops[0]!.speedY)).toBeCloseTo(
      QUEEN.smashSpeed,
    );
    expect({ x: queen.aimX, y: queen.aimY }).toEqual(aim);
    // She rams on in her direction, out of the field, and comes back from the bottom.
    runUntil(state, () => queen.state === "returning");
    expect(smashMark(queen)).toBeNull();
  });

  test("rams on after her cry of rage when her rage found her at the mark of her smash", () => {
    const { state, queen } = atFirstPlace();
    hurtToPhase(state, queen, 4);
    runUntil(state, () => queen.state === "halting", 60);
    hurtTo(state, queen, 0.15);
    expect(queen.phase).toBe(5);
    runUntil(state, () => queen.state !== "raging");
    expect(queen.state).toBe("ramming");
    expect(smashMark(queen)).toBeNull();
    runUntil(state, () => queen.state === "returning");
  });

  test("whirls in phase 5: faint lines warn where her jets start, then three jets of acid turn around her", () => {
    const { state, queen } = atFirstPlace();
    hurtToPhase(state, queen, 5);
    runUntil(state, () => queen.state === "winding");
    // The warning: three lines, and Seven in the middle of the gap between two of them.
    const warning = whirlWarning(queen)!;
    expect(warning.angles).toHaveLength(QUEEN.whirlJets);
    const toSeven = Math.atan2(state.player.y - warning.y, state.player.x - warning.x);
    const gaps = warning.angles.map((angle) =>
      Math.abs(Math.atan2(Math.sin(toSeven - angle), Math.cos(toSeven - angle))),
    );
    expect(Math.min(...gaps)).toBeCloseTo(Math.PI / QUEEN.whirlJets, 1);
    expect(warning.part).toBeLessThan(0.1);
    expect(isQueenOpen(queen)).toBe(true);
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    state.drops = [];
    runUntil(state, () => queen.state === "whirling");
    expect(whirlWarning(queen)).toBeNull();
    expect(isQueenOpen(queen)).toBe(true);
    // The first drops leave along the lines of the warning.
    runUntil(state, () => state.drops.length > 0);
    const firstAngles = state.drops.map((drop) => Math.atan2(drop.speedY, drop.speedX));
    firstAngles.forEach((angle, index) => {
      expect(Math.cos(angle - warning.angles[index]!)).toBeCloseTo(1, 3);
    });
    runUntil(state, () => queen.state === "flying");
    // A drop in each jet in each `whirlEverySeconds` (the first drops left the field already).
    const shots = QUEEN.whirlSeconds / QUEEN.whirlEverySeconds;
    expect(queen.sprayed).toBeGreaterThanOrEqual(Math.floor(shots));
    expect(queen.sprayed).toBeLessThanOrEqual(Math.ceil(shots) + 1);
    // The jets turned: to the left in her first whirl.
    const last = state.drops.at(-1)!;
    const turned = Math.atan2(last.speedY, last.speedX) - warning.angles[QUEEN.whirlJets - 1]!;
    expect(Math.sin(turned)).toBeGreaterThan(0.5);
    expect(queen.whirls).toBe(1);
  });

  test("turns the jets of her next whirl the other way", () => {
    const { state, queen } = atFirstPlace();
    hurtToPhase(state, queen, 5);
    queen.whirls = 1;
    runUntil(state, () => queen.state === "winding");
    const start = whirlWarning(queen)!.angles[0]!;
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    runUntil(state, () => queen.state === "whirling");
    state.drops = [];
    runUntil(state, () => queen.stateTicks === TICKS_PER_SECOND);
    const first = state.drops.at(-QUEEN.whirlJets)!;
    expect(Math.sin(Math.atan2(first.speedY, first.speedX) - start)).toBeLessThan(-0.3);
  });

  test("has her own order in phase 4 and 5, with her smash and her whirl", () => {
    const { state, queen } = atFirstPlace();
    hurtToPhase(state, queen, 4);
    runUntil(state, () => queen.state === "flying");
    expect(attackOrder(state, queen, 3)).toEqual(orderOf(4, 0, 3));
    hurtToPhase(state, queen, 5);
    runUntil(state, () => queen.state === "flying");
    expect(attackOrder(state, queen, 3)).toEqual(orderOf(5, 0, 3));
  });

  test("has her own order in phase 2 and 3: in phase 3 two rings come, and from phase 4 on her fans cross", () => {
    const { state, queen } = atFirstPlace();
    hurtTo(state, queen, 0.75);
    runUntil(state, () => queen.state === "flying");
    expect(attackOrder(state, queen, 5)).toEqual(orderOf(2, 0, 5));
    hurtTo(state, queen, 0.55);
    expect(queen.phase).toBe(3);
    runUntil(state, () => queen.state === "flying");
    expect(attackOrder(state, queen, 3)).toEqual(orderOf(3, 0, 3));
    runUntil(state, () => queen.state === "bursting");
    // Only her drops count: the ants that she called spit too.
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    state.drops = [];
    runUntil(state, () => queen.state === "flying");
    expect(state.drops).toHaveLength(2 * QUEEN.phases[3].ringShots);
    hurtToPhase(state, queen, 4);
    runUntil(state, () => queen.state === "spraying");
    state.enemies = state.enemies.filter((enemy) => !isOneOf(SQUAD_KINDS, enemy.kind));
    state.drops = [];
    runUntil(state, () => queen.state === "flying");
    expect(state.drops).toHaveLength(2 * QUEEN.phases[4].shots);
  });

  test("her court drums in the beat of the alarm: not in phase 1, then faster in each phase, and her hall trembles in phase 5", () => {
    const { state, queen } = atFirstPlace();
    const drumsIn = (seconds: number) => {
      let drums = 0;
      for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) {
        drums += step(state, NO_INPUT).filter((event) => event.type === "court-drum").length;
      }
      return drums;
    };
    expect(drumsIn(5)).toBe(0);
    hurtTo(state, queen, 0.75);
    runUntil(state, () => queen.state !== "raging");
    // A beat each second; not while she commands (nothing hurts her then, as in her cries).
    const second = drumsIn(10);
    expect(second).toBeGreaterThanOrEqual(10 * QUEEN.alarm.beats[2] - 3);
    expect(second).toBeLessThanOrEqual(10 * QUEEN.alarm.beats[2]);
    hurtTo(state, queen, 0.55);
    runUntil(state, () => queen.state !== "raging");
    const third = drumsIn(10);
    expect(third).toBeGreaterThan(second);
    expect(third).toBeLessThanOrEqual(10 * QUEEN.alarm.beats[3]);
    // In phase 5, her hall trembles with each beat; before, it does not.
    const trembles = (events: SimEvent[]) =>
      events.filter((event) => event.type === "court-drum").map((event) => event.tremble);
    expect(trembles(runUntil(state, () => queen.state === "flying"))).not.toContain(true);
    hurtToPhase(state, queen, 5);
    const fifth: SimEvent[] = [];
    for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick++) fifth.push(...step(state, NO_INPUT));
    expect(trembles(fifth).length).toBeGreaterThan(5 * QUEEN.alarm.beats[4]);
    expect(trembles(fifth).every((tremble) => tremble)).toBe(true);
  });

  test("waits over the field in her hall until her court stands, then she enters", () => {
    const state = createState(1, {
      ...BOSS_WAVES.antqueen,
      antQueen: { top: 180, gatherSeconds: 2 },
    });
    state.player.immortal = true;
    const queen = queenOf(state);
    const start = queen.y;
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND - 1; tick++) step(state, NO_INPUT);
    expect(queen.state).toBe("waiting");
    expect(queen.y).toBe(start);
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(queen.state).toBe("entering");
  });

  test("in her hall, she and her carriers come up out of the tunnel: low first, then they take off in a curve, grow, and she roars", () => {
    const state = createState(1, {
      ...BOSS_WAVES.antqueen,
      antQueen: { top: 180, gatherSeconds: 1 },
    });
    state.player.immortal = true;
    const queen = queenOf(state);
    const carriers = () => state.enemies.filter((enemy) => enemy.kind === "bearer");
    // While she waits, she and her carriers are not in the picture.
    expect(queen.rise).toBe(0);
    let events: SimEvent[] = [];
    while (queen.state === "waiting") events = step(state, NO_INPUT);
    expect(events).toContainEqual({ type: "queen-emerge", ...QUEEN.hall.tunnel });
    expect(queen).toMatchObject({ ...QUEEN.hall.tunnel, rise: QUEEN.hall.riseFrom });
    // No streak: her carriers are at their places at once, near her.
    for (const carrier of carriers()) {
      expect(carrier.prevY).toBe(carrier.y);
      expect(Math.hypot(carrier.x - queen.x, carrier.y - queen.y)).toBeLessThan(60);
    }
    const way: { x: number; y: number; rise: number }[] = [];
    const all: SimEvent[] = [];
    while (queen.state === "entering") {
      all.push(...step(state, NO_INPUT));
      way.push({ x: queen.x, y: queen.y, rise: queen.rise });
    }
    expect(queen.state).toBe("roaring");
    expect(queen.rise).toBe(1);
    expect(queen.x).toBeCloseTo(0, 5);
    expect(queen.y).toBeCloseTo(180, 5);
    expect(way.length).toBeGreaterThanOrEqual(QUEEN.hall.riseSeconds * TICKS_PER_SECOND - 1);
    // Low down the ramp first: she takes off at its foot.
    const takeoff = all.find((event) => event.type === "queen-takeoff");
    expect(takeoff).toMatchObject(QUEEN.hall.rampFoot);
    // Not the straight way: a curve to the side. She grows a little over her size and back.
    expect(Math.max(...way.map((at) => at.x))).toBeGreaterThan(100);
    expect(Math.max(...way.map((at) => at.rise))).toBeGreaterThan(1.02);
    expect(carriers().every((carrier) => carrier.rise === 1)).toBe(true);
  });

  test("the alarm of her nest: her court drums from phase 2 on, in the beat of a heart, and fully in her cries", () => {
    const { state, queen } = fight();
    expect(antQueenAlarm(state, queen)).toEqual({ gloom: 0, drum: 0 });
    runUntil(state, () => queen.state === "roaring");
    expect(antQueenAlarm(state, queen)).toEqual({ gloom: QUEEN.alarm.gloom[1], drum: 1 });
    runUntil(state, () => queen.state === "idle");
    expect(antQueenAlarm(state, queen).drum).toBe(0);
    queen.phase = 2;
    const drums = Array.from({ length: TICKS_PER_SECOND }, () => {
      state.tick += 1;
      return antQueenAlarm(state, queen).drum;
    });
    expect(Math.min(...drums)).toBeCloseTo(0.3 * QUEEN.alarm.drum[2], 2);
    expect(Math.max(...drums)).toBeCloseTo(QUEEN.alarm.drum[2], 2);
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

  test("her seat, the cap of an acorn, hurts Seven when he touches it", () => {
    const { state, queen } = atFirstPlace();
    state.player.immortal = false;
    state.drops = [];
    const [part] = queenSeat(queen);
    state.player.x = part!.x;
    state.player.y = part!.y;
    const spots = state.player.spots;
    playerHits(state, []);
    expect(state.player.spots).toBeLessThan(spots);
  });

  test("bursts into a shower of pollen after she dies, and no drop: the fight is over", () => {
    const { state, queen } = atFirstPlace();
    state.loot = [];
    expect(hurt(state, queen, queen.hitPoints + 1, [])).toBe(true);
    expect(state.loot).toHaveLength(0);
    runUntil(state, () => state.loot.length > 0, BOSS_DEATH.blastSeconds + 0.1);
    expect(state.loot.some((loot) => loot.kind === "drop")).toBe(false);
    expect(state.loot.filter((loot) => loot.kind === "pollen").length).toBeGreaterThanOrEqual(
      QUEEN.lootClumps,
    );
  });

  test("drips acid as she flies, and each drop gives an acid-drip event", () => {
    const { state, queen } = atFirstPlace();
    const events = runUntil(state, () => queen.state === "flying", 60);
    events.push(...runUntil(state, () => queen.state !== "flying", 10));
    const drips = events.filter((event) => event.type === "acid-drip");
    expect(drips.length).toBeGreaterThan(0);
  });
});
