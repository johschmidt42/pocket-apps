import { describe, expect, it, test } from "vitest";
import { GREEN_KNIGHT as BOSS, KNIGHT_PLATES } from "../content/greenknight.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { breakKnightPlate, greenKnightDamage, hitKnight } from "./greenknight-armor.ts";
import {
  greenKnightBodies,
  greenKnightCry,
  greenKnightLine,
  greenKnightTargets,
  hasShadowStopped,
  isInField,
  isKnightHarmless,
  isKnightUntouchable,
  landsIn,
  rideIn,
  swordCircles,
} from "./greenknight-body.ts";
import { shieldOf } from "./greenknight-court.ts";
import {
  greenKnightAttack,
  greenKnightFight,
  greenKnightPhase,
  hurtKnightTo,
  type GreenKnightFight,
} from "./greenknight-testing.ts";
import type { SimEvent } from "./events.ts";
import { createState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const typesOf = (events: readonly SimEvent[]) => events.map(({ type }) => type);

/** Runs until he is in this state. */
function until({ state, boss }: GreenKnightFight, wanted: string, seconds = 30): string[] {
  return typesOf(runUntil(state, () => boss.state === wanted, seconds));
}

/** Seven stays at this place. */
function putSeven({ state }: GreenKnightFight, x: number, y: number): void {
  Object.assign(state.player, { x, y, prevX: x, prevY: y });
}

/** The next hit parries the swing that comes. */
function parry({ boss }: GreenKnightFight): void {
  boss.parried = BOSS.sword.parry;
}

describe("the entrance of the Green Knight", () => {
  it("he falls out of the evening sun, notices Seven, salutes and cries out: nothing hurts him before", () => {
    const fight = greenKnightFight();
    const { state, boss } = fight;
    const events = until(fight, "noticing");
    expect(events).toContain("greenknight-shadow");
    expect(events).toContain("greenknight-land");
    expect(boss.air).toBe(0);
    expect(isKnightUntouchable(boss)).toBe(true);
    const greets = until(fight, "greeting");
    expect(greets).toContain("greenknight-notice");
    expect(greets).toContain("greenknight-salute");
    expect(isKnightUntouchable(boss)).toBe(true);
    until(fight, "roaring");
    expect(greenKnightCry(boss)).toBe(BOSS.roarSeconds);
    until(fight, "guarding");
    expect(isKnightUntouchable(boss)).toBe(false);
    expect(greenKnightCry(boss)).toBeNull();
    expect(state.drops).toHaveLength(0);
  });

  it("is short in a new try after a death", () => {
    const long = greenKnightFight();
    until(long, "guarding");
    const short = greenKnightFight();
    short.state.round.again = true;
    until(short, "guarding");
    expect(short.state.tick).toBeLessThan(long.state.tick / 2);
  });
});

describe("his joust", () => {
  it("salutes, shows his lane, fixes it, rides straight out of the field, and comes back tired", () => {
    const fight = greenKnightAttack(1, "joust");
    const { state, boss } = fight;
    expect(boss.state).toBe("saluting");
    until(fight, "leveling");
    expect(rideIn(boss)).toBeGreaterThan(0.7);
    runUntil(state, () => (rideIn(boss) ?? 1) < BOSS.ride.lockSeconds - 0.05);
    const { aimX } = boss;
    // The lane is fixed: he does not follow Seven any more.
    putSeven(fight, 600, -300);
    until(fight, "riding");
    expect(boss.aimX).toBeCloseTo(aimX);
    expect(rideIn(boss)).toBe(0);
    expect(greenKnightLine(boss)).not.toBeNull();
    // His lances hurt too.
    expect(greenKnightBodies(boss).length).toBeGreaterThan(BOSS.body.length);
    expect(isKnightHarmless(boss)).toBe(false);
    until(fight, "wheeling");
    expect(isInField(boss)).toBe(false);
    expect(greenKnightLine(boss)).toBeNull();
    expect(until(fight, "returning")).toContain("greenknight-return");
    until(fight, "guarding");
    expect(isInField(boss, 200)).toBe(true);
  });

  it("a crack in the disc catches his foot: he falls and is open", () => {
    const fight = greenKnightAttack(2, "joust");
    const { state, boss } = fight;
    until(fight, "leveling");
    const way = { x: state.player.x - boss.x, y: state.player.y - boss.y };
    boss.cracks = [{ x: boss.x + way.x * 0.5, y: boss.y + way.y * 0.5, ticks: 2000 }];
    const events = until(fight, "fallen");
    expect(events).toContain("greenknight-trip");
    expect(events).toContain("greenknight-fall");
    expect(boss.cracks).toHaveLength(0);
    hitKnight(boss, boss, 100);
    expect(greenKnightDamage(boss, 100)).toBeCloseTo(100 * BOSS.damage.weak);
    // The rest of his joust does not come.
    until(fight, "hopping");
    until(fight, "guarding");
  });

  it("from phase 2 on he rides two times, the second one from the edge, and his feet throw up seeds", () => {
    const fight = greenKnightAttack(2, "joust");
    const { state, boss } = fight;
    until(fight, "riding");
    until(fight, "wheeling");
    expect(state.drops.some(({ look }) => look === "knightseed")).toBe(true);
    until(fight, "leveling");
    expect(isInField(boss)).toBe(false);
    until(fight, "returning");
  });

  it("his body does not jump round when he turns to Seven in the field", () => {
    const fight = greenKnightAttack(1, "joust");
    const { state, boss } = fight;
    until(fight, "leveling");
    putSeven(fight, boss.x, 420);
    const before = boss.aimY;
    runFor(state, 0.02);
    expect(Math.abs(boss.aimY - before)).toBeLessThan(0.3);
  });

  it.each([
    [1400, 0, "right"],
    [-1400, 0, "left"],
    [0, 900, "top"],
    [0, -900, "bottom"],
  ])("he comes back from the edge where he left (%i, %i: %s)", (x, y, edge) => {
    const fight = greenKnightAttack(2, "joust");
    const { state, boss } = fight;
    until(fight, "riding");
    boss.x = x;
    boss.y = y;
    boss.cracks = [];
    until(fight, "wheeling");
    expect(boss.edge).toBe(edge);
    until(fight, "leveling");
    expect(Math.sign(Math.round(boss.x) * Math.sign(x)) >= 0).toBe(true);
    expect(isInField(boss)).toBe(false);
    expect(isInField(boss, -BOSS.ride.beyond)).toBe(true);
    expect(state.over).toBeNull();
  });
});

describe("his leap", () => {
  it("his shadow hunts Seven, stops, and he lands in a ring of seeds: the disc stays cracked", () => {
    const fight = greenKnightAttack(1, "leap");
    const { state, boss } = fight;
    putSeven(fight, 300, -200);
    until(fight, "crouching");
    until(fight, "soaring");
    expect(isKnightHarmless(boss)).toBe(true);
    expect(landsIn(boss)).toBeGreaterThan(2);
    runUntil(state, () => boss.air === 1);
    expect(isKnightUntouchable(boss)).toBe(true);
    const hunt = typesOf(runUntil(state, () => hasShadowStopped(boss)));
    expect(hunt).toContain("greenknight-stop");
    expect(boss.x).toBeCloseTo(300, 0);
    // The shadow stands still now: Seven can leave.
    putSeven(fight, -400, -300);
    expect(until(fight, "landed")).toContain("greenknight-land");
    expect(boss.x).toBeCloseTo(300, 0);
    expect(landsIn(boss)).toBeNull();
    expect(boss.cracks).toHaveLength(1);
    expect(greenKnightBodies(boss).at(-1)?.radius).toBe(BOSS.leap.radius);
    runFor(state, 0.1);
    const seeds = state.drops.length;
    expect(seeds).toBeGreaterThan(10);
    expect(greenKnightBodies(boss)).toHaveLength(BOSS.body.length);
    until(fight, "hopping");
    until(fight, "guarding");
  });

  it("in phase 3 he leaps two times, and each landing throws two rings", () => {
    const fight = greenKnightAttack(3, "leap");
    const { boss } = fight;
    until(fight, "landed");
    expect(boss.ringsLeft).toBe(2);
    until(fight, "crouching");
    expect(boss.ringsLeft).toBe(0);
    until(fight, "landed");
    expect(boss.cracks).toHaveLength(2);
    until(fight, "guarding");
  });
});

describe("his sword", () => {
  it("leaps over Seven with his tail to him, shows the arc, swings, and the blade sticks in the disc", () => {
    const fight = greenKnightAttack(1, "sword");
    const { boss } = fight;
    putSeven(fight, 200, -250);
    until(fight, "winding");
    expect(boss.x).toBeCloseTo(200, -1);
    // The tip of his blade is under him: his tail points to Seven.
    expect(swordCircles(boss).at(-1)?.y).toBeLessThan(boss.y);
    expect(greenKnightTargets(boss).length).toBeGreaterThan(BOSS.body.length);
    expect(until(fight, "swinging")).toContain("greenknight-swing");
    expect(greenKnightBodies(boss).length).toBeGreaterThan(BOSS.body.length);
    until(fight, "stuck");
    until(fight, "guarding");
  });

  it("enough stones on the blade parry the swing: he staggers and is open", () => {
    const fight = greenKnightAttack(1, "sword");
    const { boss } = fight;
    until(fight, "winding");
    parry(fight);
    expect(until(fight, "reeling")).toContain("greenknight-parry");
    hitKnight(boss, boss, 100);
    expect(greenKnightDamage(boss, 100)).toBeCloseTo(100 * BOSS.damage.weak);
    until(fight, "guarding");
  });

  it("a parry works in the swing too", () => {
    const fight = greenKnightAttack(1, "sword");
    until(fight, "swinging");
    parry(fight);
    expect(until(fight, "reeling", 1)).toContain("greenknight-parry");
  });

  it("in phase 3 he swings two times: the second swing comes back from the other side", () => {
    const fight = greenKnightAttack(3, "sword");
    const { state, boss } = fight;
    until(fight, "swinging");
    const { side } = boss;
    until(fight, "winding");
    expect(boss.side).toBe(-side);
    const events = typesOf(runUntil(state, () => boss.state === "stuck"));
    expect(events).toContain("greenknight-swing");
  });
});

describe("his song and his squires", () => {
  it("sings his fences at the middle of the top", () => {
    const fight = greenKnightAttack(2, "song");
    const { boss } = fight;
    expect(boss.state).toBe("hopping");
    until(fight, "singing");
    expect(boss.x).toBeCloseTo(0);
    const events = until(fight, "guarding");
    const songs = events.filter((type) => type === "greenknight-chirp");
    expect(songs).toHaveLength(BOSS.phases[2].fences);
  });

  it("calls his squires, and not again while they are there", () => {
    const fight = greenKnightAttack(3, "squires");
    const { state, boss } = fight;
    expect(boss.state).toBe("calling");
    until(fight, "guarding");
    const squires = () => state.enemies.filter(({ kind }) => kind === "knightsquire");
    expect(squires()).toHaveLength(BOSS.squires.count);
    boss.attacks = 0;
    boss.stateTicks = 100_000;
    runUntil(state, () => boss.state !== "guarding");
    // The next attack of his order.
    expect(boss.next).toBe("joust");
  });
});

describe("his phases", () => {
  it("a new phase starts with a cry of rage: his attack stops, and nothing hurts him", () => {
    const fight = greenKnightAttack(1, "joust");
    const { boss } = fight;
    until(fight, "leveling");
    hurtKnightTo(fight, 0.79);
    expect(boss.phase).toBe(2);
    expect(boss.state).toBe("raging");
    expect(boss.lane).toBeNull();
    expect(greenKnightCry(boss)).toBe(BOSS.rageSeconds);
    hitKnight(boss, boss, 100);
    expect(greenKnightDamage(boss, 100)).toBe(0);
    until(fight, "guarding");
  });

  it("in phase 4 his breastplate becomes his shield, and he throws it", () => {
    const fight = greenKnightAttack(4, "shield");
    const { state, boss } = fight;
    expect(boss.plates.collar.broken).toBe(true);
    expect(shieldOf(state)).toBeDefined();
    until(fight, "aiming");
    expect(until(fight, "guarding")).toContain("greenknight-throw");
    expect(shieldOf(state)?.state).toBe("flying");
    // While it flies, he does something else.
    boss.attacks = 0;
    boss.stateTicks = 100_000;
    runUntil(state, () => boss.state !== "guarding");
    expect(boss.next).toBe("joust");
  });

  it("without his shield, he never aims it", () => {
    const { state, boss } = greenKnightPhase(4);
    state.enemies = [boss];
    boss.attacks = 0;
    boss.stateTicks = 100_000;
    runUntil(state, () => boss.state !== "guarding");
    expect(boss.next).toBe("joust");
  });

  it("in phase 5 the rest of his armor and his shield are gone", () => {
    const { state, boss } = greenKnightPhase(5);
    expect(KNIGHT_PLATES.every((name) => boss.plates[name].broken)).toBe(true);
    expect(shieldOf(state)).toBeUndefined();
  });

  it("his last tourney: five rides from all sides with two leaps, and then he kneels, open", () => {
    const fight = greenKnightAttack(5, "tourney");
    const { state, boss } = fight;
    const edges = new Set<string>();
    const events = typesOf(
      runUntil(state, () => {
        if (boss.state === "leveling") edges.add(boss.edge);
        // Without the cracks he does not fall.
        boss.cracks = [];
        return boss.state === "kneeling";
      }),
    );
    expect(events.filter((type) => type === "greenknight-ride")).toHaveLength(5);
    expect(events.filter((type) => type === "greenknight-land")).toHaveLength(2);
    expect(edges.size).toBeGreaterThan(1);
    hitKnight(boss, boss, 100);
    expect(greenKnightDamage(boss, 100)).toBeCloseTo(100 * BOSS.damage.weak);
    until(fight, "guarding");
  });

  it("leaps back into the field when it is time for a leap out of the field", () => {
    const fight = greenKnightAttack(5, "tourney");
    const { state, boss } = fight;
    runUntil(state, () => {
      boss.cracks = [];
      return boss.state === "soaring";
    });
    expect(boss.air).toBe(1);
    until(fight, "landed");
    expect(isInField(boss)).toBe(true);
  });
});

test("he dies in a shower of pollen", () => {
  const fight = greenKnightPhase(5);
  expect(typesOf(hurtKnightTo(fight, 0))).toContain("enemy-died");
  // The pollen falls when he bursts.
  fight.state.enemies = [];
  runFor(fight.state, 3);
  expect(fight.state.dropped).toBeGreaterThan(5);
});

test("his plates break off one time each", () => {
  const { boss } = greenKnightFight();
  const events: SimEvent[] = [];
  breakKnightPlate(boss, "helm", events);
  breakKnightPlate(boss, "helm", events);
  expect(typesOf(events)).toEqual(["greenknight-plate"]);
});

test("his wave has no squires and no shield at the start", () => {
  const { enemies } = createState(1, BOSS_WAVES.greenknight);
  expect(enemies.map(({ kind }) => kind)).toEqual(["greenknight"]);
});
