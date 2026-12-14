import { describe, expect, test } from "vitest";
import { CREAM_GLOB, FLYLORD as BOSS, type FlylordAttack } from "../content/flylord.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { burstWithBoss } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import {
  botIgnoresFlylord,
  chokePart,
  flopHeight,
  flopMark,
  flylordDamage,
  flylordKeep,
  flylordLine,
  flylordOf,
  flylordParts,
  flylordRadius,
  flylordStrikes,
  isFat,
  isFlopLocked,
  isFlylordHarmless,
  isFlylordOpen,
  isFlylordUntouchable,
} from "./flylord.ts";
import { hurt } from "./hits.ts";
import { createState, type Flylord, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3] as const;
type Phase = (typeof PHASE_NUMBERS)[number];
type Fight = { state: GameState; boss: Flylord };

/** A boss fight. Nothing can hurt Seven, and he is at his usual place. */
function fight(): Fight {
  const state = createState(1, BOSS_WAVES.flylord);
  state.player.immortal = true;
  state.player.y = -250;
  return { state, boss: flylordOf(state)! };
}

/** The fight in a phase: he flies on his line, fat or thin, and his next attack comes at once. */
function hovering(phase: Phase, fat: number): Fight {
  const now = fight();
  Object.assign(now.boss, { state: "hovering", phase, fat, x: 0, y: 205, attackTicks: 1 });
  now.boss.hitPoints = BOSS.hitPoints * BOSS.phases[phase].from - 1;
  Object.assign(now.boss, { prevX: 0, prevY: 205 });
  return now;
}

const STARTS: Record<FlylordAttack, Flylord["state"]> = {
  flop: "squatting",
  roll: "tucking",
  lob: "gulping",
  dash: "twitching",
  spit: "aiming",
  pupae: "knocking",
};

/** The fight in a phase at the start of this attack. */
function atAttack(phase: Phase, attack: FlylordAttack): Fight {
  const fat = (BOSS.phases[phase].fat as readonly FlylordAttack[]).indexOf(attack);
  const thin = (BOSS.phases[phase].thin as readonly FlylordAttack[]).indexOf(attack);
  const now = hovering(phase, fat >= 0 ? 1 : 0);
  Object.assign(now.boss, { heavy: Math.max(fat, 0), fast: Math.max(thin, 0) });
  runUntil(now.state, () => now.boss.state === STARTS[attack], 1);
  return now;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the Lord of the Flies", () => {
  test("no attack comes two times in a row, and each phase brings more", () => {
    for (const phase of PHASE_NUMBERS) {
      for (const list of [BOSS.phases[phase].fat, BOSS.phases[phase].thin])
        expect(new Set<FlylordAttack>(list).size).toBe(list.length);
    }
    const [first, second, third] = PHASE_NUMBERS.map((phase) => BOSS.phases[phase]);
    expect(second!.globs).toBeGreaterThan(first!.globs);
    expect(third!.globs).toBeGreaterThan(second!.globs);
    expect(third!.hoverSeconds).toBeLessThan(first!.hoverSeconds);
  });
});

describe("the entrance of the Lord of the Flies", () => {
  test("he sits on his cake with his back to Seven, sees him, flies up, cries out, and nothing hurts him", () => {
    const { state, boss } = fight();
    const seen = new Set<string>();
    expect(boss.aimY).toBe(1);
    const events = runUntil(state, () => {
      seen.add(boss.state);
      expect(isFlylordUntouchable(boss) || boss.state === "hovering").toBe(true);
      return boss.state === "hovering";
    });
    expect([...seen]).toEqual(["waiting", "entering", "noticing", "rising", "roaring", "hovering"]);
    expect(countOf(events, "boss-roar")).toBe(1);
    expect(boss.aimY).toBeLessThan(0);
    expect(boss.fat).toBe(1);
  });
});

describe("his fat", () => {
  test("it makes him larger, keeps damage away, and shots take it off him", () => {
    const { state, boss } = hovering(1, 1);
    expect(flylordRadius(boss)).toBe(BOSS.fatRadius);
    expect(flylordDamage(boss, 10)).toBeCloseTo(10 * BOSS.fatDamage);
    hurt(state, boss, BOSS.fat.hitPoints / 2, []);
    expect(boss.fat).toBeCloseTo(0.5);
    expect(isFat(boss)).toBe(true);
    hurt(state, boss, BOSS.fat.hitPoints / 4, []);
    expect(isFat(boss)).toBe(false);
    boss.fat = 0;
    expect(flylordRadius(boss)).toBe(BOSS.radius);
    expect(flylordDamage(boss, 10)).toBeCloseTo(10 * BOSS.thinDamage);
    boss.state = "dizzy";
    expect(isFlylordOpen(boss)).toBe(true);
    expect(flylordDamage(boss, 10)).toBeCloseTo(10 * BOSS.openDamage);
    boss.state = "roaring";
    expect(flylordDamage(boss, 10)).toBe(0);
  });

  test("fat, he flies slowly after Seven; thin, he jerks from place to place", () => {
    const way = (fat: number) => {
      const { state, boss } = hovering(1, fat);
      boss.attackTicks = 1000;
      state.player.x = 400;
      let fastest = 0;
      runUntil(state, () => {
        fastest = Math.max(fastest, Math.abs(boss.x - boss.prevX));
        return boss.stateTicks > 100;
      });
      return fastest;
    };
    expect(way(0)).toBeGreaterThan(way(1) * 3);
  });

  test("his head reaches out of his body, but not while he rolls", () => {
    const { boss } = hovering(1, 1);
    const [head] = flylordParts({ ...boss, aimX: 0, aimY: -1 });
    expect(head!.y).toBeLessThan(boss.y - 60);
    expect(flylordParts({ ...boss, state: "rolling" })).toEqual([]);
  });
});

describe("his meal", () => {
  test("after three attacks he is hungry: he lands on his cake, his court comes, and he gets fat and burps", () => {
    const { state, boss } = hovering(1, 0.2);
    boss.courses = BOSS.phases[1].courses;
    const events = runUntil(state, () => boss.state === "burping");
    expect(countOf(events, "flylord-land")).toBe(1);
    expect(countOf(events, "flylord-slurp")).toBeGreaterThan(3);
    expect(countOf(events, "flylord-burp")).toBe(1);
    expect(boss.fat).toBe(1);
    expect(boss.meals).toBe(1);
    expect(state.enemies.filter(({ kind }) => kind === "courtier").length).toBeGreaterThan(0);
    runUntil(state, () => boss.state === "returning");
    runUntil(state, () => boss.state === "hovering");
    expect(boss.y).toBeCloseTo(205);
  });

  test("while he is still full, he attacks on", () => {
    const { state, boss } = hovering(1, 1);
    boss.courses = BOSS.phases[1].courses;
    runUntil(state, () => boss.state !== "hovering", 1);
    expect(boss.state).toBe("squatting");
  });

  test("fire on his meal makes him choke: he throws up all the cream and is thin and weak", () => {
    const { state, boss } = hovering(1, 0);
    boss.courses = BOSS.phases[1].courses;
    runUntil(state, () => boss.state === "eating");
    expect(chokePart(boss)).toBe(0);
    const events = runUntil(state, () => {
      if (boss.state === "eating") hurt(state, boss, 0.1, []);
      return boss.state !== "eating";
    });
    expect(boss.state).toBe("choking");
    expect(chokePart(boss)).toBe(1);
    expect(isFlylordOpen(boss)).toBe(true);
    expect(countOf(events, "flylord-choke")).toBe(1);
    const spew = runUntil(state, () => boss.state === "returning");
    expect(countOf(spew, "flylord-spew")).toBe(1);
    expect(boss.fat).toBe(0);
    expect(chokePart(boss)).toBe(0);
  });
});

describe("his heavy attacks", () => {
  test("his belly flop: the mark follows Seven, then it is fixed, and cream splashes off his landing", () => {
    const { state, boss } = atAttack(1, "flop");
    state.player.x = 150;
    expect(flopHeight(boss)).toBe(0);
    runUntil(state, () => isFlopLocked(boss));
    expect(flopMark(boss)).toMatchObject({ x: 150, y: -250, locked: true });
    expect(flopHeight(boss)).toBeGreaterThan(0.5);
    expect(isFlylordHarmless(boss)).toBe(true);
    expect(botIgnoresFlylord(boss)).toBe(true);
    expect(flylordKeep(boss)).toBeNull();
    state.player.x = 500;
    const events = runUntil(state, () => boss.state === "flat");
    expect(countOf(events, "flylord-flop")).toBe(1);
    expect(boss).toMatchObject({ x: 150, y: -250 });
    expect(flopMark(boss)).toBeNull();
    expect(state.drops.length).toBeGreaterThanOrEqual(BOSS.flop.splash);
    expect(flylordStrikes(state)).toBe(false);
    state.player.x = 150 + BOSS.flop.reach - 5;
    expect(flylordStrikes(state)).toBe(true);
    runUntil(state, () => boss.stateTicks > ticksOf(BOSS.flop.hitSeconds));
    state.player.x = 500;
    expect(flylordStrikes(state)).toBe(false);
    runUntil(state, () => boss.state === "returning");
  });

  test("in phase 3 he jumps three times, and only then he lies flat for long", () => {
    const { state, boss } = atAttack(3, "flop");
    const events = runUntil(state, () => boss.state === "returning");
    expect(countOf(events, "flylord-flop")).toBe(3);
  });

  test("his roll: the way shows, cream flies off each wall, and at the end he is dizzy", () => {
    const { state, boss } = atAttack(2, "roll");
    expect(boss.path).toHaveLength(BOSS.phases[2].walls + 1);
    runUntil(state, () => boss.state === "rolling");
    expect(flylordKeep(boss)).toBeNull();
    const events = runUntil(state, () => boss.state === "dizzy");
    expect(countOf(events, "flylord-bounce")).toBe(BOSS.phases[2].walls);
    expect(isFlylordOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "hovering");
  });

  test("his blobs of cream: the first one flies to Seven, each one bursts at its mark", () => {
    const { state, boss } = atAttack(1, "lob");
    const marks: number[] = [];
    const events = runUntil(state, () => {
      if (boss.globs.length === 1) marks.push(boss.globs[0]!.toX);
      return boss.state === "hovering" && boss.globs.length === 0;
    });
    expect(marks[0]).toBeCloseTo(state.player.x);
    expect(countOf(events, "flylord-lob")).toBe(BOSS.phases[1].globs);
    expect(countOf(events, "flylord-splat")).toBe(BOSS.phases[1].globs);
  });
});

describe("his fast attacks", () => {
  test("his dash: he darts along the zigzag, and his body turns into each line", () => {
    const { state, boss } = atAttack(3, "dash");
    const corners = boss.path.slice(0, -1);
    expect(flylordLine(boss)).toBeNull();
    const events = runUntil(state, () => boss.state === "dashing");
    expect(flylordLine(boss)).toBe(boss);
    events.push(...runUntil(state, () => boss.state === "hovering"));
    expect(countOf(events, "flylord-dash")).toBe(corners.length + 1);
    expect(boss.y).toBeCloseTo(205, 0);
  });

  test("his spits: one aimed drop each, and two at a time in phase 3", () => {
    const { state, boss } = atAttack(1, "spit");
    const events = runUntil(state, () => boss.state === "spitting");
    expect(countOf(events, "flylord-spit")).toBe(BOSS.phases[1].shots);
    runUntil(state, () => boss.state === "hovering");
    const last = atAttack(3, "spit");
    runUntil(last.state, () => last.boss.fired === 1);
    expect(last.state.drops).toHaveLength(2);
  });

  test("he knocks on the cake, and the pupae roll out of it", () => {
    const { state, boss } = atAttack(2, "pupae");
    runUntil(state, () => boss.state === "hovering");
    expect(state.enemies.filter(({ kind }) => kind === "pupa")).toHaveLength(BOSS.phases[2].pupae);
  });
});

describe("his phases and his end", () => {
  test("he loses his crown, then his collar; in each cry of rage he eats a piece of the cake and is fat again", () => {
    const { state, boss } = hovering(1, 0.1);
    boss.hitPoints = BOSS.hitPoints;
    boss.globs = [{ fromX: 0, fromY: 0, toX: 0, toY: 0, ticks: 3 }];
    const events: SimEvent[] = [];
    hurt(state, boss, BOSS.hitPoints * 0.35, events);
    expect(boss.phase).toBe(2);
    expect(boss.state).toBe("raging");
    expect(boss.globs).toEqual([]);
    expect(countOf(events, "flylord-crown")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => boss.state === "returning");
    expect(boss.fat).toBe(1);
    const loot = state.loot.length;
    hurt(state, boss, BOSS.hitPoints * 0.35, events);
    expect(boss.phase).toBe(3);
    expect(countOf(events, "flylord-collar")).toBe(1);
    expect(state.loot.length).toBeGreaterThan(loot);
  });

  test("at his death, pollen rains, and his court goes with him", () => {
    const { state, boss } = hovering(3, 0);
    boss.courses = BOSS.phases[3].courses;
    runUntil(state, () => boss.state === "eating");
    const events: SimEvent[] = [];
    hurt(state, boss, 5000, events);
    expect(countOf(events, "enemy-died")).toBeGreaterThanOrEqual(1);
    burstWithBoss(state, events);
    expect(state.enemies).toEqual([]);
    expect(state.showers).toEqual([expect.objectContaining({ clumps: BOSS.lootClumps })]);
  });

  test("without him, nothing strikes; a blob that bursts on Seven does", () => {
    expect(flylordStrikes(createState(1, FIRST_WAVE))).toBe(false);
    const { state, boss } = hovering(1, 1);
    const ticks = ticksOf(CREAM_GLOB.flightSeconds);
    const { x, y } = state.player;
    boss.globs = [{ fromX: 0, fromY: 0, toX: x + 30, toY: y, ticks }];
    expect(flylordStrikes(state)).toBe(true);
    boss.globs[0]!.ticks = ticks - 1;
    expect(flylordStrikes(state)).toBe(false);
  });
});
