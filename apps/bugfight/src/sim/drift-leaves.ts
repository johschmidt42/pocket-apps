import { DRIFT_LEAF, DRIFT_LEAVES, type WaterscorpionGroup } from "../content/ambush.ts";
import type { Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import type { DriftLeaf, GameState } from "./state.ts";

// The dead leaves that drift down the field with the water scorpions (chapter 4). They are no enemies: they harm nobody and
// hold no wave. A shot leaf takes one stone, turns and goes down. Some hide a grain of pollen. When the last water scorpion
// is dead, the leaves go down too.

/** A leaf comes in this far over the top edge, and goes this far under the bottom edge. */
export const LEAF_OUTSIDE = FIELD.height / 2 + 50;

/** The way of a thing that drifts as a leaf: down with the water, and from side to side around its lane. */
export function drift(
  thing: { x: number; y: number; lane: number; phase: number },
  speed: number,
  tick: number,
): void {
  thing.y -= speed * TICK_SECONDS;
  const turns = tick / ticksOf(DRIFT_LEAF.swaySeconds) + thing.phase;
  thing.x = thing.lane + Math.sin(turns * 2 * Math.PI) * DRIFT_LEAF.sway;
}

/** A new leaf at the height `y`, in a lane that is not the lane of a leaf that is near. */
function addLeaf(state: GameState, y: number): void {
  const pond = state.attacks.waterscorpion;
  let lane = 0;
  for (let tried = 0; tried < 6; tried++) {
    lane = (random(state) - 0.5) * (FIELD.width - 90);
    const free = pond.leaves.every(
      (leaf) => Math.abs(leaf.lane - lane) > 130 || Math.abs(leaf.y - y) > 110,
    );
    if (free) break;
  }
  pond.count += 1;
  const leaf: DriftLeaf = {
    id: pond.count,
    x: lane,
    y,
    prevX: lane,
    prevY: y,
    look: Math.floor(random(state) * DRIFT_LEAVES.length),
    lane,
    phase: random(state),
    turn: random(state) * 2 * Math.PI,
    spin: (random(state) - 0.5) * 0.5,
    pace: 0.85 + random(state) * 0.3,
    sunkTicks: null,
    loaded: pond.count % DRIFT_LEAF.pollenEach === 0,
  };
  drift(leaf, 0, state.tick);
  leaf.prevX = leaf.x;
  pond.leaves.push(leaf);
}

/**
 * Moves the leaves for one tick, and lets new ones come in. `alive`: a water scorpion of the wave still lives; without one,
 * the leaves go down, one after the other.
 */
export function moveDriftLeaves(
  state: GameState,
  group: WaterscorpionGroup,
  alive: boolean,
  events: SimEvent[],
): void {
  const pond = state.attacks.waterscorpion;
  pond.leafTicks -= 1;
  if (alive && pond.leafTicks <= 0 && pond.leaves.length < DRIFT_LEAF.most) {
    addLeaf(state, LEAF_OUTSIDE);
    pond.leafTicks = ticksOf(group.leafEvery);
  }
  const { beam } = state;
  let kept = 0;
  for (const leaf of pond.leaves) {
    leaf.prevX = leaf.x;
    leaf.prevY = leaf.y;
    leaf.turn += leaf.spin * TICK_SECONDS;
    if (leaf.sunkTicks === null) drift(leaf, group.flow * leaf.pace, state.tick);
    else leaf.sunkTicks += 1;
    // Each leaf goes down in its own moment.
    if (!alive && leaf.sunkTicks === null && pond.leafTicks < -leaf.phase * CLEAR_TICKS) {
      leaf.sunkTicks = 0;
      leaf.loaded = false;
    }
    if (
      beam !== null &&
      Math.abs(leaf.x - beam.x) < DRIFT_LEAF.radius + beam.halfWidth &&
      leaf.y > beam.fromY &&
      leaf.y < beam.toY
    )
      sinkLeaf(state, leaf, events);
    const gone = leaf.sunkTicks !== null && leaf.sunkTicks >= ticksOf(DRIFT_LEAF.sinkSeconds);
    if (gone || leaf.y < -LEAF_OUTSIDE) continue;
    pond.leaves[kept] = leaf;
    kept += 1;
  }
  pond.leaves.length = kept;
}

const CLEAR_TICKS = ticksOf(DRIFT_LEAF.clearSeconds);

/** A shot tears a leaf: it turns and goes down, and some drop their pollen. */
function sinkLeaf(state: GameState, leaf: DriftLeaf, events: SimEvent[]): void {
  if (leaf.sunkTicks !== null) return;
  leaf.sunkTicks = 0;
  events.push({ type: "drift-leaf-torn", x: leaf.x, y: leaf.y });
  if (leaf.loaded) dropPollen(state, leaf.x, leaf.y, 1);
}

/** A leaf on the water takes a stone or a seed of Seven. A leaf that goes down takes none. Returns true if one took it. */
export function catchInDrift(
  state: GameState,
  shot: Point & { radius: number },
  events: SimEvent[],
): boolean {
  const leaf = state.attacks.waterscorpion.leaves.find(
    (one) =>
      one.sunkTicks === null &&
      Math.hypot(one.x - shot.x, one.y - shot.y) < DRIFT_LEAF.radius * 0.85 + shot.radius,
  );
  if (leaf === undefined) return false;
  sinkLeaf(state, leaf, events);
  return true;
}

/** A burst tears each leaf on the water in its circle. */
export function tearDriftLeaves(
  state: GameState,
  at: Point,
  radius: number,
  events: SimEvent[],
): void {
  for (const leaf of state.attacks.waterscorpion.leaves) {
    if (Math.hypot(leaf.x - at.x, leaf.y - at.y) < radius + DRIFT_LEAF.radius)
      sinkLeaf(state, leaf, events);
  }
}
