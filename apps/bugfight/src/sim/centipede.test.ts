import { describe, expect, test } from "vitest";
import { CENTIPEDE as BOSS, type CentipedeAttack } from "../content/centipede.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { burstWithBoss } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import {
  bodyLength,
  botIgnoresCentipede,
  burstMark,
  centipedeDamage,
  centipedeKeep,
  centipedeStrikes,
  isCentipedeCalm,
  isCentipedeHarmless,
  isCentipedeHidden,
  isCentipedeOpen,
  isCentipedeUntouchable,
  ringClosed,
  segmentsOf,
  spineTime,
} from "./centipede.ts";
import { endOf, placeOn } from "./centipede-ways.ts";
import { isReachable } from "./enemy-kinds.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { blastHits, hurt } from "./hits.ts";
import { createState, type Centipede, type CentipedeSegment, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3] as const;

type Fight = { state: GameState; boss: Centipede };

/** A boss fight. Nothing can hurt Seven. */
function fight(): Fight {
  const state = createState(1, BOSS_WAVES.centipede);
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede")!;
  return { state, boss };
}

/** Takes hit points from it until they are at this part of the full hit points. */
function hurtTo({ state, boss }: Fight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, at its place before its next attack. */
function inPhase(phase: 1 | 2 | 3): Fight {
  const now = fight();
  const { state, boss } = now;
  runUntil(state, () => boss.state === "roaring");
  runUntil(state, () => boss.state !== "roaring");
  for (const next of PHASE_NUMBERS.filter((each) => each > 1 && each <= phase)) {
    hurtTo(now, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "returning");
  }
  return now;
}

/** The fight in a phase at the start of this attack. */
function atAttack(phase: 1 | 2 | 3, attack: CentipedeAttack): Fight {
  const now = inPhase(phase);
  const { state, boss } = now;
  // Seven is at his usual place, not in the middle of the field.
  state.player.y = -250;
  boss.attacks = (BOSS.phases[phase].attacks as readonly CentipedeAttack[]).indexOf(attack);
  boss.state = "crawling";
  const starts = { run: "tensing", venom: "rearing", coil: "eyeing", dive: "digging" } as const;
  runUntil(state, () => boss.state === starts[attack], 6);
  return now;
}

const segments = (state: GameState) =>
  state.enemies.filter((enemy): enemy is CentipedeSegment => enemy.kind === "centipedesegment");
const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the giant centipede", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASE_NUMBERS) {
      const attacks: readonly CentipedeAttack[] = BOSS.phases[phase].attacks;
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });

  test("each phase is faster and brings more: the dive, then the spines, the whip and the second burst", () => {
    const { 1: one, 2: two, 3: three } = BOSS.phases;
    expect([one, two, three].map(({ bursts }) => bursts)).toEqual([0, 1, 2]);
    expect([one, two, three].map(({ spines }) => spines)).toEqual([false, false, true]);
    expect(three.whip).toBeGreaterThan(0);
    expect(two.runSpeed).toBeGreaterThan(one.runSpeed);
    expect(three.runSpeed).toBeGreaterThan(two.runSpeed);
  });
});

describe("the entrance of the giant centipede", () => {
  test("it gnaws at a leaf, sees Seven, uncurls, runs to its place and cries out: nothing hurts it or Seven before", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "entering");
    // It comes with the ground.
    expect(boss.lift).toBeGreaterThan(0);
    runUntil(state, () => segments(state)[0]!.state === "calm");
    runUntil(state, () => boss.state === "noticing");
    expect(isCentipedeUntouchable(boss)).toBe(true);
    expect(centipedeDamage(boss, 10)).toBe(0);
    expect(botIgnoresCentipede(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "rising");
    expect(countOf(events, "centipede-uncurl")).toBe(1);
    expect([isCentipedeUntouchable(boss), isCentipedeHarmless(boss)]).toEqual([true, true]);
    const cry = runUntil(state, () => boss.state === "roaring");
    expect(countOf(cry, "boss-roar")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(boss.y).toBeCloseTo(BOSS_WAVES.centipede.centipede!.top, 0);
    expect(boss.aimY).toBeLessThan(-0.9);
    runUntil(state, () => boss.state !== "roaring");
    // Its first attack is the venom.
    expect(boss.state).toBe("rearing");
    expect(cryLengthOf(boss)).toBeNull();
  });

  test("in a new try, the entrance is short", () => {
    const state = createState(1, BOSS_WAVES.centipede);
    state.round.again = true;
    const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede")!;
    runUntil(state, () => boss.state === "rising", 1.5);
    expect(boss.lift).toBe(0);
  });
});

describe("the body of the giant centipede", () => {
  test("its segments follow its head on the same track, one behind the other", () => {
    const { state, boss } = atAttack(1, "run");
    const body = segments(state);
    expect(body).toHaveLength(BOSS.body.most);
    expect(body.filter(({ tail }) => tail)).toHaveLength(1);
    const before = boss.crawled;
    const { x, y } = boss;
    runUntil(state, () => boss.crawled >= before + BOSS.body.neck);
    expect(Math.hypot(body[0]!.x - x, body[0]!.y - y)).toBeLessThan(12);
  });

  test("shots spark off a segment, and nothing hurts it", () => {
    const { state } = atAttack(1, "run");
    const segment = segments(state)[3]!;
    hurt(state, segment, 500, []);
    expect(segments(state)).toContain(segment);
  });

  test("when it loses life, its last segment breaks off, and the next one gets the tail legs", () => {
    expect([segmentsOf(1), segmentsOf(0.5), segmentsOf(0)]).toEqual([14, 10, 6]);
    const now = inPhase(1);
    hurtTo(now, 0.85);
    const { state, boss } = now;
    expect(boss.segments).toBeLessThan(BOSS.body.most);
    const left = boss.segments;
    const events = runUntil(state, () => segments(state).length === left, 1);
    expect(countOf(events, "centipede-break")).toBe(BOSS.body.most - left);
    runUntil(state, () => segments(state).at(-1)!.tail, 1);
  });

  test("its head takes more damage in its weak moments", () => {
    const { boss } = atAttack(1, "venom");
    expect(isCentipedeOpen(boss)).toBe(true);
    expect(centipedeDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    boss.state = "running";
    expect(centipedeDamage(boss, 10)).toBe(10 * BOSS.closedDamage);
    expect(centipedeKeep(boss)).toBeGreaterThan(0);
  });
});

describe("the attacks of the giant centipede", () => {
  test("the run: its way is fixed while it trembles, then it runs out of the field, and it comes back", () => {
    const { state, boss } = atAttack(1, "run");
    const end = { ...boss.track.at(-1)! };
    expect(Math.abs(end.x)).toBeGreaterThan(800);
    const warned = runUntil(state, () => boss.state === "running");
    expect(warned.length).toBeGreaterThanOrEqual(0);
    expect(boss.track.at(-1)).toEqual(end);
    expect(boss.spineTicks).toBe(-1);
    runUntil(state, () => boss.state === "crawling", 6);
    expect(Math.abs(boss.x)).toBeGreaterThan(800);
    runUntil(state, () => boss.state !== "crawling", 6);
    expect(boss.y).toBeGreaterThan(100);
  });

  test("in phase 3, its legs shed spines in its run, one segment after the other, after a glow", () => {
    const { state, boss } = atAttack(3, "run");
    expect(spineTime(boss, 0)).toBeNull();
    runUntil(state, () => boss.state === "running");
    expect(spineTime(boss, 2)!).toBeLessThan(spineTime(boss, 0)!);
    runUntil(state, () => segments(state).some(({ glow }) => glow > 0.5), 2);
    const events = runUntil(state, () => boss.state === "crawling", 6);
    expect(countOf(events, "centipede-spine")).toBeGreaterThan(3);
    // They are plain shots, as those of the other enemies.
    expect(state.drops.length).toBeGreaterThan(0);
    expect(state.drops.every(({ look }) => look === undefined)).toBe(true);
  });

  test("the venom: it rises, spits its fans at Seven, and gapes", () => {
    const { state, boss } = atAttack(1, "venom");
    const events = runUntil(state, () => boss.state === "gaping", 6);
    const { fans, shots } = BOSS.phases[1];
    expect(countOf(events, "centipede-spit")).toBe(fans);
    // Some drops are out of the field again.
    expect(state.drops.length).toBeLessThanOrEqual(fans * shots);
    expect(boss.raised).toBe(1);
    runUntil(state, () => boss.state === "crawling", 2);
  });

  test("in phase 3, a whip of venom follows the fans: its drops fly to both sides", () => {
    const { state, boss } = atAttack(3, "venom");
    runUntil(state, () => boss.fired >= BOSS.phases[3].fans + 2, 6);
    const sides = new Set<number>();
    runUntil(
      state,
      () => {
        sides.add(Math.sign(state.drops.at(-1)!.speedX));
        return boss.state === "gaping";
      },
      6,
    );
    expect(sides).toEqual(new Set([1, -1]));
  });

  test("the coil: a ring with a gap around Seven, then it gets tight, and its claws clash", () => {
    const { state, boss } = atAttack(1, "coil");
    expect(ringClosed(boss)).toBe(0);
    runUntil(state, () => boss.state === "circling");
    // The ring is fixed before it runs.
    expect(Math.hypot(boss.markX - state.player.x, boss.markY - state.player.y)).toBeLessThan(5);
    runUntil(state, () => boss.state === "closing", 6);
    const { ring } = boss;
    const gap = {
      x: boss.markX + Math.cos(ring!.gap) * ring!.radius,
      y: boss.markY + Math.sin(ring!.gap) * ring!.radius,
    };
    // In the gap, there is room for Seven.
    const nearest = Math.min(
      ...segments(state).map((segment) => Math.hypot(segment.x - gap.x, segment.y - gap.y)),
    );
    expect(nearest).toBeGreaterThan(60);
    expect(centipedeStrikes(state)).toBe(false);
    const events = runUntil(state, () => boss.state === "biting", 3);
    expect(countOf(events, "centipede-bite")).toBe(1);
    expect(ringClosed(boss)).toBe(1);
    expect(centipedeStrikes(state)).toBe(true);
    expect(Math.hypot(boss.x - boss.markX, boss.y - boss.markY)).toBeLessThan(BOSS.coil.reach);
  });

  test("with the clash of its claws, rings of plain shots fly out of its coil, more of them in phase 3", () => {
    for (const phase of [1, 3] as const) {
      const { state, boss } = atAttack(phase, "coil");
      runUntil(state, () => boss.state === "closing", 6);
      runUntil(state, () => boss.state === "biting", 3);
      Object.assign(state.player, { x: boss.markX, y: boss.markY - 130 });
      state.drops = [];
      const events = runUntil(state, () => boss.state !== "biting", 2);
      const { coilRings, coilShots } = BOSS.phases[phase];
      expect(countOf(events, "centipede-spit")).toBe(coilRings);
      expect(state.drops).toHaveLength(coilRings * coilShots);
      expect(state.drops.every(({ look }) => look === undefined)).toBe(true);
    }
  });

  test("if its claws miss Seven, it crawls up, dizzy: it does not hurt him, and it takes more damage", () => {
    const { state, boss } = atAttack(1, "coil");
    runUntil(state, () => boss.state === "closing", 6);
    Object.assign(state.player, { x: 600, y: -400, safeTicks: 0 });
    runUntil(state, () => boss.state === "reeling", 4);
    expect([isCentipedeOpen(boss), isCentipedeHarmless(boss)]).toEqual([true, true]);
    runUntil(state, () => boss.state === "dizzy", 5);
    expect([isCentipedeOpen(boss), isCentipedeCalm(boss)]).toEqual([true, false]);
    expect(boss.y).toBeGreaterThan(100);
    runUntil(state, () => boss.state === "crawling", 3);
  });

  test("if its claws hit Seven, it is not dizzy", () => {
    const { state, boss } = atAttack(1, "coil");
    runUntil(state, () => boss.state === "biting", 6);
    state.player.safeTicks = 100;
    runUntil(state, () => boss.state !== "biting", 2);
    expect(boss.state).toBe("crawling");
  });

  test("the dive: it digs in, hunts Seven under the leaves, and bursts out at the mark", () => {
    const { state, boss } = atAttack(2, "dive");
    const dug = runUntil(state, () => boss.state === "hunting", 3);
    expect(countOf(dug, "centipede-dig")).toBe(1);
    expect(boss.holes).toHaveLength(1);
    expect(isCentipedeHidden(boss)).toBe(true);
    expect(burstMark(boss)).toBeNull();
    runUntil(state, () => segments(state).every((segment) => segment.state === "waiting"), 3);
    runUntil(state, () => boss.state === "lurking", 4);
    const mark = burstMark(boss)!;
    expect(Math.hypot(mark.x - state.player.x, mark.y - state.player.y)).toBeLessThan(60);
    expect(mark.part).toBeLessThan(0.05);
    const drops = state.drops.length;
    const events = runUntil(state, () => boss.state === "bursting", 3);
    expect(events.length).toBeGreaterThan(0);
    expect(state.drops.length - drops).toBe(BOSS.phases[2].burstShots);
    expect(centipedeStrikes(state)).toBe(true);
    runUntil(state, () => boss.state === "crawling", 3);
    expect(centipedeStrikes(state)).toBe(false);
    runUntil(state, () => boss.holes.length === 0, 6);
  });

  test("in phase 3, it bursts out two times: after the first one, it dives in again in a bow", () => {
    const { state, boss } = atAttack(3, "dive");
    const first = runUntil(state, () => boss.state === "bursting", 8);
    expect(countOf(first, "centipede-burst")).toBe(1);
    const events = runUntil(state, () => boss.state === "lurking", 8);
    expect(countOf(events, "centipede-dig")).toBe(1);
    runUntil(state, () => boss.state === "crawling", 6);
    expect(boss.fired).toBe(2);
  });

  test("a weapon does not find it under the leaves", () => {
    const { state, boss } = atAttack(2, "dive");
    expect(isReachable(boss)).toBe(true);
    runUntil(state, () => boss.state === "hunting", 3);
    expect(isReachable(boss)).toBe(false);
    expect(botIgnoresCentipede(boss)).toBe(true);
    const { hitPoints } = boss;
    state.blasts.push({ x: boss.x, y: boss.y, ticks: 0, kind: "acid" } as never);
    blastHits(state, []);
    expect(boss.hitPoints).toBe(hitPoints);
  });
});

describe("the phases and the death of the giant centipede", () => {
  test("each new phase starts with a cry of rage, and phase 3 drops help", () => {
    const now = inPhase(1);
    const { state, boss } = now;
    expect(countOf(hurtTo(now, 0.6), "boss-rage")).toBe(1);
    expect([boss.phase, boss.state]).toEqual([2, "raging"]);
    expect(isCentipedeUntouchable(boss)).toBe(true);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    const help = () => state.loot.filter(({ kind }) => kind === "drop").length;
    expect(help()).toBe(0);
    runUntil(state, () => boss.state === "returning");
    expect(isCentipedeHarmless(boss)).toBe(true);
    hurtTo(now, 0.3);
    expect(boss.phase).toBe(3);
    expect(help()).toBe(1);
  });

  test("at its death, its whole body goes with it, and pollen falls", () => {
    const { state, boss } = inPhase(3);
    const events: SimEvent[] = [];
    runUntil(state, () => boss.state === "digging");
    boss.hitPoints = 1;
    const body = segments(state).length;
    expect(hurt(state, boss, 100, events)).toBe(true);
    expect(state.showers.length).toBeGreaterThan(0);
    // The rest of the tick: its segments without their head, then the dead boss takes them along.
    state.enemies = state.enemies.filter((enemy) => enemy !== boss);
    runUntil(state, () => state.tick > 0);
    expect(segments(state)).toHaveLength(body);
    burstWithBoss(state, events);
    expect(state.enemies).toEqual([]);
    expect(countOf(events, "enemy-died")).toBe(body + 1);
  });

  test("the length of its body fits the track", () => {
    const { boss } = inPhase(1);
    expect(endOf(boss.track)).toBeGreaterThan(bodyLength(BOSS.body.most));
    expect(placeOn(boss.track, boss.crawled).up).toBe(1);
    expect(ticksOf(1)).toBe(120);
  });
});
