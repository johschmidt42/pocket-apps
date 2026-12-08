import {
  CAVEIN,
  CLOD,
  ROOF,
  type CaveinGroup,
  type CaveinPattern,
  type FallGap,
  type Range,
} from "../content/enemies.ts";
import { setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import type { Wave } from "../content/waves.ts";
import { bossInLastPhase } from "./boss.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Clod, type Enemy, type Fall, type GameState } from "./state.ts";

// The cave-in ("Einsturz", the user's choice, 2026-12-07): the hazard level of the tunnels of chapter 1. No enemy
// comes. The roof of the tunnel caves in. Each fall first casts a shadow on the floor that grows (the warning), then it
// lands there and hurts Seven in its shadow. Crumbs are no enemies (`state.falls`); big clods are an enemy
// kind that Seven can shoot in its fall, for pollen. The falls get denser, and at the end the tunnel collapses behind
// Seven: rows of crumbs come down from the top edge. Then the dust settles, and the level is won.
// See `CAVEIN` and `CLOD` in `content/enemies.ts`. The same falls come in a lighter form while Seven fights other
// enemies: the crumbling roof (`ROOF`), in a level with waves and in the last phase of the queen.

/** A wave of a cave-in has no enemies at its start: the clods come while the roof caves in. */
export function addClods(): void {
  // Nothing to add.
}

/** The cave-in of the hazard level, with its time. */
type HazardCavein = Extract<CaveinGroup, { kind: "hazard" }>;

/** The cave-in of the hazard level in a wave, or `null` (also with a crumbling roof). */
export function caveinHazard(wave: Wave): HazardCavein | null {
  return wave.cavein?.kind === "hazard" ? wave.cavein : null;
}

/** The seconds since the cave-in started. */
function caveinSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True while things fall: until the end of the cave-in. */
export function isCollapsing(state: GameState): boolean {
  const cavein = caveinHazard(state.wave);
  return cavein !== null && caveinSeconds(state) < cavein.seconds;
}

/** True until the dust has settled after the cave-in: the level is not won before. */
export function isCaveinRunning(state: GameState): boolean {
  const cavein = caveinHazard(state.wave);
  return cavein !== null && caveinSeconds(state) < cavein.seconds + CAVEIN.settleSeconds;
}

/** The part of the cave-in that is over, from 0 to 1, until the dust has settled. 0 without a cave-in. */
export function caveinPart(state: GameState): number {
  const cavein = caveinHazard(state.wave);
  if (cavein === null) return 0;
  return Math.min(caveinSeconds(state) / (cavein.seconds + CAVEIN.settleSeconds), 1);
}

/** True in the first seconds of the cave-in: the hint shows. */
export function showsCaveinHint(state: GameState): boolean {
  return caveinHazard(state.wave) !== null && caveinSeconds(state) < CAVEIN.hintSeconds;
}

/** True while an enemy lives that is not a big clod: only then the roof crumbles. */
function othersLive(state: GameState): boolean {
  return state.enemies.some((enemy) => enemy.kind !== "clod");
}

/** A crumbling roof. */
type Roof = Extract<CaveinGroup, { kind: "roof" }>;

/** True while the roof crumbles: other enemies live, and with `lastPhase`, a boss is in its last phase. */
function crumbles(state: GameState, roof: Roof): boolean {
  return othersLive(state) && (!roof.lastPhase || bossInLastPhase(state));
}

/**
 * How strong the cave-in rumbles now, from 0 to 1: it grows from the start to the collapse at the end, and it fades
 * while the dust settles. The sound and the picture use it.
 */
export function rumbleOf(state: GameState): number {
  const { cavein } = state.wave;
  if (cavein === undefined) return 0;
  if (cavein.kind === "roof") return crumbles(state, cavein) ? ROOF.rumble : 0;
  const seconds = caveinSeconds(state);
  const grow = Math.min(0.3 + (0.7 * seconds) / cavein.seconds, 1);
  const fade = 1 - Math.min(Math.max((seconds - cavein.seconds) / CAVEIN.settleSeconds, 0), 1);
  return grow * fade;
}

/** The chance that a new fall of a kind comes in this tick: one each `every` on average, more in the second half. */
function fallChance(state: GameState, group: HazardCavein, every: FallGap): number {
  const seconds = caveinSeconds(state);
  const falling = group.seconds - CAVEIN.calmSeconds;
  const part = Math.min(Math.max((seconds - CAVEIN.calmSeconds) / falling, 0), 1);
  const gap = every.start + (every.end - every.start) * part;
  const more = seconds >= group.seconds / 2 ? CAVEIN.secondHalf : 1;
  return (TICK_SECONDS * more) / gap;
}

/** A place on the floor for a fall: anywhere, or (in `CAVEIN.aimedPart` of the falls) near Seven. */
function fallPlace(state: GameState, reach: number): { x: number; y: number } {
  const halfX = FIELD.width / 2 - CAVEIN.edge - reach;
  const halfY = FIELD.height / 2 - CAVEIN.edge - reach;
  const aimed = random(state) < CAVEIN.aimedPart;
  const spread = (one: number) => (random(state) * 2 - 1) * one;
  const x = aimed ? state.player.x + spread(CAVEIN.aimSpread) : spread(halfX);
  const y = aimed ? state.player.y + spread(CAVEIN.aimSpread) : spread(halfY);
  return {
    x: Math.min(Math.max(x, -halfX), halfX),
    y: Math.min(Math.max(y, -halfY), halfY),
  };
}

/** A random number in a range. */
function within(state: GameState, { min, max }: Range): number {
  return min + (max - min) * random(state);
}

/**
 * A new crumb at a place: it falls for `fallSeconds`. Its shadow shows after `waitSeconds`: the crumbs of a pattern
 * come one after the other.
 */
function fallAt(
  state: GameState,
  x: number,
  y: number,
  radius: number,
  fallSeconds: number,
  waitSeconds = 0,
): Fall {
  return {
    x,
    y,
    radius,
    // (0 minus, not a minus sign: without a wait, the ticks are 0, not -0.)
    ticks: 0 - ticksOf(waitSeconds),
    fallTicks: ticksOf(fallSeconds),
    look: random(state),
  };
}

/** A new crumb at a place, with a fall of a time in `fallSeconds`. */
function crumbAt(state: GameState, x: number, y: number, radius: number, fallSeconds: Range): Fall {
  return fallAt(state, x, y, radius, within(state, fallSeconds));
}

/** A new crumb at a place on the floor: each one of its own size, and each falls at its own speed. */
function newCrumb(state: GameState): Fall {
  const radius = within(state, CAVEIN.crumb.radius);
  const { x, y } = fallPlace(state, radius);
  return crumbAt(state, x, y, radius, CAVEIN.crumb.fallSeconds);
}

/** The radius of a big clod: the hit area of the shots. */
export function clodRadius(clod: Clod): number {
  return CLOD.radius * clod.size;
}

/** The place where a big clod hurts Seven when it lands: a circle of this radius around it. */
export function clodImpactRadius(clod: Clod): number {
  return CLOD.impactRadius * clod.size;
}

/** A new big clod over its place on the floor: each one of its own size, and each falls at its own speed. */
function newClod(state: GameState, rich = random(state) < CLOD.richPart): Enemy {
  const size = within(state, CLOD.size);
  const { x, y } = fallPlace(state, CLOD.radius * size);
  const id = state.nextId;
  state.nextId += 1;
  return {
    kind: "clod",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: Math.round(CLOD.hitPoints * size),
    state: "falling",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    fallTicks: ticksOf(within(state, CLOD.fallSeconds)),
    lieTicks: 0,
    rich,
    look: random(state),
    size,
  };
}

/**
 * The row of crumbs of the collapse at the end of the cave-in: one row each `rowSeconds`, from the top edge down to
 * `to`, across the whole field, with a gap. Returns the falls of the row in this tick, or none. Its start is an event.
 */
function collapseRow(state: GameState, group: HazardCavein, events: SimEvent[]): Fall[] {
  const { seconds: collapseSeconds, rowSeconds, from, to, spacing, radius } = CAVEIN.collapse;
  const start = group.seconds - collapseSeconds;
  const ticksIn = state.tick - state.round.startTick - ticksOf(start);
  if (ticksIn < 0 || ticksIn % ticksOf(rowSeconds) !== 0) return [];
  if (ticksIn === 0) events.push({ type: "cavein-collapse" });
  const row = ticksIn / ticksOf(rowSeconds);
  const rows = Math.floor(collapseSeconds / rowSeconds);
  const y = from + ((to - from) * row) / Math.max(rows - 1, 1);
  const count = Math.floor((FIELD.width - 2 * CAVEIN.edge) / spacing);
  // The gap: `gap` crumbs next to each other are missing, not at the edges.
  const gapStart = 1 + Math.floor(random(state) * (count - CAVEIN.collapse.gap - 1));
  const crumbs: Fall[] = [];
  for (let index = 0; index <= count; index++) {
    if (index >= gapStart && index < gapStart + CAVEIN.collapse.gap) continue;
    const x = -FIELD.width / 2 + CAVEIN.edge + index * spacing + (random(state) - 0.5) * 20;
    crumbs.push(
      crumbAt(state, x, y + (random(state) - 0.5) * 30, radius, CAVEIN.collapse.fallSeconds),
    );
  }
  return crumbs;
}

/** The seconds since the collapse at the end started, or a negative number before it. */
function collapseSeconds(state: GameState): number {
  const cavein = caveinHazard(state.wave);
  if (cavein === null) return -1;
  return caveinSeconds(state) - (cavein.seconds - CAVEIN.collapse.seconds);
}

/** True in the first seconds of the collapse at the end: the hint "fly down" shows. */
export function showsCollapseHint(state: GameState): boolean {
  const seconds = collapseSeconds(state);
  return seconds >= 0 && seconds < CAVEIN.collapse.hintSeconds;
}

/**
 * The falls for one tick: they fall on, a fall that lands now is an event, and a landed one lies as rubble for a time
 * (it does not hurt), then it is gone.
 */
function moveFalls(state: GameState, events: SimEvent[]): void {
  const rubble = ticksOf(CAVEIN.rubbleSeconds);
  state.falls = state.falls.filter((fall) => fall.ticks < fall.fallTicks + rubble);
  let landed = 0;
  for (const fall of state.falls) {
    fall.ticks += 1;
    if (fall.ticks !== fall.fallTicks) continue;
    landed += 1;
    // A giant clod lands with the boom of a big clod. When many crumbs land at once (a whole field), only some of
    // them make a sound and dust: a hundred at once were too much.
    const giant = fall.radius >= CAVEIN.patterns.giant.radius;
    if (giant || landed <= MOST_LANDINGS) {
      events.push({ type: "clod-impact", x: fall.x, y: fall.y, size: giant ? 3 : 1 });
    }
    if (landed === MOST_LANDINGS + 1) {
      events.push({ type: "clod-impact", x: state.player.x, y: state.player.y, size: 3 });
    }
  }
}

/** At most this many landings in one tick make a sound and dust; more make one big landing. */
const MOST_LANDINGS = 8;

/** True if a place is in the field, away from its edges: a crumb of a pattern falls only there. */
function inField(x: number, y: number): boolean {
  return (
    Math.abs(x) <= FIELD.width / 2 - CAVEIN.edge && Math.abs(y) <= FIELD.height / 2 - CAVEIN.edge
  );
}

/** The pattern that comes now, and the ticks since its start; `null` between the patterns and in the collapse. */
function patternNow(
  state: GameState,
): { kind: CaveinPattern; index: number; ticks: number } | null {
  const cavein = caveinHazard(state.wave);
  if (cavein === null) return null;
  const { first, every, quietSeconds, order } = CAVEIN.patterns;
  const since = state.tick - state.round.startTick - ticksOf(first);
  if (since < 0) return null;
  const index = Math.floor(since / ticksOf(every));
  const kind = order[index];
  const ticks = since - index * ticksOf(every);
  const end = first + index * every + quietSeconds;
  if (kind === undefined || ticks >= ticksOf(quietSeconds)) return null;
  return end <= cavein.seconds - CAVEIN.collapse.seconds ? { kind, index, ticks } : null;
}

/** A pattern with a hint, the first time. */
export type HintedPattern = Exclude<CaveinPattern, "cross">;

/** The hint of each pattern but the cross: in the first seconds of its first one. */
export function patternHint(state: GameState): HintedPattern | null {
  const pattern = patternNow(state);
  if (pattern === null || pattern.ticks >= ticksOf(CAVEIN.patterns.hintSeconds)) return null;
  const { kind, index } = pattern;
  if (kind === "cross") return null;
  return CAVEIN.patterns.order.indexOf(kind) === index ? kind : null;
}

/**
 * Crumbs on a straight line through a place, at an angle, moved `offset` to its side: they land one after the other,
 * from one end to the other.
 */
function lineFalls(
  state: GameState,
  middleX: number,
  middleY: number,
  angle: number,
  offset: number,
): Fall[] {
  const { spacing, radius, stepSeconds, fallSeconds } = CAVEIN.patterns.crack;
  const startX = middleX - Math.sin(angle) * offset;
  const startY = middleY + Math.cos(angle) * offset;
  const reach = Math.hypot(FIELD.width, FIELD.height) / 2 + Math.hypot(startX, startY);
  const falls: Fall[] = [];
  for (let along = -reach; along <= reach; along += spacing) {
    const x = startX + Math.cos(angle) * along;
    const y = startY + Math.sin(angle) * along;
    if (inField(x, y))
      falls.push(fallAt(state, x, y, radius, fallSeconds, falls.length * stepSeconds));
  }
  return falls;
}

/** A place near Seven, where a crack runs through. */
function nearSeven(state: GameState): { x: number; y: number } {
  const { aimSpread } = CAVEIN.patterns.crack;
  return {
    x: state.player.x + (random(state) * 2 - 1) * aimSpread,
    y: state.player.y + (random(state) * 2 - 1) * aimSpread,
  };
}

/**
 * A star: rays of crumbs from a place near Seven. Its middle lands first, then the landings run out along the rays,
 * until the edge of the field.
 */
function starFalls(state: GameState): Fall[] {
  const { rays, stepSeconds, edgeX, edgeY } = CAVEIN.patterns.star;
  const { spacing, radius, fallSeconds } = CAVEIN.patterns.crack;
  const turn = random(state) * Math.PI;
  const near = nearSeven(state);
  const limitX = FIELD.width / 2 - edgeX;
  const limitY = FIELD.height / 2 - edgeY;
  const middle = {
    x: Math.min(Math.max(near.x, -limitX), limitX),
    y: Math.min(Math.max(near.y, -limitY), limitY),
  };
  const falls = [fallAt(state, middle.x, middle.y, radius, fallSeconds)];
  const reach = Math.hypot(FIELD.width, FIELD.height);
  for (let ray = 0; ray < rays; ray++) {
    const angle = turn + (2 * Math.PI * ray) / rays;
    for (let step = 1; step * spacing < reach; step++) {
      const x = middle.x + Math.cos(angle) * step * spacing;
      const y = middle.y + Math.sin(angle) * step * spacing;
      if (!inField(x, y)) break;
      falls.push(fallAt(state, x, y, radius, fallSeconds, step * stepSeconds));
    }
  }
  return falls;
}

/** A corridor: two cracks side by side, to the left and to the right of Seven. */
function corridorFalls(state: GameState): Fall[] {
  const angle = random(state) * Math.PI;
  const { gap } = CAVEIN.patterns.corridor;
  const { x, y } = state.player;
  return [...lineFalls(state, x, y, angle, gap), ...lineFalls(state, x, y, angle, -gap)];
}

/** A cross: two cracks at a right angle, through a place near Seven. */
function crossFalls(state: GameState): Fall[] {
  const angle = random(state) * Math.PI;
  const { x, y } = nearSeven(state);
  return [...lineFalls(state, x, y, angle, 0), ...lineFalls(state, x, y, angle + Math.PI / 2, 0)];
}

/**
 * A ring of crumbs around Seven, all at once: they touch each other. The whole ring is in the field: near an edge, its
 * middle is not at Seven, but he is still in its middle part, where nothing falls.
 */
function ringFalls(state: GameState): Fall[] {
  const { reach, radius, fallSeconds } = CAVEIN.patterns.ring;
  const limitX = FIELD.width / 2 - CAVEIN.edge - reach;
  const limitY = FIELD.height / 2 - CAVEIN.edge - reach;
  const middleX = Math.min(Math.max(state.player.x, -limitX), limitX);
  const middleY = Math.min(Math.max(state.player.y, -limitY), limitY);
  const count = Math.floor((2 * Math.PI * reach) / (radius * 1.9));
  const turn = random(state) * 2 * Math.PI;
  return Array.from({ length: count }, (_, index) => {
    const angle = turn + (2 * Math.PI * index) / count;
    const x = middleX + Math.cos(angle) * reach;
    const y = middleY + Math.sin(angle) * reach;
    return fallAt(state, x, y, radius, fallSeconds);
  });
}

/**
 * A checkerboard of crumbs around Seven, in the field: first one half of its fields, then the other half. The middle
 * field, where Seven is, falls second.
 */
function checkerFalls(state: GameState): Fall[] {
  const { columns, rows, spacing, radius, fallSeconds, secondFallSeconds } =
    CAVEIN.patterns.checker;
  const halfX = ((columns - 1) / 2) * spacing;
  const halfY = ((rows - 1) / 2) * spacing;
  const limitX = FIELD.width / 2 - CAVEIN.edge - halfX;
  const limitY = FIELD.height / 2 - CAVEIN.edge - halfY;
  const middleX = Math.min(Math.max(state.player.x, -limitX), limitX);
  const middleY = Math.min(Math.max(state.player.y, -limitY), limitY);
  const middle = (columns - 1) / 2 + (rows - 1) / 2;
  const falls: Fall[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const x = middleX - halfX + column * spacing;
      const y = middleY - halfY + row * spacing;
      const second = (column + row) % 2 === middle % 2;
      falls.push(
        second
          ? fallAt(state, x, y, radius, secondFallSeconds, fallSeconds)
          : fallAt(state, x, y, radius, fallSeconds),
      );
    }
  }
  return falls;
}

/** A giant clod over Seven: its shadow covers almost the whole height of the field. */
function giantFalls(state: GameState): Fall[] {
  const { radius, fallSeconds, aimSpread } = CAVEIN.patterns.giant;
  const limitX = FIELD.width / 2 - radius;
  const limitY = Math.max(FIELD.height / 2 - radius, 0);
  const x = state.player.x + (random(state) * 2 - 1) * aimSpread;
  const y = state.player.y;
  return [
    fallAt(
      state,
      Math.min(Math.max(x, -limitX), limitX),
      Math.min(Math.max(y, -limitY), limitY),
      radius,
      fallSeconds,
    ),
  ];
}

/** The gap of a whole field that falls is in one of these directions from Seven. */
const GAP_DIRECTIONS = 12;

/**
 * The whole field falls, but one gap: crumbs close together (in rows that are moved by half a place, so that they
 * cover the floor), and none near the gap. The gap is in the field, away from Seven: he must fly there.
 */
function gapFalls(state: GameState): Fall[] {
  const { spacing, radius, gapRadius, gapFrom, gapTo, fallSeconds } = CAVEIN.patterns.gap;
  const start = random(state) * 2 * Math.PI;
  const reach = gapFrom + (gapTo - gapFrom) * random(state);
  const limitX = FIELD.width / 2 - CAVEIN.edge - gapRadius / 2;
  const limitY = FIELD.height / 2 - CAVEIN.edge - gapRadius / 2;
  const { player } = state;
  // The first direction in which the gap is in the field. (A gap that was pushed back into the field from outside
  // could lie next to Seven, at an edge.) The middle of the field is always far enough from Seven in one direction.
  const turns = Array.from(
    { length: GAP_DIRECTIONS },
    (_, turn) => start + (2 * Math.PI * turn) / GAP_DIRECTIONS,
  );
  const places = turns.map((angle) => ({
    x: player.x + Math.cos(angle) * reach,
    y: player.y + Math.sin(angle) * reach,
  }));
  const inside = places.find((place) => Math.abs(place.x) <= limitX && Math.abs(place.y) <= limitY);
  const toMiddle = Math.atan2(-player.y, -player.x);
  const gap = inside ?? {
    x: Math.min(Math.max(player.x + Math.cos(toMiddle) * reach, -limitX), limitX),
    y: Math.min(Math.max(player.y + Math.sin(toMiddle) * reach, -limitY), limitY),
  };
  const { x: gapX, y: gapY } = gap;
  state.fallGap = { x: gapX, y: gapY };
  const rowHeight = (spacing * Math.sqrt(3)) / 2;
  const falls: Fall[] = [];
  for (let row = 0; row * rowHeight <= FIELD.height; row++) {
    const y = -FIELD.height / 2 + row * rowHeight;
    const shift = row % 2 === 0 ? 0 : spacing / 2;
    for (let x = -FIELD.width / 2 + shift; x <= FIELD.width / 2; x += spacing) {
      if (Math.hypot(x - gapX, y - gapY) < gapRadius) continue;
      falls.push(fallAt(state, x, y, radius, fallSeconds));
    }
  }
  return falls;
}

/** The crumbs of a pattern. */
function patternFalls(state: GameState, kind: CaveinPattern): Fall[] {
  switch (kind) {
    case "star":
      return starFalls(state);
    case "ring":
      return ringFalls(state);
    case "checker":
      return checkerFalls(state);
    case "corridor":
      return corridorFalls(state);
    case "cross":
      return crossFalls(state);
    case "giant":
      return giantFalls(state);
    case "gap":
      return gapFalls(state);
  }
}

/**
 * The falls for one tick (`startAttacks` of the kind "clod"): the falls fall on, and new ones come, in the cave-in of
 * the hazard level or from the crumbling roof.
 */
export function caveinFalls(
  state: GameState,
  _free: Clod[],
  group: CaveinGroup,
  events: SimEvent[],
): void {
  moveFalls(state, events);
  // The gap is over with its pattern.
  if (patternNow(state)?.kind !== "gap") state.fallGap = null;
  switch (group.kind) {
    case "hazard":
      hazardFalls(state, group, events);
      return;
    case "roof":
      roofFalls(state, group, events);
      return;
  }
}

/** A new big clod falls: the roof cracks over it, the warning of a big clod. */
function dropClod(state: GameState, events: SimEvent[], rich?: boolean): void {
  const clod = newClod(state, rich);
  state.enemies.push(clod);
  events.push({ type: "roof-crack", x: clod.x, y: clod.y });
}

/**
 * The crumbling roof for one tick: while it crumbles (`crumbles`), after the calm start of the wave, now and then a big
 * clod or a crumb falls.
 */
function roofFalls(state: GameState, group: Roof, events: SimEvent[]): void {
  if (state.over !== null || !crumbles(state, group) || caveinSeconds(state) < ROOF.calmSeconds) {
    return;
  }
  if (group.crumbEvery !== null && random(state) < TICK_SECONDS / group.crumbEvery) {
    state.falls.push(newCrumb(state));
  }
  if (random(state) < TICK_SECONDS / group.clodEvery) dropClod(state, events);
}

/**
 * The cave-in of the hazard level for one tick: after the calm start and before the collapse, new falls come, more and
 * more. Patterns come between them: while one comes, nothing else falls. In the last seconds, only the rows of the
 * collapse come.
 */
function hazardFalls(state: GameState, group: HazardCavein, events: SimEvent[]): void {
  if (!isCollapsing(state) || state.over !== null) return;
  if (caveinSeconds(state) < CAVEIN.calmSeconds) return;
  state.falls.push(...collapseRow(state, group, events));
  // While the tunnel collapses, only its rows come: the player sees the wall and its gaps.
  if (collapseSeconds(state) >= 0) return;
  const pattern = patternNow(state);
  if (pattern !== null) {
    if (pattern.ticks === 0) {
      state.falls.push(...patternFalls(state, pattern.kind));
      // The roof cracks over Seven: a pattern comes.
      events.push({ type: "roof-crack", x: state.player.x, y: state.player.y });
    }
    const { quietSeconds, rewardLead, rewardAfter } = CAVEIN.patterns;
    if (
      pattern.ticks === ticksOf(quietSeconds - rewardLead) &&
      rewardAfter.some((kind) => kind === pattern.kind)
    ) {
      dropClod(state, events, true);
    }
    return;
  }
  if (random(state) < fallChance(state, group, CAVEIN.crumb.every))
    state.falls.push(newCrumb(state));
  // The last big clod lands before the end: the level ends on time.
  const lastClod = group.seconds - CLOD.fallSeconds.max;
  if (caveinSeconds(state) < lastClod && random(state) < fallChance(state, group, CLOD.every)) {
    dropClod(state, events);
  }
}

/** True if a point is in the shadow of a fall: in its circle. */
export function inShadow(fall: Fall, x: number, y: number, margin: number): boolean {
  return Math.hypot(x - fall.x, y - fall.y) < fall.radius + margin;
}

/** True if a crumb lands on Seven in this tick. */
export function fallHurts(state: GameState): boolean {
  const { player } = state;
  return state.falls.some(
    (fall) =>
      fall.ticks === fall.fallTicks && inShadow(fall, player.x, player.y, PLAYER_HIT_RADIUS),
  );
}

/**
 * Moves one big clod for one tick: it falls; at the end of its fall it lands, and it is an event. A rich one then lies
 * on the floor as a boulder: in the cave-in until the collapse at the end at the latest (there the player needs the
 * whole floor), under a crumbling roof until the last other enemy is dead (then the wave is over).
 */
export function moveClod(
  state: GameState,
  clod: Clod,
  group: CaveinGroup,
  events: SimEvent[],
): void {
  if (clod.state === "landed" && clod.lieTicks > 0 && clod.stateTicks >= 1) {
    setState(clod, "lying");
    return;
  }
  if (clod.state === "lying" && group.kind === "roof" && !othersLive(state)) {
    // It crumbles now (`clodGone`).
    clod.lieTicks = Math.min(clod.lieTicks, clod.stateTicks);
    return;
  }
  if (clod.state === "falling" && clod.stateTicks >= clod.fallTicks) {
    setState(clod, "landed");
    const untilCollapse =
      group.kind === "hazard" ? Math.max(ticksOf(-collapseSeconds(state)), 0) : Infinity;
    clod.lieTicks = clod.rich ? Math.min(ticksOf(CLOD.lieSeconds), untilCollapse) : 0;
    events.push({ type: "clod-impact", x: clod.x, y: clod.y, size: 3 });
    // Its rubble lies on the floor for a time: a landed crumb of its size, which does not hurt.
    state.falls.push({
      x: clod.x,
      y: clod.y,
      radius: clodRadius(clod) * 1.2,
      ticks: 2,
      fallTicks: 1,
      look: clod.look,
    });
  }
}

/** True while a big clod falls: it is over Seven, its body does not hurt him. */
export function isFalling(clod: Clod): boolean {
  return clod.state === "falling";
}

/**
 * A landed clod bursts in the next tick (its landing hurt in the tick before), or a boulder crumbles at the end of its
 * time.
 */
export function clodGone(clod: Clod): boolean {
  if (clod.state === "landed") return clod.lieTicks === 0 && clod.stateTicks >= 1;
  return clod.state === "lying" && clod.stateTicks >= clod.lieTicks;
}

/** A landed clod hurts Seven in its shadow, a circle around it; a boulder with its whole body. */
export function clodImpact(clod: Clod): Circle[] {
  switch (clod.state) {
    case "falling":
      return [];
    case "landed":
      return [{ x: clod.x, y: clod.y, radius: clodImpactRadius(clod) }];
    case "lying":
      return [{ x: clod.x, y: clod.y, radius: clodRadius(clod) }];
  }
}

/**
 * A big clod that Seven shot in its fall drops its pollen; a boulder that he shot drops less. A clod that burst on its
 * landing and a boulder that crumbled drop nothing.
 */
export function clodDied(state: GameState, clod: Clod): void {
  const shot =
    clod.state === "falling" || (clod.state === "lying" && clod.stateTicks < clod.lieTicks);
  if (!shot) return;
  dropPollen(state, clod.x, clod.y, clod.rich ? CLOD.richPollen : CLOD.pollen);
}
