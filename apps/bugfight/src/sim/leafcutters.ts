import { ANT, LEAF, LEAFCUTTER, type AntGroup } from "../content/enemies.ts";
import { moveInBlock } from "./ants.ts";
import { blockStarts } from "./formations.ts";
import { inView } from "./motions.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, FallingLeaf, GameState, Leafcutter, Seed } from "./state.ts";

// The leafcutter ant ("Blattschneiderameise"), a variant of the flying ant. It flies in a block and spits as the flying
// ants do: the block, the way in from the corners, the sway and the spit are the ones of `ants.ts`. Its own part is the
// leaves: from time to time, it cuts a piece of a leaf and lets it fall. The leaves sail down in a zigzag and catch the
// stones and the beam: a moving curtain between Seven and the block. The gas and the seeds of the dandelion go through
// it, and a chestnut rocket tears all leaves in its circle.

/** Adds the block of leafcutter ants of a wave to the list. All wait out of the field. */
export function addLeafcutters(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "leafcutter")) {
    enemies.push({
      kind: "leafcutter",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: LEAFCUTTER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
    });
  }
}

/** Moves one leafcutter ant for one tick: as a flying ant. At its place in the block, it can cut a leaf. */
export function moveLeafcutter(
  state: GameState,
  ant: Leafcutter,
  block: AntGroup,
  events: SimEvent[],
): void {
  moveInBlock(state, ant, block, ANT.spit.everySeconds, events);
  if (ant.state !== "formation" || state.over !== null || !inView(ant)) return;
  if (random(state) < TICK_SECONDS / LEAFCUTTER.cutEverySeconds) cutLeaf(state, ant, events);
}

/** The ant cuts a piece of a leaf: it falls from under its jaws. */
function cutLeaf(state: GameState, ant: Leafcutter, events: SimEvent[]): void {
  const y = ant.y - LEAFCUTTER.radius * 0.6;
  events.push({ type: "leaf-cut", x: ant.x, y });
  state.leaves.push({
    x: ant.x,
    y,
    prevX: ant.x,
    prevY: y,
    startX: ant.x,
    age: 0,
    hitPoints: LEAF.hitPoints,
    look: random(state),
  });
}

/** The leaves fall for one tick, in a zigzag. A leaf under the bottom edge is gone. */
export function moveLeaves(state: GameState): void {
  let kept = 0;
  for (const leaf of state.leaves) {
    leaf.prevX = leaf.x;
    leaf.prevY = leaf.y;
    leaf.age += 1;
    const time = leaf.age * TICK_SECONDS;
    leaf.y -= LEAF.fallSpeed * TICK_SECONDS;
    leaf.x =
      leaf.startX +
      Math.sin((2 * Math.PI * time) / LEAF.swaySeconds + leaf.look * 6.28) * LEAF.swayDistance;
    if (leaf.y < -FIELD.height / 2 - LEAF.radius) continue;
    state.leaves[kept] = leaf;
    kept += 1;
  }
  state.leaves.length = kept;
}

/** A leaf takes damage. When it has none left, it tears and is gone. */
function damageLeaf(state: GameState, leaf: FallingLeaf, damage: number, events: SimEvent[]): void {
  leaf.hitPoints -= damage;
  events.push({ type: "leaf-hit", x: leaf.x, y: leaf.y });
  if (leaf.hitPoints > 0) return;
  events.push({ type: "leaf-torn", x: leaf.x, y: leaf.y });
  state.leaves = state.leaves.filter((one) => one !== leaf);
}

/** A falling leaf catches a stone of Seven: the stone is gone, and the leaf takes its damage. */
export function catchInLeaf(state: GameState, seed: Seed, events: SimEvent[]): boolean {
  const leaf = state.leaves.find(
    (one) => Math.hypot(one.x - seed.x, one.y - seed.y) < LEAF.radius + seed.radius,
  );
  if (leaf === undefined) return false;
  damageLeaf(state, leaf, seed.damage, events);
  return true;
}

/**
 * The falling leaf that the beam meets first on its way up from `fromY` at x, with the half width of the beam, and the
 * place where it meets it. `null` if no leaf is in the beam.
 */
export function leafInBeam(
  state: GameState,
  x: number,
  halfWidth: number,
  fromY: number,
): { leaf: FallingLeaf; y: number } | null {
  let found: { leaf: FallingLeaf; y: number } | null = null;
  for (const leaf of state.leaves) {
    if (Math.abs(leaf.x - x) > LEAF.radius + halfWidth || leaf.y + LEAF.radius < fromY) continue;
    const y = Math.max(leaf.y - LEAF.radius * 0.6, fromY);
    if (found === null || y < found.y) found = { leaf, y };
  }
  return found;
}

/** The beam burns a falling leaf. Leaves burn well. */
export function burnLeaf(
  state: GameState,
  leaf: FallingLeaf,
  burn: number,
  events: SimEvent[],
): void {
  damageLeaf(state, leaf, burn * LEAF.beamBurn, events);
}

/** A burst (a chestnut rocket) tears each falling leaf in its circle. */
export function tearLeaves(state: GameState, at: Point, radius: number, events: SimEvent[]): void {
  for (const leaf of [...state.leaves]) {
    if (Math.hypot(leaf.x - at.x, leaf.y - at.y) < radius + LEAF.radius) {
      damageLeaf(state, leaf, leaf.hitPoints, events);
    }
  }
}
