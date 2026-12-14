import { describe, expect, test } from "vitest";
import { HARVESTMAN as BOSS, type HarvestmanAttack } from "../content/harvestman.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import {
  botIgnoresHarvestman,
  harvestmanReach,
  isHarvestmanCalm,
  isHarvestmanHarmless,
  isHarvestmanHidden,
  isHarvestmanOpen,
  plungeMark,
  wayAhead,
} from "./harvestman.ts";
import { legsOf, livingLegs, stampMarks } from "./harvestman-legs.ts";
import { damageOf, hurt } from "./hits.ts";
import {
  createState,
  type Enemy,
  type GameState,
  type Harvestman,
  type HarvestmanFoot,
} from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3] as const;

type Fight = { state: GameState; boss: Harvestman };

/** A boss fight. Nothing can hurt Seven. */
function fight(): Fight {
  const state = createState(1, BOSS_WAVES.harvestman);
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman")!;
  return { state, boss };
}

/** The fight at the start of this attack in a phase. Its entrance is over, its feet stand at their places. */
function atAttack(phase: 1 | 2 | 3, attack: HarvestmanAttack): Fight {
  const now = fight();
  const { state, boss } = now;
  state.round.again = true;
  runUntil(state, () => boss.state === "roaring");
  state.player.y = -250;
  boss.phase = phase;
  boss.hitPoints = BOSS.hitPoints * BOSS.phases[phase].from;
  boss.attacks = (BOSS.phases[phase].attacks as readonly HarvestmanAttack[]).indexOf(attack);
  runUntil(state, () => boss.state !== "roaring");
  return now;
}

/** A shot with this damage hits it: it takes its part of the damage. */
function hit(state: GameState, enemy: Enemy, damage: number, events: SimEvent[]): void {
  hurt(state, enemy, damageOf(enemy, "stone", damage), events);
}

const feetOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is HarvestmanFoot => enemy.kind === "harvestmanfoot");
const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the harvestman", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASE_NUMBERS) {
      const attacks: readonly HarvestmanAttack[] = BOSS.phases[phase].attacks;
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });

  test("with each phase it stands lower and is faster", () => {
    const [first, second, third] = PHASE_NUMBERS.map((phase) => BOSS.phases[phase]);
    expect(second!.height).toBeLessThan(first!.height);
    expect(third!.height).toBeLessThan(second!.height);
    expect(third!.strollSeconds).toBeLessThan(first!.strollSeconds);
    expect(third!.walkSpeed).toBeGreaterThan(second!.walkSpeed);
  });

  test("it loses its legs one by one, from eight down to four", () => {
    expect([1, 0.8, 0.6, 0.4, 0.2].map(legsOf)).toEqual([8, 7, 6, 5, 4]);
  });
});

describe("the entrance of the harvestman", () => {
  test("its legs stand at the sides as stems, then its body comes down over the top edge and cries out", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "entering");
    expect(isHarvestmanHidden(boss)).toBe(true);
    expect(boss.arrival).toBeGreaterThan(0);
    expect(boss.legs.every(({ x }) => Math.abs(x) > 500)).toBe(true);
    expect(feetOf(state).every((foot) => foot.state === "calm")).toBe(true);
    const events = runUntil(state, () => boss.state === "descending");
    expect(countOf(events, "harvestman-wake")).toBe(1);
    expect(boss.y).toBeGreaterThan(600);
    expect(boss.height).toBe(BOSS.entrance.height);
    const landing = runUntil(state, () => boss.state === "roaring");
    expect(countOf(landing, "harvestman-step")).toBe(8);
    expect(countOf(landing, "boss-roar")).toBe(1);
    expect(boss.y).toBeCloseTo(205, 0);
    expect(boss.height).toBeCloseTo(BOSS.phases[1].height);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
  });

  test("nothing hurts it before the end of its cry, and it hurts nobody", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "descending");
    expect(isHarvestmanCalm(boss)).toBe(true);
    expect(isHarvestmanHarmless(boss)).toBe(true);
    expect(botIgnoresHarvestman(boss)).toBe(true);
    hit(state, boss, 500, []);
    hit(state, feetOf(state)[0]!, 500, []);
    expect(boss.hitPoints).toBe(BOSS.hitPoints);
  });

  test("in a new try, the entrance is short", () => {
    const { state, boss } = fight();
    state.round.again = true;
    runUntil(state, () => boss.state === "entering");
    expect(boss.arrival).toBe(0);
    runUntil(state, () => boss.state === "roaring", 2.2);
    expect(boss.state).toBe("roaring");
  });
});

describe("the attacks of the harvestman", () => {
  test("stamp: a mark follows Seven, stands still, then the foot comes down on it", () => {
    const { state, boss } = atAttack(1, "stamp");
    expect(boss.state).toBe("stamping");
    runUntil(state, () => stampMarks(boss).length > 0);
    state.player.x = 120;
    runUntil(state, () => stampMarks(boss)[0]!.x === 120);
    expect(stampMarks(boss)[0]).toMatchObject({ x: 120, y: -250, fixed: false });
    runUntil(state, () => stampMarks(boss)[0]!.fixed);
    const { x } = stampMarks(boss)[0]!;
    state.player.x = -300;
    const events = runUntil(state, () => boss.state === "strolling", 6);
    const stamps = events.filter((event) => event.type === "harvestman-stamp");
    expect(stamps).toHaveLength(BOSS.phases[1].stamps);
    expect(stamps[0]).toMatchObject({ x });
  });

  test("stamp in the last phase: a second foot comes down beside each one", () => {
    const { state, boss } = atAttack(3, "stamp");
    runUntil(state, () => stampMarks(boss).length >= 2);
    const [a, b] = stampMarks(boss);
    expect(Math.abs(a!.x - b!.x)).toBeGreaterThan(100);
  });

  test("sweep: the band shows first, then the leg swings to the other side", () => {
    const { state, boss } = atAttack(1, "sweep");
    runUntil(state, () => boss.sweeps.length === 1);
    const sweep = boss.sweeps[0]!;
    expect(sweep.inner).toBeLessThan(sweep.outer);
    const side = Math.sign(boss.legs[sweep.leg]!.x);
    const events = runUntil(state, () => feetOf(state).some((foot) => foot.state === "sweeping"));
    expect(countOf(events, "harvestman-sweep")).toBe(1);
    const foot = feetOf(state).find(({ state: now }) => now === "sweeping")!;
    expect(foot.line.length).toBeGreaterThan(3);
    runUntil(state, () => boss.sweeps.length === 0);
    expect(Math.sign(boss.legs[sweep.leg]!.x)).toBe(-side);
    runUntil(state, () => boss.state === "strolling", 3);
    expect(boss.state).toBe("strolling");
  });

  test("plunge: its mark follows Seven, then it drops, sits low and is open, and gets up again", () => {
    const { state, boss } = atAttack(1, "plunge");
    expect(plungeMark(boss)).toMatchObject({ fixed: false });
    runUntil(state, () => plungeMark(boss)!.fixed);
    const { x, y } = plungeMark(boss)!;
    const events = runUntil(state, () => boss.state === "sitting");
    expect(events).toContainEqual({ type: "harvestman-plunge", x, y });
    expect(y).toBeGreaterThanOrEqual(BOSS.plunge.lowest);
    expect(isHarvestmanOpen(boss)).toBe(true);
    expect(isHarvestmanHarmless(boss)).toBe(false);
    expect(harvestmanReach(boss)).toBeGreaterThan(BOSS.radius);
    expect(plungeMark(boss)).toBeNull();
    const before = boss.hitPoints;
    hit(state, boss, 10, []);
    expect(before - boss.hitPoints).toBeCloseTo(10 * BOSS.openDamage);
    runUntil(state, () => boss.state === "strolling", 4);
    expect(boss.height).toBeCloseTo(BOSS.phases[1].height);
  });

  test("plunge in the last phase: it drops two times, with drops of stink around each", () => {
    const { state, boss } = atAttack(3, "plunge");
    const events = runUntil(state, () => boss.state === "sitting", 6);
    expect(countOf(events, "harvestman-plunge")).toBe(2);
    expect(state.drops.length).toBeGreaterThanOrEqual(BOSS.phases[3].splash);
  });

  test("walk: it crosses the field to both sides, its feet come down in its rhythm", () => {
    const { state, boss } = atAttack(2, "walk");
    let [left, right] = [0, 0];
    const events = runUntil(
      state,
      () => {
        [left, right] = [Math.min(left, boss.x), Math.max(right, boss.x)];
        return boss.state === "strolling";
      },
      12,
    );
    expect(left).toBeLessThan(-350);
    expect(right).toBeGreaterThan(350);
    expect(countOf(events, "harvestman-step")).toBeGreaterThan(15);
  });

  test("stink: its glands swell, then two jets swing, and in the last phase drops fly to Seven", () => {
    const { state, boss } = atAttack(3, "stink");
    expect(boss.state).toBe("swelling");
    runUntil(state, () => boss.state === "squirting");
    expect(boss.glands).toBeGreaterThan(0.9);
    const events = runUntil(state, () => boss.state === "strolling", 6);
    expect(countOf(events, "harvestman-squirt")).toBeGreaterThan(5);
    expect(state.drops.length).toBeGreaterThan(10);
  });

  test("it goes to its next place on its way, and it ends at the last one", () => {
    const way = [
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(wayAhead({ x: 0, y: 0 }, way, 15)).toEqual({ x: 10, y: 5 });
    expect(wayAhead({ x: 0, y: 0 }, way, 99)).toEqual({ x: 10, y: 10 });
  });
});

describe("the life of the harvestman", () => {
  test("its body takes less while it hangs high. A leg breaks off, and a new phase starts with a cry", () => {
    const { state, boss } = atAttack(1, "stamp");
    hit(state, boss, 100, []);
    expect(boss.hitPoints).toBeCloseTo(BOSS.hitPoints - 100 * BOSS.closedDamage);
    const broken: SimEvent[] = [];
    hit(state, boss, (BOSS.hitPoints * 0.2) / BOSS.closedDamage, broken);
    expect(countOf(broken, "harvestman-break")).toBe(1);
    expect(livingLegs(boss)).toHaveLength(7);
    const rage: SimEvent[] = [];
    hit(state, boss, (BOSS.hitPoints * 0.15) / BOSS.closedDamage, rage);
    expect(boss.state).toBe("raging");
    expect(boss.phase).toBe(2);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(countOf(rage, "boss-rage")).toBe(1);
    runUntil(state, () => boss.state !== "raging");
    expect(boss.state).toBe("strolling");
  });

  test("at the start of its last phase, a drop falls for Seven and its marks stand still", () => {
    const { state, boss } = atAttack(2, "stamp");
    runUntil(state, () => stampMarks(boss).length > 0);
    const before = state.loot.length;
    hit(state, boss, (BOSS.hitPoints * 0.34) / BOSS.closedDamage, []);
    expect(boss.phase).toBe(3);
    expect(state.loot.length).toBeGreaterThan(before);
    expect(stampMarks(boss).every(({ part, fixed }) => part === 0 || fixed)).toBe(true);
  });

  test("it dies with its feet, also when the last shot hits a foot, and it leaves pollen", () => {
    const { state, boss } = atAttack(1, "stamp");
    boss.hitPoints = 1;
    const foot = feetOf(state).find((each) => each.state === "standing")!;
    hit(state, foot, 50, []);
    expect(boss.hitPoints).toBe(0);
    const events = runUntil(state, () => feetOf(state).length === 0, 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", id: boss.id }));
    expect(state.enemies).toHaveLength(0);
    expect(state.showers).toHaveLength(1);
  });

  test("the player sees Seven through its body when it hangs over him", () => {
    const { state, boss } = atAttack(1, "plunge");
    state.player.y = 0;
    runUntil(state, () => boss.state === "plunging");
    expect(boss.over).toBe(1);
  });
});
