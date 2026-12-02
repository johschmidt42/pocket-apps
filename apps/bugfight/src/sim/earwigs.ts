import { EARWIG, type EarwigGroup } from "../content/enemies.ts";
import { OUT_OF_FIELD, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { Attacks, Earwig, Enemy, GameState, Side } from "./state.ts";

/** An earwig crawls along its edge only this far from the top and the bottom edge. */
const EDGE_MARGIN = 60;

/** An earwig comes in from this far out of the side edge, at the height of its place. */
const BESIDE_FIELD = FIELD.width / 2 + 120;

/**
 * Adds the earwigs of a wave to the list. They take turns at the left and the right edge, and they wait out of
 * the field, beside their place.
 */
export function addEarwigs(group: EarwigGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const side: Side = index % 2 === 0 ? -1 : 1;
    const row = Math.floor(index / 2);
    const x = side * BESIDE_FIELD;
    const y = group.top - row * EARWIG.rowSpacing;
    enemies.push({
      kind: "earwig",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: EARWIG.hitPoints,
      state: "waiting",
      stateTicks: 0,
      side,
      row,
      // It crawls in with its head to the field.
      aimX: -side,
      aimY: 0,
      delayTicks: ticksOf(index * EARWIG.entryGapSeconds),
      gasTicks: 0,
    });
  }
}

/** The place of an earwig on its stem at a tick. It moves a little up and down on the stem. */
export function stemPlaceOf(group: EarwigGroup, earwig: Earwig, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x: earwig.side * (FIELD.width / 2 - EARWIG.edgeDistance),
    y: group.top - earwig.row * EARWIG.rowSpacing + Math.sin(time * 1.1 + earwig.id) * 6,
  };
}

/**
 * True while the wing covers of the earwig are closed: then they take most of the force of a cherry stone. It
 * opens its wings only for its attack: when it blinks and when it sweeps across the field.
 */
export function isArmored(earwig: Earwig): boolean {
  return earwig.state !== "snapping" && earwig.state !== "sweeping";
}

/** True if the enemy is an earwig in its attack, with open wings. */
export function isOpenEarwig(enemy: Enemy): enemy is Earwig {
  return enemy.kind === "earwig" && !isArmored(enemy);
}

/**
 * The damage of a stone on an earwig. The closed wing covers take most of its force. With open wings, one stone
 * kills it.
 */
function earwigStoneDamage(earwig: Earwig, damage: number): number {
  // With open wings, one stone kills it, at each toughness of the round.
  return isArmored(earwig) ? damage * EARWIG.armorFactor : Number.POSITIVE_INFINITY;
}

/**
 * The damage of a weapon on an earwig. A stone and the beam: see `earwigStoneDamage()`. The closed wing covers also take
 * most of a seed of the "Pusteblume", but one seed does not kill an earwig with open wings.
 */
export function earwigDamage(earwig: Earwig, by: HitBy, damage: number): number {
  // A blast hurts it fully, also with its armor.
  if (by === "blast") return damage;
  if (by === "fluff") return isArmored(earwig) ? damage * EARWIG.armorFactor : damage;
  return earwigStoneDamage(earwig, damage);
}

/** The radius in which a weapon hits an earwig: with open fans, it is a larger target. */
export function earwigTargetRadius(earwig: Earwig): number {
  return isArmored(earwig) ? EARWIG.radius : EARWIG.openRadius;
}

/** The way from beside the field to the place, at the height of the place: fast at first, slow at the end. */
function crawlToPlace(earwig: Earwig, place: Point): void {
  const entryTicks = ticksOf(EARWIG.entrySeconds);
  const rest = 1 - Math.min(earwig.stateTicks / entryTicks, 1);
  const part = 1 - rest * rest;
  const start = earwig.side * BESIDE_FIELD;
  earwig.x = start + (place.x - start) * part;
  earwig.y = place.y;
  earwig.aimX = -earwig.side;
  earwig.aimY = 0;
  if (earwig.stateTicks >= entryTicks) setState(earwig, "clinging");
}

/** The direction of the sweep: from its edge to the other edge. */
function sweepDirection(earwig: Earwig): number {
  return -earwig.side;
}

/** Moves one earwig for one tick. */
export function moveEarwig(state: GameState, earwig: Earwig, group: EarwigGroup): void {
  const place = stemPlaceOf(group, earwig, state.tick);
  switch (earwig.state) {
    case "waiting":
      if (earwig.stateTicks < earwig.delayTicks) return;
      setState(earwig, "entering");
      crawlToPlace(earwig, place);
      return;
    case "entering":
    case "returning":
      crawlToPlace(earwig, place);
      return;
    case "clinging":
      // It sits on the stem with its head up.
      earwig.x = place.x;
      earwig.y = place.y;
      earwig.aimX = 0;
      earwig.aimY = 1;
      return;
    case "crawling": {
      // Along its edge to the height of Seven. Seven can move: it follows him until it is at his height.
      const target = Math.min(
        Math.max(state.player.y, -FIELD.height / 2 + EDGE_MARGIN),
        FIELD.height / 2 - EDGE_MARGIN,
      );
      const gap = target - earwig.y;
      const most = EARWIG.crawlSpeed * TICK_SECONDS;
      earwig.y += Math.min(Math.max(gap, -most), most);
      earwig.aimX = 0;
      earwig.aimY = gap < 0 ? -1 : 1;
      if (Math.abs(gap) <= most || earwig.stateTicks >= ticksOf(EARWIG.crawlSeconds)) {
        setState(earwig, "snapping");
        earwig.aimX = sweepDirection(earwig);
        earwig.aimY = 0;
      }
      return;
    }
    case "snapping":
      // It holds still, opens its wings, curls its pincers and blinks. Its height is fixed.
      if (earwig.stateTicks >= ticksOf(EARWIG.snapSeconds)) setState(earwig, "sweeping");
      return;
    case "sweeping": {
      const direction = sweepDirection(earwig);
      earwig.x += direction * EARWIG.sweepSpeed * TICK_SECONDS;
      if (earwig.x * direction > FIELD.width / 2 + OUT_OF_FIELD) {
        // Out of the picture, it goes back to its own edge. It crawls in from beside its place.
        setState(earwig, "returning");
        earwig.x = earwig.side * BESIDE_FIELD;
        earwig.y = place.y;
        earwig.prevX = earwig.x;
        earwig.prevY = earwig.y;
      }
      return;
    }
  }
}

/** The first attack of the earwigs: an earwig at the left edge attacks after a time. */
export function firstEarwigAttack(): Attacks["earwig"] {
  return { ticks: ticksOf(EARWIG.firstAttackSeconds), side: -1 };
}

/**
 * The earwigs attack one after the other, at the left and the right edge in turn. When it is time, the earwig
 * on a stem at that edge that is nearest to the height of Seven starts. If no earwig sits at that edge, one at
 * the other edge starts. `free` are the earwigs that are not wrapped.
 */
export function startEarwigAttacks(state: GameState, free: Earwig[]): void {
  const attack = state.attacks.earwig;
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  for (const side of [attack.side, -attack.side]) {
    let chosen: Earwig | undefined;
    for (const enemy of free) {
      if (enemy.side !== side || enemy.state !== "clinging") continue;
      const distance = Math.abs(enemy.y - state.player.y);
      if (chosen === undefined || distance < Math.abs(chosen.y - state.player.y)) chosen = enemy;
    }
    if (chosen === undefined) continue;
    setState(chosen, "crawling");
    attack.side = chosen.side === -1 ? 1 : -1;
    attack.ticks = ticksOf(EARWIG.attackEverySeconds);
    return;
  }
  // No earwig is ready: try again soon.
  attack.ticks = ticksOf(RETRY_SECONDS);
}
