import { describe, expect, test } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { GIANT_CUTTER as BOSS, LEAF_BLADE } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { entryStart } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { botKeepOf, lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { cutterDamage, isCutterUntouchable, throwMark, whirlPieces } from "./giantcutter.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { bladeBends, moveLeafBlade, newLeafBlade } from "./leafblades.ts";
import { createState, type GameState, type GiantCutter, type LeafBlade } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.giantcutter.giantCutter!.top;

const bossOf = (state: GameState): GiantCutter =>
  state.enemies.find((enemy): enemy is GiantCutter => enemy.kind === "giantcutter")!;

const bladesOf = (state: GameState): LeafBlade[] =>
  state.enemies.filter((enemy): enemy is LeafBlade => enemy.kind === "leafblade");

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: GiantCutter } {
  const state = createState(1, BOSS_WAVES.giantcutter);
  state.player.immortal = true;
  return { state, boss: bossOf(state) };
}

/** A boss fight after the entrance and the roar: she glides to her first place. */
function afterEntrance(): { state: GameState; boss: GiantCutter } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "gliding");
  return { state, boss };
}

/** Takes hit points from the boss until her hit points are at this part of the full hit points. */
function hurtTo(state: GameState, boss: GiantCutter, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The events of the attacks of the boss. */
const ATTACK_EVENTS = new Set(["blade-throw", "whirl-spin"]);

describe("the giant leafcutter", () => {
  test("sits on her pile of leaves, which comes with the ground; she sees Seven, lifts off, cries out: nothing hurts her before", () => {
    const { state, boss } = fight();
    expect(boss.y).toBe(entryStart(BOSS));
    step(state, NO_INPUT);
    expect(boss.state).toBe("entering");
    runUntil(state, () => state.tick >= TICKS_PER_SECOND);
    expect(boss.y).toBeGreaterThan(BOSS.entrance.floorY);
    expect(boss.up).toBe(0);
    expect(cutterDamage(boss, 10)).toBe(0);
    expect(simOf("giantcutter").harmless?.(boss)).toBe(true);
    runUntil(state, () => boss.state === "noticing");
    expect(boss.y).toBe(BOSS.entrance.floorY);
    runUntil(state, () => boss.state === "rising");
    expect(isCutterUntouchable(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(boss.up).toBe(1);
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "gliding");
    expect(cryLengthOf(boss)).toBeNull();
    expect(isCutterUntouchable(boss)).toBe(false);
  });

  test("in a new try after a death, her entrance is short", () => {
    const state = createState(1, BOSS_WAVES.giantcutter);
    state.round.again = true;
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "roaring");
    const { again } = BOSS.entrance;
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(
      again.unawareSeconds + again.noticeSeconds + again.riseSeconds + 0.2,
    );
  });

  test("glides to a new place on her line before each attack, at least some way to the side", () => {
    const { state, boss } = afterEntrance();
    const from = boss.x;
    runUntil(state, () => boss.state !== "gliding");
    expect(Math.abs(boss.x - from)).toBeGreaterThanOrEqual(BOSS.glide.least - 1);
    expect(Math.abs(boss.x)).toBeLessThanOrEqual(FIELD.width / 2 - BOSS.edge);
    expect(Math.abs(boss.y - TOP)).toBeLessThanOrEqual(BOSS.glide.bob + 1);
  });

  test("attacks in the order of her phase: two throws of two volleys each", () => {
    const { state } = afterEntrance();
    const seen: string[] = [];
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && seen.length < 4; tick++) {
      for (const event of step(state, NO_INPUT)) {
        if (ATTACK_EVENTS.has(event.type)) seen.push(event.type);
      }
    }
    expect(seen).toEqual(["blade-throw", "blade-throw", "blade-throw", "blade-throw"]);
  });

  test("her throw: a mark at the place of Seven, then a volley of blades in arcs to it; then she whets her jaws", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 300;
    state.player.y = -200;
    runUntil(state, () => boss.state === "winding");
    expect(throwMark(boss)).toMatchObject({ x: 300, y: -200 });
    expect(throwMark(boss)?.part).toBeLessThan(0.1);
    // No line for the bot while she winds up: the blades have their own lines.
    expect(lineOf(boss)).toBeNull();
    runUntil(state, () => boss.state === "throwing");
    expect(throwMark(boss)?.part).toBe(1);
    const blades = bladesOf(state);
    expect(blades).toHaveLength(BOSS.phases[1].blades);
    for (const blade of blades) expect(lineOf(blade)).not.toBeNull();
    // The second volley, then she whets her jaws: her weak spot.
    runUntil(state, () => boss.state === "whetting", 10);
    expect(throwMark(boss)).toBeNull();
    expect(cutterDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    runUntil(state, () => boss.state === "gliding");
    expect(cutterDamage(boss, 10)).toBe(10 * BOSS.closedDamage);
    // The blades of the first volley leave the field.
    const first = new Set(blades.map((blade) => blade.id));
    runUntil(state, () => !bladesOf(state).some((blade) => first.has(blade.id)), 10);
  });

  test("each blade flies in an arc through the mark, and on out of the field", () => {
    const from = { x: 0, y: 200 };
    const mark = { x: 250, y: -250 };
    for (const bend of bladeBends(5, BOSS.throw.bend)) {
      const blade = newLeafBlade(1, from, mark, bend);
      let nearest = Infinity;
      for (let tick = 0; tick < 6 * TICKS_PER_SECOND; tick++) {
        moveLeafBlade(blade);
        nearest = Math.min(nearest, Math.hypot(blade.x - mark.x, blade.y - mark.y));
      }
      expect(nearest).toBeLessThan(LEAF_BLADE.radius);
      expect(blade.turnLeft).toBe(0);
      expect(Math.abs(blade.x) > FIELD.width / 2 || Math.abs(blade.y) > FIELD.height / 2).toBe(
        true,
      );
    }
    expect(bladeBends(1, 1)).toEqual([0]);
    expect(bladeBends(3, 1)).toEqual([-1, 0, 1]);
  });

  test("a blade hurts Seven, and two stones tear it", () => {
    const state = createState(1, BOSS_WAVES.giantcutter);
    const blade = newLeafBlade(500, { x: 0, y: 0 }, { x: 0, y: -100 }, 0);
    state.enemies.push(blade);
    state.player.x = 0;
    state.player.y = 0;
    const spots = state.player.spots;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - 1);
    expect(simOf("leafblade").botIgnores?.(blade)).toBe(true);
    const events: SimEvent[] = [];
    expect(hurt(state, blade, LEAF_BLADE.hitPoints / 2, events)).toBe(false);
    expect(hurt(state, blade, LEAF_BLADE.hitPoints / 2, events)).toBe(true);
    expect(simOf("leafblade").lootless).toBe(true);
  });

  test("at 2/3 of her life she rages; then she whirls: a ring of pieces, a sweep down and across the field, twice as many pieces fly off, she is dizzy", () => {
    const { state, boss } = afterEntrance();
    const events = hurtTo(state, boss, 0.6);
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(boss.state).toBe("raging");
    expect(boss.phase).toBe(2);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    state.player.x = 250;
    state.player.y = -150;
    runUntil(state, () => boss.state === "spinning");
    expect(botKeepOf(boss)).toBeGreaterThan(BOSS.whirl.reach);
    runUntil(state, () => boss.state === "whirling");
    const pieces = whirlPieces(boss);
    expect(pieces).toHaveLength(BOSS.phases[2].pieces);
    for (const piece of pieces) {
      expect(Math.hypot(piece.x - boss.x, piece.y - boss.y)).toBeCloseTo(BOSS.whirl.reach);
    }
    expect(simOf("giantcutter").moreBodies?.(boss)).toHaveLength(BOSS.phases[2].pieces);
    const before = state.drops.length;
    const spin = boss.spin;
    // Her sweep: first down to her side of the field, at the height of Seven, then across the whole field.
    const side = Math.sign(boss.toX);
    expect(Math.abs(boss.toX)).toBe(BOSS.whirl.sweepX);
    expect(boss.toY).toBeCloseTo(-150 + BOSS.whirl.above);
    expect(boss.endX).toBe(-side * BOSS.whirl.sweepX);
    step(state, NO_INPUT);
    // The ring turns.
    expect(boss.spin).toBeGreaterThan(spin);
    runUntil(state, () => boss.leg === 1);
    expect(boss.x).toBeCloseTo(side * BOSS.whirl.sweepX);
    runUntil(state, () => boss.state === "dizzy");
    expect(boss.x).toBeCloseTo(-side * BOSS.whirl.sweepX);
    expect(boss.y).toBeCloseTo(-150 + BOSS.whirl.above);
    // Twice as many pieces as in the ring fly off, away from her.
    const flying = state.drops.slice(before).filter((drop) => drop.look === "leaf");
    expect(flying).toHaveLength(BOSS.phases[2].pieces * 2);
    expect(whirlPieces(boss)).toHaveLength(0);
    expect(botKeepOf(boss)).toBeNull();
    // Dizzy: her weak spot.
    expect(cutterDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    runUntil(state, () => boss.state === "returning");
    runUntil(state, () => boss.state === "gliding");
    expect(boss.y).toBeCloseTo(TOP, 0);
  });

  test("never sweeps too low or too high, and from the middle she goes to the side away from Seven first", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    state.player.y = -420;
    runUntil(state, () => boss.state === "spinning", 30);
    boss.x = 0;
    state.player.x = 200;
    runUntil(state, () => boss.state === "whirling");
    expect(boss.toX).toBe(-BOSS.whirl.sweepX);
    runUntil(state, () => boss.state === "dizzy", 30);
    expect(boss.y).toBeCloseTo(BOSS.whirl.lowest);
    hurtTo(state, boss, 0.3);
    state.player.y = 400;
    runUntil(state, () => boss.state === "whirling", 30);
    expect(boss.toY).toBe(BOSS.whirl.highest);
  });

  test.each(["seeds", "lens", "dandelion"] as const)(
    "her ring catches each shot of the %s in each state of her whirl: her hit points do not change, and she is not hit",
    (weapon) => {
      const { state, boss } = afterEntrance();
      state.player.level = 3;
      state.player.primary = weapon;
      state.player.weapon = weapon;
      hurtTo(state, boss, 0.6);
      runUntil(state, () => boss.state === "spinning", 30);
      const hitPoints = boss.hitPoints;
      const seen = new Set<string>();
      let caught = 0;
      while (boss.state === "spinning" || boss.state === "whirling") {
        seen.add(boss.state);
        // Seven flies under her and fires all the time, also into her ring.
        const dx = boss.x - state.player.x;
        const dy = boss.y - 150 - state.player.y;
        const events = step(state, {
          moveX: Math.max(Math.min(dx, 8), -8),
          moveY: Math.max(Math.min(dy, 8), -8),
          fire: true,
          weapon: null,
          special: false,
        });
        expect(events.some((event) => event.type === "enemy-hit")).toBe(false);
        caught += events.filter((event) => event.type === "ring-catch").length;
        expect(boss.hitPoints).toBe(hitPoints);
      }
      expect([...seen]).toEqual(["spinning", "whirling"]);
      expect(caught).toBeGreaterThan(0);
      // Out of her whirl, the weapons hit her body again.
      const sim = simOf("giantcutter");
      expect(sim.targetRadius?.(boss)).toBe(BOSS.radius);
      expect(sim.shield?.(state, boss)).toBeNull();
    },
  );

  test("her ring catches the gas, the silk and the bursts too, at the edge of the ring", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state === "whirling", 30);
    const sim = simOf("giantcutter");
    expect(sim.targetRadius?.(boss)).toBeCloseTo(BOSS.whirl.reach + BOSS.whirl.pieceRadius);
    expect(sim.damage?.(boss, "blast", 10)).toBe(0);
    expect(sim.gasProof?.(boss)).toBe(true);
    expect(sim.silkProof?.(boss)).toBe(true);
    const events: SimEvent[] = [];
    const hitPoints = boss.hitPoints;
    expect(hurt(state, boss, 50, events)).toBe(false);
    expect(boss.hitPoints).toBe(hitPoints);
    const [catchEvent] = events;
    expect(catchEvent?.type).toBe("ring-catch");
    if (catchEvent?.type !== "ring-catch") return;
    expect(Math.hypot(catchEvent.x - boss.x, catchEvent.y - boss.y)).toBeCloseTo(BOSS.whirl.reach);
  });

  test("no hit in her whirl starts her next phase; a new phase after it starts with no ring", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state === "whirling", 30);
    hurtTo(state, boss, 0.3);
    expect(boss.state).toBe("whirling");
    expect(boss.phase).toBe(2);
    runUntil(state, () => boss.state === "dizzy", 30);
    hurtTo(state, boss, 0.3);
    expect(boss.state).toBe("raging");
    expect(boss.ring).toBe(0);
    expect(whirlPieces(boss)).toHaveLength(0);
  });

  test("in phase 3, her throw has two volleys of more blades", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    runUntil(state, () => boss.state === "winding", 30);
    let volleys = 0;
    while (boss.state !== "whetting") {
      volleys += step(state, NO_INPUT).filter((event) => event.type === "blade-throw").length;
    }
    expect(volleys).toBe(BOSS.phases[3].volleys);
    expect(bladesOf(state).length).toBeGreaterThanOrEqual(BOSS.phases[3].blades);
  });

  test("dies, and its shower of pollen falls only when it bursts", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints, events);
    expect(
      events.some((event) => event.type === "enemy-died" && event.kind === "giantcutter"),
    ).toBe(true);
    expect(state.dropped).toBe(0);
    state.over = "won";
    runUntil(state, () => state.dropped > 0, BOSS_DEATH.blastSeconds + 0.1);
  });
});
