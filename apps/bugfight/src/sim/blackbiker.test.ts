import { describe, expect, test } from "vitest";
import {
  BIKER_BEE,
  BIKER_POST,
  BLACK_BIKER as BOSS,
  type BikerAttack,
} from "../content/blackbiker.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import {
  bikerDamage,
  bikerHeight,
  bikerLean,
  bikerOpacity,
  bikerParts,
  bikerPostOf,
  bikerSlip,
  bikerSparks,
  bikerTargets,
  holeAt,
  isBikerHarmless,
  isBikerOpen,
  isBikerUntouchable,
  markBikerHit,
} from "./blackbiker-body.ts";
import { bikerBeesOf, bikerBeeLine } from "./blackbiker-gang.ts";
import { postCircles, rollPart, touchesPost } from "./blackbiker-post.ts";
import { blackBikerKeep, botIgnoresBlackBiker, hurtBlackBiker, shadowPass } from "./blackbiker.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type BlackBiker, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const PHASES = [1, 2, 3] as const;
type Phase = (typeof PHASES)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: BlackBiker } {
  const state = createState(1, BOSS_WAVES.blackbiker, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is BlackBiker => enemy.kind === "blackbiker")!;
  return { state, boss };
}

/** The fight in a phase: it hangs on its line and waits for its next attack. */
function inPhase(phase: Phase): { state: GameState; boss: BlackBiker } {
  const { state, boss } = fight(true);
  Object.assign(boss, {
    ...{ state: "idling", stateTicks: 0, x: 0, y: 205, aimX: 0, aimY: -1 },
    ...{ phase, attackTicks: 1 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  runFor(state, 1 / 120);
  Object.assign(boss, { state: "idling", stateTicks: 0, attackTicks: 1 });
  return { state, boss };
}

/** Starts this attack now. Returns the events up to its start. */
function startAttack(state: GameState, boss: BlackBiker, attack: BikerAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly BikerAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "idling", 1);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the Black Biker", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASES) {
      const { attacks } = BOSS.phases[phase];
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("the entrance of the Black Biker", () => {
  test("its shadow races over the ground two times, then it brakes, looks at Seven and cries", () => {
    const { state, boss } = fight();
    const sides = new Set<number>();
    const events: SimEvent[] = [];
    while (boss.state !== "noticing" && state.tick < 1200) {
      events.push(...step(state, { ...idleInput }));
      const pass = shadowPass(state, boss);
      if (pass !== null) sides.add(pass.side);
      expect(isBikerUntouchable(boss)).toBe(true);
    }
    expect(countOf(events, "blackbiker-pass")).toBe(2);
    expect(sides).toEqual(new Set([1, -1]));
    expect(shadowPass(state, boss)).toBeNull();
    const rest = runUntil(state, () => boss.state === "roaring", 4);
    expect(countOf(rest, "blackbiker-rev")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(boss.hitPoints).toBe(BOSS.hitPoints);
    runUntil(state, () => boss.state === "idling", 4);
    expect(boss.y).toBeGreaterThan(150);
  });

  test("a new try has one shadow and starts sooner", () => {
    const { state, boss } = fight(true);
    const events = runUntil(state, () => boss.state === "roaring", 5);
    expect(countOf(events, "blackbiker-pass")).toBe(1);
  });
});

const idleInput = { moveX: 0, moveY: 0, fire: false } as never as Parameters<typeof step>[1];

describe("the race of the Black Biker", () => {
  test("dust shows the road, it races, drifts and sprays to the outside, and brakes on its line", () => {
    const { state, boss } = inPhase(1);
    const start = startAttack(state, boss, "race");
    expect(boss.state).toBe("revving");
    expect(countOf(start, "blackbiker-rev")).toBe(1);
    expect(boss.road.length).toBeGreaterThan(50);
    runUntil(state, () => boss.state === "racing", 3);
    let leaned = false;
    const events: SimEvent[] = [];
    while (boss.state === "racing") {
      events.push(...step(state, idleInput));
      if (Math.abs(bikerLean(boss)) > 0.9) leaned = true;
    }
    expect(leaned).toBe(true);
    expect(countOf(events, "blackbiker-drift")).toBeGreaterThan(1);
    expect(countOf(events, "blackbiker-spray")).toBeGreaterThan(5);
    expect(state.drops.length).toBeGreaterThan(2);
    runUntil(state, () => boss.state === "idling", 2);
    expect(boss.road).toEqual([]);
    expect(bikerLean(boss)).toBe(0);
  });

  test("a hit on its forehead does little, a hit on its side in a curve makes it slip: it skids and lies dizzy", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "race");
    runUntil(state, () => boss.state === "racing", 3);
    markBikerHit(boss, { x: boss.x + boss.aimX * 90, y: boss.y + boss.aimY * 90 });
    expect(bikerSparks(boss)).toBe(true);
    expect(bikerDamage(boss, 100)).toBe(100 * BOSS.damage.front);
    markBikerHit(boss, { x: boss.x - boss.aimY * 60, y: boss.y + boss.aimX * 60 });
    expect(bikerSparks(boss)).toBe(false);
    runUntil(state, () => Math.abs(bikerLean(boss)) > 0.9, 3);
    expect(bikerDamage(boss, 100)).toBeCloseTo(100 * BOSS.damage.curve);
    expect(bikerSlip(boss)).toBeGreaterThan(0);
    bikerDamage(boss, BOSS.race.skidAt);
    const events = runUntil(state, () => boss.state === "crashed", 3);
    expect(countOf(events, "blackbiker-skid")).toBe(1);
    expect(countOf(events, "blackbiker-crash")).toBe(1);
    expect(isBikerOpen(boss)).toBe(true);
    expect(isBikerHarmless(boss)).toBe(true);
    expect(bikerDamage(boss, 100)).toBe(100 * BOSS.damage.open);
    expect(blackBikerKeep(boss)).toBeNull();
    expect(bikerHeight(boss)).toBeLessThan(1);
    runUntil(state, () => boss.state === "idling", 4);
  });

  test("on a straight road, a hit on its side makes it slip less", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "race");
    boss.road = Array.from({ length: 60 }, (_, index) => ({ x: -300 + index * 12, y: 0, bend: 0 }));
    boss.state = "racing";
    boss.along = 100;
    boss.frontHit = false;
    expect(bikerDamage(boss, 100)).toBe(100);
    expect(boss.slip).toBe(50);
    expect(state.enemies).toContain(boss);
  });

  test("phase 3: two roads show at the same time, its exhaust burns, and it jumps over the post", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "race");
    expect(boss.nextRoad.length).toBeGreaterThan(50);
    let embers = 0;
    let up = 0;
    const second = boss.nextRoad;
    let swapped = false;
    while (boss.state !== "idling") {
      step(state, idleInput);
      embers = Math.max(embers, boss.embers.length);
      up = Math.max(up, boss.up);
      if (boss.road === second) swapped = true;
    }
    expect(swapped).toBe(true);
    expect(embers).toBeGreaterThan(10);
    expect(up).toBe(1);
    boss.embers = [{ x: 0, y: 0, ticks: 5 }];
    expect(bikerParts(boss)).toHaveLength(bikerTargets(boss).length + 1);
    runFor(state, 0.1);
    expect(boss.embers).toEqual([]);
  });
});

describe("the ram of the Black Biker", () => {
  test("a line follows Seven, then it races along it to the edge", () => {
    const { state, boss } = inPhase(2);
    state.enemies = [boss];
    const events = startAttack(state, boss, "ram");
    expect(countOf(events, "blackbiker-aim")).toBe(1);
    runUntil(state, () => boss.state === "ramming", 3);
    expect(botIgnoresBlackBiker(boss)).toBe(true);
    runUntil(state, () => boss.state === "braking", 3);
    expect(boss.y).toBeLessThan(-300);
    // From phase 2, splinters fly to both sides.
    expect(state.drops.length).toBeGreaterThan(3);
    runUntil(state, () => boss.state === "idling", 3);
  });

  test("phase 3: a second ram follows", () => {
    const { state, boss } = inPhase(3);
    state.enemies = [boss];
    startAttack(state, boss, "ram");
    runUntil(state, () => boss.state === "ramming", 3);
    const events = runUntil(state, () => boss.state === "idling", 6);
    expect(countOf(events, "blackbiker-aim")).toBe(1);
  });

  test("the post between them stops it: it lies dizzy, and two crashes break the post", () => {
    const { state, boss } = inPhase(1);
    const post = bikerPostOf(state)!;
    const crash = () => {
      Object.assign(boss, { x: post.x, y: 300, state: "idling", stateTicks: 0 });
      Object.assign(state.player, { x: post.x, y: -330 });
      startAttack(state, boss, "ram");
      return runUntil(state, () => boss.state === "crashed", 4);
    };
    expect(countOf(crash(), "blackbiker-bonk")).toBe(1);
    expect(bikerPostOf(state)).toBe(post);
    const second = crash();
    expect(second).toContainEqual(
      expect.objectContaining({ type: "enemy-died", kind: "bikerpost" }),
    );
    expect(bikerPostOf(state)).toBeUndefined();
  });
});

describe("the burnout of the Black Biker", () => {
  test("it turns around itself and throws gusts, from phase 2 it turns the other way after half", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "burnout");
    runUntil(state, () => boss.state === "burning", 3);
    const { side } = boss;
    const events = runUntil(state, () => boss.state === "idling", 6);
    expect(boss.side).toBe(side === 1 ? -1 : 1);
    expect(countOf(events, "blackbiker-gust")).toBeGreaterThan(10);
  });

  test("phase 1 has no change of direction, phase 3 throws from its exhaust too", () => {
    const first = inPhase(1);
    startAttack(first.state, first.boss, "burnout");
    runUntil(first.state, () => first.boss.state === "burning", 3);
    const { side } = first.boss;
    runUntil(first.state, () => first.state.drops.length > 0, 2);
    const count = first.state.drops.length;
    runUntil(first.state, () => first.boss.state === "idling", 6);
    expect(first.boss.side).toBe(side);
    const third = inPhase(3);
    startAttack(third.state, third.boss, "burnout");
    runUntil(third.state, () => third.state.drops.length > 0, 3);
    expect(third.state.drops.length).toBe((count / 2) * 3);
  });
});

describe("the drill of the Black Biker", () => {
  test("it gnaws a hole, sawdust falls out of its next hole, then its head comes out there", () => {
    const { state, boss } = inPhase(1);
    const post = bikerPostOf(state)!;
    startAttack(state, boss, "drill");
    expect(boss.state).toBe("landing");
    runUntil(state, () => boss.state === "gnawing", 2);
    expect(bikerHeight(boss)).toBeLessThan(1);
    expect(bikerOpacity(boss)).toBe(1);
    runUntil(state, () => boss.state === "inside", 2);
    expect(post.gnawed).toHaveLength(1);
    expect(bikerOpacity(boss)).toBe(0);
    expect(botIgnoresBlackBiker(boss)).toBe(true);
    const at = holeAt(post, boss.hole);
    const events = runUntil(state, () => boss.state === "looking", 2);
    expect(post.occupied).toBe(true);
    const dust = events.filter((event) => event.type === "blackbiker-sawdust");
    expect(dust.length).toBeGreaterThan(3);
    for (const event of dust) expect(event).toMatchObject(at);
    expect(state.drops.filter((drop) => drop.look === "plug")).toHaveLength(2);
    expect(bikerTargets(boss)).toHaveLength(1);
    expect(bikerDamage(boss, 100)).toBe(100 * BOSS.damage.look);
    runFor(state, 0.35);
    expect(bikerOpacity(boss)).toBe(1);
    expect(state.drops.filter((drop) => drop.look === "splinter")).toHaveLength(BOSS.drill.fan);
    // It goes back into the wood, looks out one more time and flies off.
    runUntil(state, () => boss.state === "inside", 3);
    runUntil(state, () => boss.state === "idling", 5);
  });

  test("the post breaks while it is in the wood: it falls out, dizzy, and loses hit points", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "drill");
    runUntil(state, () => boss.state === "inside", 3);
    const before = boss.hitPoints;
    expect(hurt(state, bikerPostOf(state)!, BIKER_POST.hitPoints, [])).toBe(true);
    state.enemies = [boss];
    runUntil(state, () => boss.state === "crashed", 1);
    expect(boss.hitPoints).toBeLessThan(before);
  });

  test("the post breaks before it lands: it waits again; without a post, it races", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "drill");
    state.enemies = [boss];
    runUntil(state, () => boss.state === "idling", 1);
    startAttack(state, boss, "drill");
    expect(boss.state).toBe("revving");
  });
});

describe("the post of the fence", () => {
  test("it lies along its angle, and a stone hits it at each end", () => {
    const { state } = inPhase(1);
    const post = bikerPostOf(state)!;
    expect(postCircles(post)).toHaveLength(BIKER_POST.circles.length);
    expect(rollPart(post)).toBe(1);
    expect(touchesPost(post, holeAt(post, 0), 5)).toBe(true);
    expect(touchesPost(post, { x: post.x, y: post.y + 200 }, 20)).toBe(false);
  });

  test("a cry of rage shakes the next post off the fence, but only if the last one is broken", () => {
    const { state, boss } = inPhase(1);
    const rage = () => {
      const before = boss.hitPoints;
      boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from - 1;
      const events: SimEvent[] = [];
      hurtBlackBiker(state, boss, before, events);
      return events;
    };
    state.enemies = [boss];
    rage();
    expect(boss.state).toBe("raging");
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(boss.phase).toBe(2);
    const events = runUntil(state, () => bikerPostOf(state) !== undefined, 2);
    expect(countOf(events, "blackbiker-post")).toBe(1);
    const post = bikerPostOf(state)!;
    expect(post.state).toBe("rolling");
    runUntil(state, () => post.state === "lying", 3);
    expect(post.x).toBeGreaterThan(0);
  });
});

describe("the gang of the Black Biker", () => {
  test("it whistles, they ride behind it in a V, circle Seven, shoot, dart and leave", () => {
    const { state, boss } = inPhase(2);
    const start = startAttack(state, boss, "gang");
    expect(countOf(start, "blackbiker-whistle")).toBe(1);
    const come = runUntil(state, () => bikerBeesOf(state).length > 0, 4);
    expect(countOf(come, "blackbiker-gang")).toBe(1);
    expect(bikerBeesOf(state)).toHaveLength(BOSS.phases[2].gang);
    const [bee] = bikerBeesOf(state);
    runUntil(state, () => bee!.state === "wheeling", 6);
    const shots = runUntil(state, () => bee!.state === "aiming", 6);
    expect(countOf(shots, "blackbiker-bee-shot")).toBeGreaterThan(1);
    const far = Math.hypot(bee!.x - bee!.middleX, bee!.y - bee!.middleY);
    expect(far).toBeLessThan(BIKER_BEE.wide);
    expect(bikerBeeLine(bee!)).toBe(bee);
    const dart = runUntil(state, () => bee!.state === "darting", 2);
    expect(countOf(dart, "blackbiker-dart")).toBe(1);
    runUntil(state, () => bikerBeesOf(state).length === 0, 6);
  });

  test("a bee dies after a few stones and has no line in its circle", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "gang");
    runUntil(state, () => bikerBeesOf(state).length > 0, 4);
    const [bee] = bikerBeesOf(state);
    expect(bikerBeeLine(bee!)).toBeNull();
    expect(hurt(state, bee!, BIKER_BEE.hitPoints / 2, [])).toBe(false);
    expect(hurt(state, bee!, BIKER_BEE.hitPoints / 2, [])).toBe(true);
  });
});

describe("the end of the Black Biker", () => {
  test("in phase 3 a drop falls for Seven, and its death is a shower of pollen", () => {
    const { state, boss } = inPhase(2);
    const before = boss.hitPoints;
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from - 1;
    hurtBlackBiker(state, boss, before, []);
    expect(boss.phase).toBe(3);
    expect(bikerDamage(boss, 100)).toBe(0);
    runUntil(state, () => boss.state === "idling", 4);
    expect(blackBikerKeep(boss)).toBe(BOSS.hover.keep);
    expect(hurt(state, boss, 1e6, [])).toBe(true);
    expect(state.showers).toContainEqual(expect.objectContaining({ clumps: BOSS.lootClumps }));
  });
});

describe("the look of the Black Biker", () => {
  test("it fades into its hole and out of it, and it is not there in the wood", () => {
    const { boss } = inPhase(1);
    const at = (state: BlackBiker["state"], seconds: number) => {
      Object.assign(boss, { state, stateTicks: Math.round(seconds * 120) });
      return { clear: bikerOpacity(boss), size: bikerHeight(boss) };
    };
    const { gnawSeconds, outSeconds, staySeconds, backSeconds } = BOSS.drill;
    expect(at("gnawing", gnawSeconds).clear).toBeCloseTo(0);
    expect(at("looking", 0).clear).toBeCloseTo(0);
    expect(at("looking", outSeconds + 0.2).clear).toBe(1);
    expect(at("looking", outSeconds + staySeconds + backSeconds).size).toBeLessThan(0.35);
    expect(at("entering", 1).clear).toBe(0);
    expect(at("idling", 0)).toEqual({ clear: 1, size: 1 });
  });

  test("on its line it does not lean, does not slip and does not cry; an unknown hole is the middle", () => {
    const { state, boss } = inPhase(1);
    boss.slip = 200;
    expect(bikerSlip(boss)).toBe(0);
    expect(cryLengthOf(boss)).toBeNull();
    expect(bikerDamage(boss, 100)).toBe(100);
    const post = bikerPostOf(state)!;
    expect(holeAt(post, 99)).toEqual({ x: post.x, y: post.y });
  });
});
