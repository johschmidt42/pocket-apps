import { describe, expect, test } from "vitest";
import { DIVA as BOSS, DIVA_CHOIR as CHOIR, type DivaAttack } from "../content/diva.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { burstWithBoss } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import {
  blossomAt,
  divaDamage,
  divaHeight,
  divaLook,
  divaMarkHit,
  divaTargets,
  drumCircle,
  drumGlow,
  isDivaOpen,
  isDivaUntouchable,
  isPale,
  toField,
} from "./diva-body.ts";
import { addDivaChoir, choirOf, choirRingPart, divaChoirStrikes } from "./diva-choir.ts";
import {
  breathPart,
  divaRingTouches,
  divaStrikes,
  gapPetals,
  inShadow,
  newRing,
  petalAngle,
  petalsOf,
  petalTo,
  shieldAngle,
  shieldAt,
} from "./diva-song.ts";
import { botIgnoresDiva, divaKeep, divaOpening } from "./diva.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type Diva, type Enemy, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const PHASES = [1, 2, 3] as const;
type Phase = (typeof PHASES)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: Diva } {
  const state = createState(1, BOSS_WAVES.diva, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is Diva => enemy.kind === "diva")!;
  return { state, boss };
}

/** The fight in a phase: she sits on the middle blossom and waits for her next attack. */
function inPhase(phase: Phase): { state: GameState; boss: Diva } {
  const { state, boss } = fight(true);
  const { x, y } = blossomAt(1);
  Object.assign(boss, {
    ...{ state: "resting", stateTicks: 0, x, y, blossom: 1, aimX: 0, aimY: -1 },
    ...{ phase, attackTicks: 1, reflexTicks: 10_000 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  Object.assign(state.player, { x: 0, y: -300 });
  return { state, boss };
}

/** Starts this attack now. Returns the events up to its start. */
function startAttack(state: GameState, boss: Diva, attack: DivaAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly DivaAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "resting", 1);
}

/** A hit on a part of her: `side` 0 is her body. */
function hit(state: GameState, boss: Diva, side: -1 | 0 | 1, damage: number): SimEvent[] {
  const events: SimEvent[] = [];
  divaMarkHit(boss, side === 0 ? boss : drumCircle(boss, side));
  hurt(state, boss, damage, events);
  return events;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the Diva", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASES) {
      const { attacks } = BOSS.phases[phase];
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("the entrance of the Diva", () => {
  test("she sleeps in the bud, blooms, bows and cries: nothing hurts her", () => {
    const { state, boss } = fight();
    expect(divaOpening(state, boss)).toBe(0);
    const bloom = runUntil(state, () => boss.state === "noticing", 12);
    expect(countOf(bloom, "diva-bud")).toBe(1);
    expect(isDivaUntouchable(boss)).toBe(true);
    expect(divaDamage(boss, 10)).toBe(0);
    expect(botIgnoresDiva(boss)).toBe(true);
    expect(divaKeep(boss)).toBeNull();
    runFor(state, BOSS.entrance.openSeconds / 2);
    expect(divaOpening(state, boss)).toBeCloseTo(0.5, 1);
    const cry = runUntil(state, () => boss.state === "roaring", 3);
    expect(countOf(cry, "boss-roar")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "resting", 3);
    expect(divaOpening(state, boss)).toBe(1);
    expect(cryLengthOf(boss)).toBeNull();
    expect(divaKeep(boss)).toBe(BOSS.keep);
  });

  test("a new try has a short entrance", () => {
    const { state, boss } = fight(true);
    runUntil(state, () => boss.state === "resting", 4);
    expect(boss.state).toBe("resting");
  });
});

describe("her aria", () => {
  test("sends one ring at each beat, and the gap goes from petal to petal", () => {
    const { state, boss } = inPhase(1);
    expect(countOf(startAttack(state, boss, "aria"), "diva-tune")).toBe(1);
    expect(boss.petal).toBe(0);
    const petals = [0, 1, 2, 3, 4, 5, 6].map((beat) => gapPetals(boss, beat)[0]);
    expect(petals).toEqual([0, 1, 2, 1, 0, -1, -2]);
    const events = runUntil(state, () => boss.state === "resting", 12);
    expect(countOf(events, "diva-beat")).toBe(BOSS.phases[1].beats);
    runFor(state, 0.1);
    expect(boss.rings.length).toBeGreaterThan(0);
  });

  test("starts at the petal that points to Seven, and goes to the side with more petals", () => {
    const { state, boss } = inPhase(1);
    Object.assign(state.player, { x: 700, y: -100 });
    startAttack(state, boss, "aria");
    expect(boss.petal).toBe(petalsOf(1).last);
    expect(boss.way).toBe(-1);
    expect(petalTo(1, { x: 0, y: -400 })).toBe(0);
  });

  test("has two gaps that cross in phase 2, and two petals forward and one back in phase 3", () => {
    const { boss } = inPhase(2);
    boss.petal = -2;
    expect(gapPetals(boss, 0)).toEqual([-2, 2]);
    expect(gapPetals(boss, 2)).toEqual([0]);
    boss.phase = 3;
    expect([0, 1, 2, 3, 4].map((beat) => gapPetals(boss, beat)[0])).toEqual([-2, 0, -1, 1, 0]);
  });

  test("a ring hurts Seven, but not in its gap", () => {
    const { state, boss } = inPhase(1);
    const ring = newRing(boss, 0);
    ring.radius = 490;
    boss.rings = [ring];
    expect(divaStrikes(state)).toBe(false);
    const angle = petalAngle(3);
    Object.assign(state.player, {
      x: boss.x + Math.cos(angle) * 490,
      y: boss.y + Math.sin(angle) * 490,
    });
    expect(divaStrikes(state)).toBe(true);
    ring.radius = 300;
    expect(divaStrikes(state)).toBe(false);
  });

  test("some rings of phase 2 come back as an echo, with the gaps of a ring that it meets", () => {
    const { state, boss } = inPhase(2);
    boss.attackTicks = 100_000;
    const out = { ...newRing(boss, 2), radius: BOSS.echo.from - 1 };
    const inner = { ...newRing(boss, 3), radius: 200 };
    expect(out.returns).toBe(true);
    boss.rings = [out, inner];
    runFor(state, 0.05);
    expect(out.echo).toBe(true);
    expect(out.gaps.map((gap) => gap.angle)).toEqual(inner.gaps.map((gap) => gap.angle));
    expect(out.gaps[0]!.half).toBeCloseTo(BOSS.echo.gap);
    // Without another ring, the gap is at the first petal.
    const alone = { ...newRing(boss, 5), radius: BOSS.echo.from - 1 };
    boss.rings = [alone];
    runFor(state, 0.05);
    expect(alone.gaps[0]!.angle).toBeCloseTo(petalAngle(boss.petal));
    runUntil(state, () => boss.rings.length === 0, 6);
    expect(boss.rings).toHaveLength(0);
  });

  test("her drums glow on the beat: then a hit counts much more", () => {
    const { state, boss } = inPhase(1);
    expect(drumGlow(boss)).toBe(0);
    startAttack(state, boss, "aria");
    expect(drumGlow(boss)).toBe(0);
    divaMarkHit(boss, drumCircle(boss, 1));
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.drum);
    boss.stateTicks = ticksOf(BOSS.song.leadSeconds - 0.02);
    expect(divaLook(boss).right).toBeGreaterThan(0.9);
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.glow);
    divaMarkHit(boss, { x: boss.x, y: boss.y - 60 });
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.body);
  });

  test("enough hits on the glowing drums make a false note: her rings are gone, and she coughs", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "aria");
    boss.stateTicks = ticksOf(BOSS.song.leadSeconds);
    boss.rings = [newRing(boss, 0)];
    hit(state, boss, 0, 1500);
    expect(boss.state).toBe("singing");
    const half = BOSS.song.poise * 0.6;
    hit(state, boss, -1, half);
    expect(boss.state).toBe("singing");
    expect(countOf(hit(state, boss, -1, half), "diva-false")).toBe(1);
    expect(boss.rings).toHaveLength(0);
    expect(isDivaOpen(boss)).toBe(true);
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.open);
    runUntil(state, () => boss.state === "resting", 3);
    expect(boss.state).toBe("resting");
  });

  test("a broken drum stops the aria, sings no more, and leaves a hole in each ring", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "aria");
    boss.drums.right.hitPoints = 5;
    const events = hit(state, boss, 1, 100);
    expect(countOf(events, "diva-drum")).toBe(1);
    expect(boss.state).toBe("faltering");
    expect(divaLook(boss)).toMatchObject({ rightBroken: true, leftBroken: false, right: 0 });
    const ring = { ...newRing(boss, 2), radius: 400 };
    const at = (side: number) => {
      const angle = -Math.PI / 2 + side * BOSS.song.hole.at;
      return { x: boss.x + Math.cos(angle) * 400, y: boss.y + Math.sin(angle) * 400 };
    };
    expect(ring.gaps).toHaveLength(2);
    expect(divaRingTouches(ring, at(1))).toBe(false);
    expect(divaRingTouches(ring, at(-1))).toBe(true);
    // A hit on the hole of the drum counts as a hit on a drum at rest, and does not spoil the song.
    Object.assign(boss, { state: "singing", stateTicks: ticksOf(BOSS.song.leadSeconds) });
    divaMarkHit(boss, drumCircle(boss, 1));
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.drum);
    hit(state, boss, 1, 3000);
    expect(boss.state).toBe("singing");
  });
});

describe("her high note", () => {
  test("hits the whole field, but not the shadow of the petal in the air", () => {
    const { state, boss } = inPhase(1);
    expect(countOf(startAttack(state, boss, "note"), "diva-breath")).toBe(1);
    expect(boss.shield).not.toBeCloseTo(petalAngle(0));
    runFor(state, BOSS.phases[1].breathSeconds / 2);
    expect(breathPart(boss)).toBeCloseTo(0.5, 1);
    expect(divaLook(boss).swell).toBeGreaterThan(0.3);
    expect(divaStrikes(state)).toBe(false);
    const events = runUntil(state, () => boss.state === "belting", 3);
    expect(countOf(events, "diva-note")).toBe(1);
    runFor(state, 0.3);
    expect(divaStrikes(state)).toBe(true);
    const shelter = shieldAt(boss);
    Object.assign(state.player, {
      x: boss.x + (shelter.x - boss.x) * 1.6,
      y: boss.y + (shelter.y - boss.y) * 1.6,
    });
    expect(divaStrikes(state)).toBe(false);
    // Between her and the petal is no shelter.
    expect(inShadow(boss, { x: (boss.x + shelter.x) / 2, y: (boss.y + shelter.y) / 2 })).toBe(
      false,
    );
    runUntil(state, () => boss.state === "resting", 2);
    expect(breathPart(boss)).toBe(0);
  });

  test("the petal drifts in phase 2, and it comes back in phase 3", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "note");
    const { holdSeconds, drift } = BOSS.phases[2];
    expect(Math.abs(shieldAngle(boss, holdSeconds) - boss.shield)).toBeCloseTo(drift);
    boss.phase = 3;
    const half = BOSS.phases[3].holdSeconds / 2;
    expect(Math.abs(shieldAngle(boss, half) - boss.shield)).toBeCloseTo(drift);
    expect(shieldAngle(boss, half * 2)).toBeCloseTo(boss.shield);
  });

  test("enough hits while she breathes in break the note: she chokes", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "note");
    hit(state, boss, 0, 100);
    expect(boss.state).toBe("breathing");
    const events = hit(state, boss, 0, BOSS.note.breaks);
    expect(countOf(events, "diva-choke")).toBe(1);
    expect(isDivaOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "resting", 3);
    expect(boss.state).toBe("resting");
  });
});

describe("her flight and her dives", () => {
  test("she flies to the blossom on the side of Seven, with drops behind her", () => {
    const { state, boss } = inPhase(1);
    state.player.x = 300;
    expect(countOf(startAttack(state, boss, "fly"), "diva-lift")).toBe(1);
    expect(boss.blossom).toBe(2);
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.flight);
    runFor(state, BOSS.flight.liftSeconds / 2);
    expect(divaHeight(boss)).toBeGreaterThan(1);
    runUntil(state, () => boss.state === "flying", 1);
    runFor(state, 0.5);
    expect(divaHeight(boss)).toBeGreaterThan(1.1);
    expect(state.drops.length).toBeGreaterThan(1);
    const events = runUntil(state, () => boss.state === "landing", 2);
    expect(countOf(events, "diva-land")).toBe(1);
    runUntil(state, () => boss.state === "resting", 1);
    expect(boss).toMatchObject(blossomAt(2));
    expect(divaHeight(boss)).toBe(1);
    // From a side, she goes to the middle or to the other side.
    startAttack(state, boss, "fly");
    expect(boss.blossom).not.toBe(2);
  });

  test("the dew of the blossom splashes when she lands in phase 2", () => {
    const { state, boss } = inPhase(2);
    state.player.x = -300;
    startAttack(state, boss, "fly");
    runUntil(state, () => boss.state === "flying", 1);
    runUntil(state, () => boss.state === "landing", 2);
    expect(state.drops.length).toBeGreaterThanOrEqual(BOSS.phases[2].splash);
    expect(divaHeight(boss)).toBeGreaterThan(1);
  });

  test("three dives go through the place of Seven, then she is dizzy", () => {
    const { state, boss } = inPhase(3);
    expect(countOf(startAttack(state, boss, "tour"), "diva-aim")).toBe(1);
    let nearest = Infinity;
    const events = runUntil(
      state,
      () => {
        nearest = Math.min(nearest, Math.hypot(boss.x, boss.y + 300));
        return boss.state === "dizzy";
      },
      9,
    );
    expect(nearest).toBeLessThan(30);
    expect(countOf(events, "diva-dive")).toBe(BOSS.tour.dives);
    expect(countOf(events, "diva-dizzy")).toBe(1);
    expect(isDivaOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "resting", 3);
    expect(boss.aimY).toBeCloseTo(-1);
  });
});

describe("her chorus", () => {
  test("comes on its stalks, sings each second beat, and hurts Seven only near it", () => {
    const { state, boss } = inPhase(2);
    expect(countOf(startAttack(state, boss, "chorus"), "diva-call")).toBe(1);
    expect(choirOf(state)).toHaveLength(CHOIR.places.length);
    expect(new Set(state.enemies.map((enemy) => enemy.id)).size).toBe(state.enemies.length);
    runUntil(state, () => boss.state === "singing", 4);
    const [shell] = choirOf(state);
    expect(shell).toMatchObject({ ...CHOIR.places[0], state: "sitting", ring: 0 });
    expect(choirRingPart(shell!)).toBe(0);
    const events = runUntil(state, () => shell!.ring > 100, 3);
    expect(countOf(events, "diva-choir")).toBe(CHOIR.places.length);
    expect(choirRingPart(shell!)).toBe(1);
    expect(divaChoirStrikes(state)).toBe(false);
    Object.assign(state.player, { x: shell!.x + shell!.ring, y: shell!.y });
    expect(divaChoirStrikes(state)).toBe(true);
    runUntil(state, () => shell!.ring === 0, 1);
    expect(shell!.ring).toBe(0);
  });

  test("she calls only for the free places, and the shells burst with her", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "chorus");
    runUntil(state, () => boss.state === "resting", 3);
    startAttack(state, boss, "chorus");
    expect(choirOf(state)).toHaveLength(CHOIR.places.length);
    boss.phase = 3;
    boss.hitPoints = 1;
    const events = hit(state, boss, 0, 1000);
    expect(countOf(events, "enemy-died")).toBe(1);
    burstWithBoss(state, events);
    expect(state.enemies).toHaveLength(0);
  });

  test("a group of the free play starts with shells, at most one for each place", () => {
    const enemies: Enemy[] = [];
    addDivaChoir({ count: 9 }, enemies);
    expect(enemies).toHaveLength(CHOIR.places.length);
  });
});

describe("her phases", () => {
  test("a new phase starts with a cry; in the last one she is pale, with new drums", () => {
    const { state, boss } = inPhase(2);
    boss.drums.left.hitPoints = 0;
    boss.rings = [newRing(boss, 0)];
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 1;
    const events = hit(state, boss, 0, 100);
    expect(countOf(events, "boss-rage")).toBe(1);
    expect(boss).toMatchObject({ phase: 3, state: "raging", rings: [] });
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(isPale(boss)).toBe(false);
    const moult = runUntil(state, () => boss.state === "resting", 3);
    expect(countOf(moult, "diva-moult")).toBe(1);
    expect(isPale(boss)).toBe(true);
    expect(boss.drums.left.hitPoints).toBe(BOSS.drum.hitPoints);
    expect(divaDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.body * BOSS.damage.pale);
  });

  test("the cry of phase 2 changes no skin", () => {
    const { state, boss } = inPhase(1);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 1;
    hit(state, boss, 0, 100);
    expect(
      countOf(
        runUntil(state, () => boss.state === "resting", 3),
        "diva-moult",
      ),
    ).toBe(0);
    expect(isPale(boss)).toBe(false);
  });

  test("the circles of her body turn with her", () => {
    const { boss } = inPhase(1);
    expect(divaTargets(boss)).toHaveLength(4);
    expect(blossomAt(9)).toEqual({ x: 0, y: 0 });
    expect(petalsOf(9)).toEqual({ first: 0, last: 0 });
    expect(drumCircle(boss, 1).x).toBeGreaterThan(boss.x);
    Object.assign(boss, { aimX: 1, aimY: 0 });
    expect(toField(boss, 0, BOSS.body.headY).x).toBeGreaterThan(boss.x);
  });
});
