import { SPITTER, type SpitterGroup } from "../content/spinners.ts";
import { clamp } from "./curves.ts";
import { aimAt, setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf, distanceToLine, type Line } from "./geometry.ts";
import { random } from "./random.ts";
import {
  PLAYER_HIT_RADIUS,
  type Enemy,
  type GameState,
  type GlueRibbon,
  type Spitter,
  type SpitterAttack,
  type SpitterRope,
} from "./state.ts";
import { aimPointOf } from "./target.ts";
import { onThing } from "./thing-damage.ts";

// The spitting spider ("Speispinne", chapter 8). It walks on a rope of silk across the field. It swells (the warning) and
// spits glue in a fast zigzag. The zigzag stays in the air as a sticky ribbon: it hurts at a touch, and it holds nobody.
// Stones cut it piece by piece. See `SPITTER` in `content/spinners.ts`.

const { rope: ROPE, walk, spit, swell, ribbon: RIBBON } = SPITTER;
const HALF = FIELD.width / 2;
/** A spider starts this far outside of the side edge. */
const OUTSIDE = 70;
const STICKY_TICKS = ticksOf(RIBBON.seconds);
const DRY_TICKS = ticksOf(RIBBON.drySeconds);

const isSpitter = (enemy: Enemy): enemy is Spitter => enemy.kind === "spitter";

const ropesOf = (count: number): number => Math.ceil(count / ROPE.share);

/** The ropes of a group: each second one hangs to the other side. */
function firstRopes(group: SpitterGroup): SpitterRope[] {
  return Array.from({ length: ropesOf(group.count) }, (_, index) => {
    const y = group.top - index * ROPE.rowGap;
    const slant = (index % 2 === 0 ? 1 : -1) * ROPE.slant;
    return { leftY: y + slant, rightY: y - slant, strength: 0 };
  });
}

/** The height of a rope at a place: it sags in its middle. */
export function ropeY(rope: SpitterRope, x: number): number {
  const part = clamp((x + HALF) / FIELD.width, 0, 1);
  return rope.leftY + (rope.rightY - rope.leftY) * part - ROPE.sag * 4 * part * (1 - part);
}

/** Adds the spitting spiders of a wave to the list. They come in along their ropes, from both sides in turns. */
export function addSpitters(group: SpitterGroup, enemies: Enemy[]): void {
  const ropes = firstRopes(group);
  for (let slot = 0; slot < group.count; slot++) {
    const rope = slot % ropes.length;
    const way = (Math.floor(slot / ropes.length) + rope) % 2 === 0 ? 1 : -1;
    const x = -way * (HALF + OUTSIDE);
    const own = ropes[rope];
    const y = own === undefined ? group.top : ropeY(own, x);
    enemies.push({
      ...{ kind: "spitter", id: enemies.length + 1, x, y, prevX: x, prevY: y },
      ...{ hitPoints: SPITTER.hitPoints, state: "waiting", stateTicks: 0, gasTicks: 0 },
      delayTicks: ticksOf(0.3 + slot * SPITTER.entryGapSeconds),
      ...{ slot, rope, way, aside: 0, goalX: 0, goalY: 0, aimX: way, aimY: 0 },
    });
  }
}

export function firstSpitterAttack(): SpitterAttack {
  return { ticks: ticksOf(spit.firstSeconds), next: 0, spat: 0, ropes: [], ribbons: [] };
}

/** The ropes come and go: a rope with no spider falls. */
function moveRopes(state: GameState, group: SpitterGroup): void {
  const attack = state.attacks.spitter;
  if (attack.ropes.length === 0) attack.ropes = firstRopes(group);
  const used = new Set(state.enemies.filter(isSpitter).map(({ rope }) => rope));
  const step = TICK_SECONDS / ROPE.inSeconds;
  attack.ropes.forEach((rope, index) => {
    rope.strength = clamp(rope.strength + (used.has(index) ? step : -step), 0, 1);
  });
}

/** The ribbons fly, sink, dry and fall apart. The ribbons of a dead spider dry at once. */
function moveRibbons(state: GameState, events: SimEvent[]): void {
  const attack = state.attacks.spitter;
  if (attack.ribbons.length === 0) return;
  const living = new Set(state.enemies.filter(isSpitter).map(({ id }) => id));
  for (const ribbon of attack.ribbons) {
    ribbon.prevY = ribbon.y;
    ribbon.y -= RIBBON.sink * TICK_SECONDS;
    ribbon.flown = Math.min(ribbon.flown + RIBBON.speed * TICK_SECONDS, ribbon.long);
    ribbon.ticks += 1;
    if (!living.has(ribbon.spider)) ribbon.ticks = Math.max(ribbon.ticks, STICKY_TICKS);
    if (ribbon.ticks === STICKY_TICKS) {
      const middle = cornerOf(ribbon, Math.floor(ribbon.pieces.length / 2));
      events.push({ type: "glue-dry", ...middle });
    }
  }
  attack.ribbons = attack.ribbons.filter(
    ({ ticks, pieces }) => ticks < STICKY_TICKS + DRY_TICKS && pieces.some((left) => left > 0),
  );
}

/** The ropes and the ribbons move, and on its turn, the next spider swells. */
export function startSpitterAttacks(
  state: GameState,
  free: Spitter[],
  group: SpitterGroup,
  events: SimEvent[],
): void {
  moveRopes(state, group);
  moveRibbons(state, events);
  const attack = state.attacks.spitter;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const order = (spider: Spitter) => (spider.slot - attack.next + group.count) % group.count;
  const next = free
    .filter((spider) => spider.state === "walking" && Math.abs(spider.x) < HALF - 40)
    .toSorted((one, other) => order(one) - order(other))[0];
  if (next === undefined) {
    attack.ticks = ticksOf(0.2);
    return;
  }
  attack.next = (next.slot + 1) % group.count;
  attack.ticks = ticksOf(free.length <= spit.fewFrom ? spit.fewSeconds : spit.everySeconds);
  attack.spat += 1;
  next.aside = asideOf(state, attack.spat);
  setGoal(state, next);
  setState(next, "swelling");
  events.push({ type: "glue-swell", x: next.x, y: next.y });
}

/** Each second ribbon goes to a side of Seven, by chance to the left or to the right. */
function asideOf(state: GameState, spat: number): number {
  if (spat % 2 === 1) return 0;
  return (random(state) < 0.5 ? -1 : 1) * SPITTER.aside;
}

/** The end of its next ribbon: a little farther than Seven, or beside him. */
function setGoal(state: GameState, spider: Spitter): void {
  const target = aimPointOf(state, spider);
  const to = { x: target.x + spider.aside, y: target.y };
  aimAt(spider, to);
  const long = clamp(distanceOf(spider, to) + RIBBON.past, RIBBON.least, RIBBON.most);
  spider.goalX = spider.x + spider.aimX * long;
  spider.goalY = spider.y + spider.aimY * long;
}

/** Its walk on the rope: it turns before the edges, and before another spider on the same rope. */
function walkOn(state: GameState, spider: Spitter): void {
  const meets = state.enemies.some(
    (other) =>
      isSpitter(other) &&
      other.id !== spider.id &&
      other.rope === spider.rope &&
      other.state !== "waiting" &&
      Math.abs(other.x - spider.x) < walk.room &&
      Math.sign(other.x - spider.x) === spider.way,
  );
  const atEdge = spider.x * spider.way > HALF - walk.edge;
  if (atEdge || meets) spider.way = spider.way === 1 ? -1 : 1;
  spider.x += spider.way * walk.speed * TICK_SECONDS;
}

/** Moves one spitting spider for one tick. */
export function moveSpitter(
  state: GameState,
  spider: Spitter,
  _group: SpitterGroup,
  events: SimEvent[],
): void {
  const seconds = spider.stateTicks * TICK_SECONDS;
  const rope = state.attacks.spitter.ropes[spider.rope];
  switch (spider.state) {
    case "waiting":
      if (spider.stateTicks >= spider.delayTicks) setState(spider, "walking");
      return;
    case "walking": {
      // It comes in fast, then it walks slowly.
      const outside = Math.abs(spider.x) > HALF - walk.edge && spider.x * spider.way < 0;
      if (outside) spider.x += spider.way * walk.speed * 2.6 * TICK_SECONDS;
      else walkOn(state, spider);
      aimAt(spider, { x: spider.x + spider.way * 100, y: spider.y });
      break;
    }
    case "swelling": {
      if (seconds < swell.seconds * swell.aimPart) {
        // Its aim follows Seven, or the place beside him.
        setGoal(state, spider);
      }
      if (seconds < swell.seconds) break;
      spitRibbon(state, spider, events);
      setState(spider, "spitting");
      break;
    }
    case "spitting":
      if (seconds >= 0.45) setState(spider, "resting");
      break;
    case "resting":
      if (seconds >= SPITTER.restSeconds) setState(spider, "walking");
      break;
  }
  if (rope !== undefined) spider.y = ropeY(rope, spider.x);
}

/** The ribbon starts at its jaws. */
function spitRibbon(state: GameState, spider: Spitter, events: SimEvent[]): void {
  const x = spider.x + spider.aimX * 30;
  const y = spider.y + spider.aimY * 30;
  const long = Math.hypot(spider.goalX - x, spider.goalY - y);
  const count = Math.max(Math.round(long / RIBBON.step), 1);
  state.attacks.spitter.ribbons.push({
    ...{ id: state.nextId, spider: spider.id, x, y, prevY: y },
    turn: Math.atan2(spider.aimY, spider.aimX),
    side: random(state) < 0.5 ? 1 : -1,
    ...{ long: count * RIBBON.step, flown: 0, ticks: 0 },
    pieces: Array.from({ length: count }, () => RIBBON.pieceHitPoints),
  });
  state.nextId += 1;
  events.push({ type: "glue-spit", x, y });
}

/** The corner with the number `index` of a ribbon: the first one is at its start, on its middle line. */
export function cornerOf(
  { x, y, turn, side, pieces }: Omit<GlueRibbon, "prevY">,
  index: number,
): Point {
  const along = index * RIBBON.step;
  // The zigzag opens in its first piece, and it ends on its middle line.
  const aside =
    index === 0 || index === pieces.length ? 0 : (index % 2 === 0 ? -1 : 1) * side * RIBBON.wide;
  return {
    x: x + Math.cos(turn) * along - Math.sin(turn) * aside,
    y: y + Math.sin(turn) * along + Math.cos(turn) * aside,
  };
}

/** The pieces of a ribbon that are in the air: each one with its number and its line. The last one still grows. */
export function piecesOf(ribbon: GlueRibbon): { index: number; line: Line }[] {
  const pieces: { index: number; line: Line }[] = [];
  ribbon.pieces.forEach((left, index) => {
    const part = Math.min(ribbon.flown / RIBBON.step - index, 1);
    if (left <= 0 || part <= 0) return;
    const from = cornerOf(ribbon, index);
    const end = cornerOf(ribbon, index + 1);
    const to = { x: from.x + (end.x - from.x) * part, y: from.y + (end.y - from.y) * part };
    pieces.push({ index, line: { from, to } });
  });
  return pieces;
}

/** How dry a ribbon is, from 0 (sticky, it hurts) to 1 (gone). */
export function drynessOf({ ticks }: GlueRibbon): number {
  return clamp((ticks - STICKY_TICKS) / DRY_TICKS, 0, 1);
}

const isSticky = (ribbon: GlueRibbon): boolean => ribbon.ticks < STICKY_TICKS;

/** The first sticky piece that a circle touches, or null. */
function pieceAt(
  state: GameState,
  { x, y, radius }: Circle,
): { ribbon: GlueRibbon; index: number } | null {
  for (const ribbon of state.attacks.spitter.ribbons) {
    // Far from the whole ribbon: no look at its pieces.
    if (!isSticky(ribbon) || distanceOf(ribbon, { x, y }) > ribbon.long + radius + 60) continue;
    const hit = piecesOf(ribbon).find(
      ({ line }) => distanceToLine(line, { x, y }) < RIBBON.half + radius,
    );
    if (hit !== undefined) return { ribbon, index: hit.index };
  }
  return null;
}

/** A shot that touches a sticky piece stops in it. Enough damage cuts the piece out. Returns true if it took the shot. */
export function catchInGlue(
  state: GameState,
  shot: Circle & { damage: number },
  events: SimEvent[],
): boolean {
  const hit = pieceAt(state, shot);
  if (hit === null) return false;
  cut(hit.ribbon, hit.index, onThing(state, shot.damage), shot, events);
  return true;
}

function cut(
  ribbon: GlueRibbon,
  index: number,
  damage: number,
  at: Point,
  events: SimEvent[],
): void {
  const left = (ribbon.pieces[index] ?? 0) - damage;
  ribbon.pieces[index] = left;
  if (left <= 0) events.push({ type: "glue-cut", x: at.x, y: at.y });
}

/** The bursts of the special weapons and the beam of the burning glass cut all pieces that they reach. */
export function cutGlue(state: GameState, events: SimEvent[]): void {
  const { beam, specialBursts } = state;
  if (beam === null && specialBursts.length === 0) return;
  for (const ribbon of state.attacks.spitter.ribbons) {
    for (const { index, line } of piecesOf(ribbon)) {
      const middle = { x: (line.from.x + line.to.x) / 2, y: (line.from.y + line.to.y) / 2 };
      const burst = specialBursts.some((one) => distanceOf(one, middle) < 130 * one.size);
      const burnt =
        beam !== null &&
        middle.y > beam.fromY &&
        middle.y < beam.toY &&
        Math.abs(middle.x - beam.x) < 40;
      if (burst || burnt) cut(ribbon, index, Infinity, middle, events);
    }
  }
}

/** True if a sticky ribbon touches Seven. */
export function glueHurts(state: GameState): boolean {
  return pieceAt(state, { ...state.player, radius: PLAYER_HIT_RADIUS }) !== null;
}

/** How far its dome is swollen, from 0 to 1. */
export function domeOf(spider: Spitter): number {
  if (spider.state === "swelling")
    return clamp((spider.stateTicks * TICK_SECONDS) / swell.seconds, 0, 1);
  return spider.state === "spitting"
    ? 1 - clamp((spider.stateTicks * TICK_SECONDS) / 0.4, 0, 1)
    : 0;
}

/** True after its aim is fixed: the fine line shows the way of the ribbon. */
export function isAimFixed(spider: Spitter): boolean {
  return (
    spider.state === "swelling" && spider.stateTicks * TICK_SECONDS >= swell.seconds * swell.aimPart
  );
}
