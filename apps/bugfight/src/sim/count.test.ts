import { describe, expect, it } from "vitest";
import { COUNT_BAT, THE_COUNT } from "../content/count.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { countCurve, countLungeEnd } from "./count-attacks.ts";
import {
  countCry,
  countDamage,
  countHeight,
  countMarkHit,
  countOf,
  countReach,
  countTargets,
} from "./count-body.ts";
import { countBatsOf, countCarried, countMothDied } from "./count-guests.ts";
import { countCries, countMothsOf, isInGap } from "./count-sound.ts";
import { botIgnoresCount, countKeep } from "./count.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Count, type CountMoth, type GameState } from "./state.ts";
import { step } from "./step.ts";

type Change = Partial<Count>;

/** A fight with the Count on his line, before his next attack. Seven cannot die, and no moth comes. */
function fight(changes: Change = {}) {
  const state = createState(1, BOSS_WAVES.count);
  const boss = countOf(state)!;
  Object.assign(boss, { x: 0, y: 195, prevX: 0, prevY: 195, up: 1, state: "hovering" });
  Object.assign(boss, { attackTicks: 100_000, mothTicks: 100_000 }, changes);
  const events: SimEvent[] = [];
  /** Runs until this is true. Fails after `seconds`. */
  const until = (isDone: () => boolean, seconds = 12) => {
    for (let tick = 0; tick < ticksOf(seconds); tick++) {
      events.push(...step(state, NO_INPUT));
      state.player.spots = 9;
      if (isDone()) return;
    }
    throw new Error(`Not reached: ${boss.state}`);
  };
  const to = (name: Count["state"], seconds?: number) => {
    until(() => boss.state === name, seconds);
  };
  const count = (type: SimEvent["type"]) => events.filter((event) => event.type === type).length;
  return { state, boss, events, until, to, count };
}

/** His next attack in this phase starts now. */
const next = (phase: 1 | 2 | 3, name: string): Change => ({
  phase,
  attackTicks: 1,
  attacks: THE_COUNT.phases[phase].attacks.findIndex((attack) => attack === name),
  hitPoints: THE_COUNT.hitPoints * THE_COUNT.phases[phase].from,
});

/** Puts a herald moth into the field. */
function addMoth(state: GameState, boss: Count, x: number, y: number): CountMoth {
  boss.mothTicks = 1;
  step(state, NO_INPUT);
  const moth = countMothsOf(state)[0]!;
  Object.assign(moth, { x, y, prevX: x, prevY: y, line: y });
  return moth;
}

describe("the entrance of the Count", () => {
  it("comes with the ground, wakes up, opens his cape and cries; nothing hurts him meanwhile", () => {
    const state = createState(1, BOSS_WAVES.count);
    const boss = countOf(state)!;
    const seen = new Set<string>();
    const types = new Set<string>();
    for (let tick = 0; tick < ticksOf(30) && boss.state !== "hovering"; tick++) {
      for (const event of step(state, NO_INPUT)) types.add(event.type);
      seen.add(boss.state);
      expect(countDamage(boss, 10) === 0).toBe(!seen.has("hovering"));
    }
    expect([...seen]).toEqual(["entering", "noticing", "rising", "roaring", "hovering"]);
    expect(types).toContain("count-wake");
    expect(types).toContain("count-unfurl");
    expect(boss.y).toBeGreaterThan(150);
  });

  it("shows him a little smaller while he hangs, and larger at the roof", () => {
    const { boss } = fight();
    expect(countHeight(boss)).toBe(1);
    expect(countHeight({ ...boss, state: "entering" })).toBeLessThan(1);
    expect(countHeight({ ...boss, state: "rising", up: 0.5 })).toBeLessThan(1);
    expect(countHeight({ ...boss, state: "hanging", up: 1.75 })).toBe(1.75);
  });
});

describe("the echo", () => {
  it("strikes at the place where the ring met Seven", () => {
    const { state, boss, to, count } = fight(next(1, "echo"));
    state.player.x = 300;
    to("crying");
    expect(boss.rings).toHaveLength(1);
    to("pointing");
    expect(count("count-echo")).toBe(1);
    expect(boss.markX).toBeCloseTo(300, 0);
    // Seven leaves: the mark stays.
    state.player.x = -300;
    to("striking");
    expect(countReach(boss)).toBe(THE_COUNT.strike.radius);
    to("landing");
    expect(boss.x).toBeGreaterThan(200);
    to("hovering");
    expect(count("count-dive")).toBe(1);
  });

  it("does not hear Seven behind a living moth: he is puzzled, and takes more damage", () => {
    const { state, boss, to, count } = fight(next(1, "echo"));
    state.player.x = 0;
    to("crying");
    const moth = addMoth(state, boss, 0, -40);
    boss.rings = [];
    countCries(boss, []);
    moth.x = boss.rings[0]!.x;
    to("puzzled");
    expect(count("count-hush")).toBe(1);
    expect(count("count-echo")).toBe(0);
    const normal = countDamage({ ...boss, state: "hovering" }, 10);
    expect(countDamage(boss, 10)).toBeGreaterThan(normal);
    const low = boss.y;
    to("returning");
    expect(boss.y).toBeGreaterThanOrEqual(Math.min(low, THE_COUNT.weakPlace.y));
  });

  it("has a gap only behind the moth", () => {
    const gaps = [{ angle: -Math.PI / 2, half: 0.3 }];
    const ring = { x: 0, y: 0, radius: 200, gaps, passed: [], echoed: false };
    expect(isInGap(ring, { x: 0, y: -300 })).toBe(true);
    expect(isInGap(ring, { x: 200, y: -300 })).toBe(false);
  });

  it("follows the dust of a moth, sneezes and crashes into a pillar", () => {
    const { state, boss, to, count } = fight(next(1, "echo"));
    state.player.x = 0;
    countMothDied(state, { x: -330, y: -60 } as CountMoth);
    to("pointing");
    to("striking");
    expect(boss.fooled).toBe(true);
    expect(boss.markX).toBe(-330);
    to("reeling");
    expect(count("count-sneeze")).toBe(1);
    expect(boss.dust).toHaveLength(0);
    to("stunned");
    expect(count("count-crash")).toBe(1);
    expect(boss.pillars.reduce((sum, hits) => sum + hits, 0)).toBe(1);
    expect(countDamage(boss, 10)).toBe(20);
    boss.wingHit = true;
    expect(countDamage(boss, 10)).toBeLessThan(10);
    to("returning");
    to("hovering");
  });

  it("cries again after each strike in phase 2, and his claws throw drops", () => {
    const { state, to, count } = fight(next(2, "echo"));
    to("landing");
    expect(count("count-claw")).toBe(1);
    expect(state.drops.length).toBeGreaterThanOrEqual(THE_COUNT.phases[2].splash);
    to("returning");
    expect(count("count-ping")).toBe(2);
  });
});

describe("the cape", () => {
  it("lets nothing through while it is closed, then throws a wall of drops and bares his chest", () => {
    const { state, boss, to, count } = fight(next(1, "cape"));
    to("closed");
    expect(countDamage(boss, 10)).toBe(0);
    expect(countTargets(boss)).toHaveLength(1);
    expect(botIgnoresCount(boss)).toBe(true);
    expect(countKeep(boss)).toBeNull();
    to("sweeping");
    to("bared");
    expect(state.drops.length).toBeGreaterThanOrEqual(THE_COUNT.phases[1].drops - 1);
    expect(countDamage(boss, 10)).toBeGreaterThan(10);
    expect(countKeep(boss)).toBe(THE_COUNT.hover.keep);
    to("returning");
    expect(count("count-sweep")).toBe(1);
  });

  it("opens three times in phase 3, from one side and then from the other one", () => {
    const { boss, to, count } = fight(next(3, "cape"));
    to("sweeping");
    const { side } = boss;
    to("bared");
    expect(count("count-sweep")).toBe(3);
    expect(boss.side).toBe(side);
  });
});

describe("the swoop and the hunt", () => {
  it("comes along the way of his shadow, through the place where Seven was", () => {
    const { state, boss, to, until } = fight(next(1, "swoop"));
    state.player.x = 200;
    state.player.y = -250;
    to("shadowing");
    expect(countCurve(boss, 0.5).x).toBeCloseTo(200);
    expect(countCurve(boss, 0.5).y).toBeCloseTo(-250);
    expect(botIgnoresCount(boss)).toBe(true);
    to("swooping");
    let nearest = Infinity;
    until(() => {
      nearest = Math.min(nearest, Math.hypot(boss.x - 200, boss.y + 250));
      return boss.state === "returning";
    });
    expect(nearest).toBeLessThan(40);
    // He comes back from over the top edge.
    expect(boss.fromY).toBeGreaterThan(FIELD.height / 2);
  });

  it("comes two times in phase 3, and sheds drops", () => {
    const { state, to, count } = fight(next(3, "swoop"));
    to("swooping");
    to("shadowing");
    expect(state.drops.length).toBeGreaterThan(4);
    to("returning");
    expect(count("count-swoop")).toBe(2);
  });

  it("lunges at Seven again and again, and is out of breath at the end", () => {
    const { state, boss, to, count } = fight(next(2, "hunt"));
    state.player.x = 100;
    to("tracking");
    const end = countLungeEnd({ ...boss, markX: 0, markY: 0 });
    expect(end.y).toBeLessThan(0);
    to("lunging");
    expect(countReach(boss)).toBe(THE_COUNT.hunt.radius);
    to("panting", 20);
    expect(count("count-lunge")).toBe(THE_COUNT.phases[2].lunges);
    to("returning");
  });

  it("eats a moth on his way: its dust is lost", () => {
    const { state, boss, to, count } = fight(next(2, "hunt"));
    const moth = addMoth(state, boss, 0, 0);
    to("tracking");
    moth.x = state.player.x;
    moth.line = -60;
    to("lunging");
    Object.assign(moth, { x: boss.x + boss.aimX * 120, line: boss.y + boss.aimY * 120 });
    to("tracking");
    expect(count("count-snack")).toBe(1);
    expect(countMothsOf(state)).toHaveLength(0);
    expect(boss.dust).toHaveLength(0);
  });
});

describe("the colony", () => {
  it("streams through the marked lane, and leaves the field", () => {
    const { state, boss, until, count } = fight(next(2, "colony"));
    state.player.y = -200;
    until(() => boss.lanes.length > 0);
    expect(boss.lanes[0]).toMatchObject({ axis: "across", at: -200, sent: false });
    until(() => countBatsOf(state).length > 0);
    expect(countBatsOf(state)).toHaveLength(COUNT_BAT.count);
    until(() => countBatsOf(state).length === 0, 14);
    expect(count("count-colony")).toBe(1);
    expect(boss.lanes).toHaveLength(0);
  });

  it("has a second lane from the top in phase 3", () => {
    const { state, boss, until } = fight(next(3, "colony"));
    until(() => boss.lanes.some((lane) => lane.axis === "down"));
    until(() => countBatsOf(state).some((bat) => bat.axis === "down"));
    until(() => countBatsOf(state).some((bat) => bat.axis === "down" && bat.y < 0));
    expect(countBatsOf(state).find((bat) => bat.axis === "down")?.aimY).toBeLessThan(0);
  });
});

describe("the roof", () => {
  it("falls on the place that he heard, with two rings of drops, and kneels", () => {
    const { state, boss, to, count } = fight(next(3, "roof"));
    state.player.x = 250;
    to("hanging");
    expect(boss.up).toBeCloseTo(THE_COUNT.roof.up);
    expect(botIgnoresCount(boss)).toBe(true);
    to("loosening");
    expect(countReach(boss)).toBeNull();
    to("falling");
    to("kneeling");
    expect(boss.x).toBeCloseTo(250, 0);
    expect(countReach(boss)).toBe(THE_COUNT.roof.slamRadius);
    expect(state.drops.length).toBeGreaterThanOrEqual(2 * THE_COUNT.roof.ring);
    expect(count("count-slam")).toBe(1);
    expect(countDamage(boss, 10)).toBe(20);
    to("returning");
    expect(countReach(boss)).toBeNull();
  });

  it("flies back when he hears no one", () => {
    const { state, boss, to } = fight(next(3, "roof"));
    state.player.x = 0;
    to("hanging");
    const moth = addMoth(state, boss, boss.x, -40);
    holdBeforeSeven(state, moth);
    to("returning");
    expect(boss.markX).toBe(0);
  });
});

/** The moth stays between the place of the cry and Seven. */
function holdBeforeSeven(state: GameState, moth: CountMoth): void {
  const { x, y } = state.player;
  Object.defineProperty(moth, "x", { get: () => x, set: () => undefined });
  Object.defineProperty(moth, "y", { get: () => y + 90, set: () => undefined });
}

describe("the phases, the moths and the death of the Count", () => {
  it("cries with rage at each new phase, and a drop for Seven falls at the last one", () => {
    const { state, boss, until, to } = fight();
    boss.gasTicks = 0;
    const hurt = (hitPoints: number) => {
      boss.hitPoints = hitPoints;
      state.player.x = boss.x;
      state.player.y = boss.y - 200;
      until(() => {
        step(state, { ...NO_INPUT, fire: true });
        return boss.state === "raging";
      }, 20);
    };
    hurt(THE_COUNT.hitPoints * (2 / 3) + 1);
    expect(boss.phase).toBe(2);
    expect(countCry(boss)).toBe(THE_COUNT.rageSeconds);
    to("hovering");
    expect(countCry(boss)).toBeNull();
    expect(countCry({ ...boss, state: "roaring" })).toBe(THE_COUNT.roarSeconds);
    boss.attackTicks = 100_000;
    hurt(THE_COUNT.hitPoints / 3 + 1);
    expect(boss.phase).toBe(3);
  });

  it("takes less damage on a wing than on his body", () => {
    const { boss } = fight();
    countMarkHit(boss, { x: boss.x + 300, y: boss.y });
    const wing = countDamage(boss, 10);
    countMarkHit(boss, boss);
    expect(wing).toBeLessThan(countDamage(boss, 10));
  });

  it("throws a fan of drops in each pause", () => {
    const { count, until } = fight();
    until(() => count("count-spit") > 0);
    expect(count("count-spit")).toBe(1);
  });

  it("gets a new moth from time to time, at most two; they leave at the other side", () => {
    const { state, boss, until } = fight({ mothTicks: 1 });
    until(() => countMothsOf(state).length === 1);
    const [moth] = countMothsOf(state);
    expect(Math.sign(moth!.x)).toBe(-moth!.side);
    expect(countCarried(moth!).aimX * moth!.side).toBeLessThan(0);
    boss.mothTicks = 1;
    until(() => countMothsOf(state).length === 2);
    boss.mothTicks = 1;
    until(() => boss.mothTicks > 1);
    expect(countMothsOf(state)).toHaveLength(2);
    boss.mothTicks = 100_000;
    until(() => countMothsOf(state).length === 0, 40);
  });

  it("lets the dust sink away", () => {
    const { state, boss, until } = fight();
    countMothDied(state, { x: 0, y: 0 } as CountMoth);
    expect(boss.dust).toHaveLength(1);
    until(() => boss.dust.length === 0);
  });
});
