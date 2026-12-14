import { describe, expect, test } from "vitest";
import { CUCKOO_WASP } from "../content/cuckoowasps.ts";
import { WAVES } from "../content/waves.ts";
import { curlCuckoo } from "./cuckoowasps.ts";
import { cuckooBalls } from "./cuckoo-balls.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { createEnemies } from "./enemies.ts";
import { lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt, seedHits } from "./hits.ts";
import { createState, type CuckooWasp, type GameState, type Seed } from "./state.ts";
import { runUntil } from "./testing.ts";

const waspsOf = (state: GameState): CuckooWasp[] =>
  state.enemies.filter((enemy): enemy is CuckooWasp => enemy.kind === "cuckoowasp");

/** A game with the cuckoo wasps in their flight. Nothing can hurt Seven, and no fan comes. */
function cuckooGame(): GameState {
  const state = createState(1, WAVES.cuckoowasps);
  state.player.immortal = true;
  state.attacks.cuckoowasp.ticks = Infinity;
  runUntil(state, () => waspsOf(state).every((wasp) => wasp.state === "gliding"), 6);
  return state;
}

/** One cuckoo wasp alone in the middle of the field. */
function oneWasp(): { state: GameState; wasp: CuckooWasp } {
  const state = cuckooGame();
  const wasp = waspsOf(state)[0]!;
  state.enemies = [wasp];
  Object.assign(wasp, { x: 0, y: 100 });
  return { state, wasp };
}

const stone = (x: number, y: number, kind: Seed["kind"] = "stone"): Seed => ({
  x,
  y,
  prevX: x,
  prevY: y,
  speedX: 0,
  speedY: 800,
  radius: 7,
  damage: 8,
  kind,
  hit: [],
  pierce: 2,
  finale: false,
});

/** A stone hits at this place. Returns the events. */
function hitAt(
  state: GameState,
  x: number,
  y: number,
  kind?: Seed["kind"],
  coat?: Seed["coat"],
): SimEvent[] {
  const events: SimEvent[] = [];
  state.seeds = [{ ...stone(x, y, kind), ...(coat === undefined ? {} : { coat }) }];
  seedHits(state, events);
  return events;
}

describe("the cuckoo wasps", () => {
  test("come down in a spiral and fly their curves over Seven", () => {
    const state = cuckooGame();
    expect(waspsOf(state)).toHaveLength(WAVES.cuckoowasps.cuckoowasps!.count);
    const end = state.tick + ticksOf(2);
    runUntil(state, () => state.tick >= end, 3);
    expect(waspsOf(state).every((wasp) => wasp.y > 0)).toBe(true);
  });

  test("one aims, its direction stops, and it shoots a fan of 3 shining splinters", () => {
    const state = cuckooGame();
    runUntil(state, () => waspsOf(state)[0]!.stateTicks > ticksOf(CUCKOO_WASP.restSeconds), 4);
    state.attacks.cuckoowasp.ticks = 1;
    runUntil(state, () => waspsOf(state).some((wasp) => wasp.state === "aiming"), 1);
    const aiming = waspsOf(state).filter((wasp) => wasp.state === "aiming");
    expect(aiming).toHaveLength(1);
    expect(lineOf(aiming[0]!)).toBeNull();
    runUntil(state, () => lineOf(aiming[0]!) !== null, 1);
    const events = runUntil(state, () => aiming[0]!.state === "gliding", 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "cuckoo-fan" }));
    expect(state.drops.map((drop) => drop.look)).toEqual(["shard", "shard", "shard"]);
  });

  test("a hit hurts it and rolls it up: the ball rolls away from the stone", () => {
    const { state, wasp } = oneWasp();
    const events = hitAt(state, -20, 80);
    expect(wasp.hitPoints).toBe(CUCKOO_WASP.hitPoints - 8);
    expect(wasp.state).toBe("balled");
    expect(events).toContainEqual(expect.objectContaining({ type: "cuckoo-curl" }));
    // The stone came from the left under it.
    expect(wasp.speedX).toBeGreaterThan(0);
    expect(wasp.speedY).toBeGreaterThan(0);
    const { x } = wasp;
    runUntil(state, () => wasp.x > x + 50, 1);
    expect(wasp.turn.w).toBeLessThan(1);
  });

  test.each([
    ["stone", undefined],
    ["piercer", "resin"],
    ["splitter", "chili"],
  ] as const)(
    "a %s with the coating %s bounces off the ball with sparks, does no harm, and pushes it",
    (kind, coat) => {
      const { state, wasp } = oneWasp();
      hitAt(state, 0, 80);
      const { hitPoints, speedX } = wasp;
      wasp.clinkTicks = 100;
      const events = hitAt(state, -22, wasp.y - 10, kind, coat);
      expect(wasp.hitPoints).toBe(hitPoints);
      expect(wasp.speedX).toBeGreaterThan(speedX + 50);
      expect(events.map((event) => event.type)).toEqual(["armor-hit", "cuckoo-clink"]);
      // No stone flies on, and the ball does not burn or stick.
      expect(state.seeds).toEqual([]);
      expect(state.burns).toEqual([]);
      expect(state.sticky).toEqual([]);
      expect(Math.hypot(wasp.speedX, wasp.speedY)).toBeLessThanOrEqual(
        CUCKOO_WASP.mostSpeed + 0.001,
      );
    },
  );

  test("the two stones of a double barrel make one clink", () => {
    const { state } = oneWasp();
    hitAt(state, 0, 80);
    waspsOf(state)[0]!.clinkTicks = 100;
    const events: SimEvent[] = [];
    state.seeds = [stone(-12, 85), stone(12, 85)];
    seedHits(state, events);
    expect(events.filter((event) => event.type === "cuckoo-clink")).toHaveLength(1);
  });

  test("the ball bounces off the edges and opens: dizzy, harmless and soft. Then it flies again", () => {
    const { state, wasp } = oneWasp();
    hitAt(state, 0, 80);
    const events = runUntil(state, () => wasp.state === "dizzy", CUCKOO_WASP.ballSeconds + 0.1);
    expect(events.filter((event) => event.type === "cuckoo-bounce").length).toBeGreaterThan(0);
    expect(events).toContainEqual(expect.objectContaining({ type: "cuckoo-open" }));
    const sim = simOf("cuckoowasp");
    expect(sim.harmless!(wasp)).toBe(true);

    // Each hit counts double, and it does not roll up again.
    const { hitPoints } = wasp;
    expect(hurt(state, wasp, 8, [])).toBe(false);
    expect(wasp.hitPoints).toBe(hitPoints - 8 * CUCKOO_WASP.soft);
    expect(wasp.state).toBe("dizzy");
    const { speedX } = wasp;
    sim.push!(wasp, { x: wasp.x - 9, y: wasp.y }, 8, []);
    expect(wasp.speedX).toBe(speedX);

    // Low in the field it floats up: Seven shoots up.
    wasp.y = -300;
    runUntil(state, () => wasp.state === "recovering", CUCKOO_WASP.dizzySeconds + 0.1);
    expect(wasp.y).toBeGreaterThan(-60);
    expect(sim.harmless!(wasp)).toBe(true);
    runUntil(state, () => wasp.state === "gliding", 2);
    expect(sim.harmless!(wasp)).toBe(false);
  });

  test("a fire has no place: the ball rolls on in its flight. The last hit makes no ball", () => {
    const { wasp } = oneWasp();
    Object.assign(wasp, { aimX: 1, aimY: 0, speedX: 0, speedY: 0 });
    curlCuckoo(wasp, wasp.hitPoints + 2, []);
    expect(wasp.state).toBe("balled");
    expect(wasp.speedX).toBeCloseTo(CUCKOO_WASP.startSpeed);

    const dead = oneWasp().wasp;
    dead.hitPoints = 0;
    curlCuckoo(dead, 8, []);
    expect(dead.state).toBe("gliding");
  });

  test("after the end of the game, no fan comes", () => {
    const state = cuckooGame();
    state.attacks.cuckoowasp.ticks = 1;
    state.over = "lost";
    const end = state.tick + ticksOf(0.5);
    runUntil(state, () => state.tick >= end, 1);
    expect(waspsOf(state).some((wasp) => wasp.state === "aiming")).toBe(false);
  });
});

describe("the billiards of the balls", () => {
  /** A ball that rolls to the right, at the left of another enemy. */
  function ballAt(other: "cuckoowasp" | "beetle" | "ant"): {
    state: GameState;
    ball: CuckooWasp;
    events: SimEvent[];
  } {
    const { state, wasp: ball } = oneWasp();
    curlCuckoo(ball, ball.hitPoints + 1, []);
    Object.assign(ball, { speedX: 500, speedY: 0, ballTicks: 300 });
    const choice = { cuckoowasp: "cuckoowasps", beetle: "beetles", ant: "ants" } as const;
    const enemy = createEnemies(WAVES[choice[other]], 50)[0]!;
    Object.assign(enemy, { x: 30, y: 100 });
    const flying = { cuckoowasp: "gliding", beetle: "hovering", ant: "formation" } as const;
    Object.assign(enemy, { state: flying[other] });
    state.enemies.push(enemy);
    const events: SimEvent[] = [];
    cuckooBalls(state, events);
    return { state, ball, events };
  }

  test("it kills a small enemy and rolls on through it", () => {
    const { state, ball, events } = ballAt("ant");
    expect(state.enemies).toEqual([ball]);
    expect(ball.speedX).toBe(500);
    expect(events.map((event) => event.type)).toContain("cuckoo-strike");
    expect(events.map((event) => event.type)).toContain("enemy-died");
    // Each strike makes the time of the ball shorter: the soft moment comes sooner.
    expect(ball.ballTicks).toBe(300 - ticksOf(CUCKOO_WASP.bumpSeconds));
  });

  test("it bounces off a tough enemy, and does not hit it again at once", () => {
    const { state, ball } = ballAt("beetle");
    expect(state.enemies).toHaveLength(2);
    expect(ball.speedX).toBe(-500);
    const events: SimEvent[] = [];
    cuckooBalls(state, events);
    expect(events).toEqual([]);
  });

  test("it knocks a flying cuckoo wasp dizzy at once, with some damage", () => {
    const { state } = ballAt("cuckoowasp");
    const cousin = waspsOf(state)[1]!;
    expect(cousin.state).toBe("dizzy");
    expect(cousin.hitPoints).toBe(CUCKOO_WASP.hitPoints - CUCKOO_WASP.cousinDamage);
    expect(cousin.speedX).toBeGreaterThan(0);
  });

  test("two balls swap their speeds, as two billiard balls do", () => {
    const { state, wasp: ball } = oneWasp();
    const other: CuckooWasp = { ...ball, id: 99, x: 30, struck: [] };
    state.enemies.push(other);
    for (const one of [ball, other]) curlCuckoo(one, one.hitPoints + 1, []);
    Object.assign(ball, { speedX: 500, speedY: 0 });
    Object.assign(other, { speedX: -100, speedY: 0 });
    cuckooBalls(state, []);
    expect(ball.speedX).toBeCloseTo(-100);
    expect(other.speedX).toBeCloseTo(500);
    expect([ball.state, other.state]).toEqual(["balled", "balled"]);
    // They roll apart now: they do not knock again.
    ball.struck = [];
    other.struck = [];
    cuckooBalls(state, []);
    expect(ball.speedX).toBeCloseTo(-100);
  });
});
