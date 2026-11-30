import { isWrapped, wrap } from "./cocoons.ts";
import { specialHits } from "./specials.ts";
import { describe, expect, test } from "vitest";
import { WEAVER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { ABOVE_FIELD, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Weaver } from "./state.ts";
import { step } from "./step.ts";
import { hubOf, isBiting, nearestHole, webOf } from "./weavers.ts";
import { cellAt, mendPlaceOf, startAnchorOf } from "./webs.ts";

const weaversOf = (state: GameState): Weaver[] =>
  state.enemies.filter((enemy): enemy is Weaver => enemy.kind === "weaver");

/** Runs until `done` is true. Fails after `mostSeconds`. Returns the events. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return events;
    events.push(...step(state, NO_INPUT));
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the weavers only, no ants. Nothing can hurt Seven. Seven is far to the side: no bite. */
function weaverGame(): GameState {
  const state = createState(1, { weavers: WAVES.weavers.weavers! });
  state.player.immortal = true;
  state.player.x = -760;
  return state;
}

/** A game with one weaver that sits in its finished web. */
function sittingWeaver(): { state: GameState; weaver: Weaver } {
  const state = weaverGame();
  const weaver = weaversOf(state)[0]!;
  state.enemies = [weaver];
  runUntil(state, () => weaver.state === "sitting");
  return { state, weaver };
}

describe("the orb weavers", () => {
  test("lower themselves from the top edge, one after the other, and spin their webs", () => {
    const state = weaverGame();
    const [first, second] = weaversOf(state);
    expect(weaversOf(state)).toHaveLength(2);
    expect(first!.y).toBe(ABOVE_FIELD);
    expect(state.webs).toHaveLength(0);

    runUntil(state, () => first!.state === "lowering");
    expect(second!.state).toBe("waiting");
    // Its web is there from the start, with nothing spun yet. It hangs at the outer end.
    const web = webOf(state, first!)!;
    expect(web.built).toBe(0);
    expect(web.x).toBe(hubOf(state.wave.weavers!, 0).x);
    expect(web.x).toBeLessThan(0);

    runUntil(state, () => first!.state === "spinning", 2);
    const anchor = startAnchorOf(web);
    expect(first!.x).toBeCloseTo(anchor.x, 6);
    expect(first!.y).toBeCloseTo(anchor.y, 6);

    // While it spins, the web grows. Then it sits in the hub, and its web is finished.
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(web.built).toBeGreaterThan(0);
    expect(web.built).toBeLessThan(1);
    runUntil(state, () => first!.state === "sitting", WEAVER.spinSeconds + 0.1);
    expect(web.built).toBe(1);
    expect([first!.x, first!.y]).toEqual([web.x, web.y]);

    // The second web hangs at the right.
    runUntil(state, () => second!.state === "sitting");
    expect(webOf(state, second!)!.x).toBeGreaterThan(0);
  });

  test("sit head down and watch Seven", () => {
    const { state, weaver } = sittingWeaver();
    state.player.x = weaver.x;
    state.player.y = -400;
    step(state, NO_INPUT);
    expect(weaver.aimY).toBeCloseTo(-1, 3);
  });

  test("climb out of the net of a silk bomb at once: silk is their own stuff", () => {
    const { state, weaver } = sittingWeaver();
    state.specialBursts.push({ kind: "silk", x: weaver.x, y: weaver.y });
    specialHits(state, []);
    expect(isWrapped(state, weaver)).toBe(false);
  });

  test("do not bite while something wrapped them in a cocoon", () => {
    const { state, weaver } = sittingWeaver();
    wrap(state, weaver);
    state.attacks.weaver.ticks = 1;
    state.player.x = weaver.x + 40;
    state.player.y = -300;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("sitting");
  });

  test("raise their front legs when Seven is under them, drop, bite, and climb back", () => {
    const { state, weaver } = sittingWeaver();
    state.attacks.weaver.ticks = 1;
    state.player.x = weaver.x + 40;
    state.player.y = -300;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("threatening");
    expect(isBiting(weaver)).toBe(true);
    expect([weaver.targetX, weaver.targetY]).toEqual([weaver.x + 40, -300]);
    const hub = { x: weaver.x, y: weaver.y };

    // Seven flies away. The target stays: the weaver holds still for the warning and drops there.
    state.player.x = weaver.x + 300;
    runUntil(state, () => weaver.state === "dropping", 1);
    expect([weaver.x, weaver.y]).toEqual([hub.x, hub.y]);
    runUntil(state, () => weaver.state === "biting", 1);
    expect([weaver.x, weaver.y]).toEqual([hub.x + 40, -300]);
    // It bites for a moment, then it climbs back to the hub and rests.
    runUntil(state, () => weaver.state === "climbing", WEAVER.biteSeconds + 0.05);
    // It climbs head first.
    step(state, NO_INPUT);
    expect(weaver.aimY).toBeGreaterThan(0.9);
    runUntil(state, () => weaver.state === "sitting", 2);
    expect([weaver.x, weaver.y]).toEqual([hub.x, hub.y]);
    expect(weaver.restTicks).toBeGreaterThan(ticksOf(WEAVER.restSeconds) - 2);
  });

  test("bite Seven when he stays under them", () => {
    const { state, weaver } = sittingWeaver();
    state.player.immortal = false;
    state.attacks.weaver.ticks = 1;
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) {
      state.player.x = weaver.state === "sitting" ? weaver.x : state.player.x;
      state.player.y = -300;
      events.push(...step(state, NO_INPUT));
    }
    expect(events.some((event) => event.type === "player-hit")).toBe(true);
  });

  test("do not bite Seven over them, beside them, or after the end of the game", () => {
    const { state, weaver } = sittingWeaver();
    state.attacks.weaver.ticks = 1;
    state.player.x = weaver.x;
    state.player.y = weaver.y + 50;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("sitting");
    expect(state.attacks.weaver.ticks).toBe(ticksOf(0.25));

    state.player.y = -300;
    state.player.x = weaver.x + WEAVER.biteSide + 10;
    state.attacks.weaver.ticks = 1;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("sitting");

    // A rested weaver bites. Its warning ends after the end of the game: it does not drop.
    state.player.x = weaver.x;
    state.attacks.weaver.ticks = 1;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("threatening");
    state.over = "won";
    runUntil(state, () => weaver.state !== "threatening", 1);
    expect(weaver.state).toBe("sitting");
    // After the end, no new bite starts.
    state.attacks.weaver.ticks = 1;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("sitting");
  });

  test("of two weavers over Seven, the nearer one bites, and a weaver that rests does not", () => {
    const state = weaverGame();
    const [left, right] = weaversOf(state);
    runUntil(state, () => left!.state === "sitting" && right!.state === "sitting");
    state.player.x = right!.x - 30;
    state.player.y = -300;
    state.attacks.weaver.ticks = 1;
    step(state, NO_INPUT);
    expect(right!.state).toBe("threatening");
    expect(left!.state).toBe("sitting");

    const { state: alone, weaver } = sittingWeaver();
    weaver.restTicks = 1000;
    alone.player.x = weaver.x;
    alone.player.y = -300;
    alone.attacks.weaver.ticks = 1;
    step(alone, NO_INPUT);
    expect(weaver.state).toBe("sitting");
  });

  test("run to each hole of their web, mend it, and then go back to the hub", () => {
    const { state, weaver } = sittingWeaver();
    const web = webOf(state, weaver)!;
    const hub = { x: weaver.x, y: weaver.y };
    for (const cell of [1, 6]) {
      web.cells[cell] = { strength: 0, open: true };
    }
    expect(nearestHole(web, web.x + 200)).toBe(6);
    step(state, NO_INPUT);
    expect(weaver.state).toBe("running");
    // Both holes are 2.5 cells from the hub: the first one wins.
    expect(weaver.cell).toBe(1);
    runUntil(state, () => weaver.state === "mending", 2);
    const place = mendPlaceOf(web, 1);
    expect(weaver.x).toBeCloseTo(place.x, 6);
    // While it mends, the cell stays open: the stones still fly through. The threads grow back.
    step(state, NO_INPUT);
    expect(web.cells[1]!.open).toBe(true);
    expect(web.cells[1]!.strength).toBeGreaterThan(0);
    const events = runUntil(state, () => weaver.cell === 6, WEAVER.mendSeconds + 0.1);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "web-mended", id: web.id, cell: 1 }),
    );
    expect(web.cells[1]).toEqual({ strength: 1, open: false });
    runUntil(state, () => weaver.state === "running" && weaver.cell === -1, 5);
    runUntil(state, () => weaver.state === "sitting", 3);
    expect([weaver.x, weaver.y]).toEqual([hub.x, hub.y]);
    expect(web.cells.every((cell) => !cell.open)).toBe(true);
  });

  test("are open to hits while they mend: the stones fly through the hole", () => {
    const { state, weaver } = sittingWeaver();
    const web = webOf(state, weaver)!;
    const cell = cellAt(web, web.x + 10);
    web.cells[cell] = { strength: 0, open: true };
    runUntil(state, () => weaver.state === "mending", 2);
    state.player.y = -300;
    for (let tick = 0; tick < TICKS_PER_SECOND / 2; tick++) {
      state.player.x = weaver.x;
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(weaver.hitPoints).toBeLessThan(WEAVER.hitPoints);
  });

  test("leave their web when they die: it tears loose", () => {
    const { state, weaver } = sittingWeaver();
    weaver.hitPoints = 1;
    const span = webOf(state, weaver)!;
    state.seeds.push({
      x: weaver.x,
      y: weaver.y,
      prevX: weaver.x,
      prevY: weaver.y,
      speedY: 0,
      radius: 7,
      damage: 8,
    });
    const events = step(state, NO_INPUT);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", kind: "weaver" }));
    expect(state.webs).not.toContain(span);
    expect(state.webs).toHaveLength(0);
  });

  test("do nothing without a web, and find the next hole when the cell to mend is gone", () => {
    const { state, weaver } = sittingWeaver();
    const web = webOf(state, weaver)!;
    weaver.state = "mending";
    weaver.cell = 99;
    step(state, NO_INPUT);
    expect(weaver.state).toBe("running");
    expect(weaver.cell).toBe(-1);
    state.webs = [];
    const before = { x: weaver.x, y: weaver.y };
    step(state, NO_INPUT);
    expect({ x: weaver.x, y: weaver.y }).toEqual(before);
    expect(web.cells).toHaveLength(WEAVER.cells);
  });
});
