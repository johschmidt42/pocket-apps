import { describe, expect, test } from "vitest";
import {
  GIANT_MOSQUITO as BOSS,
  WATER_MOON,
  type MosquitoAttack,
} from "../content/giantmosquito.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { wrap } from "./cocoons.ts";
import { finaleBlast } from "./core-effects.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { countOf, inPhase, mosquitoFight, startAttack } from "./giantmosquito-testing.ts";
import {
  giantMosquitoDamage,
  giantMosquitoKeep,
  giantMosquitoParts,
  giantMosquitoTarget,
  isMosquitoHarmless,
  isMosquitoOpen,
  isMosquitoUntouchable,
  isOnlyImage,
  isSlapping,
  legLanes,
  mirrorOf,
  mosquitoStrikes,
  needleStole,
  openNeedles,
  pondGloom,
} from "./giantmosquito.ts";
import { hurt } from "./hits.ts";
import { livingDoubles } from "./mosquito-brood.ts";
import { ticksLeft } from "./mosquito-stabs.ts";
import { createState, type LilyPad, type Seed } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3, 4, 5] as const;

const pad = (x: number, y: number): LilyPad => ({
  ...{ id: 1, x, y, speedX: 0, ticks: 1000, sinkTicks: 0, hole: null },
});

describe("the numbers of the giant mosquito", () => {
  test("no attack comes two times in a row, also when she leaves one out", () => {
    for (const phase of PHASE_NUMBERS) {
      const all: readonly MosquitoAttack[] = BOSS.phases[phase].attacks;
      for (const without of [null, "rafts", "drink"]) {
        const attacks = all.filter((attack) => attack !== without);
        attacks.forEach((attack, index) => {
          expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
        });
      }
    }
  });

  test("each phase starts with its own idea", () => {
    expect(PHASE_NUMBERS.map((phase) => BOSS.phases[phase].attacks[0])).toEqual([
      "sting",
      "rafts",
      "whine",
      "mirror",
      "drink",
    ]);
  });
});

describe("the entrance of the giant mosquito", () => {
  test("first nobody, then her mirror image in the moon, then she comes down and cries", () => {
    const { state, boss } = mosquitoFight();
    expect(mirrorOf(state, boss)).toBeNull();
    runUntil(state, () => boss.state === "entering");
    expect(mirrorOf(state, boss)).toBeNull();
    expect(isOnlyImage(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "descending");
    expect(countOf(events, "giant-mosquito-image")).toBe(1);
    expect(mirrorOf(state, boss)).not.toBeNull();
    events.push(...runUntil(state, () => boss.state === "roaring"));
    expect(countOf(events, "giant-mosquito-descend")).toBe(1);
    expect(boss.y).toBeCloseTo(boss.homeY);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(giantMosquitoDamage(boss, 10)).toBe(0);
    runUntil(state, () => boss.state === "hovering");
    expect(cryLengthOf(boss)).toBeNull();
    expect(giantMosquitoDamage(boss, 10)).toBeCloseTo(10 * BOSS.closedDamage);
  });

  test("her mirror image glides through the moon and rests in it", () => {
    const { state, boss } = mosquitoFight();
    boss.state = "entering";
    const { stillSeconds, glideSeconds } = BOSS.entrance;
    const distances = [0.1, 0.25, 0.3, 0.35, 0.6, 1].map((part) => {
      boss.stateTicks = ticksOf(stillSeconds + glideSeconds * part);
      const { x, y } = mirrorOf(state, boss)!;
      return Math.hypot(x - WATER_MOON.x, y - WATER_MOON.y);
    });
    expect(distances[0]).toBeGreaterThan(WATER_MOON.radius);
    expect(Math.min(...distances.slice(1, 5))).toBeLessThan(WATER_MOON.radius);
    expect(distances[5]).toBeLessThan(5);
  });

  test("in a new try, she comes fast", () => {
    const { state, boss } = mosquitoFight();
    state.round.again = true;
    runUntil(state, () => boss.state === "roaring");
    expect(state.tick).toBeLessThan(2 * TICKS_PER_SECOND);
  });
});

describe("the stings", () => {
  test("a mark follows Seven and stands still, then she strikes there in her rhythm", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "sting");
    expect(boss.state).toBe("aiming");
    state.player.x = 200;
    runUntil(state, () => ticksLeft(boss.marks[0]!) < ticksOf(BOSS.stab.lockSeconds));
    const { x } = boss.marks[0]!;
    expect(x).toBeCloseTo(200, 0);
    state.player.x = -100;
    const events = runUntil(state, () => boss.state === "striking");
    expect(boss.markX).toBe(x);
    expect(mosquitoStrikes(state)).toBe(false);
    state.player.x = x;
    expect(mosquitoStrikes(state)).toBe(true);
    events.push(...runUntil(state, () => boss.state === "returning"));
    expect(countOf(events, "giant-mosquito-stab")).toBe(BOSS.phases[1].rhythm.length);
    expect(isMosquitoHarmless(boss)).toBe(true);
    runUntil(state, () => boss.state === "hovering");
    expect(boss.y).toBeCloseTo(boss.homeY);
  });

  test("a sting into a leaf sticks: her weak moment, and it ends the rhythm", () => {
    const { state, boss } = inPhase(2);
    boss.pads = [pad(state.player.x, state.player.y)];
    startAttack(state, boss, "sting");
    const events = runUntil(state, () => boss.state === "stuck");
    expect(countOf(events, "giant-mosquito-stuck")).toBe(1);
    expect(isMosquitoOpen(boss)).toBe(true);
    expect(giantMosquitoDamage(boss, 10)).toBeCloseTo(10 * BOSS.openDamage);
    expect(state.drops).toHaveLength(0);
    const free = runUntil(state, () => boss.state === "returning");
    expect(countOf(free, "giant-mosquito-free")).toBe(1);
    expect(boss.pads[0]!.sinkTicks).toBeGreaterThan(0);
  });

  test("high in the field, she strikes from the side: she stays in the field", () => {
    const { state, boss } = inPhase(1);
    state.player.y = 260;
    startAttack(state, boss, "sting");
    runUntil(state, () => boss.state === "striking");
    expect(boss.y).toBeLessThan(FIELD.height / 2 - 60);
    expect(Math.abs(boss.aimX)).toBeGreaterThan(0.6);
  });
});

describe("her other attacks", () => {
  test("her six needles point to the place of Seven and fly there from far apart", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "needles");
    runUntil(state, () => boss.stateTicks > ticksOf(BOSS.needles.openSeconds) - 5);
    const { from, to } = openNeedles(boss);
    expect(from).toHaveLength(6);
    expect(to).toEqual({ x: state.player.x, y: state.player.y });
    const events = runUntil(state, () => boss.state === "shooting");
    expect(state.drops.map(({ look }) => look)).toEqual(Array(6).fill("needle"));
    const apart = Math.hypot(from[0]!.x - from[5]!.x, from[0]!.y - from[5]!.y);
    expect(apart).toBeGreaterThan(400);
    events.push(...runUntil(state, () => boss.state === "hovering"));
    expect(countOf(events, "giant-mosquito-needles")).toBe(BOSS.phases[1].volleys);
  });

  test("she glides over the water and lays her rafts", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "rafts");
    runUntil(state, () => boss.state === "gliding");
    const { x } = boss;
    const events = runUntil(state, () => boss.state === "hovering");
    expect(Math.sign(boss.x)).toBe(-Math.sign(x));
    expect(countOf(events, "giant-mosquito-raft")).toBe(BOSS.phases[2].rafts);
    expect(state.enemies.filter(({ kind }) => kind === "eggraft")).toHaveLength(3);
    // While the rafts swim, she lays no more.
    boss.attacks = 0;
    boss.attackTicks = 1;
    runUntil(state, () => boss.state !== "hovering", 1);
    expect(boss.state).toBe("raising");
  });

  test("her legs slap one after the other, and each next fan is turned into the gaps", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "legs");
    runUntil(state, () => boss.state === "slapping");
    const lanes = legLanes(boss);
    expect(lanes.map(({ after }) => after)).toEqual(
      [...lanes.map(({ after }) => after)].sort((a, b) => a - b),
    );
    runUntil(state, () => isSlapping(boss, lanes[2]!));
    const { from, to } = lanes[2]!;
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    Object.assign(state.player, middle);
    expect(mosquitoStrikes(state)).toBe(true);
    Object.assign(state.player, { x: middle.x + 90, y: middle.y });
    expect(mosquitoStrikes(state)).toBe(false);
    boss.fired += 1;
    expect(legLanes(boss)[2]!.to.x).not.toBeCloseTo(to.x, 0);
    boss.fired -= 1;
    const events = runUntil(state, () => boss.state === "hovering");
    expect(countOf(events, "giant-mosquito-raise")).toBe(BOSS.phases[2].slaps - 1);
  });

  test("in her duet, her mirror image sings from the other side", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "whine");
    runUntil(state, () => boss.state === "singing");
    expect(mirrorOf(state, boss)!.x).toBe(-boss.x);
    expect(Math.abs(boss.x)).toBe(BOSS.whine.side);
    const events = runUntil(state, () => boss.state === "hovering");
    const tones = events.filter((event) => event.type === "giant-mosquito-tone");
    expect(tones).toHaveLength(BOSS.phases[3].melody.length);
    expect(tones.map(({ echo }) => echo).slice(0, 4)).toEqual([false, true, false, true]);
    expect(mirrorOf(state, boss)!.x).toBe(boss.x);
  });

  test("she sews rows over the whole field and is out of breath after it", () => {
    const { state, boss } = inPhase(5);
    startAttack(state, boss, "seams");
    expect(boss.marks.length).toBeGreaterThan(30);
    const events = runUntil(state, () => boss.state === "panting");
    expect(countOf(events, "giant-mosquito-thread")).toBe(BOSS.seams.patterns - 1);
    expect(countOf(events, "giant-mosquito-tired")).toBe(1);
    expect(isMosquitoOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "hovering");
    expect(boss.y).toBeGreaterThan(100);
  });
});

describe("the mirror", () => {
  /** She and her doubles stand in their row. */
  function inMist() {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "mirror");
    expect(isMosquitoUntouchable(boss)).toBe(true);
    runUntil(state, () => boss.state === "dancing");
    return { state, boss };
  }

  test("there are four of her: they dance, then all stab two times, and the doubles fade", () => {
    const { state, boss } = inMist();
    expect(livingDoubles(state)).toHaveLength(BOSS.mirror.count - 1);
    const events = runUntil(state, () => boss.state === "posing");
    expect(countOf(events, "giant-mosquito-swap")).toBe(BOSS.mirror.swaps);
    expect(boss.marks).toHaveLength(BOSS.mirror.count);
    events.push(...runUntil(state, () => boss.state === "returning"));
    expect(countOf(events, "giant-mosquito-stab")).toBe(BOSS.mirror.count * BOSS.mirror.stabs);
    runUntil(state, () => boss.state === "hovering");
    expect(state.enemies.some(({ kind }) => kind === "mosquitodouble")).toBe(false);
  });

  test("enough hits find her: the doubles are gone, no mark strikes, and she is dizzy", () => {
    const { state, boss } = inMist();
    const events = runUntil(state, () => boss.state === "posing");
    hurt(state, boss, BOSS.hitPoints * BOSS.mirror.find + 1, events);
    expect(boss.state).toBe("dizzy");
    expect(countOf(events, "giant-mosquito-found")).toBe(1);
    expect(livingDoubles(state)).toHaveLength(0);
    expect(boss.marks).toHaveLength(0);
    runUntil(state, () => boss.state === "hovering");
  });
});

describe("the thirst", () => {
  test("she drinks from the moon: it heals her a little, and the moon swings", () => {
    const { state, boss } = inPhase(5);
    const before = boss.hitPoints - BOSS.hitPoints * 0.1;
    boss.hitPoints = before;
    startAttack(state, boss, "drink");
    runUntil(state, () => boss.state === "drinking");
    const events = runUntil(state, () => boss.state === "hovering");
    expect(countOf(events, "giant-mosquito-sip")).toBe(BOSS.drink.sips);
    expect(boss.hitPoints - before).toBeCloseTo(BOSS.hitPoints * BOSS.drink.heal, -1);
    expect(boss.belly).toBeGreaterThan(0.9);
    expect(giantMosquitoTarget(boss)).toBeGreaterThan(BOSS.radius + 20);
    expect(giantMosquitoDamage(boss, 10)).toBeCloseTo(10 * BOSS.fullDamage);
  });

  test("she never gets more than the start of her phase", () => {
    const { state, boss } = inPhase(5);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[5].from - 1;
    startAttack(state, boss, "drink");
    runUntil(state, () => boss.state === "drinking");
    runUntil(state, () => boss.state === "hovering");
    expect(boss.hitPoints).toBeLessThanOrEqual(BOSS.hitPoints * BOSS.phases[5].from);
  });

  test("enough hits on her full belly: she spills all, also a spot that she stole", () => {
    const { state, boss } = inPhase(5);
    Object.assign(boss, { belly: 1, healed: 100, stolen: 2, attackTicks: 10_000 });
    const before = boss.hitPoints;
    const events = runUntil(state, () => true);
    const hit = BOSS.hitPoints * BOSS.drink.spill + 1;
    hurt(state, boss, hit, events);
    expect(boss.state).toBe("spilling");
    expect(countOf(events, "giant-mosquito-spill")).toBe(1);
    expect(boss.hitPoints).toBeCloseTo(before - hit - 100, 0);
    expect(boss).toMatchObject({ belly: 0, stolen: 1 });
    expect(state.loot.some((piece) => piece.kind === "drop" && piece.drop === "spot")).toBe(true);
    runUntil(state, () => boss.state === "hovering");
  });

  test("a spill while her needle sticks in a leaf: the leaf sinks", () => {
    const { state, boss } = inPhase(5);
    Object.assign(boss, { state: "stuck", belly: 1, healed: 100 });
    boss.pads = [{ ...pad(0, 0), hole: { x: 0, y: 0 } }];
    hurt(state, boss, BOSS.hitPoints * BOSS.drink.spill + 1, []);
    expect(boss.state).toBe("spilling");
    expect(boss.pads[0]?.sinkTicks).toBe(1);
  });

  test("the light in her belly runs out", () => {
    const { state, boss } = inPhase(5);
    Object.assign(boss, { belly: 0.2, healed: 50, attackTicks: 10_000 });
    runUntil(state, () => boss.belly === 0);
    runUntil(state, () => boss.healed === 0, 1);
    expect(boss.healed).toBe(0);
  });
});

describe("the fight with the giant mosquito", () => {
  test("in the silk, her needle does not hurt", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "sting");
    runUntil(state, () => mosquitoStrikes(state), 4);
    expect(mosquitoStrikes(state)).toBe(true);
    wrap(state, boss);
    expect(mosquitoStrikes(state)).toBe(false);
  });

  test("the acorn cap takes the needle: she steals no spot", () => {
    const { state, boss } = inPhase(1);
    const { x, y, spots } = Object.assign(state.player, { immortal: false, acorn: true });
    const still = { prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 10 };
    state.drops = [{ ...still, x, y, look: "needle" }];
    const events = runUntil(state, () => !state.player.acorn, 0.1);
    expect(countOf(events, "acorn-broken")).toBe(1);
    expect(state.player.spots).toBe(spots);
    expect(boss.stolen).toBe(0);
  });

  test("the blast stone of the finale drum does nothing to her while she is mist", () => {
    const { state, boss } = inPhase(4);
    const seed = { x: boss.x, y: boss.y, damage: 20 } as Seed;
    const losses = (["misting", "hovering"] as const).map((now) => {
      const before = Object.assign(boss, { state: now }).hitPoints;
      finaleBlast(state, seed, []);
      return before - boss.hitPoints;
    });
    expect(losses[0]).toBe(0);
    expect(losses[1]).toBeGreaterThan(0);
    expect(losses[1]).toBeLessThan(20 * SEED_SHOOTER.drums.finale.damage);
  });

  test("her needle keeps a spot that it took, but not a spit of it", () => {
    const { state, boss } = inPhase(1);
    const drop = { x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: 0, radius: 10 };
    needleStole(state, drop);
    expect(boss.stolen).toBe(0);
    for (let time = 0; time < 5; time++) needleStole(state, { ...drop, look: "needle" });
    expect(boss.stolen).toBe(BOSS.mostStolen);
    const other = createState(1);
    needleStole(other, drop);
    expect(mosquitoStrikes(other)).toBe(false);
  });

  test("a new phase ends her attack with a cry of rage, and the last phase brings a drop", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "mirror");
    runUntil(state, () => boss.state === "dancing");
    state.loot = [];
    const gloom = pondGloom(boss);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[5].from + 1;
    hurt(state, boss, 50, []);
    expect(boss).toMatchObject({ phase: 5, state: "raging", marks: [], rings: [] });
    expect(pondGloom(boss)).toBeCloseTo(gloom);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(state.loot.filter(({ kind }) => kind === "drop")).toHaveLength(1);
    runUntil(state, () => boss.state === "hovering");
    expect(pondGloom(boss)).toBe(BOSS.gloom[5]);
  });

  test("her back part hurts too, and the bot keeps away from her, but not while she flies high", () => {
    const { state, boss } = inPhase(1);
    expect(giantMosquitoParts(boss)[0]!.y).toBeGreaterThan(boss.y);
    expect(giantMosquitoKeep(boss)).toBe(BOSS.hover.keep);
    boss.state = "sewing";
    expect(giantMosquitoKeep(boss)).toBeNull();
    expect(mirrorOf(state, boss)!.y).toBeGreaterThan(boss.y - 60);
  });

  test("she dies with a shower of pollen", () => {
    const { state, boss } = inPhase(5);
    const events = runUntil(state, () => true);
    hurt(state, boss, BOSS.hitPoints * 5, events);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
    expect(state.showers).toContainEqual(expect.objectContaining({ clumps: BOSS.lootClumps }));
  });
});
