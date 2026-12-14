import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS, type DeathwatchAttack } from "../content/deathwatch.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { newBarrel, PLACES, toField } from "./deathwatch-barrel.ts";
import { newClock } from "./deathwatch-clock.ts";
import { discOf } from "./deathwatch-flight.ts";
import { hangPendulum } from "./deathwatch-things.ts";
import {
  deathwatchCry,
  deathwatchDamage,
  deathwatchOf,
  deathwatchRadius,
  isDeathwatchFlying,
  isDeathwatchHarmless,
  isDeathwatchOpen,
  isDeathwatchUntouchable,
  isInBarrel,
  isOnHood,
  sideToSeven,
} from "./deathwatch.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type Deathwatch, type DeathwatchPart } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false) {
  const state = createState(1, BOSS_WAVES.deathwatch, { again });
  state.player.immortal = true;
  Object.assign(state.player, { x: 0, y: -250 });
  const boss = deathwatchOf(state)!;
  const parts = () =>
    state.enemies.filter((enemy): enemy is DeathwatchPart => enemy.kind === "deathwatchpart");
  return { state, boss, parts };
}

/** It sits in its barrel, and its next attack is this one. */
function inBarrel(attack: DeathwatchAttack) {
  const now = fight(true);
  const attacks: readonly DeathwatchAttack[] = BOSS.phases[1].attacks;
  now.boss.barrel = newBarrel(BOSS.barrel.y);
  const more = { state: "inside", stateTicks: 1, attackTicks: 1, attacks: attacks.indexOf(attack) };
  Object.assign(now.boss, more);
  return now;
}

/** It sits on its clock. */
function onClock(changes: Partial<Deathwatch> = {}) {
  const now = fight(true);
  Object.assign(now.boss, {
    ...{ barrel: null, clock: newClock(), state: "ticking", stateTicks: 1, phase: 2 },
    ...{ x: BOSS.clock.x, y: BOSS.clock.y, hitPoints: BOSS.hitPoints * 0.7, ...changes },
  });
  return now;
}

/** It flies, and its next attack is this one. */
function inFlight(attack: DeathwatchAttack, changes: Partial<Deathwatch> = {}) {
  const now = fight(true);
  const attacks: readonly DeathwatchAttack[] = BOSS.phases[3].attacks;
  Object.assign(now.boss, {
    ...{ barrel: null, clock: null, state: "hovering", stateTicks: 1, phase: 3, attackTicks: 1 },
    ...{ x: 0, y: 185, attacks: attacks.indexOf(attack), hitPoints: BOSS.hitPoints * 0.4 },
    ...changes,
  });
  hangPendulum(now.state);
  return now;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

/** It is in this state. */
const isIn = (now: ReturnType<typeof fight>, state: string) => () => now.boss.state === state;

test("no attack comes two times in a row, also from the end of an order to its start", () => {
  for (const phase of [1, 3] as const) {
    const attacks: readonly DeathwatchAttack[] = BOSS.phases[phase].attacks;
    attacks.forEach((attack, index) => {
      expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
    });
  }
});

describe("the entrance of the Deathwatch", () => {
  test("its barrel comes with the ground, it knocks three times, its head breaks out, and it cries", () => {
    const now = fight();
    const { state, boss } = now;
    const first = boss.barrel!.y;
    const events = runUntil(state, isIn(now, "roaring"));
    expect(first).toBeGreaterThan(BOSS.barrel.y + 100);
    expect(boss.barrel!.y).toBe(BOSS.barrel.y);
    expect(countOf(events, "deathwatch-knock")).toBe(3);
    expect(countOf(events, "deathwatch-out")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(isDeathwatchUntouchable(boss)).toBe(true);
    expect(deathwatchDamage(boss, 10)).toBe(0);
    runUntil(state, isIn(now, "inside"));
    expect(deathwatchCry(boss)).toBeNull();
    expect(isInBarrel(boss)).toBe(true);
  });

  test("in a new try, the barrel is there at once", () => {
    const now = fight(true);
    runFor(now.state, 0.05);
    expect(now.boss.barrel!.y).toBe(BOSS.barrel.y);
    runUntil(now.state, isIn(now, "roaring"), 2);
  });
});

describe("its attacks in the barrel", () => {
  test("it knocks three times, each time stronger, and its head breaks out at that place", () => {
    const now = inBarrel("knock");
    const { state, boss } = now;
    runUntil(state, isIn(now, "knocking"));
    const { place } = boss;
    const events = runUntil(state, isIn(now, "peeking"));
    const knocks = events.filter((event) => event.type === "deathwatch-knock");
    expect(knocks.map(({ power }) => power)).toEqual([1, 2, 3]);
    expect(boss.place).toBe(place);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.head);
    expect(deathwatchRadius(boss)).toBe(BOSS.headRadius);
    runUntil(state, () => state.drops.length > 0, 1);
    expect(state.drops).toHaveLength(BOSS.fan.splinters[1]!);
    // It goes back, and knocks at another place. After its second look, it waits.
    runUntil(state, isIn(now, "knocking"));
    expect(boss.place).not.toBe(place);
    runUntil(state, isIn(now, "peeking"));
    runUntil(state, isIn(now, "inside"));
    expect(boss.attack).toBeNull();
  });

  test("it turns its bung to Seven; the cork flies at him, then the wine spouts out of two holes", () => {
    const now = inBarrel("cork");
    const { state, boss, parts } = now;
    Object.assign(state.player, { x: -400, y: -100 });
    runUntil(state, isIn(now, "corking"));
    const events = runUntil(state, isIn(now, "spouting"));
    expect(countOf(events, "deathwatch-cork")).toBe(1);
    expect(boss.barrel!.bung).toBe(false);
    const cork = parts().find(({ role }) => role === "cork")!;
    expect(cork.speedX).toBeLessThan(-300);
    const turn = boss.barrel!.turn;
    runFor(state, 1);
    expect(Math.abs(boss.barrel!.turn - turn)).toBeGreaterThan(1);
    expect(state.drops.filter(({ look }) => look === "wine").length).toBeGreaterThan(12);
    runUntil(state, isIn(now, "inside"));
    expect(Math.abs(boss.barrel!.turn)).toBeLessThanOrEqual(Math.PI);
  });

  test("when Seven knocks three times at a place, it answers there at once, in love", () => {
    const now = inBarrel("listen");
    const { state, boss, parts } = now;
    runUntil(state, isIn(now, "listening"));
    const barrel = parts().find(({ role }) => role === "barrel")!;
    for (let knock = 0; knock < BOSS.listen.knocks; knock++) {
      barrel.struck = toField(boss.barrel!, PLACES[1]!);
      hurt(state, barrel, 10, []);
    }
    const events = runUntil(state, isIn(now, "lovesick"), 1.5);
    expect(countOf(events, "deathwatch-answer")).toBe(1);
    expect(boss.place).toBe(1);
    expect(isDeathwatchOpen(boss)).toBe(true);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.lovesick);
    const splinters = state.drops.length;
    runUntil(state, isIn(now, "ducking"));
    expect(state.drops.length).toBeLessThanOrEqual(splinters);
  });

  test("when nobody answers, it comes out with its fan", () => {
    const now = inBarrel("listen");
    runUntil(now.state, isIn(now, "listening"));
    const events = runUntil(now.state, isIn(now, "peeking"), 5);
    expect(countOf(events, "deathwatch-answer")).toBe(0);
  });
});

describe("its phases", () => {
  test("at the second one the barrel bursts, and the clock falls together: hands, nails, then it goes", () => {
    const now = inBarrel("knock");
    const { state, boss, parts } = now;
    const barrel = () => parts().find(({ role }) => role === "barrel");
    // A hit through the staves does not kill it: it starts its next phase.
    runFor(state, 0.1);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 1;
    hurt(state, barrel()!, 100, []);
    expect(boss).toMatchObject({ state: "raging", phase: 2 });
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(countOf(runUntil(state, isIn(now, "bursting")), "deathwatch-burst")).toBe(1);
    const events = runUntil(state, isIn(now, "ticking"));
    expect(countOf(events, "deathwatch-knock")).toBe(12);
    expect(countOf(events, "deathwatch-thud")).toBe(3);
    expect(barrel()).toBeUndefined();
    expect(
      parts()
        .map(({ role }) => role)
        .sort(),
    ).toEqual(["long", "short"]);
    expect(deathwatchRadius(boss)).toBe(BOSS.radius);
  });

  test("at the third one it tears itself off, the hands go, and the pendulum comes down", () => {
    const now = onClock({ hitPoints: BOSS.hitPoints * BOSS.phases[3].from + 1 });
    const { state, boss } = now;
    boss.aimY = 1;
    hurt(state, boss, 20, []);
    expect(boss).toMatchObject({ state: "raging", phase: 3, rings: [] });
    const events = runUntil(state, isIn(now, "rising"));
    expect(countOf(events, "deathwatch-tear")).toBe(1);
    expect(boss.clock).toBeNull();
    runFor(state, 0.1);
    expect(now.parts().map(({ role }) => role)).toEqual(["disc"]);
    expect(isDeathwatchFlying(boss)).toBe(true);
    expect(isDeathwatchHarmless(boss)).toBe(true);
    runUntil(state, isIn(now, "hovering"));
    expect(isDeathwatchHarmless(boss)).toBe(false);
  });
});

describe("its clock", () => {
  test("the hands go in jerks, it kicks splinters, then the clock strikes with a ring for each strike", () => {
    const now = onClock();
    const { state, boss } = now;
    const ticks = runUntil(state, isIn(now, "striking"), 12);
    expect(countOf(ticks, "deathwatch-tick")).toBe(9);
    expect(countOf(ticks, "deathwatch-spit")).toBe(2);
    // Its back end is to Seven now: the weak side.
    expect(sideToSeven(boss)).toBe("back");
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.back);
    const strikes = runUntil(state, isIn(now, "ticking"), 8);
    expect(countOf(strikes, "deathwatch-strike")).toBe(BOSS.clock.rounds[0]!.strikes);
    expect(boss.clock!.round).toBe(1);
  });

  test("its hood turns the stones away; its side does not", () => {
    const { boss } = onClock();
    Object.assign(boss, { aimX: 0, aimY: -1 });
    expect(isOnHood(boss)).toBe(true);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.hood);
    Object.assign(boss, { aimX: 1, aimY: 0 });
    expect(isOnHood(boss)).toBe(false);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.side);
  });

  test("a ring of shock hurts Seven, but not in its gap", () => {
    const { state, boss } = onClock({ rings: [{ radius: 270, prevRadius: 268, gap: 6 }] });
    Object.assign(state.player, { immortal: false, x: 0, y: -250 });
    runFor(state, 0.02);
    expect(state.player.spots).toBe(7);
    boss.rings = [{ radius: 270, prevRadius: 268, gap: 8 }];
    runFor(state, 0.02);
    expect(state.player.spots).toBe(6);
  });
});

describe("its flight", () => {
  test("it hums, flies past Seven and gets stuck: its weak moment", () => {
    const now = inFlight("ram");
    const { state, boss } = now;
    runUntil(state, isIn(now, "ramming"));
    // Its aim is fixed: who flies away now is safe.
    Object.assign(state.player, { x: 500, y: 0 });
    const events = runUntil(state, isIn(now, "stuck"), 2);
    expect(countOf(events, "deathwatch-crash")).toBe(1);
    expect(boss.y).toBeLessThan(-250);
    expect(Math.abs(boss.x)).toBeLessThan(30);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.open);
    expect(isDeathwatchHarmless(boss)).toBe(true);
    runUntil(state, isIn(now, "hovering"));
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.flight);
  });

  test("it chimes twelve times: four arms of splinters that turn", () => {
    const now = inFlight("chime");
    runUntil(now.state, isIn(now, "chiming"));
    const events = runUntil(now.state, isIn(now, "hovering"));
    expect(countOf(events, "deathwatch-chime")).toBe(BOSS.chime.strikes);
  });

  test("it rides on the pendulum, kicks splinters off it, and is dizzy then", () => {
    const now = inFlight("ride");
    const { state, boss } = now;
    runUntil(state, isIn(now, "riding"));
    runFor(state, 0.5);
    const disc = discOf(state)!;
    const far = Math.hypot(boss.x - disc.x, boss.y - disc.y);
    expect(Math.abs(far - BOSS.ride.sits)).toBeLessThan(15);
    const events = runUntil(state, isIn(now, "dizzy"));
    expect(countOf(events, "deathwatch-spit")).toBeGreaterThan(6);
    expect(isDeathwatchOpen(boss)).toBe(true);
    runUntil(state, isIn(now, "hovering"));
  });
});

describe("it plays dead", () => {
  /** It lies on its back and does not move. */
  function lying() {
    const now = inFlight("ram", { hitPoints: BOSS.hitPoints * BOSS.dead.from + 5 });
    hurt(now.state, now.boss, 10, []);
    expect(now.boss.state).toBe("falling");
    runUntil(now.state, isIn(now, "feigning"));
    return now;
  }

  test("who waits gets a long weak moment after its leg twitched", () => {
    const now = lying();
    const { state, boss } = now;
    const events = runUntil(state, isIn(now, "exposed"));
    expect(countOf(events, "deathwatch-twitch")).toBe(1);
    expect(deathwatchDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.dead);
    hurt(state, boss, 10, []);
    expect(boss.state).toBe("exposed");
    runUntil(state, isIn(now, "rising"));
    // It does that only one time.
    runUntil(state, isIn(now, "hovering"));
    hurt(state, boss, 10, []);
    expect(boss.state).toBe("hovering");
  });

  test("who shoots too early wakes it: it throws two rings of splinters", () => {
    const now = lying();
    const { state, boss } = now;
    const events: SimEvent[] = [];
    hurt(state, boss, 10, events);
    expect(boss.state).toBe("waking");
    expect(countOf(events, "deathwatch-wake")).toBe(1);
    runUntil(state, isIn(now, "rising"));
    expect(state.drops.length).toBeGreaterThan(BOSS.dead.ring);
  });
});

test("its death gives a shower of pollen, and its pendulum is gone", () => {
  const now = inFlight("chime", { feigned: true });
  const { state, boss, parts } = now;
  runFor(state, 0.05);
  expect(parts()).toHaveLength(1);
  expect(hurt(state, boss, 1e6, [])).toBe(true);
  state.enemies = state.enemies.filter((enemy) => enemy !== boss);
  runFor(state, 0.1);
  expect(parts()).toHaveLength(0);
  expect(state.showers).toHaveLength(1);
});
