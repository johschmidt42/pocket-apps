import { describe, expect, test } from "vitest";
import { HARLEQUIN, HARLEQUIN_LEAD } from "../content/harlequins.ts";
import { WAVES, type Wave } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { lineOf } from "./enemy-kinds.ts";
import { FIELD } from "./field.ts";
import {
  formationPlaceOf,
  harlequinDied,
  harlequinLeadDied,
  isAttacking,
  leadOf,
  showPlaceOf,
  type Pilot,
} from "./harlequins.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type Harlequin } from "./state.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.harlequins.harlequins!;

const pilotsOf = (state: GameState): Pilot[] =>
  state.enemies.filter(
    (enemy): enemy is Pilot => enemy.kind === "harlequin" || enemy.kind === "harlequinlead",
  );
const memberOf = (state: GameState, member: number, squad = 0): Harlequin =>
  pilotsOf(state).find(
    (pilot): pilot is Harlequin =>
      pilot.kind === "harlequin" && pilot.member === member && pilot.squad === squad,
  )!;

/** A game with the squad. Nothing can hurt Seven. */
function squadGame(wave: Wave = WAVES.harlequins): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  return state;
}

/** The squad in its formation, with no attack so far. */
function formedGame(wave?: Wave): GameState {
  const state = squadGame(wave);
  state.attacks.harlequin.ticks = Infinity;
  const settled = ticksOf(HARLEQUIN.restSeconds + 0.5);
  runUntil(
    state,
    () => pilotsOf(state).every((pilot) => pilot.state === "holding" && pilot.stateTicks > settled),
    9,
  );
  return state;
}

/** Kills an enemy with a weapon. */
function kill(state: GameState, enemy: Pilot): void {
  expect(hurt(state, enemy, 1000, [])).toBe(true);
  state.enemies.splice(state.enemies.indexOf(enemy), 1);
}

describe("the harlequin ladybugs", () => {
  test("come as squads of 7: a leader, who is tougher, and three pairs", () => {
    const state = squadGame({ harlequins: { count: 10, top: 320 } });
    const pilots = pilotsOf(state);
    expect(pilots).toHaveLength(10);
    const leads = pilots.filter((pilot) => pilot.kind === "harlequinlead");
    expect(leads.map((lead) => lead.squad)).toEqual([0, 1]);
    expect(leads[0]!.hitPoints).toBe(HARLEQUIN_LEAD.hitPoints);
    expect(memberOf(state, 2, 1).hitPoints).toBe(HARLEQUIN.hitPoints);
    // The second squad comes later, and from the other side.
    expect(leads[1]!.delayTicks).toBeGreaterThan(leads[0]!.delayTicks);
    expect(leads[1]!.x).toBe(-leads[0]!.x);
  });

  test("fly an air show: a V, then a row in a loop, and at the end each one goes to its place", () => {
    // In the V, a pair is behind the leader, one at each side.
    const [lead, left, right] = [0, 1, 2].map((member) => showPlaceOf(0, member, 0.3));
    expect(left!.x).toBeLessThan(lead!.x);
    expect(left!.x).toBe(right!.x);
    expect(left!.y + right!.y).toBeCloseTo(2 * lead!.y);
    // In the loop, they fly one after the other on the same way: upside down at the top.
    const top = showPlaceOf(0, 0, 1.72);
    expect(top.aimX).toBeLessThan(-0.9);
    expect(top.y).toBeGreaterThan(lead!.y + 1.9 * HARLEQUIN.show.loopRadius);

    const state = formedGame();
    for (const pilot of pilotsOf(state)) {
      const place = formationPlaceOf(GROUP, pilot, state.tick);
      expect(Math.hypot(pilot.x - place.x, pilot.y - place.y)).toBeLessThan(60);
    }
    // The leader is at the low tip.
    const lowest = pilotsOf(state).toSorted((a, b) => a.y - b.y)[0]!;
    expect(lowest.kind).toBe("harlequinlead");
  });

  test.each([7, 14, 21])("%i of them have their places in the field", (count) => {
    const group = { count, top: 400 };
    for (let place = 0; place < count; place++) {
      for (let tick = 0; tick < 720; tick += 40) {
        const at = formationPlaceOf(
          group,
          { squad: Math.floor(place / 7), member: place % 7 },
          tick,
        );
        expect(Math.abs(at.x)).toBeLessThan(FIELD.width / 2);
        expect(Math.abs(at.y)).toBeLessThan(FIELD.height / 2);
      }
    }
  });

  test("the leader sends a pair: one dives to the left of Seven, one to the right, and each fires 3 shots", () => {
    const state = formedGame();
    state.attacks.harlequin.ticks = 1;
    const events = runUntil(state, () => pilotsOf(state).some(isAttacking), 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "harlequin-command" }));
    expect(leadOf(state, 0)!.state).toBe("commanding");
    const pair = pilotsOf(state).filter(isAttacking);
    expect(pair).toHaveLength(2);
    expect(pair.map((pilot) => Math.sign(pilot.spotX - state.player.x)).sort()).toEqual([-1, 1]);

    state.attacks.harlequin.ticks = Infinity;
    const one = pair[0]!;
    runUntil(state, () => one.state === "aiming", 4);
    // It turns to Seven. Only in the last moment, its direction is fixed, and the bot knows its line.
    expect(lineOf(one)).toBeNull();
    runUntil(state, () => lineOf(one) !== null, 1);
    const aim = { x: one.aimX, y: one.aimY };
    state.player.x += 300;
    const shots = runUntil(state, () => pair.every((pilot) => pilot.state === "looping"), 2);
    expect(shots.filter((event) => event.type === "harlequin-shot")).toHaveLength(
      2 * HARLEQUIN.shots,
    );
    expect(one.aimX).toBeDefined();
    expect(shots).toContainEqual(expect.objectContaining({ aimX: aim.x, aimY: aim.y }));
    runUntil(state, () => pair.every((pilot) => pilot.state === "holding"), 5);
  });

  test("a wing mate gets furious when the other one dies: it attacks at once with more shots, then it is calm", () => {
    const state = formedGame();
    const mate = memberOf(state, 4);
    kill(state, memberOf(state, 3));
    expect(mate.state).toBe("signaling");
    expect(mate.furious).toBe(true);
    const events = runUntil(state, () => mate.state === "looping", 5);
    expect(events.filter((event) => event.type === "harlequin-shot")).toHaveLength(
      HARLEQUIN.furious.shots,
    );
    expect(mate.furious).toBe(false);
    // The others stay calm, and it attacks alone later: its mate is dead.
    expect(memberOf(state, 1).state).toBe("holding");
    runUntil(state, () => mate.state === "holding", 5);
    mate.stateTicks = 10_000;
    state.attacks.harlequin.ticks = 1;
    runUntil(state, () => isAttacking(mate), 1);
    expect(pilotsOf(state).filter(isAttacking)).toEqual([mate]);
  });

  test("in the air show, nobody gets furious, and the death of the leader does not stop the show", () => {
    const state = squadGame();
    runUntil(state, () => memberOf(state, 1).state === "showing", 2);
    kill(state, memberOf(state, 1));
    kill(state, leadOf(state, 0)!);
    expect(pilotsOf(state).every((pilot) => pilot.state === "showing" && !pilot.furious)).toBe(
      true,
    );
  });

  test("the leader dies: his squad staggers and nobody attacks. Then they attack one by one", () => {
    const state = formedGame();
    state.attacks.harlequin.ticks = 1;
    runUntil(state, () => pilotsOf(state).some(isAttacking), 1);
    kill(state, leadOf(state, 0)!);
    expect(pilotsOf(state).every((pilot) => pilot.state === "confused")).toBe(true);
    const events = runUntil(
      state,
      () => pilotsOf(state).every((pilot) => pilot.state === "looping"),
      HARLEQUIN.confusedSeconds + 0.5,
    );
    expect(events.some((event) => event.type === "harlequin-shot")).toBe(false);
    runUntil(state, () => pilotsOf(state).some(isAttacking), 6);
    expect(pilotsOf(state).filter(isAttacking)).toHaveLength(1);
  });

  test("a leader who is the last one of his squad attacks himself", () => {
    const state = formedGame({ harlequins: { count: 1, top: 320 } });
    const lead = leadOf(state, 0)!;
    state.attacks.harlequin.ticks = 1;
    const events = runUntil(state, () => lead.state === "looping", 6);
    expect(events.filter((event) => event.type === "harlequin-shot")).toHaveLength(
      HARLEQUIN_LEAD.shots,
    );
    expect(events.some((event) => event.type === "harlequin-command")).toBe(false);
  });

  test("after the end of the game, no attack starts, and one in its warning stays in the formation", () => {
    const state = formedGame();
    state.attacks.harlequin.ticks = 1;
    runUntil(state, () => pilotsOf(state).some(isAttacking), 1);
    state.over = "lost";
    const events = runUntil(state, () => !pilotsOf(state).some(isAttacking), 2);
    expect(events.some((event) => event.type === "harlequin-shot")).toBe(false);
    const mate = memberOf(state, 1);
    harlequinDied(state, memberOf(state, 2));
    expect(mate.furious).toBe(false);
    // Only the own squad of a dead leader staggers.
    harlequinLeadDied(state, { ...leadOf(state, 0)!, squad: 1 });
    expect(mate.state).toBe("holding");
  });
});
