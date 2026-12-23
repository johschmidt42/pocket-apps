import { describe, expect, it } from "vitest";
import { FEEDING } from "../content/feeding.ts";
import { FLYTRAP, type FlytrapPlan } from "../content/flytraps.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import {
  firstFlytraps,
  flytrapHits,
  flytrapsHurt,
  isPrey,
  isReady,
  moveFlytraps,
  restOf,
  snap,
  stoneBite,
} from "./flytraps.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Enemy, type Flytrap, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** One plain trap at the left edge: its head is at (-714, 0). */
const ONE: FlytrapPlan = { places: [{ x: -826, y: 0, turn: 0 }], size: "plain" };
/** One big hungry trap at the left edge, as in "Feeding Time". */
const HUNGRY: FlytrapPlan = { places: [{ x: -826, y: 0, turn: 0 }], size: "big", hungry: true };

function stateWith(plan: FlytrapPlan, rules = {}): GameState {
  const state = createState(
    1,
    { ...WAVES.ants, stinkbugs: { count: 1, top: 270 }, flytraps: plan },
    rules,
  );
  moveFlytraps(state, []);
  return state;
}

function trapOf(state: GameState): Flytrap {
  return state.flytraps[0]!;
}

/** An enemy of this kind in the field at this place. */
function enemyAt(state: GameState, kind: Enemy["kind"], x: number, y: number): Enemy {
  const enemy = state.enemies.find((candidate) => candidate.kind === kind)!;
  Object.assign(enemy, { state: "hovering", x, y, prevX: x, prevY: y });
  return enemy;
}

/** Lets the time of the traps run alone, without the enemies. */
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    moveFlytraps(state, events);
    state.tick += 1;
  }
  return events;
}

describe("the flytraps of the greenhouse", () => {
  it("has no traps in a wave without them", () => {
    const state = createState(1, WAVES.ants);
    moveFlytraps(state, []);
    flytrapHits(state, []);
    expect(state.flytraps).toEqual([]);
    expect(firstFlytraps(undefined)).toEqual([]);
  });

  it("stands at its fixed place with its head at the end of its stalk", () => {
    const [trap] = firstFlytraps(ONE);
    expect(trap).toMatchObject({ x: -826, y: 0, headX: -714, headY: 0, phase: "open" });
    expect(restOf(trap!)).toEqual({ x: -714, y: 0 });
  });

  it("comes with the floor in a flight, one trap behind the other, by turns at the two edges", () => {
    const plan: FlytrapPlan = { places: null, size: "plain" };
    const state = createState(1, { flytraps: plan });
    moveFlytraps(state, []);
    const first = state.flytraps.map(({ x }) => Math.sign(x));
    expect(new Set(first)).toEqual(new Set([-1, 1]));
    for (let second = 0; second < 40; second++) {
      // The last trap is over the field: it is still there after one second.
      const last = state.flytraps.at(-1)!;
      const { y } = last;
      run(state, 1);
      expect(y - last.y).toBeCloseTo(FLYTRAP.groundSpeed, 5);
      const seen = state.flytraps.filter(({ y: at }) => Math.abs(at) < FIELD.height / 2);
      expect(seen.length).toBeGreaterThanOrEqual(2);
      expect(seen.length).toBeLessThanOrEqual(5);
    }
    // The traps that went out over the bottom edge are gone.
    expect(state.flytraps[0]!.id).toBeGreaterThan(1);
  });

  it("snaps at a stone on its open head, after a short time", () => {
    const state = stateWith(ONE);
    Object.assign(state.player, { x: -714, y: -300 });
    const events: SimEvent[] = [];
    for (let tick = 0; tick < TICKS_PER_SECOND && trapOf(state).phase !== "shut"; tick++) {
      events.push(...step(state, { ...NO_INPUT, fire: true }));
    }
    expect(events.some(({ type }) => type === "flytrap-snap")).toBe(true);
    expect(trapOf(state).phase).toBe("shut");
    // The next stones bounce off the shut head.
    const more: SimEvent[] = [];
    for (let tick = 0; tick < TICKS_PER_SECOND / 2; tick++) {
      more.push(...step(state, { ...NO_INPUT, fire: true }));
    }
    expect(more.some(({ type }) => type === "flytrap-bounce")).toBe(true);
    expect(state.seeds.every(({ y }) => y < 0)).toBe(true);
  });

  it("catches the enemies in its jaws: a small one dies, a very tough one loses much, a far one is safe", () => {
    const state = stateWith(ONE);
    const [near, far] = state.enemies.filter(({ kind }) => kind === "ant");
    enemyAt(state, "ant", -690, 30);
    Object.assign(far!, { state: "hovering", x: 0, y: 0 });
    const stink = enemyAt(state, "stinkbug", -740, -40);
    const before = stink.hitPoints;
    state.drops.push({
      x: -700,
      y: 10,
      prevX: -700,
      prevY: 10,
      speedX: 0,
      speedY: -100,
      radius: 6,
    });
    snap(state, trapOf(state), false);
    const events = run(state, 0.2);
    expect(state.enemies).not.toContain(near);
    expect(state.enemies).toContain(far);
    expect(stink.hitPoints).toBeCloseTo(before * (1 - FLYTRAP.toughBite), 5);
    expect(state.drops).toEqual([]);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "flytrap-snap", caught: 1, big: false, hungry: false }),
    );
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", kind: "ant" }));
    expect(trapOf(state).caught).toBe(1);
  });

  /** Seven flies over the head of the trap at once and stays there, or goes away after this time. */
  function flyOver(leaveAfter: number) {
    const state = stateWith(ONE);
    const spots = state.player.spots;
    const events: SimEvent[] = [];
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) {
      const there = tick < leaveAfter * TICKS_PER_SECOND;
      Object.assign(state.player, there ? { x: -714, y: 0 } : { x: 0, y: -300 });
      events.push(...step(state, NO_INPUT));
    }
    return { state, events, lost: spots - state.player.spots };
  }

  it("trembles when Seven flies over its open head, then it bites: he loses a spot if he stays", () => {
    const { state, events, lost } = flyOver(1);
    expect(events).toContainEqual({ type: "flytrap-warn", x: -714, y: 0 });
    expect(events).toContainEqual(expect.objectContaining({ type: "flytrap-snap", big: false }));
    expect(lost).toBe(1);
    // It digests as long as after a stone.
    expect(trapOf(state).shutTicks).toBe(FLYTRAP.shutSeconds * TICKS_PER_SECOND);
  });

  it("snaps at nothing when Seven gets away in time", () => {
    const { events, lost } = flyOver(FLYTRAP.touchSeconds * 0.8);
    expect(events).toContainEqual(expect.objectContaining({ type: "flytrap-snap" }));
    expect(lost).toBe(0);
  });

  it("keeps the place of its bite on the floor in a flight", () => {
    const state = createState(1, { flytraps: { places: null, size: "plain" } });
    moveFlytraps(state, []);
    const trap = state.flytraps.find(isReady)!;
    Object.assign(state.player, { x: trap.headX, y: trap.headY });
    run(state, 0.1);
    const { y } = trap.aim!;
    run(state, 0.1);
    expect(y - trap.aim!.y).toBeCloseTo(FLYTRAP.groundSpeed * 0.1, 5);
  });

  it("feels nothing after the end of the level", () => {
    const state = stateWith(ONE);
    state.over = "won";
    Object.assign(state.player, { x: -714, y: 0 });
    run(state, 1);
    expect(trapOf(state).phase).toBe("open");
  });

  it("does not hurt Seven after a stone, and never catches a boss", () => {
    const state = stateWith(ONE);
    Object.assign(state.player, { x: -714, y: 0 });
    const boss = enemyAt(state, "ant", -714, 0);
    Object.assign(boss, { kind: "antqueen" });
    expect(isPrey(boss)).toBe(false);
    snap(state, trapOf(state), false);
    run(state, 0.2);
    expect(state.enemies).toContain(boss);
    expect(flytrapsHurt(state)).toBe(false);
    expect(state.player.spots).toBe(createState().player.spots);
  });

  it("digests, opens slowly and is ready again", () => {
    const state = stateWith(ONE);
    snap(state, trapOf(state), false);
    run(state, 0.2);
    expect(isReady(trapOf(state))).toBe(false);
    run(state, FLYTRAP.shutSeconds);
    expect(trapOf(state).phase).toBe("opening");
    const events = run(state, FLYTRAP.openSeconds);
    expect(events).toContainEqual({ type: "flytrap-ready", x: -714, y: 0 });
    expect(isReady(trapOf(state))).toBe(true);
  });

  it("bends its head toward a near enemy, but not far", () => {
    const state = stateWith(ONE);
    enemyAt(state, "ant", -600, 150);
    run(state, 2);
    const trap = trapOf(state);
    const moved = Math.hypot(trap.headX + 714, trap.headY);
    expect(moved).toBeGreaterThan(FLYTRAP.sizes.plain.lunge * 0.8);
    expect(moved).toBeLessThanOrEqual(FLYTRAP.sizes.plain.lunge + 0.01);
  });

  it("snaps at the burst of a special weapon and at the beam of the burning glass near its head", () => {
    const burst = stateWith(ONE);
    burst.specialBursts.push({ kind: "rocket", x: -650, y: 50, size: 1, power: 1 });
    flytrapHits(burst, []);
    expect(trapOf(burst).phase).toBe("snapping");
    const beam = stateWith(ONE);
    beam.beam = {
      x: -710,
      fromY: -300,
      toY: 300,
      halfWidth: 10,
      target: null,
      webCell: null,
      focus: 0,
      mirror: false,
      burnTicks: 0,
    };
    flytrapHits(beam, []);
    expect(trapOf(beam).phase).toBe("snapping");
    const away = stateWith(ONE);
    away.beam = {
      x: 0,
      fromY: -300,
      toY: 300,
      halfWidth: 10,
      target: null,
      webCell: null,
      focus: 0,
      mirror: false,
      burnTicks: 0,
    };
    flytrapHits(away, []);
    expect(trapOf(away).phase).toBe("open");
  });

  it("does not snap while its head is out of the field", () => {
    const state = stateWith({
      places: [{ x: -826, y: FIELD.height / 2 + 40, turn: 0 }],
      size: "plain",
    });
    state.specialBursts.push({
      kind: "rocket",
      x: -714,
      y: FIELD.height / 2 + 40,
      size: 1,
      power: 1,
    });
    flytrapHits(state, []);
    expect(isReady(trapOf(state))).toBe(false);
    expect(trapOf(state).phase).toBe("open");
  });

  it("lunges a big trap to the middle of its prey", () => {
    const state = stateWith(HUNGRY);
    expect(stoneBite(state, trapOf(state))).toEqual(restOf(trapOf(state)));
    enemyAt(state, "ant", -560, 100);
    const bite = stoneBite(state, trapOf(state));
    const rest = restOf(trapOf(state));
    expect(Math.hypot(bite.x - rest.x, bite.y - rest.y)).toBeCloseTo(FLYTRAP.sizes.big.lunge, 5);
    expect(bite.y).toBeGreaterThan(0);
  });
});

describe("a hungry trap of Feeding Time", () => {
  function feedingState(): GameState {
    const state = createState(1, {
      feeding: { swarms: [{ at: 999, slot: "cloud", count: 1 }], goal: 10 },
      flytraps: HUNGRY,
    });
    step(state, NO_INPUT);
    return state;
  }

  it("warns at Seven near it when it waited too long, bites there and hurts him", () => {
    const state = feedingState();
    const trap = trapOf(state);
    trap.hunger = trap.patience;
    Object.assign(state.player, { x: -600, y: 0 });
    const spots = state.player.spots;
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) {
      Object.assign(state.player, { x: -600, y: 0 });
      events.push(...step(state, NO_INPUT));
    }
    expect(events).toContainEqual({ type: "flytrap-warn", x: -600, y: 0 });
    expect(events).toContainEqual(expect.objectContaining({ type: "flytrap-snap", hungry: true }));
    expect(state.player.spots).toBe(spots - 1);
    // It caught nothing: it opens again sooner.
    expect(trap.shutTicks).toBe(FEEDING.missShutSeconds * TICKS_PER_SECOND);
  });

  it("bites in front of itself when Seven is far, and misses him", () => {
    const state = feedingState();
    const trap = trapOf(state);
    trap.hunger = trap.patience;
    const spots = state.player.spots;
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) events.push(...step(state, NO_INPUT));
    const warn = events.find((event) => event.type === "flytrap-warn");
    expect(warn).toBeDefined();
    expect(Math.hypot(warn!.x + 676, warn!.y)).toBeLessThan(FLYTRAP.sizes.big.lunge);
    expect(state.player.spots).toBe(spots);
  });

  it("gets no hunger after the goal", () => {
    const state = feedingState();
    state.feeding!.doneTicks = 0;
    const trap = trapOf(state);
    trap.hunger = trap.patience;
    run(state, 3);
    expect(trap.phase).toBe("open");
  });
});
