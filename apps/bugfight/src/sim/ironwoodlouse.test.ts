import { describe, expect, it } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { woodlouseClashes } from "./woodlouse-balls.ts";
import { createState } from "./state.ts";
import { isIronBall, isIronOpen, isIronUntouchable } from "./iron-armor.ts";
import { hurtIronTo, ironAttack, ironFight, ironPhase } from "./iron-testing.ts";
import { ironStrikes } from "./iron-things.ts";
import { cratesOf, ironCry, ironLine, youngHitsIron } from "./ironwoodlouse.ts";
import type { Enemy, IronPart } from "./state.ts";
import { runUntil } from "./testing.ts";

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;
const isPart = (enemy: Enemy): enemy is IronPart => enemy.kind === "ironpart";
const GROUP = { top: 185 };

describe("the entrance of the Iron Woodlouse", () => {
  it("breaks as a ball through the rattling crates, sees Seven, walks to its line and cries out", () => {
    const { state, boss } = ironFight();
    expect(cratesOf(state, boss)!.y).toBeGreaterThan(500);
    runUntil(state, () => boss.state === "entering");
    const events = runUntil(state, () => boss.state === "noticing");
    expect(countOf(events, "iron-rattle")).toBe(3);
    expect(countOf(events, "iron-crates")).toBe(1);
    expect(boss.y).toBeCloseTo(BOSS.entrance.floorY);
    expect(cratesOf(state, boss)).toBeNull();
    expect(isIronUntouchable(boss)).toBe(true);
    runUntil(state, () => boss.state === "roaring");
    expect(boss.y).toBeCloseTo(GROUP.top);
    expect(boss.curl).toBe(0);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "walking");
    expect(ironCry(boss)).toBeNull();
    expect(isIronUntouchable(boss)).toBe(false);
  });

  it("the crates rattle before they break", () => {
    const { state, boss } = ironFight();
    runUntil(state, () => boss.state === "entering");
    runUntil(state, () => (cratesOf(state, boss)?.rattle ?? 0) > 0.5);
    expect(cratesOf(state, boss)!.y).toBeCloseTo(BOSS.crates.y);
  });

  it("in a new try there are no crates, and it is short", () => {
    const { state, boss } = ironFight();
    state.round.again = true;
    expect(cratesOf(state, boss)).toBeNull();
    const events = runUntil(state, () => boss.state === "roaring");
    expect(countOf(events, "iron-crates")).toBe(0);
    expect(events.length).toBeLessThan(10);
  });
});

describe("its walk", () => {
  it("follows Seven broadside, and turns round when he is behind it", () => {
    const { state, boss } = ironPhase(1);
    boss.attackTicks = 100_000;
    state.player.x = -500;
    const events = runUntil(state, () => boss.state === "turning");
    expect(countOf(events, "iron-turn")).toBe(1);
    expect(isIronOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "walking");
    expect([boss.aimX, boss.aimY]).toEqual([-1, 0]);
    runUntil(state, () => boss.x < -200);
    expect(boss.y).toBeCloseTo(GROUP.top);
  });

  it("a lamp that flares up near it opens its gaps, but not again at once", () => {
    const { state, boss } = ironPhase(1);
    boss.attackTicks = 100_000;
    const lamp = { x: boss.x, y: boss.y + 100, flareTicks: 40 };
    state.lamps = [lamp as never];
    const events = runUntil(state, () => boss.openTicks > 0, 1);
    expect(countOf(events, "iron-dazzle")).toBe(1);
    expect(isIronOpen(boss)).toBe(true);
    runUntil(state, () => boss.openTicks === 0, 2);
    expect(boss.dazzleTicks).toBeGreaterThan(0);
  });
});

describe("its ball", () => {
  it("winds up, rolls at Seven, bounces, shakes bricks out of the vault, comes home and is dizzy", () => {
    const { state, boss } = ironAttack(1, "roll");
    state.player.x = 200;
    runUntil(state, () => boss.state === "winding");
    expect(isIronBall(boss)).toBe(true);
    const start = { x: boss.x, y: boss.y };
    const rolls = runUntil(state, () => boss.state === "rolling");
    expect(Math.hypot(boss.x - start.x, boss.y - start.y)).toBeCloseTo(BOSS.roll.back, 0);
    const roll = rolls.find((event) => event.type === "iron-roll");
    expect(roll).toMatchObject({ type: "iron-roll" });
    const events = runUntil(state, () => boss.state === "homing");
    expect(countOf(events, "iron-bounce")).toBe(BOSS.phases[1].bounces);
    expect(boss.bricks.length).toBeGreaterThanOrEqual(BOSS.phases[1].bounceBricks);
    const home = runUntil(state, () => boss.state === "dizzy");
    expect(countOf(home, "iron-brick")).toBeGreaterThan(0);
    expect(isIronOpen(boss)).toBe(true);
    expect(boss.y).toBeCloseTo(GROUP.top);
    runUntil(state, () => boss.state === "walking");
    expect(boss.curl).toBeLessThan(0.05);
  });

  it("with the other roll, it hits Seven after a bounce off the side wall", () => {
    const { state, boss } = ironAttack(1, "bank");
    state.player.x = -100;
    runUntil(state, () => boss.state === "rolling");
    let least = Infinity;
    runUntil(state, () => {
      if (boss.fired === 1)
        least = Math.min(least, Math.hypot(boss.x - state.player.x, boss.y - state.player.y));
      return boss.state === "homing";
    });
    expect(least).toBeLessThan(BOSS.radius);
  });
});

describe("its bricks", () => {
  it("fall on Seven and around him, and hurt only where they land", () => {
    const { state, boss } = ironAttack(1, "slam");
    expect(isIronOpen(boss)).toBe(true);
    const events = runUntil(state, () => boss.bricks.length >= BOSS.phases[1].bricks);
    expect(countOf(events, "iron-slam")).toBe(1);
    const brick = boss.bricks.at(-BOSS.phases[1].bricks);
    expect(brick).toMatchObject({ x: state.player.x, y: state.player.y });
    expect(ironStrikes(state)).toBe(false);
    brick!.ticks = brick!.fallTicks;
    expect(ironStrikes(state)).toBe(true);
    state.player.x += 100;
    expect(ironStrikes(state)).toBe(false);
  });

  it("the vault crumbles over Seven from the first phase on, but not before its cry", () => {
    const { state, boss } = ironFight();
    runUntil(state, () => boss.state === "roaring");
    expect(boss.bricks).toHaveLength(0);
    runUntil(state, () => boss.state === "walking");
    boss.attackTicks = 100_000;
    runUntil(state, () => boss.bricks.length > 0, BOSS.phases[1].crumbleSeconds + 0.1);
    expect(boss.bricks[0]).toMatchObject({ x: state.player.x });
  });
});

describe("its plates", () => {
  it("fly as discs and come back, and it is bare there meanwhile", () => {
    const { state, boss } = ironAttack(2, "discs");
    const events = runUntil(state, () => boss.plates.filter(({ away }) => away).length === 3);
    expect(countOf(events, "iron-disc")).toBe(3);
    const back = runUntil(state, () => boss.state === "walking");
    expect(countOf(back, "iron-catch")).toBe(3);
    expect(boss.plates.some(({ away }) => away)).toBe(false);
  });

  it("shoots rings of rust with gaps, and a gap is near Seven", () => {
    const { state, boss } = ironAttack(2, "rust");
    boss.x = 0;
    runUntil(state, () => boss.fired === 1);
    const needles = state.drops.filter(({ look }) => look === "rust");
    expect(needles.length).toBeGreaterThan(20);
    expect(needles.length).toBeLessThan(BOSS.rust.needles);
    const seven = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
    const off = needles.map((drop) => Math.abs(Math.atan2(drop.speedY, drop.speedX) - seven));
    expect(Math.min(...off)).toBeGreaterThan(0);
    runUntil(state, () => boss.state === "walking");
    expect(boss.fired).toBe(BOSS.phases[2].rings);
  });

  it("stands as a wall that pushes down, with needles out of every other joint", () => {
    const { state, boss } = ironAttack(2, "wall");
    runUntil(state, () => boss.state === "pushing");
    expect(boss.spread).toBe(1);
    boss.plates[0]!.broken = true;
    const events = runUntil(state, () => boss.state === "retreating");
    expect(boss.y).toBeCloseTo(BOSS.wall.lowest);
    expect(countOf(events, "iron-rust")).toBeGreaterThan(4);
    runUntil(state, () => boss.state === "walking");
    expect(boss.spread).toBeLessThan(0.05);
  });
});

describe("its moult", () => {
  it("the back half moults first, then the front half. An old shell lies in the arena", () => {
    const { state, boss } = ironPhase(3);
    expect(boss.soft).toBe("back");
    expect(state.enemies.filter(isPart).map(({ state: now, plate }) => [now, plate])).toEqual([
      ["lying", 1],
    ]);
    // It goes sideways, so that its iron half is over Seven.
    boss.attackTicks = 100_000;
    state.player.x = 0;
    runUntil(state, () => Math.abs(boss.x) > 40, 4);
    boss.softTicks = 1;
    runUntil(state, () => boss.soft === "none", 1);
    boss.attackTicks = 1;
    runUntil(state, () => boss.soft === "front", 4);
    expect(state.enemies.filter(isPart)).toHaveLength(2);
  });

  it("its ball rolls over an old shell: it bursts into splinters", () => {
    const { state, boss } = ironAttack(3, "roll");
    runUntil(state, () => boss.state === "rolling");
    const shell = state.enemies.find(isPart)!;
    Object.assign(shell, { x: boss.x, y: boss.y });
    state.drops = [];
    const events = runUntil(state, () => !state.enemies.some(isPart), 1);
    expect(countOf(events, "iron-shell")).toBe(1);
    expect(state.drops).toHaveLength(BOSS.shell.shards);
  });
});

describe("its well", () => {
  it("leaps on the cover and breaks it, and walks behind the well from then on", () => {
    const fight = ironPhase(3);
    const { state, boss } = fight;
    hurtIronTo(fight, BOSS.phases[4].from - 0.001);
    expect(ironCry(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => boss.state === "leaping");
    runUntil(state, () => boss.air > 0.5);
    expect(isIronUntouchable(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "walking");
    expect(countOf(events, "iron-well")).toBe(1);
    expect(ironLine(boss, GROUP)).toBe(BOSS.well.top);
    expect(boss.y).toBeCloseTo(BOSS.well.top);
  });

  it("calls its young out of the well, and never more than the most", () => {
    const { state, boss } = ironAttack(4, "call");
    const youngOf = () => state.enemies.filter(({ kind }) => kind === "woodlouse").length;
    const events = runUntil(state, () => boss.state === "walking");
    expect(countOf(events, "iron-call")).toBe(1);
    expect(youngOf()).toBeGreaterThan(4);
    expect(youngOf()).toBeLessThanOrEqual(BOSS.call.most);
  });

  it("drinks and mends its worst plate", () => {
    const { state, boss } = ironPhase(4);
    boss.plates[2]!.broken = true;
    boss.plates[4]!.wear = 100;
    boss.attacks = 1;
    boss.attackTicks = 1;
    const events = runUntil(state, () => boss.state === "drinking");
    expect(countOf(events, "iron-drink")).toBe(1);
    expect(boss.aimY).toBeCloseTo(-1);
    expect(
      countOf(
        runUntil(state, () => boss.state === "walking"),
        "iron-mend",
      ),
    ).toBe(1);
    expect(boss.plates[2]).toMatchObject({ broken: false, wear: 0 });
  });

  it("chokes when the stones or one of its young disturb its drink", () => {
    for (const disturb of ["stones", "young"]) {
      const { state, boss } = ironPhase(4);
      boss.plates[2]!.broken = true;
      boss.attacks = 1;
      boss.attackTicks = 1;
      runUntil(state, () => boss.state === "drinking");
      const events: SimEvent[] = [];
      if (disturb === "stones") hurt(state, boss, BOSS.drink.disturb, events);
      else youngHitsIron(boss, boss, events);
      expect(countOf(events, "iron-choke")).toBe(1);
      expect(isIronOpen(boss)).toBe(true);
      runUntil(state, () => boss.state === "walking");
      expect(boss.plates[2]!.broken).toBe(true);
    }
  });

  it("does not drink while all its plates are whole", () => {
    const { state, boss } = ironPhase(4);
    for (const plate of boss.plates) Object.assign(plate, { wear: 0, broken: false });
    boss.attacks = 1;
    boss.attackTicks = 1;
    runUntil(state, () => boss.state !== "walking");
    expect(boss.next).toBe("rust");
  });

  it("its young do nothing to it while nothing can hurt it", () => {
    const { boss } = ironFight();
    const events: SimEvent[] = [];
    youngHitsIron(boss, boss, events);
    expect(events).toEqual([]);
  });

  it("a ball of its young costs it life, but not in its cry of rage", () => {
    const { state, boss } = ironPhase(4);
    const [young] = createState(1, { woodlice: { count: 1, top: 200 } }).enemies;
    if (young?.kind !== "woodlouse") throw new Error("No woodlouse.");
    const roll = { state: "rolling", struck: true, speedX: 0, speedY: 700, hitList: [] } as const;
    state.enemies.push(young);
    const lossAfterClash = () => {
      Object.assign(young, { ...roll, x: boss.x, y: boss.y - 90, hitList: [] });
      const { hitPoints } = boss;
      woodlouseClashes(state, []);
      return hitPoints - boss.hitPoints;
    };
    boss.state = "raging";
    expect(lossAfterClash()).toBe(0);
    boss.state = "rearing";
    expect(lossAfterClash()).toBeGreaterThan(0);
  });
});

describe("its wheel", () => {
  it("heats up, runs around the arena with a burning track, opens at the ends, leaps home and cools down", () => {
    const { state, boss } = ironAttack(5, "wheel");
    runUntil(state, () => boss.state === "heating");
    runUntil(state, () => boss.state === "wheeling");
    expect(boss.heat).toBe(1);
    let opened = 0;
    let flames = 0;
    runUntil(state, () => {
      if (isIronOpen(boss)) opened += 1;
      flames = Math.max(flames, boss.flames.length);
      return boss.state === "leaping";
    });
    expect(opened).toBeGreaterThan(0.5 * TICKS_PER_SECOND);
    expect(flames).toBeGreaterThan(8);
    const [flame] = boss.flames;
    Object.assign(state.player, { x: flame!.x, y: flame!.y });
    flame!.ticks = TICKS_PER_SECOND;
    expect(ironStrikes(state)).toBe(true);
    boss.flames = [{ ...flame!, ticks: 5 }];
    expect(ironStrikes(state)).toBe(false);
    const events = runUntil(state, () => boss.state === "cooling");
    expect(countOf(events, "iron-cool")).toBe(1);
    expect(isIronOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "walking");
    expect(boss.heat).toBeLessThan(0.1);
  });

  it("from the moult on, a ring of rust flies between its discs", () => {
    const { state, boss } = ironAttack(3, "discs");
    state.drops = [];
    runUntil(state, () => state.drops.some(({ look }) => look === "rust"));
    expect(boss.state).toBe("throwing");
  });
});

describe("a new phase", () => {
  it("starts with a cry: its discs are back, no brick falls any more, and in some phases a drop falls", () => {
    const fight = ironAttack(2, "discs");
    const { state, boss } = fight;
    runUntil(state, () => boss.plates.some(({ away }) => away));
    state.loot = [];
    hurtIronTo(fight, BOSS.phases[3].from - 0.001);
    expect(boss.state).toBe("raging");
    expect(boss.plates.some(({ away }) => away)).toBe(false);
    runUntil(state, () => !state.enemies.some(isPart), 0.1);
    expect(boss.bricks.every(({ ticks, fallTicks }) => ticks >= fallTicks)).toBe(true);
    expect(state.loot.filter(({ kind }) => kind === "drop")).toHaveLength(1);
  });

  it("at its death pollen falls, when its armor falls apart", () => {
    const fight = ironPhase(5);
    fight.state.loot = [];
    fight.state.round.again = false;
    hurtIronTo(fight, 0);
    expect(fight.boss.hitPoints).toBeLessThanOrEqual(0);
    expect(fight.state.loot).toHaveLength(0);
    const start = fight.state.tick;
    runUntil(fight.state, () => fight.state.loot.length > 10);
    expect(fight.state.tick - start).toBeGreaterThanOrEqual(ticksOf(BOSS_DEATH.blastSeconds) - 1);
  });
});
