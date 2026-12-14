import { describe, expect, test } from "vitest";
import { simOf } from "./enemy-kinds.ts";
import { DRAGONFLY as BOSS, type DragonflyAttack } from "../content/dragonfly.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { safeTicksOf } from "./airbell.ts";
import { cryLengthOf } from "./boss-bar.ts";
import {
  alongBody,
  ARM_START,
  clawOf,
  dragonflyDamage,
  dragonflyParts,
  dragonflyReach,
  dragonflyTarget,
  dragonflyTargets,
  dragonflyUnder,
  isDragonflyHarmless,
  isDragonflyOpen,
  isHatching,
  isLarva,
  toEdge,
  turnTo,
} from "./dragonfly-body.ts";
import { huntMark, windAt } from "./dragonfly-hunt.ts";
import { jetAngles } from "./dragonfly-larva.ts";
import { botIgnoresDragonfly, dragonflyKeep } from "./dragonfly.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt, touchesTarget } from "./hits.ts";
import { createState, type Dragonfly, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3] as const;
type Phase = (typeof PHASE_NUMBERS)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: Dragonfly } {
  const state = createState(1, BOSS_WAVES.dragonfly, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is Dragonfly => enemy.kind === "dragonfly")!;
  return { state, boss };
}

/** The fight in a phase: it waits for its next attack. */
function inPhase(phase: Phase): { state: GameState; boss: Dragonfly } {
  const { state, boss } = fight(true);
  Object.assign(boss, {
    ...{ state: phase === 1 ? "floating" : "hovering", stateTicks: 0, x: 0, y: 230 },
    ...{ aimX: 0, aimY: -1, deep: 0, phase, attackTicks: 1 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  return { state, boss };
}

/** Starts this attack now. */
function startAttack(state: GameState, boss: Dragonfly, attack: DragonflyAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly DragonflyAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  const { state: before } = boss;
  return runUntil(state, () => boss.state !== before, 1);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the numbers of the Emperor Dragonfly", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASE_NUMBERS) {
      const attacks: readonly DragonflyAttack[] = BOSS.phases[phase].attacks;
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("the entrance of the Emperor Dragonfly", () => {
  test("a shade with bubbles swims in, then it breaks the surface: nothing hurts it or Seven", () => {
    const { state, boss } = fight();
    const events = runUntil(state, () => boss.state === "noticing", 12);
    expect(countOf(events, "dragonfly-bubble")).toBeGreaterThan(10);
    expect(dragonflyUnder(boss)).toBe(1);
    expect(isDragonflyHarmless(boss)).toBe(true);
    expect(dragonflyDamage(boss, 10)).toBe(0);
    expect(botIgnoresDragonfly(boss)).toBe(true);
    const roar = runUntil(state, () => boss.state === "roaring", 3);
    expect(countOf(roar, "boss-roar")).toBe(1);
    expect(dragonflyUnder(boss)).toBe(0);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "floating", 3);
    expect(cryLengthOf(boss)).toBeNull();
    expect(isLarva(boss)).toBe(true);
  });

  test("a new try has a short entrance", () => {
    const { state, boss } = fight(true);
    runUntil(state, () => boss.state === "floating", 4);
    expect(boss.state).toBe("floating");
  });
});

describe("the larva", () => {
  test("it shoots its mask along a fixed line; the arm hurts only while it shoots out", () => {
    const { state, boss } = inPhase(1);
    state.player.x = 260;
    startAttack(state, boss, "mask");
    expect(boss.state).toBe("masking");
    runUntil(state, () => boss.stateTicks >= 70, 1);
    const line = { x: boss.aimX, y: boss.aimY };
    state.player.x = -300;
    const shot = runUntil(state, () => boss.state === "shooting", 1);
    expect(countOf(shot, "dragonfly-mask")).toBe(1);
    expect({ x: boss.aimX, y: boss.aimY }).toEqual(line);
    expect(dragonflyKeep(boss)).not.toBeNull();
    runUntil(state, () => boss.arm > 250, 1);
    expect(dragonflyParts(boss).length).toBeGreaterThan(5);
    runUntil(state, () => boss.state === "snapping", 1);
    expect(dragonflyParts(boss)).toHaveLength(2);
  });

  test("the last shot gets stuck: each shot at the arm counts, with more damage", () => {
    const { state, boss } = inPhase(1);
    const events = startAttack(state, boss, "mask");
    events.push(...runUntil(state, () => boss.state === "stuck", 5));
    expect(countOf(events, "dragonfly-clack")).toBe(2);
    expect(isDragonflyOpen(boss)).toBe(true);
    expect(dragonflyDamage(boss, 10)).toBe(10 * BOSS.damage.stuck);
    const middle = alongBody(boss, ARM_START + boss.arm / 2);
    expect(touchesTarget(boss, middle.x, middle.y, 5)).toBe(true);
    expect(touchesTarget(boss, middle.x + 200, middle.y, 5)).toBe(false);
    expect(dragonflyTargets(boss).at(-1)).toMatchObject(clawOf(boss));
    runUntil(state, () => boss.state === "floating", 4);
    expect(boss.arm).toBe(0);
    expect(dragonflyDamage(boss, 10)).toBe(10 * BOSS.damage.larva);
  });

  test("when the hooks hit Seven, the arm folds back at once: no weak moment", () => {
    const { state, boss } = inPhase(1);
    state.player.immortal = false;
    const spots = state.player.spots;
    boss.masks = 1;
    startAttack(state, boss, "mask");
    runUntil(state, () => boss.state === "reeling" || boss.state === "stuck", 3);
    expect(boss.state).toBe("reeling");
    expect(state.player.spots).toBe(spots - 1);
  });

  test("with the diving bell of Seven, a hit long ago does not fold the arm back", () => {
    const { state, boss } = inPhase(1);
    boss.masks = 1;
    startAttack(state, boss, "mask");
    runUntil(state, () => boss.state === "shooting", 2);
    // In the bubble, he is safe for a longer time than after a plain hit.
    Object.assign(state.player, { immortal: false, inAirbell: true });
    state.player.safeTicks = safeTicksOf(state.player) - 30;
    runUntil(state, () => boss.state === "reeling" || boss.state === "stuck", 3);
    expect(boss.state).toBe("stuck");
  });

  test("its jets shoot fans out of its tail and push it away; each next fan is turned", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "jet");
    const first = jetAngles(boss);
    runUntil(state, () => boss.state === "jetting", 2);
    expect(state.drops.filter((drop) => drop.look === "jet")).toHaveLength(BOSS.jet.drops);
    // Its tail shows to Seven, and the drops fly down.
    expect(boss.aimY).toBeGreaterThan(0.5);
    expect(state.drops.every((drop) => drop.speedY < 0)).toBe(true);
    const { x } = boss;
    runUntil(state, () => boss.state === "sucking", 1);
    expect(Math.abs(boss.x - x)).toBeGreaterThan(60);
    expect(jetAngles(boss)).toHaveLength(first.length);
    const events = runUntil(state, () => boss.state === "floating", 6);
    expect(countOf(events, "dragonfly-jet")).toBe(BOSS.jet.jets - 1);
  });

  test("it dives, follows Seven, and bursts out at the place of the bubbles, the second time twice", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 300, y: -180 });
    const events = startAttack(state, boss, "surge");
    expect(countOf(events, "dragonfly-dive")).toBe(1);
    expect(dragonflyKeep(boss)).toBeNull();
    runUntil(state, () => boss.state === "boiling", 3);
    expect(far(boss, state.player)).toBeLessThan(40);
    expect(isDragonflyHarmless(boss)).toBe(false);
    state.player.x = -400;
    runUntil(state, () => boss.state === "surging", 2);
    expect(boss.x).toBeCloseTo(boss.markX);
    expect(dragonflyReach(boss)).toBeGreaterThan(BOSS.surge.reach);
    expect(state.drops).toHaveLength(BOSS.surge.drops);
    runUntil(state, () => boss.state === "swimming", 2);
    expect(dragonflyReach(boss)).toBe(BOSS.radius);
    expect(isDragonflyHarmless(boss)).toBe(true);
    runUntil(state, () => boss.state === "floating", 2);
    startAttack(state, boss, "surge");
    const second = runUntil(state, () => boss.state === "floating", 9);
    expect(countOf(second, "dragonfly-surge")).toBe(2);
  });

  test("deep in the water, only its shade is there", () => {
    const { state, boss } = inPhase(1);
    const { hitPoints } = boss;
    startAttack(state, boss, "surge");
    runUntil(state, () => boss.state === "stalking", 2);
    expect(dragonflyUnder(boss)).toBe(1);
    expect(botIgnoresDragonfly(boss)).toBe(true);
    expect(boss.hitPoints).toBe(hitPoints);
  });
});

describe("the hatching", () => {
  /** The larva with the hit points of the next phase: it rages. */
  function hatching() {
    const { state, boss } = inPhase(1);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 1;
    boss.arm = 300;
    boss.armReach = 300;
    hurt(state, boss, 10, []);
    return { state, boss };
  }

  test("after its cry of rage, it climbs on the pad, the skin cracks, and the dragonfly comes out", () => {
    const { state, boss } = hatching();
    expect(boss).toMatchObject({ state: "raging", phase: 2 });
    expect(isLarva(boss)).toBe(true);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    const events = runUntil(state, () => boss.state === "cracking", 4);
    expect(boss.arm).toBe(0);
    expect(far(boss, BOSS.pads[2]!)).toBeLessThan(1);
    events.push(...runUntil(state, () => boss.state === "unfolding", 4));
    expect(isLarva(boss)).toBe(false);
    expect(dragonflyTarget(boss)).toBe(BOSS.flyRadius);
    events.push(...runUntil(state, () => boss.state === "hovering", 4));
    for (const type of ["crack", "hatch", "unfold"] as const)
      expect(countOf(events, `dragonfly-${type}`)).toBe(1);
    expect(boss.skin).not.toBeNull();
  });

  test("nothing hurts it, from its cry of rage to its first flight", () => {
    const { state, boss } = hatching();
    const states = new Set<string>();
    const { hitPoints } = boss;
    runUntil(
      state,
      () => {
        if (boss.state === "starting") return true;
        states.add(boss.state);
        expect(dragonflyDamage(boss, 10)).toBe(0);
        // Also not the gas, and the silk cannot hold it.
        expect(simOf("dragonfly").gasProof?.(boss)).toBe(true);
        expect(simOf("dragonfly").silkProof?.(boss)).toBe(true);
        return false;
      },
      9,
    );
    expect([...states]).toEqual(["raging", "climbing", "cracking", "hatching", "unfolding"]);
    expect(boss.hitPoints).toBe(hitPoints);
    expect(dragonflyDamage(boss, 10)).toBe(10 * BOSS.damage.fly);
  });

  test("a new phase after it starts with another cry of rage", () => {
    const { state, boss } = hatching();
    runUntil(state, () => boss.state === "hatching", 5);
    expect(isHatching(boss)).toBe(true);
    runUntil(state, () => boss.state === "hovering", 5);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from;
    hurt(state, boss, 1, []);
    expect(boss).toMatchObject({ state: "raging", phase: 3 });
    expect(isLarva(boss)).toBe(false);
    runUntil(state, () => boss.state === "hovering", 4);
    expect(boss.state).toBe("hovering");
  });

  test("the empty skin drifts and catches drops, until it is full", () => {
    const { state, boss } = inPhase(2);
    boss.attackTicks = 10_000;
    boss.skin = { x: 0, y: 0, homeX: 0, turn: 0, ticks: 0, caught: 0 };
    const drop = { x: 0, y: 20, prevX: 0, prevY: 20, speedX: 0, speedY: 0, radius: 10 };
    state.drops.push({ ...drop }, { ...drop, x: 700 });
    const events = runUntil(state, () => state.tick >= TICKS_PER_SECOND * 3, 4);
    expect(state.drops.map(({ x }) => x)).toEqual([700]);
    expect(boss.skin).toMatchObject({ caught: 1 });
    expect(boss.skin.y).toBeLessThan(-40);
    expect(countOf(events, "dragonfly-skin-hit")).toBe(1);
    boss.skin.caught = BOSS.skin.catches - 1;
    state.drops.push({ ...drop, x: boss.skin.x, y: boss.skin.y });
    const torn = runUntil(state, () => boss.skin === null, 1);
    expect(countOf(torn, "dragonfly-skin-torn")).toBe(1);
  });

  test("a flight of the dragonfly tears the skin", () => {
    const { state, boss } = inPhase(2);
    Object.assign(state.player, { x: 0, y: -200 });
    boss.skin = { x: 0, y: 0, homeX: 0, turn: 0, ticks: 0, caught: 0 };
    startAttack(state, boss, "hunt");
    runUntil(state, () => boss.state === "stopping", 4);
    expect(boss.skin).toBeNull();
  });
});

describe("the dragonfly", () => {
  test("its mark runs ahead of Seven, to the place where he will be", () => {
    const { state, boss } = inPhase(2);
    Object.assign(state.player, { x: -300, y: -200 });
    startAttack(state, boss, "hunt");
    runUntil(
      state,
      () => {
        state.player.x += 2;
        return boss.stateTicks >= 90;
      },
      2,
    );
    const mark = huntMark(boss)!;
    expect(mark.locked).toBe(false);
    expect(mark.part).toBeCloseTo(90 / TICKS_PER_SECOND);
    expect(mark.x - state.player.x).toBeGreaterThan(80);
    // A very fast Seven: the mark is never too far, and stays in the field.
    Object.assign(boss, { leadX: 9000, leadY: 0 });
    runUntil(state, () => boss.stateTicks >= 91, 1);
    expect(huntMark(boss)!.x - state.player.x).toBeLessThanOrEqual(BOSS.hunt.most + 1);
  });

  test("the mark closes and is fixed; then it shoots through it and flings drops back", () => {
    const { state, boss } = inPhase(2);
    Object.assign(state.player, { x: 200, y: -200 });
    startAttack(state, boss, "hunt");
    const lock = runUntil(state, () => boss.state === "locked", 2);
    expect(countOf(lock, "dragonfly-lock")).toBe(1);
    const { markX, markY } = boss;
    state.player.x = -300;
    let nearest = Infinity;
    runUntil(
      state,
      () => {
        nearest = Math.min(nearest, far(boss, { x: markX, y: markY }));
        return boss.state === "stopping";
      },
      2,
    );
    expect(nearest).toBeLessThan(30);
    expect(boss).toMatchObject({ markX, markY });
    expect(state.drops).toHaveLength(BOSS.phases[2].stopDrops);
  });

  test("after its last flight, it cools down on a lily pad and takes double damage", () => {
    const { state, boss } = inPhase(3);
    const events = startAttack(state, boss, "hunt");
    events.push(...runUntil(state, () => boss.state === "basking", 9));
    expect(countOf(events, "dragonfly-strike")).toBe(BOSS.phases[3].flights[0]);
    expect(BOSS.pads.some((pad) => far(pad, boss) < 2)).toBe(true);
    expect(far(boss, state.player)).toBeGreaterThan(200);
    expect(isDragonflyOpen(boss)).toBe(true);
    expect(dragonflyDamage(boss, 10)).toBe(20);
    // Its abdomen points up: only its head is there besides its middle.
    expect(dragonflyParts(boss)).toHaveLength(1);
    runUntil(state, () => boss.state === "hovering", 4);
    expect(dragonflyDamage(boss, 10)).toBe(10);
    expect(dragonflyParts(boss)).toHaveLength(4);
  });

  test("it darts in front of Seven and flies backwards up, with a fan each time", () => {
    const { state, boss } = inPhase(2);
    Object.assign(state.player, { x: 100, y: -250 });
    startAttack(state, boss, "retreat");
    runUntil(state, () => boss.state === "backing", 3);
    const { y } = boss;
    const events = runUntil(state, () => boss.state === "hovering", 5);
    expect(boss.y).toBeGreaterThan(y + 60);
    expect(countOf(events, "dragonfly-fan")).toBe(BOSS.phases[2].fans);
  });

  test("its wind carries the petals in curves, but never Seven", () => {
    const { state, boss } = inPhase(3);
    const { x, y } = state.player;
    startAttack(state, boss, "wind");
    const events = runUntil(state, () => boss.state === "beating" && boss.stateTicks > 240, 4);
    expect(countOf(events, "dragonfly-wind")).toBe(1);
    expect(countOf(events, "dragonfly-beat")).toBeGreaterThan(2);
    expect(boss.wind).toBe(1);
    const petals = state.drops.filter((drop) => drop.look === "petal");
    expect(petals.length).toBeGreaterThan(20);
    for (const petal of petals) expect(Math.abs(petal.speedX)).toBeLessThanOrEqual(270);
    expect(petals.some((petal) => Math.abs(petal.speedX) > 60)).toBe(true);
    expect(state.player).toMatchObject({ x, y });
    expect(windAt(0, 0)).toBeCloseTo(0);
  });

  test("the bot keeps away from it, but not while it is on its way", () => {
    const { boss } = inPhase(2);
    expect(dragonflyKeep(boss)).toBeGreaterThan(150);
    boss.state = "striking";
    expect(dragonflyKeep(boss)).toBeNull();
    expect(botIgnoresDragonfly(boss)).toBe(true);
  });
});

describe("the last phase and the death", () => {
  test("a drop falls for Seven at the start of the last phase; its death gives a shower of pollen", () => {
    const { state, boss } = inPhase(2);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 1;
    hurt(state, boss, 10, []);
    expect(state.loot.length).toBeGreaterThan(0);
    runUntil(state, () => boss.state === "hovering", 4);
    expect(hurt(state, boss, BOSS.hitPoints, [])).toBe(true);
    expect(state.showers).toEqual([expect.objectContaining({ clumps: BOSS.lootClumps })]);
  });
});

describe("the small steps of its body", () => {
  test("a direction without a length does not turn it", () => {
    const { boss } = inPhase(1);
    turnTo(boss, 0, 0, 100);
    expect(boss).toMatchObject({ aimX: 0, aimY: -1 });
  });

  test("the way to the edge of the field", () => {
    expect(toEdge({ x: 0, y: 0 }, 1, 0, 10)).toBe(FIELD.width / 2 - 10);
    expect(toEdge({ x: 0, y: 0 }, 0, -1, 10)).toBe(FIELD.height / 2 - 10);
    expect(toEdge({ x: 2000, y: 0 }, 1, 0, 10)).toBe(0);
  });
});
