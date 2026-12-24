import { describe, expect, test } from "vitest";
import { WATCH_CRYSTAL, WATCHMAN as BOSS, type WatchmanAttack } from "../content/watchman.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type WatchCrystal, type Watchman } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  chimeCrystal,
  crystalGrown,
  crystalInWay,
  isCrystalGone,
  isInShade,
  nextPulse,
  loudestCrystal,
  standingCrystals,
  watchCrystalsOf,
} from "./watch-crystals.ts";
import { chargeEnd, isWatchmanLocked } from "./watchman-attacks.ts";
import {
  areFeelersOut,
  isWatchmanHarmless,
  isWatchmanOpen,
  isWatchmanUntouchable,
  watchmanDamage,
  watchmanFeeler,
  watchmanHead,
  watchmanOf,
  watchmanParts,
  watchmanRise,
  watchmanSparks,
} from "./watchman-body.ts";
import { followNoise, hearNoise } from "./watchman-ears.ts";
import { botIgnoresWatchman, crystalRing, nextWatchmanAttack, watchmanKeep } from "./watchman.ts";

const PHASES = [1, 2, 3] as const;
type Phase = (typeof PHASES)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: Watchman } {
  const state = createState(1, BOSS_WAVES.watchman, { again });
  state.player.immortal = true;
  return { state, boss: watchmanOf(state)! };
}

/** The fight in a phase, at the start of this attack. */
function inAttack(phase: Phase, attack: WatchmanAttack): { state: GameState; boss: Watchman } {
  const { state, boss } = fight(true);
  runUntil(state, () => boss.state === "standing", 8);
  Object.assign(boss, { phase, hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01) });
  for (const crystal of watchCrystalsOf(state)) crystal.ringTicks = 0;
  boss.attacks = (BOSS.phases[phase].attacks as readonly WatchmanAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  boss.noise = 0;
  Object.assign(state.player, { x: 300, y: -300 });
  runFor(state, 1 / 120);
  return { state, boss };
}

/** Seven is loud all the time: until `done`, or for `seconds`. */
function loudUntil(state: GameState, boss: Watchman, done: () => boolean, seconds: number) {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * 120 && !done(); tick++) {
    boss.noise = 1;
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

const crystalAt = (state: GameState, place: number): WatchCrystal => watchCrystalsOf(state)[place]!;

/** A crystal rings now. */
function ring(state: GameState, place: number, seconds = 4): WatchCrystal {
  const crystal = crystalAt(state, place);
  Object.assign(crystal, { ringTicks: seconds * 120, rang: state.tick });
  return crystal;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the Blind Watchman", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASES) {
      const { attacks } = BOSS.phases[phase];
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("his entrance", () => {
  test("he comes as a boulder, hears Seven, taps on a crystal, turns to it and cries", () => {
    const { state, boss } = fight();
    const events = runUntil(state, () => boss.state === "roaring", 12);
    for (const type of ["watchman-wake", "watchman-tap", "watchman-ring", "boss-roar"] as const)
      expect(countOf(events, type)).toBe(1);
    expect(boss.heard?.crystal).toBe(crystalAt(state, 2).id);
    expect(isWatchmanUntouchable(boss)).toBe(true);
    expect(watchmanDamage(boss, 10)).toBe(0);
    expect(botIgnoresWatchman(boss)).toBe(true);
    expect(watchmanKeep(boss)).toBeNull();
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "standing", 3);
    expect(watchmanKeep(boss)).toBe(BOSS.post.keep);
  });

  test("a new try has a short entrance: the crystals stand at once", () => {
    const { state, boss } = fight(true);
    runFor(state, 0.1);
    expect(crystalAt(state, 0).y).toBe(WATCH_CRYSTAL.places[0]!.y);
    runUntil(state, () => boss.state === "roaring", 3);
    expect(boss.state).toBe("roaring");
  });
});

describe("his ears", () => {
  test("the shots of Seven make noise, and silence takes it away", () => {
    const { state, boss } = fight(true);
    runUntil(state, () => boss.state === "standing", 8);
    boss.attackTicks = 9999;
    boss.noise = 0;
    for (const crystal of watchCrystalsOf(state)) crystal.ringTicks = 0;
    expect(hearNoise(state, boss)).toBeNull();
    Object.assign(state.player, { x: -300, y: -400 });
    for (let tick = 0; tick < 150; tick++) step(state, { ...NO_INPUT, fire: true });
    expect(boss.noise).toBeGreaterThan(BOSS.ears.hears);
    expect(boss.heard).toMatchObject({ x: state.player.x, crystal: null });
    // He walks to the side of the noise.
    expect(boss.x).toBeLessThan(-20);
    runFor(state, 3);
    expect(boss.noise).toBe(0);
    expect(boss.heard).toBeNull();
  });

  test("the gas and the beam hiss, and a special shot is very loud", () => {
    const { state, boss } = inAttack(1, "charge");
    const listen = (seconds: number, events: SimEvent[]) => {
      boss.noise = 0;
      for (let tick = 0; tick < seconds * 120; tick++) followNoise(state, boss, events);
      return boss.noise;
    };
    expect(listen(1, [])).toBe(0);
    state.player.gauges.lens.active = true;
    expect(listen(1, [])).toBeGreaterThan(BOSS.ears.hears);
    state.player.gauges.lens.active = false;
    const special: SimEvent = { type: "special-fired", special: "chestnut" } as never;
    expect(listen(1 / 120, [special])).toBeGreaterThan(0.7);
  });

  test("a crystal that rings is louder than Seven, and the last one of them counts", () => {
    const { state, boss } = inAttack(1, "charge");
    boss.noise = 1;
    ring(state, 0);
    state.tick += 1;
    const last = ring(state, 1);
    expect(loudestCrystal(state)).toBe(last);
    expect(hearNoise(state, boss)?.crystal).toBe(last.id);
    expect(crystalRing(last)).toBe(1);
  });
});

describe("a crystal of his hall", () => {
  test("rings after some hits in a short time, but no weapon breaks it", () => {
    const { state } = inAttack(1, "stomp");
    const crystal = crystalAt(state, 0);
    Object.assign(state.player, { x: crystal.x, y: crystal.y - 170 });
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 480 && crystal.ringTicks === 0; tick++)
      events.push(...step(state, { ...NO_INPUT, fire: true }));
    expect(countOf(events, "watchman-ring")).toBe(1);
    expect(crystal.ringTicks).toBeGreaterThan(0);
    expect(crystal.hitPoints).toBe(WATCH_CRYSTAL.hitPoints);
  });

  test("a single hit fades: it stays silent", () => {
    const { state } = inAttack(1, "stomp");
    const crystal = crystalAt(state, 0);
    chimeCrystal(crystal, 30);
    expect(crystal.load).toBeGreaterThan(0);
    runFor(state, 1.2);
    expect(crystal.load).toBe(0);
    expect(crystal.ringTicks).toBe(0);
  });

  test("throws a shade, and stands in the way", () => {
    const { state } = inAttack(1, "stomp");
    const { x, y } = crystalAt(state, 2);
    const from = { x, y: y + 300 };
    expect(isInShade(state, from, { x, y: y - 200 })).toBe(true);
    expect(isInShade(state, from, { x: x + 200, y: y - 200 })).toBe(false);
    expect(crystalInWay(state, from, { x, y: y - 200 }, 10)).toBe(crystalAt(state, 2));
    expect(crystalInWay(state, from, { x: x + 400, y: y + 300 }, 10)).toBeUndefined();
    // Of two in the way, the first one counts.
    const both = crystalInWay(state, { x: -790, y: 40 }, { x: 700, y: -30 }, 90);
    expect(both).toBe(crystalAt(state, 0));
  });
});

describe("his charge", () => {
  test("goes at Seven while Seven is loud. The aim is fixed for the last moment", () => {
    const { state, boss } = inAttack(1, "charge");
    expect(boss.state).toBe("listening");
    loudUntil(state, boss, () => isWatchmanLocked(boss), 3);
    const end = chargeEnd(boss);
    state.player.x = -600;
    const events = loudUntil(state, boss, () => boss.state === "braking", 3);
    expect(countOf(events, "watchman-charge")).toBe(1);
    expect(Math.hypot(boss.x - end.x, boss.y - end.y)).toBeLessThan(2);
    runUntil(state, () => boss.state === "standing", 4);
    expect(boss.y).toBeCloseTo(225, 0);
  });

  test("his hard head takes only a part of a hit while he runs", () => {
    const { state, boss } = inAttack(1, "charge");
    loudUntil(state, boss, () => boss.state === "charging", 3);
    expect(watchmanSparks(boss)).toBe(true);
    expect(watchmanDamage(boss, 100)).toBe(100 * BOSS.damage.charge);
    expect(watchmanKeep(boss)).toBeNull();
  });

  test("a crystal that rings breaks on his head: splinters fly, and he lies on his back", () => {
    const { state, boss } = inAttack(1, "charge");
    const crystal = ring(state, 0, 6);
    const events = runUntil(state, () => boss.state === "stunned", 4);
    expect(countOf(events, "watchman-shatter")).toBe(1);
    expect(isCrystalGone(crystal)).toBe(true);
    expect(crystalGrown(crystal)).toBe(0);
    expect(state.drops).toHaveLength(BOSS.phases[1].splinters);
    expect(isWatchmanOpen(boss)).toBe(true);
    expect(isWatchmanHarmless(boss)).toBe(true);
    expect(watchmanDamage(boss, 100)).toBe(100 * BOSS.damage.open);
    const up = runUntil(state, () => boss.state === "returning", 5);
    expect(countOf(up, "watchman-stomp")).toBe(1);
    // A new crystal grows at the same place.
    runUntil(state, () => crystal.state === "growing", 6);
    runFor(state, 1.5);
    expect(crystalGrown(crystal)).toBeGreaterThan(0);
    runUntil(state, () => crystal.state === "standing", 5);
    expect(crystalGrown(crystal)).toBe(1);
  });

  test("a silent crystal holds: he is dizzy for a moment, and it begins to ring", () => {
    const { state, boss } = inAttack(1, "charge");
    const { x, y } = crystalAt(state, 2);
    const from = { x: boss.x, y: boss.y };
    // Seven hides behind the crystal.
    const far = Math.hypot(x - from.x, y - from.y);
    Object.assign(state.player, {
      x: x + ((x - from.x) / far) * 170,
      y: y + ((y - from.y) / far) * 170,
    });
    const events = loudUntil(state, boss, () => boss.state === "bumped", 4);
    expect(countOf(events, "watchman-bump")).toBe(1);
    expect(crystalAt(state, 2).state).toBe("standing");
    expect(crystalAt(state, 2).ringTicks).toBeGreaterThan(0);
    expect(isWatchmanHarmless(boss)).toBe(true);
    const later = runUntil(state, () => boss.state === "standing", 5);
    expect(countOf(later, "watchman-stomp")).toBe(0);
  });

  test("in phase 2 he runs two times, and small stones fly when he brakes", () => {
    const { state, boss } = inAttack(2, "charge");
    // The way of his first run goes between the crystals.
    const events = loudUntil(state, boss, () => boss.fired === 2, 6);
    expect(countOf(events, "watchman-charge")).toBe(2);
    expect(countOf(events, "watchman-brake")).toBe(1);
    expect(state.drops.length).toBeGreaterThan(3);
  });

  test("silence after his first run: he walks back", () => {
    const { state, boss } = inAttack(2, "charge");
    loudUntil(state, boss, () => boss.state === "braking", 4);
    boss.noise = 0;
    runUntil(state, () => boss.state === "returning", 3);
    expect(boss.state).toBe("returning");
  });
});

describe("his dangers after a crash and before a run", () => {
  test("the stump of a crystal throws one more ring, and his legs kick stones", () => {
    const { state, boss } = inAttack(1, "charge");
    const crystal = ring(state, 0, 6);
    runUntil(state, () => boss.state === "stunned", 4);
    expect(nextPulse(crystal)).toBeGreaterThan(0.8);
    const events = runUntil(state, () => boss.state === "returning", 5);
    expect(countOf(events, "watchman-pulse")).toBe(BOSS.phases[1].pulses);
    expect(countOf(events, "watchman-kick")).toBeGreaterThanOrEqual(4);
    expect(nextPulse(crystal)).toBeNull();
  });

  test("a feint stops after a few steps, then the real run comes. A crystal never gets a feint", () => {
    let feints = 0;
    for (let game = 0; game < 12; game++) {
      const { state, boss } = inAttack(2, "charge");
      state.seed = game * 7919 + 1;
      const events = loudUntil(state, boss, () => boss.fired === 1, 5);
      expect(countOf(events, "watchman-charge")).toBe(1);
      expect(countOf(events, "watchman-feint")).toBeLessThanOrEqual(1);
      feints += countOf(events, "watchman-feint");
    }
    expect(feints).toBeGreaterThan(0);
    expect(feints).toBeLessThan(12);
    const calm = inAttack(2, "charge");
    ring(calm.state, 0, 6);
    const events = runUntil(calm.state, () => calm.boss.state === "stunned", 5);
    expect(countOf(events, "watchman-feint")).toBe(0);
  });

  test("from phase 2 on, his feelers close from both sides like scissors", () => {
    const { state, boss } = inAttack(2, "grope");
    runFor(state, BOSS.grope.readySeconds + 0.1);
    const wide = boss.right.root;
    expect(boss.left.root).toBeCloseTo(-wide, 1);
    runFor(state, BOSS.grope.sweepSeconds / 2);
    expect(boss.right.root).toBeLessThan(wide / 2);
  });
});

describe("silence is no free safety", () => {
  test("if he hears nothing, he searches: his long feelers sweep and hurt", () => {
    const { state, boss } = inAttack(1, "charge");
    const events = runUntil(state, () => boss.state === "groping", 3);
    expect(countOf(events, "watchman-grope")).toBe(1);
    expect(areFeelersOut(boss)).toBe(false);
    const still = watchmanParts(boss).length;
    runFor(state, BOSS.grope.readySeconds + 0.1);
    expect(areFeelersOut(boss)).toBe(true);
    expect(watchmanParts(boss).length).toBeGreaterThan(still + 15);
    const rest = runUntil(state, () => boss.state === "returning", 8);
    expect(countOf(rest, "watchman-sweep")).toBeGreaterThanOrEqual(BOSS.phases[1].sweeps - 1);
  });

  test("a feeler touches Seven", () => {
    const { state, boss } = inAttack(1, "grope");
    state.player.immortal = false;
    const { spots } = state.player;
    for (let tick = 0; tick < 300 && state.player.spots === spots; tick++) {
      const tip = watchmanFeeler(boss, "right").at(-2)!;
      if (areFeelersOut(boss)) Object.assign(state.player, { x: tip.x, y: tip.y });
      step(state, NO_INPUT);
    }
    expect(state.player.spots).toBe(spots - 1);
  });

  test("noise in his search calls him, and a crystal calls him at once", () => {
    const loud = inAttack(1, "grope");
    loudUntil(loud.state, loud.boss, () => loud.boss.state === "listening", 3);
    expect(loud.boss.state).toBe("listening");
    const calm = inAttack(1, "grope");
    runFor(calm.state, BOSS.grope.readySeconds + 0.1);
    ring(calm.state, 1);
    runFor(calm.state, 0.05);
    expect(calm.boss.state).toBe("listening");
  });
});

describe("his stomps", () => {
  test("throw fans of stones at the noise, and his front feet rise before each one", () => {
    const { state, boss } = inAttack(1, "stomp");
    let most = 0;
    const events = loudUntil(
      state,
      boss,
      () => {
        most = Math.max(most, watchmanRise(boss));
        return boss.state === "standing";
      },
      6,
    );
    expect(countOf(events, "watchman-stomp")).toBe(BOSS.phases[1].stomps);
    expect(most).toBeGreaterThan(0.9);
    expect(watchmanRise(boss)).toBe(0);
  });
});

describe("his echo", () => {
  test("a ring that meets Seven brings crystals out of the floor at this place", () => {
    const { state, boss } = inAttack(2, "echo");
    const at = { x: state.player.x, y: state.player.y };
    const events = runUntil(state, () => boss.bursts.length > 0, 5);
    expect(countOf(events, "watchman-rear")).toBe(0);
    expect(countOf(events, "watchman-echo")).toBeGreaterThan(0);
    expect(countOf(events, "watchman-found")).toBe(1);
    expect(boss.bursts[1]).toMatchObject(at);
    const parts = watchmanParts(boss).length;
    const later = runUntil(state, () => (boss.bursts[0]?.ticks ?? 1) <= 0, 2);
    const { row } = BOSS.phases[2];
    expect(countOf(later, "watchman-burst")).toBe(row);
    expect(watchmanParts(boss).length).toBe(parts + row);
    // Each crystal that the ring hit answered with splinters.
    expect(countOf([...events, ...later], "watchman-answer")).toBeGreaterThanOrEqual(1);
    expect(state.drops.length).toBeGreaterThanOrEqual(BOSS.echo.shards);
    runUntil(state, () => boss.state === "standing", 5);
    runFor(state, 3);
    expect(boss.rings).toHaveLength(0);
    expect(boss.bursts).toHaveLength(0);
  });

  test("behind a crystal, no ring finds Seven", () => {
    const { state, boss } = inAttack(2, "echo");
    const { x, y } = crystalAt(state, 2);
    const neck = { x: boss.x, y: boss.y - BOSS.body.neck };
    const far = Math.hypot(x - neck.x, y - neck.y);
    Object.assign(state.player, {
      x: x + ((x - neck.x) / far) * 110,
      y: y + ((y - neck.y) / far) * 110,
    });
    const events = runUntil(state, () => boss.state === "standing", 6);
    expect(countOf(events, "watchman-echo")).toBe(BOSS.phases[2].rings);
    expect(countOf(events, "watchman-found")).toBe(0);
  });
});

describe("his rampage", () => {
  test("all crystals ring, he breaks one after the other, and falls after the last one", () => {
    const { state, boss } = inAttack(3, "rampage");
    expect(boss.state).toBe("toppling");
    expect(cryLengthOf(boss)).toBe(BOSS.rampage.screamSeconds);
    const events = runUntil(state, () => boss.state === "stunned", 14);
    expect(countOf(events, "watchman-shatter")).toBe(3);
    expect(standingCrystals(state)).toHaveLength(0);
    expect(boss.openSeconds).toBe(BOSS.rampage.openSeconds);
  });

  test("without enough crystals, he charges", () => {
    const { state, boss } = inAttack(3, "rampage");
    for (const place of [0, 1])
      Object.assign(crystalAt(state, place), { state: "gone", stateTicks: 0 });
    Object.assign(boss, { state: "standing", stateTicks: 0, attackTicks: 1, attacks: 1 });
    expect(nextWatchmanAttack(boss)).toBe("rampage");
    runFor(state, 1 / 120);
    expect(boss.state).toBe("listening");
  });

  test("if the crystals fall silent, he walks back", () => {
    const { state, boss } = inAttack(3, "rampage");
    runUntil(state, () => boss.state === "listening", 3);
    for (const crystal of watchCrystalsOf(state)) crystal.ringTicks = 0;
    runUntil(state, () => boss.state === "returning", 3);
    expect(boss.rampage).toBe(false);
  });
});

describe("his phases and his death", () => {
  test("a new phase stops all, he cries, and each empty place gets a new crystal", () => {
    const { state, boss } = inAttack(1, "charge");
    const crystal = crystalAt(state, 0);
    Object.assign(crystal, { state: "gone", stateTicks: 0 });
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 1;
    hurt(state, boss, 60, []);
    expect(boss.phase).toBe(2);
    expect(boss.state).toBe("raging");
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    runFor(state, 0.6);
    expect(crystal.state).toBe("growing");
    runUntil(state, () => boss.state === "standing", 4);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 1;
    hurt(state, boss, 60, []);
    expect(boss.phase).toBe(3);
  });

  test("his death drops a shower of pollen", () => {
    const { state, boss } = inAttack(3, "stomp");
    boss.hitPoints = 1;
    expect(hurt(state, boss, 100, [])).toBe(true);
    expect(state.showers).toMatchObject([{ clumps: BOSS.lootClumps }]);
  });
});

describe("his feelers", () => {
  test("start at his head and point at the noise", () => {
    const { state, boss } = inAttack(1, "charge");
    loudUntil(state, boss, () => isWatchmanLocked(boss), 3);
    const head = watchmanHead(boss);
    const joints = watchmanFeeler(boss, "left");
    expect(Math.hypot(joints[0]!.x - head.x, joints[0]!.y - head.y)).toBeLessThan(45);
    const far = (from: { x: number; y: number }) =>
      Math.hypot(from.x - state.player.x, from.y - state.player.y);
    expect(far(joints.at(-1)!)).toBeLessThan(far(joints[0]!) - 200);
  });
});
