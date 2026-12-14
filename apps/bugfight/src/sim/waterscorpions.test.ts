import { describe, expect, test } from "vitest";
import { DRIFT_LEAF, WATER_SCORPION } from "../content/ambush.ts";
import { blastThings } from "./blast-circle.ts";
import { catchInDrift, LEAF_OUTSIDE, moveDriftLeaves } from "./drift-leaves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import { createState, type DriftLeaf, type GameState, type Waterscorpion } from "./state.ts";
import { runUntil } from "./testing.ts";
import { clawsOf, isAsleep, scorpionHit, strikePart, strikeWarning } from "./waterscorpions.ts";

const GROUP = { count: 1, flow: 85, leafEvery: 0.5 };

const scorpionsOf = (state: GameState): Waterscorpion[] =>
  state.enemies.filter((enemy): enemy is Waterscorpion => enemy.kind === "waterscorpion");

/** A game with one sleeping water scorpion far from Seven, and no leaves. */
function one(changes: Partial<Waterscorpion> = {}) {
  const state = createState(1, { waterscorpions: GROUP });
  state.player.immortal = true;
  state.attacks.waterscorpion.leafTicks = Infinity;
  const [scorpion] = scorpionsOf(state);
  Object.assign(scorpion!, { state: "drifting", lane: 0, x: 0, y: 300 }, changes);
  return { state, scorpion: scorpion! };
}

const stoneAt = (x: number, y: number) => ({
  x,
  y,
  prevX: x,
  prevY: y,
  speedX: 0,
  speedY: 1700,
  radius: 7,
  damage: 10,
  kind: "stone" as const,
  pierce: 0,
  hit: [],
  finale: false,
});

/** Puts a leaf on the water. */
function leafAt(state: GameState, changes: Partial<DriftLeaf> = {}): DriftLeaf {
  const leaf: DriftLeaf = {
    id: 1,
    x: 0,
    y: 100,
    prevX: 0,
    prevY: 100,
    look: 0,
    lane: 0,
    phase: 0,
    turn: 0,
    spin: 0.2,
    pace: 1,
    sunkTicks: null,
    loaded: false,
    ...changes,
  };
  state.attacks.waterscorpion.leaves.push(leaf);
  return leaf;
}

describe("the water scorpions", () => {
  test("drift in as leaves, one after the other, each in its own lane", () => {
    const state = createState(1, { waterscorpions: { ...GROUP, count: 8 } });
    state.player.immortal = true;
    const all = scorpionsOf(state);
    expect(new Set(all.map(({ lane }) => Math.round(lane))).size).toBe(8);
    runUntil(state, () => all[1]!.state === "drifting");
    expect(all[0]!.y).toBeLessThan(LEAF_OUTSIDE - 50);
    expect(all[2]!.state).toBe("waiting");
    expect(isAsleep(all[0]!)).toBe(true);
    expect(simOf("waterscorpion").harmless?.(all[0]!)).toBe(true);
  });

  test("a stone that passes near makes a sleeping one twitch", () => {
    const { state, scorpion } = one();
    state.seeds.push(stoneAt(60, 200));
    runUntil(state, () => scorpion.twitchTicks > 0, 0.3);
    expect(scorpion.state).toBe("drifting");
    runUntil(state, () => scorpion.twitchTicks === 0, WATER_SCORPION.twitch.seconds + 0.1);
  });

  test("the first hit on a sleeping one hurts much more, and wakes it up", () => {
    const { state, scorpion } = one();
    state.seeds.push(stoneAt(0, 200));
    const events = runUntil(state, () => scorpion.state === "swimming", 1);
    expect(events.some(({ type }) => type === "scorpion-found")).toBe(true);
    expect(scorpion.hitPoints).toBe(WATER_SCORPION.hitPoints - 10 - WATER_SCORPION.surprise);
    expect(scorpionHit(scorpion, 10)).toBe(10);
  });

  test("when Seven is near, it lifts its legs first, then it strikes along a fixed line and folds its legs", () => {
    const { state, scorpion } = one();
    Object.assign(state.player, { x: 20, y: 150 });
    const raised = runUntil(state, () => scorpion.state === "raising", 1);
    expect(raised.some(({ type }) => type === "scorpion-raise")).toBe(true);
    expect(clawsOf(scorpion)).toEqual([]);
    const lock = ticksOf(WATER_SCORPION.raiseSeconds - WATER_SCORPION.lockSeconds);
    runUntil(state, () => scorpion.stateTicks > lock);
    expect(strikeWarning(scorpion)).toBeGreaterThan(0.7);
    const aim = [scorpion.aimX, scorpion.aimY];
    state.player.x = 400;
    const struck = runUntil(state, () => strikePart(scorpion) === 1);
    expect(struck.some(({ type }) => type === "scorpion-strike")).toBe(true);
    expect([scorpion.aimX, scorpion.aimY]).toEqual(aim);
    const far = clawsOf(scorpion).at(-1)!;
    const reach = Math.hypot(far.x - scorpion.x, far.y - scorpion.y) + far.radius;
    expect(reach).toBeGreaterThan(WATER_SCORPION.reach);
    expect(reach).toBeLessThan(WATER_SCORPION.reach * 1.3);
    runUntil(state, () => scorpion.state === "folding");
    expect(clawsOf(scorpion)).toEqual([]);
    runUntil(state, () => scorpion.state === "swimming");
    expect(scorpion.restTicks).toBeGreaterThan(0);
  });

  test("the strike hits Seven once", () => {
    const { state, scorpion } = one();
    state.player.immortal = false;
    Object.assign(state.player, { x: 0, y: 170 });
    const events = runUntil(state, () => scorpion.state === "folding", 3);
    expect(events.filter(({ type }) => type === "player-hit")).toHaveLength(1);
  });

  test("awake, it swims to Seven in jerks and strikes again and again", () => {
    const { state, scorpion } = one({ state: "swimming" });
    const events = runUntil(state, () => scorpion.state === "raising", 5);
    expect(events.filter(({ type }) => type === "water-ring").length).toBeGreaterThan(0);
    runUntil(state, () => scorpion.state === "swimming", 3);
    runUntil(state, () => scorpion.state === "raising", 4);
  });

  test("two of them never lift their legs at the same time", () => {
    const state = createState(1, { waterscorpions: { ...GROUP, count: 2 } });
    state.player.immortal = true;
    const [first, second] = scorpionsOf(state);
    const { x, y } = state.player;
    Object.assign(first!, { state: "swimming", x: x - 80, y: y + 60 });
    Object.assign(second!, { state: "swimming", x: x + 80, y: y + 60 });
    runUntil(state, () => first!.state === "raising" || second!.state === "raising");
    const states = [first!.state, second!.state].toSorted();
    expect(states).toEqual(["raising", "swimming"]);
  });

  test("one that drifts out of the field comes back awake from the top", () => {
    const { state, scorpion } = one({ lane: 600, x: 600, y: -LEAF_OUTSIDE + 5 });
    runUntil(state, () => scorpion.state === "swimming", 2);
    expect(scorpion.y).toBeGreaterThan(LEAF_OUTSIDE - 20);
  });

  test("the bot keeps out of the reach of raised legs, and leaves the leaves at the edges alone", () => {
    const { botKeep, botIgnores } = simOf("waterscorpion");
    const { scorpion } = one();
    expect(botKeep?.(scorpion)).toBeNull();
    expect(botIgnores?.(scorpion)).toBe(false);
    scorpion.y = -300;
    expect(botIgnores?.(scorpion)).toBe(true);
    Object.assign(scorpion, { state: "raising", stateTicks: 5 });
    expect(botKeep?.(scorpion)).toBeGreaterThan(WATER_SCORPION.reach);
  });
});

describe("the dead leaves on the pond", () => {
  test("drift down between the water scorpions, and leave the field at the bottom", () => {
    const state = createState(1, { waterscorpions: GROUP });
    state.player.immortal = true;
    const { leaves } = state.attacks.waterscorpion;
    runUntil(state, () => leaves.length >= 6, 8);
    const [first] = leaves;
    expect(first!.y).toBeLessThan(leaves.at(-1)!.y);
    first!.y = -LEAF_OUTSIDE;
    runUntil(state, () => !leaves.includes(first!), 1);
  });

  test("a leaf takes one stone and goes down; the next stone flies on", () => {
    const { state } = one({ y: 440 });
    const leaf = leafAt(state);
    const events: Parameters<typeof catchInDrift>[2] = [];
    expect(catchInDrift(state, { x: 200, y: 100, radius: 7 }, events)).toBe(false);
    expect(catchInDrift(state, { x: 10, y: 100, radius: 7 }, events)).toBe(true);
    expect(events).toEqual([{ type: "drift-leaf-torn", x: 0, y: 100 }]);
    expect(catchInDrift(state, { x: 10, y: 100, radius: 7 }, events)).toBe(false);
    runUntil(
      state,
      () => !state.attacks.waterscorpion.leaves.includes(leaf),
      DRIFT_LEAF.sinkSeconds + 0.1,
    );
  });

  test("some leaves hide a grain of pollen", () => {
    const { state } = one({ y: 440 });
    leafAt(state, { loaded: true });
    const before = state.loot.length;
    catchInDrift(state, { x: 0, y: 100, radius: 7 }, []);
    expect(state.loot.length).toBe(before + 1);
  });

  test("a burst and the beam tear all leaves in their way", () => {
    const { state } = one({ y: 440, lane: 600, x: 600 });
    const near = leafAt(state);
    const far = leafAt(state, { id: 2, x: 500, lane: 500 });
    blastThings(state, { x: 30, y: 100, radius: 60 }, []);
    expect(near.sunkTicks).not.toBeNull();
    expect(far.sunkTicks).toBeNull();
    state.beam = { x: 510, halfWidth: 20, fromY: -100, toY: 450 } as GameState["beam"];
    moveDriftLeaves(state, GROUP, true, []);
    expect(far.sunkTicks).not.toBeNull();
  });

  test("when the last water scorpion is dead, the wave ends at once, and the leaves go down", () => {
    const { state, scorpion } = one({ y: 100 });
    leafAt(state, { lane: 400, x: 400, phase: 0.2 });
    scorpion.hitPoints = 1;
    state.seeds.push(stoneAt(0, 40));
    runUntil(state, () => scorpionsOf(state).length === 0, 1);
    runUntil(state, () => state.over !== null, 5);
    expect(state.over).toBe("won");
  });
});
