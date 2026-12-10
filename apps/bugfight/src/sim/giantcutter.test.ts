import { describe, expect, test } from "vitest";
import { GIANT_CUTTER as BOSS } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { entryStart } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { botKeepOf, lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import {
  cutMark,
  cutterDamage,
  cutterParts,
  isCutterUntouchable,
  whirlPieces,
} from "./giantcutter.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type GiantCutter } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.giantcutter.giantCutter!.top;

const bossOf = (state: GameState): GiantCutter =>
  state.enemies.find((enemy): enemy is GiantCutter => enemy.kind === "giantcutter")!;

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
const ATTACK_EVENTS = new Set(["scissor-cut", "leaf-wall", "whirl-spin"]);

describe("the giant leafcutter", () => {
  test("sits on the floor, which comes with the ground; she sees Seven, lifts off, cries out: nothing hurts her before", () => {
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

  test("attacks in the order of her phase: cut, wall, cut, wall", () => {
    const { state } = afterEntrance();
    const seen: string[] = [];
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && seen.length < 4; tick++) {
      for (const event of step(state, NO_INPUT)) {
        if (ATTACK_EVENTS.has(event.type)) seen.push(event.type);
      }
    }
    expect(seen).toEqual(["scissor-cut", "leaf-wall", "scissor-cut", "leaf-wall"]);
  });

  test("her cut: a line from her jaws through Seven shows first, then it hurts along the line; then her jaws stick", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 300;
    state.player.y = -200;
    runUntil(state, () => boss.state === "aiming");
    const mark = cutMark(boss);
    expect(mark).not.toBeNull();
    expect(mark?.cutting).toBe(false);
    // The line goes through the place of Seven.
    const line = lineOf(boss);
    expect(line).not.toBeNull();
    if (line === null) return;
    const across = (300 - line.x) * line.aimY - (-200 - line.y) * line.aimX;
    expect(Math.abs(across)).toBeLessThan(1);
    // Nothing hurts while she aims.
    expect(cutterParts(boss)).toHaveLength(0);
    runUntil(state, () => boss.state === "cutting");
    expect(cutMark(boss)?.cutting).toBe(true);
    const parts = cutterParts(boss);
    expect(parts.some((part) => Math.hypot(part.x - 300, part.y + 200) < part.radius)).toBe(true);
    // The cut reaches out of the field.
    const last = parts.at(-1)!;
    expect(Math.abs(last.x) > FIELD.width / 2 || Math.abs(last.y) > FIELD.height / 2).toBe(true);
    runUntil(state, () => boss.state === "stuck");
    expect(cutMark(boss)).toBeNull();
    // Her stuck jaws: her weak spot.
    expect(cutterDamage(boss, 10)).toBe(10 * BOSS.openDamage);
  });

  test("a cut hurts Seven on its line, and the line shows the bot where to get out", () => {
    const state = createState(1, BOSS_WAVES.giantcutter);
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "gliding");
    state.player.x = 0;
    state.player.y = -150;
    runUntil(state, () => boss.state === "aiming");
    const spots = state.player.spots;
    runUntil(state, () => boss.state === "stuck");
    expect(state.player.spots).toBe(spots - 1);
  });

  test("her wall: leaf pieces fall from the top edge across the field, with one gap near Seven", () => {
    const { state, boss } = afterEntrance();
    state.player.x = -200;
    runUntil(state, () => boss.state === "walling", 30);
    const pieces = state.drops.filter((drop) => drop.look === "leaf");
    expect(pieces.length).toBeGreaterThan(10);
    for (const piece of pieces) {
      expect(piece.y).toBeGreaterThan(FIELD.height / 2);
      expect(piece.speedX).toBe(0);
      expect(piece.speedY).toBe(-BOSS.phases[1].wallSpeed);
    }
    const xs = pieces.map((piece) => piece.x).sort((a, b) => a - b);
    let widest = { from: 0, to: 0 };
    for (let index = 1; index < xs.length; index++) {
      const from = xs[index - 1] ?? 0;
      const to = xs[index] ?? 0;
      if (to - from > widest.to - widest.from) widest = { from, to };
    }
    expect(widest.to - widest.from).toBeGreaterThanOrEqual(BOSS.wall.gap);
    const middle = (widest.from + widest.to) / 2;
    expect(Math.abs(middle + 200)).toBeLessThan(BOSS.wall.gapReach + BOSS.wall.spacing);
  });

  test("at 2/3 of her life she rages; then she whirls: a ring of pieces, down to Seven, they fly off, she is dizzy", () => {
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
    expect(cutterParts(boss)).toHaveLength(BOSS.phases[2].pieces);
    const before = state.drops.length;
    const spin = boss.spin;
    step(state, NO_INPUT);
    // The ring turns.
    expect(boss.spin).toBeGreaterThan(spin);
    runUntil(state, () => boss.state === "dizzy");
    expect(boss.x).toBeCloseTo(250);
    expect(boss.y).toBeCloseTo(-150 + BOSS.whirl.above);
    // The pieces fly off, away from her.
    const flying = state.drops.slice(before).filter((drop) => drop.look === "leaf");
    expect(flying).toHaveLength(BOSS.phases[2].pieces);
    expect(whirlPieces(boss)).toHaveLength(0);
    expect(botKeepOf(boss)).toBeNull();
    // Dizzy: her weak spot.
    expect(cutterDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    runUntil(state, () => boss.state === "returning");
    runUntil(state, () => boss.state === "gliding");
    expect(boss.y).toBeCloseTo(TOP, 0);
  });

  test("never whirls down too low", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    state.player.y = -420;
    runUntil(state, () => boss.state === "dizzy", 30);
    expect(boss.y).toBeCloseTo(BOSS.whirl.lowest);
  });

  test("a cry in her whirl stops the ring", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state === "whirling", 30);
    hurtTo(state, boss, 0.3);
    expect(boss.state).toBe("raging");
    expect(boss.ring).toBe(0);
    expect(cutterParts(boss)).toHaveLength(0);
  });

  test("in phase 3, her cuts come three in a row (the next ones with a shorter warning), and her walls three", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    let cuts = 0;
    let walls = 0;
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && (cuts < 3 || walls < 3); tick++) {
      const before = state.drops.filter((drop) => drop.look === "leaf" && drop.speedX === 0).length;
      const events = step(state, NO_INPUT);
      cuts += events.filter((event) => event.type === "scissor-cut").length;
      const after = state.drops.filter((drop) => drop.look === "leaf" && drop.speedX === 0).length;
      if (after > before + 5) walls += 1;
    }
    expect(cuts).toBeGreaterThanOrEqual(3);
    expect(walls).toBeGreaterThanOrEqual(3);
  });

  test("dies with a shower of pollen", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints, events);
    expect(
      events.some((event) => event.type === "enemy-died" && event.kind === "giantcutter"),
    ).toBe(true);
    expect(state.dropped).toBeGreaterThan(0);
  });
});
