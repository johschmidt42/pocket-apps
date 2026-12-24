import { describe, expect, it } from "vitest";
import { THORN_KING as BOSS } from "../content/thornking.ts";
import type { Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { ThornKing } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  isThornHarmless,
  isThornWeak,
  huskPlace,
  quillsAt,
  rakeSwing,
  thornKingBodies,
  thornKingCry,
  thornKingLine,
  thornKingRadius,
  thornKingTargets,
  thornNose,
} from "./thornking-body.ts";
import {
  hitThornKing,
  thornEntrance,
  thornKingDamage,
  thornKingSparks,
  willStepOnRake,
} from "./thornking.ts";
import {
  hurtThornTo,
  thornKingAttack,
  thornKingFight,
  thornKingPhase,
} from "./thornking-testing.ts";

const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);

/** A stone hits him at a place. Returns the damage that he takes from 100. */
function stoneAt(boss: ThornKing, from: Point, raw = 100): number {
  hitThornKing(boss, from, raw, []);
  return thornKingDamage(boss, 100);
}

describe("the entrance of the Thorn King", () => {
  it("the heap snores, it lifts, one eye opens, and he cries out: nothing hurts him before", () => {
    const { state, boss } = thornKingFight();
    const events = runUntil(state, () => boss.state === "guarding");
    const types = typesOf(events);
    const order = ["thornking-snore", "thornking-lift", "thornking-notice", "boss-roar"] as const;
    const places = order.map((type) => types.indexOf(type));
    expect(Math.min(...places)).toBeGreaterThanOrEqual(0);
    expect([...places].sort((a, b) => a - b)).toEqual(places);
    expect(boss.cover).toBe(1);
    expect(boss.phase).toBe(1);
  });

  it("is untouchable and harmless while he sleeps and while he cries", () => {
    const { state, boss } = thornKingFight();
    runUntil(state, () => boss.state === "noticing");
    expect(isThornHarmless(boss)).toBe(true);
    expect(stoneAt(boss, boss)).toBe(0);
    expect(thornKingSparks(boss)).toBe(false);
    expect(thornKingCry(boss)).toBeNull();
    runUntil(state, () => boss.state === "roaring");
    expect(thornKingCry(boss)).toBe(BOSS.roarSeconds);
    expect(stoneAt(boss, boss)).toBe(0);
  });

  it("is short in a new try", () => {
    const { state } = thornKingFight();
    expect(thornEntrance(state)).toBe(BOSS.entrance);
    state.round.again = true;
    expect(thornEntrance(state)).toBe(BOSS.entrance.again);
  });
});

describe("his nose", () => {
  it("sneezes fans of leaves at Seven after he sniffed", () => {
    const { state, boss } = thornKingAttack(1, "sniff");
    runUntil(state, () => boss.state === "sniffing");
    state.drops = [];
    const events = runUntil(state, () => boss.state === "guarding");
    expect(typesOf(events).filter((type) => type === "thornking-sneeze")).toHaveLength(
      BOSS.phases[1].sneezes,
    );
  });

  it("is ticklish: enough stones on it, and he sneezes into his own leaves and is dazed", () => {
    const { state, boss } = thornKingAttack(1, "sniff");
    runUntil(state, () => boss.state === "sniffing" && boss.snout >= 1);
    expect(stoneAt(boss, thornNose(boss), BOSS.sniff.tickle)).toBe(100 * BOSS.damage.nose);
    const events = runUntil(state, () => boss.state === "dazed", 1);
    expect(typesOf(events)).toContain("thornking-tickled");
    expect(isThornWeak(boss)).toBe(true);
    expect(stoneAt(boss, boss)).toBe(100 * BOSS.damage.weak);
    runUntil(state, () => boss.state === "guarding", BOSS.sniff.dazedSeconds + 0.1);
  });
});

describe("his spines", () => {
  it("throw stones back while they stand up, and let them through while they lie flat", () => {
    const { boss } = thornKingPhase(2);
    const back = { x: boss.x, y: boss.y + 40 };
    boss.quills = 0;
    expect(stoneAt(boss, back)).toBe(100 * BOSS.damage.flat);
    expect(thornKingSparks(boss)).toBe(false);
    boss.quills = 1;
    expect(stoneAt(boss, back)).toBe(100 * BOSS.damage.raised);
    expect(thornKingSparks(boss)).toBe(true);
  });

  it("rise in a wave: only on its crest, and it shoots spines to both sides", () => {
    const { state, boss } = thornKingAttack(2, "ripple");
    runUntil(state, () => boss.state === "shivering");
    runUntil(state, () => boss.state === "rippling");
    state.drops = [];
    const events = runFor(state, BOSS.phases[2].crestSeconds / 2);
    expect(typesOf(events)).toContain("thornking-wave");
    // The first wave goes to his head, down the screen: now its crest is over his middle.
    expect(quillsAt(boss, boss)).toBeGreaterThan(0.9);
    expect(quillsAt(boss, { x: boss.x, y: boss.y + 110 })).toBeLessThan(0.3);
    const spines = state.drops.filter(({ look }) => look === "thornspine");
    expect(spines.some(({ speedX }) => speedX > 0)).toBe(true);
    expect(spines.some(({ speedX }) => speedX < 0)).toBe(true);
    runUntil(state, () => boss.state === "guarding");
  });
});

describe("his husks", () => {
  it("fall on their marks and burst into a ring of spines", () => {
    const { state, boss } = thornKingAttack(1, "heave");
    runUntil(state, () => boss.husks.length === BOSS.phases[1].husks);
    const events = runUntil(state, () => boss.husks.length === 0);
    expect(typesOf(events).filter((type) => type === "thornking-husk")).toHaveLength(
      BOSS.phases[1].husks,
    );
    expect(state.drops.filter(({ look }) => look === "thornspine").length).toBeGreaterThan(10);
  });

  it("a stone opens a husk in the air: he loses no hit points", () => {
    const { state, boss } = thornKingAttack(1, "heave");
    runUntil(state, () => boss.husks.length > 0);
    runFor(state, 0.4);
    const husks = boss.husks.length;
    const [husk] = boss.husks;
    const events: SimEvent[] = [];
    hitThornKing(boss, huskPlace(husk!), 100, events);
    expect(typesOf(events)).toEqual(["thornking-pop"]);
    expect(boss.husks).toHaveLength(husks - 1);
    expect(thornKingDamage(boss, 100)).toBe(0);
  });

  it("hurts Seven where it bursts", () => {
    const { boss } = thornKingPhase(2);
    const before = thornKingBodies(boss).length;
    boss.husks = [{ fromX: 0, fromY: 0, toX: 40, toY: -300, ticks: 9, all: 9 }];
    expect(thornKingBodies(boss)).toHaveLength(before + 1);
    expect(thornKingTargets(boss)).toHaveLength(before + 1);
  });
});

describe("his ball", () => {
  it("bounces through the arena, loses fruit at each edge, and comes home", () => {
    const { state, boss } = thornKingAttack(3, "ball");
    boss.rake.state = "flying";
    boss.rake.ticks = -100_000;
    const events = runUntil(state, () => boss.state === "uncurling", 40);
    const types = typesOf(events);
    expect(types).toEqual(expect.arrayContaining(["thornking-curl", "thornking-lock"]));
    expect(types.filter((type) => type === "thornking-bounce")).toHaveLength(
      BOSS.phases[3].bounces + 1,
    );
    expect(state.drops.some(({ look }) => look === "thornapple")).toBe(true);
    runUntil(state, () => boss.state === "guarding");
    expect(boss.curl).toBeLessThan(0.1);
  });

  it("shows its lane first; stones bounce off it and turn its way a little", () => {
    const { state, boss } = thornKingAttack(3, "ball");
    runUntil(state, () => boss.state === "curling" && boss.stateTicks > 40);
    expect(thornKingLine(boss)).not.toBeNull();
    runUntil(state, () => boss.state === "rolling");
    expect(thornKingRadius(boss)).toBe(BOSS.ball.radius);
    const { aimX } = boss;
    const side = { x: boss.x + boss.aimY * 90, y: boss.y - boss.aimX * 90 };
    expect(stoneAt(boss, side, 500)).toBe(100 * BOSS.damage.raised);
    expect(boss.aimX).not.toBe(aimX);
  });

  it("steps on the rake: the handle hits him, and he lies on his back with his belly open", () => {
    const { state, boss } = thornKingAttack(3, "ball");
    runUntil(state, () => boss.state === "rolling");
    // It is fast enough after two bounces, and its lane leads over the teeth.
    boss.bounces = 1;
    Object.assign(boss, { x: 0, y: BOSS.rake.y, aimX: 1, aimY: 0 });
    boss.lane = { x: 0, y: BOSS.rake.y, aimX: 1, aimY: 0 };
    expect(willStepOnRake(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "flipped");
    const types = typesOf(events);
    expect(types.indexOf("thornking-whack")).toBeGreaterThan(types.indexOf("thornking-rake"));
    runFor(state, 0.4);
    expect(stoneAt(boss, boss)).toBe(100 * BOSS.damage.belly);
    expect(thornKingBodies(boss).length).toBeGreaterThan(0);
    runUntil(state, () => boss.state === "guarding");
    // The rake lies on the other side now.
    runUntil(state, () => boss.rake.state === "lying");
    expect(boss.rake.x).toBeCloseTo(-BOSS.rake.x);
  });

  it("a slow ball only rolls over the teeth", () => {
    const { boss } = thornKingPhase(3);
    boss.bounces = BOSS.phases[3].bounces;
    boss.lane = { x: 0, y: BOSS.rake.y, aimX: 1, aimY: 0 };
    expect(willStepOnRake(boss)).toBe(false);
    boss.lane = null;
    expect(willStepOnRake(boss)).toBe(false);
  });

  it("the handle swings up fast and falls back slowly", () => {
    const { boss } = thornKingPhase(3);
    expect(rakeSwing(boss)).toBe(0);
    const swing = ticksOf(BOSS.rake.swingSeconds);
    boss.rake.state = "swinging";
    boss.rake.ticks = swing;
    expect(rakeSwing(boss)).toBeCloseTo(1);
    boss.rake.ticks = swing * 5;
    expect(rakeSwing(boss)).toBeCloseTo(0);
  });
});

describe("his hunt under the leaves", () => {
  it("only his crown sticks out; leaves fly out of his furrow, and he breaks out at home", () => {
    const { state, boss } = thornKingAttack(4, "hunt");
    runUntil(state, () => boss.state === "hunting" && boss.stateTicks > 60);
    expect(thornKingRadius(boss)).toBe(BOSS.hunt.radius);
    expect(stoneAt(boss, boss, 1)).toBe(100 * BOSS.damage.fin);
    const events = runUntil(state, () => boss.state === "breaching");
    expect(typesOf(events)).toContain("thornking-wake");
    state.drops = [];
    const burst = runUntil(state, () => boss.state !== "breaching");
    expect(typesOf(burst)).toContain("thornking-burst");
    // The ring has gaps.
    expect(state.drops.length).toBeGreaterThan(8);
    expect(state.drops.length).toBeLessThan(BOSS.hunt.ring);
  });

  it("enough stones on his crown stop him: he comes up dazed", () => {
    const { state, boss } = thornKingAttack(4, "hunt");
    runUntil(state, () => boss.state === "hunting");
    stoneAt(boss, boss, BOSS.hunt.stop);
    const events = runUntil(state, () => boss.state === "dazed", 1);
    expect(typesOf(events)).toContain("thornking-stop");
  });

  it("his paws throw bows of leaves from both sides", () => {
    const { state, boss } = thornKingAttack(4, "fling");
    runUntil(state, () => boss.state === "flinging");
    const events = runUntil(state, () => boss.state !== "flinging");
    const flings = events.filter((event) => event.type === "thornking-fling");
    expect(flings).toHaveLength(BOSS.phases[4].flings);
    expect(new Set(flings.map(({ x }) => Math.sign(x - boss.x))).size).toBe(2);
  });
});

describe("his phases", () => {
  it("each one starts with a cry of rage, and he drops his attack", () => {
    const fight = thornKingAttack(4, "hunt");
    const { state, boss } = fight;
    runUntil(state, () => boss.state === "hunting");
    boss.cover = 1;
    const events = hurtThornTo(fight, BOSS.phases[5].from - 0.001);
    expect(boss.state).toBe("raging");
    expect(typesOf(events)).toEqual(expect.arrayContaining(["boss-rage", "thornking-burst"]));
    expect(thornKingCry(boss)).toBe(BOSS.rageSeconds);
    expect(boss.lane).toBeNull();
  });

  it("in the last one a storm blows leaves, its wind turns, and he pants after each round", () => {
    const { state, boss } = thornKingPhase(5);
    boss.rake.state = "flying";
    boss.rake.ticks = -100_000;
    const events = runUntil(state, () => boss.state === "panting", 90);
    expect(typesOf(events).filter((type) => type === "thornking-gust").length).toBeGreaterThan(1);
    expect(isThornWeak(boss)).toBe(true);
    runFor(state, 0.6);
    expect(boss.quills).toBeLessThan(0.1);
  });

  it("he dies, and a shower of pollen falls", () => {
    const fight = thornKingPhase(5);
    const events = hurtThornTo(fight, 0);
    expect(typesOf(events)).toContain("enemy-died");
    expect(fight.state.loot.length).toBeGreaterThan(0);
  });
});
