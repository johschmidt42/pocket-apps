import { bodyOf, CLOD, ROOF, type CaveinGroup, type Range } from "../content/enemies.ts";
import { setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import type { Clod, GameState } from "./state.ts";

// The crumbling roof (the user's wish, 2026-12-08): while Seven fights other enemies in a level with waves, rocks fall
// through the field, from the top edge to the bottom edge. A crack and sand at the top edge warn of each one. A rock
// hurts Seven, and it hits the enemies in its way too. Seven can shoot it, for pollen: or he lets it fall into the ants. See
// `ROOF` and `CLOD` in `content/enemies.ts`.

/** A wave with a crumbling roof has no rocks at its start: they come while the other enemies live. */
export function addClods(): void {
  // Nothing to add.
}

/** The seconds since the wave started. */
function waveSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True while an enemy lives that is not a rock: only then the roof crumbles. */
function othersLive(state: GameState): boolean {
  return state.enemies.some((enemy) => enemy.kind !== "clod");
}

/** How strong the crumbling roof rumbles now, from 0 to 1: softly while it crumbles. The sound uses it. */
export function rumbleOf(state: GameState): number {
  if (state.wave.cavein === undefined) return 0;
  return othersLive(state) ? ROOF.rumble : 0;
}

/** True in the first wave of a level with a crumbling roof, when the first rocks fall: the hint shows. */
export function showsRoofHint(state: GameState): boolean {
  const seconds = waveSeconds(state);
  return (
    state.wave.cavein !== undefined &&
    state.round.number === 1 &&
    seconds >= ROOF.calmSeconds &&
    seconds < ROOF.calmSeconds + ROOF.hintSeconds
  );
}

/** A random number in a range. */
function within(state: GameState, { min, max }: Range): number {
  return min + (max - min) * random(state);
}

/** The radius of a rock: the hit area of the shots, and of its body. */
export function clodRadius(clod: Clod): number {
  return CLOD.radius * clod.size;
}

/** The x of a new rock: anywhere, or (in `ROOF.aimedPart` of the rocks) near Seven. */
function fallX(state: GameState, radius: number): number {
  const half = FIELD.width / 2 - ROOF.edge - radius;
  const aimed = random(state) < ROOF.aimedPart;
  const side = random(state) * 2 - 1;
  const x = aimed ? state.player.x + side * ROOF.aimSpread : side * half;
  return Math.min(Math.max(x, -half), half);
}

/** A new rock waits over the top edge. The roof cracks there: the warning. */
function dropClod(state: GameState, events: SimEvent[]): void {
  const big = random(state) < CLOD.bigPart;
  const rich = big && random(state) < CLOD.richPart;
  const size = within(state, big ? CLOD.big : CLOD.small);
  const x = fallX(state, CLOD.radius * size);
  const y = FIELD.height / 2 + CLOD.radius * size + 10;
  const id = state.nextId;
  state.nextId += 1;
  state.enemies.push({
    kind: "clod",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: Math.round(CLOD.hitPoints * size),
    state: "loose",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    speed: within(state, CLOD.speed),
    rich,
    look: random(state),
    size,
    hit: [],
  });
  events.push({ type: "roof-crack", x, y: FIELD.height / 2 });
}

/** The falling rocks hit the enemies in their way, each one time and only some of them. A rock flies on through them. */
function strikeOthers(state: GameState, clods: Clod[], events: SimEvent[]): void {
  for (const clod of clods) {
    if (clod.state !== "falling") continue;
    const big = clod.size >= CLOD.big.min;
    const most = big ? CLOD.mostHits.big : CLOD.mostHits.small;
    for (const enemy of [...state.enemies]) {
      if (enemy.kind === "clod" || enemy.hitPoints <= 0 || !isReachable(enemy)) continue;
      if (clod.hit.length >= most || clod.hit.includes(enemy.id)) continue;
      const reach = clodRadius(clod) + bodyOf(enemy.kind).radius * 0.7;
      if (Math.hypot(enemy.x - clod.x, enemy.y - clod.y) > reach) continue;
      clod.hit.push(enemy.id);
      events.push({ type: "clod-impact", x: enemy.x, y: enemy.y, size: big ? 3 : 1 });
      if (hurt(state, enemy, CLOD.damage * clod.size, events))
        state.enemies = state.enemies.filter(({ id }) => id !== enemy.id);
    }
  }
}

/**
 * The crumbling roof for one tick (`startAttacks` of the kind "clod"): the rocks hit the enemies in their way, and while
 * other enemies live, after the calm start of the wave, now and then a new one comes.
 */
export function caveinFalls(
  state: GameState,
  clods: Clod[],
  group: CaveinGroup,
  events: SimEvent[],
): void {
  strikeOthers(state, clods, events);
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "clod" || !hasLeft(enemy));
  if (state.over !== null || !othersLive(state) || waveSeconds(state) < ROOF.calmSeconds) return;
  if (random(state) < TICK_SECONDS / group.every) dropClod(state, events);
}

/** Moves one rock for one tick: after its warning, it falls straight down. */
export function moveClod(_state: GameState, clod: Clod): void {
  if (clod.state === "loose") {
    if (clod.stateTicks >= ticksOf(CLOD.warnSeconds)) setState(clod, "falling");
    return;
  }
  clod.y -= clod.speed * TICK_SECONDS;
}

/** True while a rock waits over the top edge: nothing hits it, and it hurts nobody. */
export function isLoose(clod: Clod): boolean {
  return clod.state === "loose";
}

/** True for a rock that left the field at the bottom: it goes without a burst. */
function hasLeft(clod: Clod): boolean {
  return clod.y < -FIELD.height / 2 - clodRadius(clod);
}

/** The body of a rock: it hurts Seven. Each rock has its own size. */
export function clodBody(clod: Clod): Circle[] {
  return isLoose(clod) ? [] : [{ x: clod.x, y: clod.y, radius: clodRadius(clod) }];
}

/** A rock that Seven shot drops its pollen. */
export function clodDied(state: GameState, clod: Clod): void {
  const { small, big } = CLOD.pollen;
  const plain = clod.size >= CLOD.big.min ? big : small;
  dropPollen(state, clod.x, clod.y, clod.rich ? CLOD.richPollen : plain);
}
