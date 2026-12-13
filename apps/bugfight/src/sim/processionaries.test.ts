import { describe, expect, test } from "vitest";
import { PROCESSIONARY } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { wrap } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { chainOf } from "./processionaries.ts";
import { createState, type GameState, type Processionary } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.processionaries.processionaries!;

/** The living caterpillars of a chain, from the head to the end. */
const chainMembers = (state: GameState, chain: number): Processionary[] =>
  state.enemies
    .filter(
      (enemy): enemy is Processionary =>
        enemy.kind === "processionary" && enemy.chain === chain && enemy.hitPoints > 0,
    )
    .sort((a, b) => a.behind - b.behind);

/** A game with the chains. Nothing can hurt Seven. */
function chainGame(): GameState {
  const state = createState(1, WAVES.processionaries);
  state.player.immortal = true;
  return state;
}

/** The game after all caterpillars of the first chain are in the field. */
function inField(): GameState {
  const state = chainGame();
  runUntil(state, () => chainMembers(state, 0).every((member) => member.state === "crawling"));
  return state;
}

/** Kills a caterpillar and runs one tick, so that the dead one leaves the list. */
function kill(state: GameState, caterpillar: Processionary): void {
  hurt(state, caterpillar, caterpillar.hitPoints, []);
  step(state, NO_INPUT);
}

describe("the processionary caterpillars", () => {
  test("wait out of the field at the side edges in their chains, with a tougher head", () => {
    const state = chainGame();
    expect(state.enemies).toHaveLength(GROUP.chains * GROUP.length);
    const first = chainMembers(state, 0);
    expect(first[0]!.head).toBe(true);
    expect(first[0]!.hitPoints).toBe(PROCESSIONARY.headHitPoints);
    expect(first.slice(1).every((member) => !member.head)).toBe(true);
    expect(first[1]!.hitPoints).toBe(PROCESSIONARY.hitPoints);
    expect(state.enemies.every((enemy) => enemy.state === "waiting")).toBe(true);
    expect(state.enemies.every((enemy) => Math.abs(enemy.x) > FIELD.width / 2)).toBe(true);
    // The first chain comes from the left, the second one from the right.
    expect(first[0]!.x).toBeLessThan(0);
    expect(chainMembers(state, 1)[0]!.x).toBeGreaterThan(0);
  });

  test("crawl into the field nose to tail, and the second chain starts later", () => {
    const state = inField();
    const members = chainMembers(state, 0);
    for (let place = 1; place < members.length; place++) {
      const a = members[place - 1]!;
      const b = members[place]!;
      // On the thread, the way between two is the spacing. In a curve, the straight line is shorter.
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThanOrEqual(PROCESSIONARY.spacing + 0.5);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(PROCESSIONARY.spacing * 0.6);
    }
    expect(chainOf(state, 1)).toBeUndefined();
    runUntil(state, () => chainOf(state, 1) !== undefined, PROCESSIONARY.chainGapSeconds + 1);
    expect(state.tick).toBeGreaterThanOrEqual(ticksOf(PROCESSIONARY.chainGapSeconds));
  });

  test("the head crawls in zigzags from side to side, row by row lower, then in a circle around Seven", () => {
    const state = inField();
    const chain = chainOf(state, 0)!;
    const rows: number[] = [];
    runUntil(
      state,
      () => {
        if (rows.at(-1) !== chain.row) rows.push(chain.row);
        return chain.path === "milling";
      },
      60,
    );
    expect(rows).toEqual(PROCESSIONARY.rows.map((_, row) => row));
    // In the circle, the head gets nearer to Seven, but not as near as the circle: it cannot turn so fast.
    const head = () => chainMembers(state, 0)[0]!;
    const distance = () => Math.hypot(head().x - state.player.x, head().y - state.player.y);
    runUntil(state, () => chain.pathTicks > ticksOf(1), 2);
    const early = distance();
    runUntil(state, () => chain.pathTicks > ticksOf(PROCESSIONARY.millSeconds * 0.95), 10);
    expect(distance()).toBeLessThan(early - 80);
    expect(distance()).toBeGreaterThan(PROCESSIONARY.millTo - PROCESSIONARY.reach);
    // After the circle, the zigzag starts again at the top.
    runUntil(state, () => chain.path === "snaking", 2);
    expect(chain.row).toBe(0);
    // It stays in the field.
    for (const member of chainMembers(state, 0)) {
      expect(Math.abs(member.x)).toBeLessThan(FIELD.width / 2);
    }
  });

  test("the caterpillars behind a dead one close the gap: the chain stays together", () => {
    const state = inField();
    const middle = chainMembers(state, 0)[5]!;
    kill(state, middle);
    const behindIt = chainMembers(state, 0)[5]!;
    expect(behindIt.behind).toBeGreaterThan(5 * PROCESSIONARY.spacing);
    runUntil(
      state,
      () =>
        chainMembers(state, 0).every(
          (member, place) => member.behind < place * PROCESSIONARY.spacing + 1e-6,
        ),
      1,
    );
    const members = chainMembers(state, 0);
    expect(members).toHaveLength(GROUP.length - 1);
    members.forEach((member, place) => {
      expect(member.behind).toBeCloseTo(place * PROCESSIONARY.spacing, 6);
    });
  });

  test("when the head dies, the next caterpillar is the head, and the chain does not stop", () => {
    const state = inField();
    const [head, next] = chainMembers(state, 0);
    kill(state, head!);
    expect(next!.head).toBe(true);
    expect(next!.behind).toBe(0);
    expect(next!.state).toBe("crawling");
    // The chain crawls on at once: at 150 units per second, the new head crawls 10 units in 0.07 seconds.
    const before = { x: next!.x, y: next!.y };
    runUntil(state, () => Math.hypot(next!.x - before.x, next!.y - before.y) > 10, 0.1);
    // The last caterpillar dies: nothing breaks.
    for (const member of chainMembers(state, 0)) kill(state, member);
    expect(chainMembers(state, 0)).toHaveLength(0);
  });

  test("a wrapped head stops its whole chain", () => {
    const state = inField();
    const members = chainMembers(state, 0);
    const places = () => members.map((member) => `${member.x.toFixed(2)},${member.y.toFixed(2)}`);
    wrap(state, members[0]!);
    step(state, NO_INPUT);
    const before = places();
    for (let tick = 0; tick < 30; tick++) step(state, NO_INPUT);
    expect(places()).toEqual(before);
  });

  test("a wrapped caterpillar in the middle stops its whole chain too", () => {
    const state = inField();
    const members = chainMembers(state, 0);
    const places = () => members.map((member) => `${member.x.toFixed(2)},${member.y.toFixed(2)}`);
    wrap(state, members[6]!);
    step(state, NO_INPUT);
    const before = places();
    for (let tick = 0; tick < 30; tick++) step(state, NO_INPUT);
    expect(places()).toEqual(before);
  });

  test("a touch costs Seven a spot", () => {
    const state = inField();
    state.player.immortal = false;
    const head = chainMembers(state, 0)[0]!;
    const spots = state.player.spots;
    state.player.x = head.x;
    state.player.y = head.y;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("a wave runs from the head to the end: they bristle up, and each second one shoots a hair to both sides", () => {
    const state = inField();
    const chain = chainOf(state, 0)!;
    chain.hairTicks = 1;
    state.drops = [];
    runUntil(state, () => chainMembers(state, 0)[0]!.state === "bristling", 1);
    expect(chainMembers(state, 0).filter((member) => member.state === "bristling")).toHaveLength(1);
    const { hairs } = PROCESSIONARY;
    const events = runUntil(state, () => state.drops.length > 0, 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-spit" }));
    expect(state.drops).toHaveLength(2);
    for (const hair of state.drops) {
      expect(Math.hypot(hair.speedX, hair.speedY)).toBeCloseTo(hairs.speed);
    }
    // At the end, all are calm, and the next wave waits.
    runUntil(state, () => chain.hairTicks > 0, 5);
    expect(chain.hairTicks).toBeLessThanOrEqual(ticksOf(hairs.againSeconds));
    expect(chainMembers(state, 0).every((member) => member.state === "crawling")).toBe(true);
  });

  test("the hair on the side of Seven turns to him, the other one flies straight to the side", () => {
    const state = inField();
    const chain = chainOf(state, 0)!;
    chain.hairTicks = 1;
    state.drops = [];
    // The chain crawls to the right in its first row: Seven is under it, 45 degrees behind its head.
    runUntil(state, () => chain.hairTicks <= -ticksOf(PROCESSIONARY.hairs.bristleSeconds), 1);
    const head = chainMembers(state, 0)[0]!;
    expect(head.aimX).toBeCloseTo(1);
    state.player.x = head.x - 300;
    state.player.y = head.y - 300;
    state.drops = [];
    runUntil(state, () => state.drops.length > 0, 1);
    const [down, up] = state.drops.slice(0, 2).sort((a, b) => a.speedY - b.speedY);
    expect(down!.speedX / down!.speedY).toBeCloseTo(1, 1);
    expect(up!.speedX).toBeCloseTo(0);
    expect(up!.speedY).toBeCloseTo(PROCESSIONARY.hairs.speed);
  });

  test("a wrapped caterpillar shoots no hairs, and no hair flies after the end of the game", () => {
    const state = inField();
    const chain = chainOf(state, 0)!;
    state.drops = [];
    chain.hairTicks = 1;
    const wrapped = chainMembers(state, 0)[2]!;
    wrap(state, wrapped);
    runUntil(state, () => {
      expect(wrapped.state).toBe("crawling");
      return state.drops.length >= 4;
    });
    state.over = "lost";
    const shot = state.drops.length;
    step(state, NO_INPUT);
    runUntil(state, () => state.drops.length <= shot, 1);
    expect(chain.hairTicks).toBeLessThan(0);
  });
});
