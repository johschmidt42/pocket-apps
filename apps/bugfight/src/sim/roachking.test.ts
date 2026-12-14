import { describe, expect, test } from "vitest";
import { ROACH_KING as BOSS, ROACH_SERVANT, type RoachKingAttack } from "../content/roachking.ts";
import { burstWithBoss } from "./boss.ts";
import type { SimEvent } from "./events.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { hurt } from "./hits.ts";
import { hasServant } from "./roachking-court.ts";
import { throwBone } from "./roachking-things.ts";
import { chargePath } from "./roachking-ways.ts";
import { atAttack, countOf, roachFight, strutting } from "./roachking-testing.ts";
import {
  botIgnoresRoachKing,
  isLightOn,
  isRoachKingOpen,
  isRoachKingUntouchable,
  roachKingDamage,
  roachKingKeep,
  roachKingParts,
  roachKingStrikes,
} from "./roachking.ts";
import type { GameState, RoachKing } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASES = [1, 2, 3] as const;

/** The light of the hall is on for `seconds`. */
const lightFor = (state: GameState, seconds: number) => {
  state.lamps[0]!.flareTicks = ticksOf(seconds);
};

describe("the numbers of the Cockroach King", () => {
  test("no attack comes two times in a row, also not over the end of its list", () => {
    for (const phase of PHASES) {
      const list: readonly RoachKingAttack[] = BOSS.phases[phase].attacks;
      for (const [index, attack] of list.entries())
        expect(attack).not.toBe(list[(index + 1) % list.length]);
    }
  });
});

describe("the entrance of the Cockroach King", () => {
  test("he sleeps in the light, his servant switches it off, he wakes up and cries out. Nothing hurts him", () => {
    const { state, boss } = roachFight();
    const seen = new Set<string>();
    let servant = false;
    const events = runUntil(state, () => {
      seen.add(boss.state);
      servant ||= hasServant(state);
      expect(isRoachKingUntouchable(boss) || boss.state === "strutting").toBe(true);
      return boss.state === "strutting";
    });
    expect([...seen]).toEqual([
      "waiting",
      "entering",
      "noticing",
      "rising",
      "roaring",
      "strutting",
    ]);
    expect(servant).toBe(true);
    expect(countOf(events, "lamp-switch")).toBe(1);
    expect(countOf(events, "boss-roar")).toBe(1);
    expect(boss.hitPoints).toBe(BOSS.hitPoints);
  });

  test("in a new try, the light is off and he is there soon", () => {
    const { state, boss } = roachFight(true);
    const events = runUntil(state, () => boss.state === "strutting");
    expect(countOf(events, "lamp-switch")).toBe(0);
    expect(state.tick).toBeLessThan(ticksOf(4));
  });
});

describe("what hurts him, and how much", () => {
  test("a weak moment and the light cost him more, his cries nothing", () => {
    const { boss } = strutting(1);
    const at = (state: RoachKing["state"]) => roachKingDamage({ ...boss, state }, 10);
    expect(at("strutting")).toBeCloseTo(10 * BOSS.damage.calm);
    expect(at("cowering")).toBeCloseTo(10 * BOSS.damage.cowering);
    for (const state of ["tangled", "dizzy", "upended"] as const) {
      expect(isRoachKingOpen({ ...boss, state })).toBe(true);
      expect(at(state)).toBeCloseTo(10 * BOSS.damage.open);
    }
    for (const state of ["raging", "roaring", "rising", "entering"] as const)
      expect(at(state)).toBe(0);
  });

  test("his head is a part of him until it is off. The bot does not aim at him while he runs", () => {
    const { boss } = strutting(1);
    expect(roachKingParts(boss)).toHaveLength(2);
    expect(roachKingParts({ ...boss, beheaded: true })).toHaveLength(1);
    expect(roachKingKeep(boss)).toBe(BOSS.strut.keep);
    expect(botIgnoresRoachKing({ ...boss, state: "charging" })).toBe(true);
    expect(roachKingKeep({ ...boss, state: "fluttering" })).toBeNull();
  });
});

describe("his antennas", () => {
  test("he whips the half of the field where Seven is. Then they are in a knot", () => {
    const { state, boss } = strutting(1);
    state.player.x = 300;
    boss.attackTicks = 1;
    let hits = 0;
    const events = runUntil(state, () => {
      if (boss.state === "whipping" && roachKingStrikes(state)) hits += 1;
      return boss.state === "tangled";
    });
    expect(boss.side).toBe(1);
    expect(hits).toBeGreaterThan(0);
    expect(countOf(events, "roachking-lift")).toBe(BOSS.phases[1].sweeps);
    expect(countOf(events, "roachking-whip")).toBe(BOSS.phases[1].sweeps);
    runUntil(state, () => boss.state === "strutting", 3);
  });

  test("the other half of the field is safe", () => {
    const { state, boss } = atAttack(1, "whip");
    boss.side = 1;
    state.player.x = -300;
    runUntil(state, () => {
      expect(roachKingStrikes(state)).toBe(false);
      return boss.state === "whipping" && boss.stateTicks > ticksOf(BOSS.whip.sweepSeconds) - 2;
    });
  });

  test("in the middle of the field, the sides change", () => {
    const { state, boss } = atAttack(1, "whip");
    const first = boss.side;
    runUntil(state, () => boss.fired === 1 && boss.state === "winding", 3);
    expect(boss.side).toBe(-first);
  });
});

describe("his leftovers and his court", () => {
  test.each([
    ["bone", "bones"],
    ["potato", "potatoes"],
  ] as const)("he throws each %s of his phase", (attack, count) => {
    const { state, boss } = atAttack(1, attack);
    expect(boss.state).toBe("rummaging");
    const events = runUntil(state, () => boss.state === "strutting", 6);
    expect(countOf(events, "roachking-throw")).toBe(BOSS.phases[1][count]);
  });

  test("he calls a parade in phase 1 and a stampede in phase 3, one time for each command", () => {
    for (const [phase, attack, files] of [
      [1, "parade", BOSS.phases[1].files],
      [3, "stampede", 4],
    ] as const) {
      const { state, boss } = atAttack(phase, attack);
      const events = runUntil(state, () => boss.state === "strutting", 3);
      expect(countOf(events, "roachking-squad")).toBe(files);
    }
  });

  test("he stamps, and the valves near Seven hiss", () => {
    const { state, boss } = atAttack(1, "steam");
    const events = runUntil(state, () => boss.state === "strutting", 3);
    expect(countOf(events, "roachking-hiss")).toBe(BOSS.phases[1].jets);
  });

  test("a bone that comes back while he covers his eyes hits him", () => {
    const { state, boss } = strutting(1);
    lightFor(state, 5);
    throwBone(boss, boss, state.player, 1);
    const { hitPoints } = boss;
    const events = runUntil(state, () => boss.bones.length === 0, 3);
    expect(countOf(events, "roachking-bonk")).toBe(1);
    expect(boss.hitPoints).toBeLessThan(hitPoints);
  });
});

describe("the big light", () => {
  test("a stone on the ball switches it on: he covers his eyes until a servant switches it off", () => {
    const { state, boss } = strutting(1);
    Object.assign(state.player, { weapon: "seeds", primary: "seeds" });
    expect(isLightOn(state)).toBe(false);
    lightFor(state, 20);
    const events = runUntil(state, () => boss.state === "cowering", 1);
    expect(countOf(events, "roachking-cower")).toBe(1);
    const start = state.tick;
    const later = runUntil(state, () => !isLightOn(state), 8);
    expect(countOf(later, "lamp-switch")).toBe(1);
    expect(state.tick - start).toBeGreaterThan(ticksOf(ROACH_SERVANT.comesSeconds));
    runUntil(state, () => boss.state === "strutting", 1);
  });

  test("who shoots the servant has more light: the next one comes later", () => {
    const { state } = strutting(1);
    lightFor(state, 20);
    const isServant = (enemy: GameState["enemies"][number]) =>
      enemy.kind === "cockroach" && enemy.duty === "servant";
    runUntil(state, () => hasServant(state), 4);
    const { tick } = state;
    runUntil(state, () => state.tick > tick + 2, 1);
    state.enemies = state.enemies.filter((enemy) => !isServant(enemy));
    const start = state.tick;
    runUntil(state, () => hasServant(state), 4);
    expect(state.tick - start).toBeGreaterThan(ticksOf(ROACH_SERVANT.nextSeconds) * 0.9);
  });

  test("his weak moments go on in the light", () => {
    const { state, boss } = strutting(1);
    Object.assign(boss, { state: "tangled", stateTicks: 0 });
    lightFor(state, 5);
    runUntil(state, () => boss.state !== "tangled", 3);
    expect(boss.stateTicks).toBeLessThan(3);
  });

  test("in phase 2 it blinds the head: the body runs against the boiler", () => {
    const { state, boss, head } = strutting(2);
    lightFor(state, 6);
    const events = runUntil(state, () => boss.state === "dizzy", 4);
    expect(head.state).toBe("blinded");
    expect(countOf(events, "roachking-boiler")).toBe(1);
    expect(boss.dents).toBe(1);
    runUntil(state, () => boss.state === "strutting", 4);
  });

  test("in phase 3 he falls out of the air", () => {
    const { state, boss } = atAttack(3, "flutter");
    runUntil(state, () => boss.state === "fluttering" && boss.stateTicks > 30, 3);
    lightFor(state, 5);
    const events = runUntil(state, () => boss.state === "upended", 0.1);
    expect(countOf(events, "roachking-crash")).toBe(1);
  });
});

describe("his body without a head", () => {
  test("it runs where the head points, bounces off the edges, and the head swears", () => {
    const { state, boss, head } = atAttack(2, "charge");
    state.player.x = -200;
    expect(boss.state).toBe("pawing");
    expect(head.state).toBe("pointing");
    const ways = chargePath(boss, state.player, BOSS.charge.ways).length;
    const events = runUntil(state, () => boss.state === "strutting", 10);
    expect(countOf(events, "roachking-charge")).toBe(1);
    expect(countOf(events, "roachking-bounce")).toBe(ways - 1);
    expect(countOf(events, "roachking-curse")).toBeGreaterThan(0);
    expect(countOf(events, "roachking-boiler")).toBe(0);
  });

  test("it scratches itself while the head curses", () => {
    const { state, boss } = atAttack(2, "curse");
    expect(boss.state).toBe("idling");
    const events = runUntil(state, () => boss.state === "strutting", 5);
    expect(countOf(events, "roachking-curse")).toBe(BOSS.curse.volleys);
  });
});

describe("his last phase", () => {
  test("he flies backwards in staggering curves, crashes on his back, and goes back to his line", () => {
    const { state, boss } = atAttack(3, "flutter");
    expect(boss.state).toBe("spreading");
    const events = runUntil(state, () => boss.state === "upended", 8);
    expect(countOf(events, "roachking-crash")).toBe(1);
    runUntil(state, () => boss.state === "strutting", 5);
    expect(boss.aimY).toBeGreaterThan(0.9);
    expect(Math.abs(boss.x)).toBeLessThanOrEqual(BOSS.strut.wide);
  });

  test("the boiler is too hot: valves blow by themselves", () => {
    const { state, boss } = strutting(3);
    boss.hotTicks = 2;
    const events = runUntil(state, () => boss.jets.length > 0, 1);
    expect(countOf(events, "roachking-hiss")).toBe(1);
  });
});

describe("his phases and his death", () => {
  test("at phase 2 his head comes off, at phase 3 it comes back, and a drop falls", () => {
    const { state, boss, head } = strutting(1);
    throwBone(boss, boss, state.player, 1);
    hurt(state, boss, (BOSS.hitPoints * 0.35) / BOSS.damage.calm, []);
    expect(boss.state).toBe("raging");
    expect(boss.bones).toEqual([]);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    const first = runUntil(state, () => boss.state === "strutting", 4);
    expect(countOf(first, "roachking-plop")).toBe(1);
    expect(boss.beheaded).toBe(true);
    expect(["standing", "hopping"]).toContain(head.state);
    const things = state.loot.length;
    hurt(state, boss, (BOSS.hitPoints * 0.35) / BOSS.damage.calm, []);
    expect(state.loot.length).toBeGreaterThan(things);
    const second = runUntil(state, () => boss.state === "strutting", 5);
    expect(countOf(second, "roachking-join")).toBe(1);
    expect(boss.beheaded).toBe(false);
    expect(head.state).toBe("waiting");
  });

  test("when he dies, the light goes on and stays on, and there is much pollen", () => {
    const { state, boss } = strutting(3);
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints * 5, events);
    burstWithBoss(state, events);
    expect(state.enemies).toEqual([]);
    expect(isLightOn(state)).toBe(true);
    expect(state.showers).toEqual([expect.objectContaining({ clumps: BOSS.lootClumps })]);
  });
});
