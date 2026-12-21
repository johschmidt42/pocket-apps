import { describe, expect, test } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { FALLEN_LEAF, LEAF_NYMPH, WALKING_LEAF as BOSS } from "../content/walkingleaf.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import {
  createState,
  type FallenLeaf,
  type GameState,
  type LeafNymph,
  type WalkingLeaf,
} from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  botSkipsLeaf,
  glideMark,
  isHiding,
  walkingLeafDamage,
  walkingLeafOf,
  walkingLeafRadius,
} from "./walkingleaf.ts";
import { eggHeight, eggRipe, leafOpacity, leafRadius } from "./walkingleaf-brood.ts";
import { aimOf, windSway } from "./walkingleaf-hide.ts";

const TOP = BOSS_WAVES.walkingleaf.walkingLeaf!.top;

const bossOf = (state: GameState): WalkingLeaf => walkingLeafOf(state)!;

const leavesOf = (state: GameState): FallenLeaf[] =>
  state.enemies.filter((enemy): enemy is FallenLeaf => enemy.kind === "fallenleaf");

const nymphsOf = (state: GameState): LeafNymph[] =>
  state.enemies.filter((enemy): enemy is LeafNymph => enemy.kind === "leafnymph");

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: WalkingLeaf } {
  const state = createState(1, BOSS_WAVES.walkingleaf);
  state.player.immortal = true;
  return { state, boss: bossOf(state) };
}

/** A boss fight after her entrance: she walks on her line. */
function afterEntrance(): { state: GameState; boss: WalkingLeaf } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "walking");
  return { state, boss };
}

/** A boss fight in her first hide: she lies among the leaves. */
function inHide(): { state: GameState; boss: WalkingLeaf } {
  const { state, boss } = afterEntrance();
  runUntil(state, () => boss.state === "hiding");
  return { state, boss };
}

/** Takes hit points from the boss until her hit points are at this part of the full hit points. */
function hurtTo(state: GameState, boss: WalkingLeaf, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, (boss.hitPoints - BOSS.hitPoints * part) / BOSS.damage.normal, events);
  return events;
}

describe("the Walking Leaf", () => {
  test("lies as a leaf among leaves that come with the ground; she sees Seven, stands up and cries out: nothing hurts her before", () => {
    const { state, boss } = fight();
    expect(leavesOf(state)).toHaveLength(BOSS.entrance.leaves);
    step(state, NO_INPUT);
    expect(boss.state).toBe("entering");
    runFor(state, 1);
    expect(boss.y).toBeGreaterThan(BOSS.entrance.floorY);
    // The leaves of her entrance come with her.
    const leaf = leavesOf(state)[0]!;
    expect(leaf.state).toBe("resting");
    expect(leaf.y - boss.y).toBeCloseTo(leaf.fromY - BOSS.entrance.floorY, 0);
    expect(walkingLeafDamage(boss, 10)).toBe(0);
    expect(simOf("walkingleaf").harmless?.(boss)).toBe(true);
    expect(simOf("fallenleaf").harmless?.(leaf)).toBe(true);
    runUntil(state, () => boss.state === "rising");
    expect(walkingLeafDamage(boss, 10)).toBe(0);
    expect(botSkipsLeaf(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    // Her cry blows the leaves away: they fade and are gone.
    expect(leaf.state).toBe("away");
    runFor(state, BOSS.hide.awaySeconds / 2);
    expect(leafOpacity(leaf)).toBeLessThan(1);
    expect(leafOpacity(leaf)).toBeGreaterThan(0);
    runUntil(state, () => boss.state === "walking");
    expect(leavesOf(state)).toHaveLength(0);
    expect(cryLengthOf(boss)).toBeNull();
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(walkingLeafDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.normal);
  });

  test("in a new try after a death, her entrance is short", () => {
    const state = createState(1, BOSS_WAVES.walkingleaf);
    state.round.again = true;
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "roaring");
    const { again } = BOSS.entrance;
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(
      again.unawareSeconds + again.noticeSeconds + again.riseSeconds + 0.3,
    );
  });

  test("walks on her line after Seven and faces him", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 400;
    step(state, { ...NO_INPUT });
    const from = boss.x;
    runFor(state, 0.3);
    expect(boss.x).toBeGreaterThan(from);
    expect(boss.y).toBe(TOP);
    // Seven is under her: her head points down.
    expect(boss.aimY).toBeLessThan(0);
  });

  test("her gust: two fans of sharp dry leaves at Seven, the second one turned by half a gap", () => {
    const { state, boss } = afterEntrance();
    const events = runUntil(state, () => boss.state === "winding");
    expect(events.some((event) => event.type === "leaf-rustle")).toBe(true);
    const thrown = runUntil(state, () => boss.state === "throwing");
    expect(thrown.some((event) => event.type === "leaf-throw")).toBe(true);
    const { shards, volleys } = BOSS.phases[1];
    expect(state.drops).toHaveLength(shards);
    expect(state.drops.every((drop) => drop.look === "dryleaf")).toBe(true);
    // The middle leaf of the first fan flies straight at Seven.
    const middle = state.drops[(shards - 1) / 2]!;
    const head = { x: middle.x, y: middle.y };
    const toSeven = Math.atan2(state.player.y - head.y, state.player.x - head.x);
    expect(Math.atan2(middle.speedY, middle.speedX)).toBeCloseTo(toSeven, 1);
    expect(Math.hypot(middle.speedX, middle.speedY)).toBeCloseTo(BOSS.gust.speed);
    runUntil(state, () => boss.state === "winding");
    runUntil(state, () => boss.state === "throwing");
    expect(boss.fired).toBe(volleys);
    runUntil(state, () => boss.state === "walking");
  });

  test("her clutch: eggs like seeds fly around Seven, lie there, crack and hatch nymphs that run at him", () => {
    const { state, boss } = afterEntrance();
    runUntil(state, () => boss.state === "curling", 20);
    const events = runUntil(state, () => boss.state === "walking");
    const { eggs } = BOSS.phases[1];
    expect(events.filter((event) => event.type === "leaf-egg")).toHaveLength(eggs);
    // The last egg is still in the air.
    const egg = nymphsOf(state).at(-1)!;
    // In the air, an egg is out of reach.
    expect(egg.state).toBe("flying");
    expect(simOf("leafnymph").hidden?.(egg)).toBe(true);
    expect(eggHeight(egg)).toBeGreaterThan(0);
    const landed = runUntil(state, () => egg.state === "lying");
    expect(landed.some((event) => event.type === "leaf-egg-land")).toBe(true);
    expect(eggHeight(egg)).toBe(0);
    expect(Math.hypot(egg.x - state.player.x, egg.y - state.player.y)).toBeLessThan(
      BOSS.eggs.far + 1,
    );
    expect(simOf("leafnymph").harmless?.(egg)).toBe(true);
    expect(simOf("leafnymph").bodyRadius?.(egg)).toBe(LEAF_NYMPH.eggRadius);
    runFor(state, BOSS.eggs.hatchSeconds / 2);
    expect(eggRipe(egg)).toBeGreaterThan(0.3);
    expect(eggRipe(egg)).toBeLessThan(1);
    const hatched = runUntil(state, () => egg.state === "running");
    expect(hatched.some((event) => event.type === "leaf-hatch")).toBe(true);
    expect(egg.hitPoints).toBe(LEAF_NYMPH.hitPoints);
    expect(eggRipe(egg)).toBe(1);
    expect(simOf("leafnymph").harmless?.(egg)).toBe(false);
    expect(simOf("leafnymph").bodyRadius?.(egg)).toBe(LEAF_NYMPH.radius);
    const far = Math.hypot(egg.x - state.player.x, egg.y - state.player.y);
    runFor(state, 0.3);
    expect(Math.hypot(egg.x - state.player.x, egg.y - state.player.y)).toBeLessThan(far);
    // A nymph that runs out of the field is gone.
    egg.x = FIELD.width;
    egg.aimX = 1;
    egg.aimY = 0;
    step(state, NO_INPUT);
    expect(nymphsOf(state)).not.toContain(egg);
  });

  test("her hide: a gust blows leaves in, she runs among them and lies there as a leaf, a little out of step with the wind", () => {
    const { state, boss } = afterEntrance();
    const events = runUntil(state, () => boss.state === "gathering", 30);
    expect(events.some((event) => event.type === "leaf-gust")).toBe(true);
    expect(isHiding(boss)).toBe(true);
    expect(botSkipsLeaf(boss)).toBe(true);
    // A hit on her way to her place does not find her.
    hurt(state, boss, 10, []);
    expect(boss.state).toBe("gathering");
    runUntil(state, () => boss.state === "hiding");
    const leaves = leavesOf(state);
    expect(leaves).toHaveLength(BOSS.phases[1].leaves);
    expect(leaves.every((leaf) => leaf.state === "lying")).toBe(true);
    expect(simOf("walkingleaf").harmless?.(boss)).toBe(true);
    expect(simOf("fallenleaf").botIgnores?.(leaves[0]!)).toBe(true);
    // Her tell: her sway is later than the sway of the wind.
    expect(windSway(state.tick, BOSS.hide.lag)).not.toBeCloseTo(windSway(state.tick), 1);
    // The bot waits as a player who looks for her.
    expect(botSkipsLeaf(boss)).toBe(true);
    runFor(state, 2.4);
    expect(botSkipsLeaf(boss)).toBe(false);
    // Her head points as her turn.
    expect(aimOf(boss.turn).aimX).toBeCloseTo(boss.aimX);
  });

  test("a hit finds her: she jumps up, the leaves fly away, and she takes more damage for a moment", () => {
    const { state, boss } = inHide();
    const events: SimEvent[] = [];
    hurt(state, boss, 10, events);
    expect(events.some((event) => event.type === "leaf-found")).toBe(true);
    expect(boss.state).toBe("startled");
    expect(leavesOf(state).every((leaf) => leaf.state === "away")).toBe(true);
    expect(walkingLeafDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.startled);
    runUntil(state, () => boss.state === "walking");
  });

  test("a stone only tears a fallen leaf: three of them destroy it", () => {
    const { state } = inHide();
    const leaf = leavesOf(state)[0]!;
    expect(leafRadius(leaf)).toBeCloseTo(FALLEN_LEAF.radius * leaf.size);
    expect(simOf("fallenleaf").targetRadius?.(leaf)).toBeCloseTo(leafRadius(leaf));
    expect(hurt(state, leaf, FALLEN_LEAF.hitPoints / 3, [])).toBe(false);
    expect(hurt(state, leaf, FALLEN_LEAF.hitPoints / 3, [])).toBe(false);
    expect(hurt(state, leaf, FALLEN_LEAF.hitPoints / 3 + 1, [])).toBe(true);
    expect(simOf("fallenleaf").lootless).toBe(true);
  });

  test("not found in time, she glides down at Seven as a falling leaf: the mark follows him, then it is fixed, and her landing hurts", () => {
    const { state, boss } = inHide();
    const lifted = runUntil(state, () => boss.state === "lifting", BOSS.phases[1].hideSeconds + 1);
    expect(lifted.some((event) => event.type === "leaf-lift")).toBe(true);
    expect(leavesOf(state).every((leaf) => leaf.state === "away")).toBe(true);
    expect(glideMark(boss)?.locked).toBe(false);
    runUntil(state, () => boss.state === "gliding");
    expect(simOf("walkingleaf").harmless?.(boss)).toBe(true);
    // The mark follows Seven.
    const mark = glideMark(boss)!;
    state.player.x += 200;
    runFor(state, 0.2);
    expect(glideMark(boss)!.x).toBeGreaterThan(mark.x);
    runUntil(state, () => glideMark(boss)?.locked === true);
    const fixed = glideMark(boss)!;
    state.player.x -= 300;
    const landing = runUntil(state, () => boss.state === "landed");
    expect(landing.some((event) => event.type === "leaf-land")).toBe(true);
    expect(boss.x).toBeCloseTo(fixed.x);
    expect(boss.lift).toBe(0);
    expect(walkingLeafRadius(boss)).toBe(BOSS.glide.reach);
    expect(state.drops.filter((drop) => drop.look === "dryleaf")).toHaveLength(
      BOSS.phases[1].landShards,
    );
    expect(walkingLeafDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.landed);
    runFor(state, BOSS.glide.hitSeconds + 0.05);
    expect(walkingLeafRadius(boss)).toBe(BOSS.radius);
    expect(glideMark(boss)).toBeNull();
    runUntil(state, () => boss.state === "returning");
    runUntil(state, () => boss.state === "walking");
    expect(boss.y).toBeCloseTo(TOP, 0);
  });

  test("at 2/3 of her life she rages, the leaves fly away, and her new phase starts with a hide with a shuffle", () => {
    const { state, boss } = inHide();
    const events = hurtTo(state, boss, 0.6);
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(boss.state).toBe("raging");
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    expect(walkingLeafDamage(boss, 10)).toBe(0);
    expect(leavesOf(state).every((leaf) => leaf.state === "away")).toBe(true);
    runUntil(state, () => boss.state === "gathering");
    runUntil(state, () => boss.state === "hiding");
    expect(leavesOf(state).filter((leaf) => leaf.state === "lying")).toHaveLength(
      BOSS.phases[2].leaves,
    );
    const shuffle = runUntil(state, () => boss.state === "shuffling", BOSS.phases[2].hideSeconds);
    expect(shuffle.some((event) => event.type === "leaf-gust")).toBe(true);
    expect(leavesOf(state).every((leaf) => leaf.state === "shuffling")).toBe(true);
    runUntil(state, () => boss.state === "hiding");
    // In phase 2, a glide comes after her hide.
    runUntil(state, () => boss.state === "lifting", BOSS.phases[2].hideSeconds + 1);
  });

  test("in phase 3, she glides twice in a row", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state !== "raging");
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    runUntil(state, () => boss.state === "lifting", 20);
    runUntil(state, () => boss.state === "landed");
    runUntil(state, () => boss.state !== "landed");
    expect(boss.state).toBe("lifting");
    runUntil(state, () => boss.state === "landed");
    runUntil(state, () => boss.state !== "landed");
    expect(boss.state).toBe("returning");
  });

  test("dies, and its shower of pollen falls only when it bursts", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints * 2, events);
    expect(
      events.some((event) => event.type === "enemy-died" && event.kind === "walkingleaf"),
    ).toBe(true);
    expect(state.dropped).toBe(0);
    state.over = "won";
    runUntil(state, () => state.dropped > 0, BOSS_DEATH.blastSeconds + 0.1);
  });
});
