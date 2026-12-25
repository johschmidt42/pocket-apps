import { speedIn } from "./pearl-ring.ts";
import {
  BLOCK_KINDS,
  ENEMY_KINDS,
  type BlockKind,
  type EnemyKindName,
} from "../content/enemies.ts";
import { groupOf, type Wave } from "../content/waves.ts";
import { isWrapped, settleShare } from "./cocoons.ts";
import { reelDrop } from "./admirals.ts";
import { isStiff, movesNow } from "./core-effects.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FRONT_FIELD, isOutside, TICK_SECONDS, type Field } from "./field.ts";
import { inView, ownsEntry, tickMarch } from "./motions.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import { ticksOf } from "./enemy-helpers.ts";
import type { Drop, Enemy, GameState } from "./state.ts";

/**
 * All enemies together. Each kind of enemy has its own file with its start, its moves and its attacks. `enemy-kinds.ts`
 * connects them. This file only calls them.
 */

/**
 * The enemies of a wave at the start: all wait out of the field. The kinds come in the order of `ENEMY_KINDS`. A kind
 * with no group in the wave adds no enemies. The ids start at `firstId`: a later wave of a round gets new ids, so that
 * the picture does not take a new enemy for an old one. The blocks of a mixed wave come one after the other
 * (`queueBlocks()`).
 */
export function createEnemies(wave: Wave, firstId = 1, field: Field = FRONT_FIELD): Enemy[] {
  const enemies: Enemy[] = [];
  for (const kind of ENEMY_KINDS) {
    const group = groupOf(wave, kind);
    if (group !== undefined) simOf(kind).add(group, enemies, field);
  }
  queueBlocks(wave, enemies);
  const shift = firstId - 1;
  for (const enemy of enemies) {
    enemy.id += shift;
    // A wasp knows its nest by its id.
    if (enemy.kind === "wasp") enemy.nestId += shift;
    // An ant of a mealybug knows its bug by its id.
    if (enemy.kind === "herder") enemy.bugId += shift;
  }
  return enemies;
}

/** The next block of a mixed wave starts this long after the last member of the block before it. */
const QUEUE_SECONDS = 0.4;

/** An enemy of a block. */
type BlockMember = Extract<Enemy, { kind: BlockKind }>;

const isBlockMember = (enemy: Enemy): enemy is BlockMember => isOneOf(BLOCK_KINDS, enemy.kind);

/**
 * The blocks of a mixed wave come one after the other, in the order of `BLOCK_KINDS`: the first member of a block
 * starts after the last member of the block before it. On the same way in, the members of two blocks flew on top of
 * each other (the user, 2026-12-10: the ants were sometimes much too close). A block that flies by comes at once: its
 * motion brings it in (`ownsEntry()`).
 */
function queueBlocks(wave: Wave, enemies: Enemy[]): void {
  const members = enemies.filter(isBlockMember);
  let start = 0;
  for (const kind of BLOCK_KINDS) {
    const block = groupOf(wave, kind);
    if (block === undefined || ownsEntry(block.motion)) continue;
    const own = members.filter((member) => member.kind === kind);
    for (const member of own) member.delayTicks += start;
    start = Math.max(start, ...own.map((member) => member.delayTicks)) + ticksOf(QUEUE_SECONDS);
  }
}

/**
 * Moves each enemy for one tick. First each kind can start its next attack, in the order of `ENEMY_KINDS`. Then each
 * enemy moves, in the order of the list. Ants in the formation spit, squads of mosquitoes attack, caterpillars drift
 * down, earwigs sweep across the field, beetles ram, bombardiers shoot, stink bugs lob stink bombs, nests hatch
 * wasps, wasps hunt, and weavers spin, bite and mend.
 */
export function moveEnemies(state: GameState, events: SimEvent[]): void {
  tickMarch(state);
  for (const kind of ENEMY_KINDS) startAttacks(state, kind, events);
  for (const enemy of state.enemies) {
    enemy.prevX = enemy.x;
    enemy.prevY = enemy.y;
    // A wrapped enemy does not move, and its time waits.
    if (isWrapped(state, enemy)) continue;
    // A sticky enemy moves only in some ticks: its way and its times are slower.
    if (!movesNow(state, enemy)) continue;
    enemy.stateTicks += 1;
    // An enemy comes only from a group of the wave: its group is always there.
    const group = groupOf(state.wave, enemy.kind);
    if (group !== undefined) simOf(enemy.kind).move(state, enemy, group, events);
    if (jumped(enemy)) {
      enemy.prevX = enemy.x;
      enemy.prevY = enemy.y;
    } else glideBack(state, enemy);
  }
}

/**
 * A kind starts its next attack when it is time. A kind with no group in the wave does not attack. A wrapped enemy does
 * not attack, and an enemy in hard resin neither.
 */
function startAttacks(state: GameState, kind: EnemyKindName, events: SimEvent[]): void {
  const start = simOf(kind).startAttacks;
  const group = groupOf(state.wave, kind);
  if (start === null || group === undefined) return;
  start(
    state,
    state.enemies.filter(
      (enemy) => enemy.kind === kind && !isWrapped(state, enemy) && !isStiff(state, enemy),
    ),
    group,
    events,
  );
}

/** No enemy flies this far in one tick: a longer step is a jump to a new start. */
const JUMP = 150;

/**
 * True if an enemy out of the field jumped to a new start in this tick, for example a row of the lanes that left the field
 * at one side and comes back at the other one. The picture must not draw it between the two places: it flashed up in the
 * middle of the field, and after a cocoon it even slid through it (the user, 2026-12-23).
 */
function jumped(enemy: Enemy): boolean {
  const step = Math.hypot(enemy.x - enemy.prevX, enemy.y - enemy.prevY);
  return step > JUMP && !inView({ x: enemy.prevX, y: enemy.prevY });
}

/** After its cocoon tore or its hard resin broke, an enemy glides back into its path: it makes only a part of its move. */
function glideBack(state: GameState, enemy: Enemy): void {
  const share = settleShare(state, enemy);
  if (share >= 1) return;
  enemy.x = enemy.prevX + (enemy.x - enemy.prevX) * share;
  enemy.y = enemy.prevY + (enemy.y - enemy.prevY) * share;
}

/** A drop on a curve turns its way for one tick (`bend` of the drop). `part`: the part of its speed now. */
function bendDrop(drop: Drop, bend: { rate: number; ticks: number }, part: number): void {
  const angle = bend.rate * TICK_SECONDS * part;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const { speedX, speedY } = drop;
  drop.speedX = speedX * cos - speedY * sin;
  drop.speedY = speedX * sin + speedY * cos;
  bend.ticks -= 1;
}

/** Moves each drop for one tick. A drop out of the field goes away. */
export function moveDrops(state: GameState): void {
  const out = 40;
  let kept = 0;
  for (const drop of state.drops) {
    drop.prevX = drop.x;
    drop.prevY = drop.y;
    // In the still water of the river pearl, a shot is slower.
    const part = speedIn(state, drop);
    if (drop.bend !== undefined && drop.bend.ticks > 0) bendDrop(drop, drop.bend, part);
    if (drop.reel !== undefined) reelDrop(drop, drop.reel, part);
    drop.x += drop.speedX * TICK_SECONDS * part;
    drop.y += drop.speedY * TICK_SECONDS * part;
    if (isOutside(state.field, drop, out)) continue;
    state.drops[kept] = drop;
    kept += 1;
  }
  state.drops.length = kept;
}
