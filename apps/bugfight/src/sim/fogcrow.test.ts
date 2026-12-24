import { describe, expect, test } from "vitest";
import { CROW_THING, FOG_CROW as BOSS, type FogCrowAttack } from "../content/fogcrow.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import {
  crowBirdAt,
  crowBodies,
  crowBodyRadius,
  crowDamage,
  crowPartAt,
  crowTargets,
  fogCrowCry,
  isBeakDown,
  isCrowAway,
  isCrowBare,
  isCrowHarmless,
  isCrowUntouchable,
  isThud,
  onCrow,
} from "./fogcrow-body.ts";
import {
  botIgnoresFogCrow,
  fogCrowDied,
  fogCrowHeight,
  fogCrowOpacity,
  hurtFogCrow,
} from "./fogcrow.ts";
import { crowThingsOf, isThingCalm, shoveThing, throwThing } from "./fogcrow-things.ts";
import { createState, type CrowThing, type FogCrow, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const PHASES = [1, 2, 3] as const;
type Phase = (typeof PHASES)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: FogCrow } {
  const state = createState(1, BOSS_WAVES.fogcrow, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is FogCrow => enemy.kind === "fogcrow")!;
  return { state, boss };
}

/** The fight in a phase: she sits at the top edge and waits for her next attack. No thing lies around. */
function inPhase(phase: Phase): { state: GameState; boss: FogCrow } {
  const { state, boss } = fight(true);
  state.enemies = state.enemies.filter(({ kind }) => kind !== "crowthing");
  Object.assign(boss, {
    ...{ state: "watching", stateTicks: 0, x: 0, y: 430, air: 0, aimX: 0, aimY: -1 },
    ...{ phase, attackTicks: 100_000 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  return { state, boss };
}

/** Starts this attack now. Returns the events up to its start. */
function startAttack(state: GameState, boss: FogCrow, attack: FogCrowAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly FogCrowAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "watching", 1);
}

/** A shiny thing that lies in front of Seven. */
function lyingThing(state: GameState): CrowThing {
  throwThing(state, "cap", { x: 0, y: -100 }, { x: 0, y: -200 }, 1);
  const thing = crowThingsOf(state)[0]!;
  Object.assign(thing, { state: "lying", stateTicks: 0, speedX: 0, speedY: 0 });
  return thing;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;
const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the numbers of the Fog Crow", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASES) {
      const { attacks } = BOSS.phases[phase];
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("the entrance of the Fog Crow", () => {
  test("a bottle cap comes with the ground, her shade glides over it two times, then she lands and cries", () => {
    const { state, boss } = fight();
    const cap = crowThingsOf(state)[0]!;
    expect(cap.y).toBeGreaterThan(FIELD.height / 2);
    const events = runUntil(state, () => boss.state === "noticing", 8);
    expect(countOf(events, "fogcrow-glide")).toBe(2);
    expect(countOf(events, "fogcrow-thud")).toBe(1);
    expect(cap.y).toBeCloseTo(BOSS.entrance.capY);
    expect(boss.air).toBe(0);
    expect(isCrowUntouchable(boss)).toBe(true);
    expect(isCrowHarmless(boss)).toBe(true);
    expect(botIgnoresFogCrow(boss)).toBe(true);
    const cry = runUntil(state, () => boss.state === "roaring", 3);
    expect(countOf(cry, "fogcrow-pick")).toBe(1);
    expect(countOf(cry, "boss-roar")).toBe(1);
    expect(fogCrowCry(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "watching", 3);
    expect(fogCrowCry(boss)).toBeNull();
    expect(isCrowUntouchable(boss)).toBe(false);
    // She took the cap.
    expect(crowThingsOf(state)).toHaveLength(0);
  });

  test("a new try has a short entrance", () => {
    const { state, boss } = fight(true);
    const events = runUntil(state, () => boss.state === "watching", 4);
    expect(countOf(events, "fogcrow-glide")).toBe(0);
  });

  test("at her place, she follows Seven with her head, but not all the way", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 700, y: 380 });
    runFor(state, 2);
    expect(boss.aimX).toBeCloseTo(Math.sin(BOSS.turn.most), 1);
  });
});

describe("her body", () => {
  test("her head takes the most damage, her thick feathers less", () => {
    const { boss } = inPhase(1);
    const at = (front: number, side: number) => crowPartAt(boss, onCrow(boss, front, side));
    expect([at(BOSS.body.head, 0), at(0, 0), at(-90, 190)]).toEqual(["head", "body", "wing"]);
    const hit = (struck: FogCrow["struck"]) => {
      boss.struck = struck;
      return crowDamage(boss, 100);
    };
    expect(hit("head")).toBe(100 * BOSS.damage.head);
    expect(hit("body")).toBe(100 * BOSS.damage.body);
    expect(hit("wing")).toBe(100 * BOSS.damage.wing);
    boss.state = "craving";
    expect(hit("head")).toBe(100 * BOSS.damage.bare);
    expect(hit("wing")).toBe(100 * BOSS.damage.bareBody);
    boss.air = 1;
    expect(hit("head")).toBe(0);
  });

  test("her open wings are targets far to the sides, and high in the fog only her shade is left", () => {
    const { boss } = inPhase(2);
    const wide = () => Math.max(...crowTargets(boss).map(({ x }) => x));
    const folded = wide();
    boss.state = "spreading";
    expect(wide()).toBeGreaterThan(folded + 300);
    expect(fogCrowOpacity(boss)).toBe(1);
    boss.air = 1;
    expect(isCrowAway(boss)).toBe(true);
    expect(fogCrowOpacity(boss)).toBe(0);
    expect(fogCrowHeight(boss)).toBeGreaterThan(1);
    expect(crowBodyRadius(boss)).toBeLessThan(0);
  });
});

describe("the shade", () => {
  test("it glides to Seven, stands still for a moment, then she lands there with a ring of feathers", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 300, y: -100 });
    expect(countOf(startAttack(state, boss, "shade"), "fogcrow-takeoff")).toBe(1);
    runUntil(state, () => boss.state === "gliding", 2);
    expect(Math.abs(boss.x)).toBeGreaterThan(FIELD.width / 2);
    expect(boss.feint).toBeNull();
    runUntil(state, () => boss.stateTicks >= ticksOf(BOSS.shade.glideSeconds - 0.2), 3);
    // Now the place is fixed: Seven gets away.
    Object.assign(state.player, { x: -500, y: -300 });
    const landed = runUntil(state, () => boss.state === "landed", 2);
    expect(countOf(landed, "fogcrow-thud")).toBe(1);
    expect(far(boss, { x: 300, y: -100 })).toBeLessThan(5);
    expect(state.drops).toHaveLength(2 * BOSS.shade.ring);
    expect(isThud(boss)).toBe(true);
    expect(crowBodies(boss)).toHaveLength(1);
    runUntil(state, () => boss.state === "aiming", 2);
  });

  test("from phase 2 on, a second shade is only a feint: it flies over the field and away", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "shade");
    runUntil(state, () => boss.state === "gliding", 2);
    const start = boss.feint!;
    expect(Math.sign(start.x)).toBe(-Math.sign(boss.x));
    runUntil(state, () => boss.feint === null, 4);
  });
});

describe("the beak", () => {
  test("a chain of blows: the mark is fixed before each one, then her beak hits there", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 0, y: -200 });
    startAttack(state, boss, "peck");
    runUntil(state, () => boss.state === "aiming" && boss.stateTicks > ticksOf(0.85), 2);
    const mark = { x: boss.markX, y: boss.markY };
    Object.assign(state.player, { x: 500 });
    runUntil(state, () => isBeakDown(boss), 1);
    expect(far(boss, { x: 0, y: 430 })).toBeGreaterThan(20);
    expect({ x: boss.markX, y: boss.markY }).toEqual(mark);
    expect(far(onCrow(boss, BOSS.body.tip + boss.neck, 0), mark)).toBeLessThan(40);
    expect(crowBodies(boss).some((body) => far(body, mark) < 1)).toBe(true);
    const rest = runUntil(state, () => boss.state === "hopping", 6);
    expect(countOf(rest, "fogcrow-peck")).toBe(BOSS.phases[1].pecks - 1);
    // After the chain, she hops to another place.
    runUntil(state, () => boss.state === "watching", 2);
    expect(boss.station).not.toBe(0);
  });

  test("from the second blow on, the mark goes ahead of Seven", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "peck");
    boss.fired = 1;
    for (let tick = 0; tick < 30; tick++) {
      state.player.x += 2;
      step(state, { ...NO_MOVE });
    }
    expect(boss.markX).toBeGreaterThan(state.player.x);
  });

  test("when Seven is too near for her beak, she moves back", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 0, y: 200 });
    startAttack(state, boss, "peck");
    runUntil(state, () => boss.state === "pecking", 2);
    expect(boss.y).toBeGreaterThan(500);
  });

  test("in her hunt, she jumps after Seven, with one blow after each jump", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "hunt");
    expect(boss.hunting).toBe(true);
    const events = runUntil(state, () => !boss.hunting, 12);
    expect(countOf(events, "fogcrow-peck")).toBe(BOSS.phases[3].jumps);
    expect(countOf(events, "fogcrow-land")).toBe(BOSS.phases[3].jumps);
  });
});

const NO_MOVE = { moveX: 0, moveY: 0, fire: false, special: false } as never as Parameters<
  typeof step
>[1];

describe("the gale", () => {
  test("rows of feathers fall, each with a gap, and all sway to the same side", () => {
    const { state, boss } = inPhase(2);
    // She beats her wings only at the top edge: from a side she hops there first.
    boss.station = 2;
    startAttack(state, boss, "gale");
    expect(boss.state).toBe("hopping");
    const first = runUntil(state, () => state.drops.length > 0, 4);
    expect(countOf(first, "fogcrow-spread")).toBe(1);
    const row = state.drops.map(({ x }) => x).sort((one, two) => one - two);
    const widest = Math.max(...row.slice(1).map((x, index) => x - row[index]!));
    expect(widest).toBeGreaterThanOrEqual(BOSS.gale.gap - 1);
    expect(new Set(state.drops.map(({ speedX }) => speedX)).size).toBe(1);
    const rest = runUntil(state, () => boss.state === "watching", 8);
    expect(countOf(rest, "fogcrow-beat")).toBe(BOSS.phases[2].rows - 1);
  });
});

describe("the flock", () => {
  test("each crow shows its lane first, then it races through it", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "flock");
    boss.attackTicks = 100_000;
    expect(boss.flock).toHaveLength(BOSS.phases[3].birds);
    const events = runUntil(state, () => boss.flock[0]!.ticks >= 0, 2);
    expect(countOf(events, "fogcrow-lane")).toBe(1);
    const bird = boss.flock[0]!;
    expect(crowBirdAt(bird)).toBeNull();
    runFor(state, BOSS.flock.warnSeconds + 0.4);
    const now = crowBirdAt(bird)!;
    expect(crowBodies(boss).some((body) => far(body, now) < 1)).toBe(true);
    runUntil(state, () => boss.flock.length === 0, 8);
  });
});

describe("the shiny things", () => {
  test("she throws them at Seven, one after the other, and each one is of another kind", () => {
    const { state, boss } = inPhase(2);
    const kinds = new Set<string>();
    startAttack(state, boss, "throw");
    boss.attackTicks = 100_000;
    const events = runUntil(
      state,
      () => {
        for (const { thing } of crowThingsOf(state)) kinds.add(thing);
        return boss.state === "watching";
      },
      6,
    );
    expect(countOf(events, "fogcrow-toss")).toBe(BOSS.phases[2].throws);
    expect(kinds.size).toBe(BOSS.phases[2].throws);
    // They slide to a stop, lie around for some time, and fade.
    runUntil(state, () => crowThingsOf(state).every(isThingCalm), 12);
    runUntil(state, () => crowThingsOf(state).length === 0, 25);
  });

  test("a thing bounces off the edge, and the shard of the mirror bursts into splinters there", () => {
    const { state } = inPhase(1);
    throwThing(state, "mirror", { x: 600, y: 0 }, { x: 800, y: 0 }, 1);
    const mirror = crowThingsOf(state)[0]!;
    const events = runUntil(state, () => mirror.speedX < 0, 2);
    expect(countOf(events, "fogcrow-bounce")).toBe(1);
    expect(state.drops).toHaveLength(CROW_THING.splinters);
    throwThing(state, "cap", { x: 0, y: -300 }, { x: 0, y: -500 }, 1);
    const cap = crowThingsOf(state)[1]!;
    runUntil(state, () => cap.speedY > 0, 2);
  });

  test("too many things: the oldest one fades", () => {
    const { state } = inPhase(1);
    for (let number = 0; number <= CROW_THING.mostThings; number++)
      throwThing(state, "coin", { x: 0, y: 0 }, { x: 0, y: -100 }, -1);
    expect(crowThingsOf(state).map((thing) => thing.state === "fading")).toEqual([
      true,
      ...Array.from({ length: CROW_THING.mostThings }, () => false),
    ]);
  });

  test("Seven shoots a thing: it does not hurt him any more, she must have it, and her neck is bare", () => {
    const { state, boss } = inPhase(1);
    const thing = lyingThing(state);
    const events: SimEvent[] = [];
    shoveThing(thing, { x: 0, y: -300, speedX: 0, speedY: 900 }, CROW_THING.lureAt / 2, events);
    expect(thing.mine).toBe(true);
    expect(thing.speedY).toBeGreaterThan(100);
    expect(countOf(events, "fogcrow-clink")).toBe(1);
    // Gas has no way of its own: it shoves the thing away from its middle.
    shoveThing(thing, { x: 50, y: thing.y }, CROW_THING.lureAt, events);
    expect(thing.speedX).toBeLessThan(0);
    const lured = runUntil(state, () => boss.state === "craving", 1);
    expect(countOf(lured, "fogcrow-crave")).toBe(1);
    expect(isCrowBare(boss)).toBe(true);
    expect(crowBodyRadius(boss)).toBeLessThan(0);
    runFor(state, 1);
    const toThing = Math.atan2(thing.y - boss.y, thing.x - boss.x);
    expect(Math.abs(Math.atan2(boss.aimY, boss.aimX) - toThing)).toBeLessThan(0.05);
    runUntil(state, () => boss.state === "hopping", 4);
    // She takes the thing, and she is not lured again at once.
    expect(thing.state).toBe("fading");
    expect(boss.lureTicks).toBeGreaterThan(0);
  });

  test("a thing against her head clangs and costs her hit points", () => {
    const { state, boss } = inPhase(1);
    const thing = lyingThing(state);
    const head = onCrow(boss, BOSS.body.head, 0);
    Object.assign(thing, {
      x: head.x,
      y: head.y - 60,
      state: "sliding",
      mine: true,
      speedX: 0,
      speedY: 500,
    });
    boss.lureTicks = 1000;
    const before = boss.hitPoints;
    const events = runFor(state, 0.02);
    expect(countOf(events, "fogcrow-clonk")).toBe(1);
    expect(boss.hitPoints).toBeLessThan(before);
    expect(thing.speedY).toBeLessThan(0);
  });
});

describe("her phases and her death", () => {
  test("a new phase starts with a cry of rage: her flock is gone, and her things fade", () => {
    const { state, boss } = inPhase(2);
    const thing = lyingThing(state);
    Object.assign(boss, { x: 500, y: 100, flock: [{ x: 0, y: 0, aimX: 1, aimY: 0, ticks: 1 }] });
    const before = boss.hitPoints;
    boss.hitPoints = BOSS.hitPoints * 0.3;
    const events: SimEvent[] = [];
    hurtFogCrow(state, boss, before, events);
    expect(boss.phase).toBe(3);
    expect(boss.state).toBe("raging");
    expect(boss.flock).toHaveLength(0);
    expect(thing.state).toBe("fading");
    expect(fogCrowCry(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => boss.state === "watching", 3);
    expect(far(boss, { x: 0, y: 430 })).toBeLessThan(1);
  });

  test("a hit in the same phase only makes her flinch", () => {
    const { state, boss } = inPhase(1);
    hurtFogCrow(state, boss, boss.hitPoints + 10, []);
    expect(boss.state).toBe("watching");
    expect(boss.hitTicks).toBeGreaterThan(0);
  });

  test("she leaves a shower of pollen", () => {
    const { state, boss } = inPhase(3);
    fogCrowDied(state, boss);
    expect(state.showers).toEqual([expect.objectContaining({ x: 0, clumps: BOSS.lootClumps })]);
  });
});
