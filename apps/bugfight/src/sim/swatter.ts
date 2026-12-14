import {
  LAZY_FLY,
  SWATTER,
  type FlyGroup,
  type Swat,
  type SwatterGroup,
  type SwatTool,
} from "../content/swatter.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type GameState, type LazyFly, type SwatNow } from "./state.ts";

// The fly swatter ("Die Fliegenklatsche"): a hazard level of the picnic. The shadow of a swatter follows Seven, stops and
// gets dark, then the swatter slams down. It squashes the lazy flies under it, and it costs Seven a spot. He is safe out
// of it and in its round hole. The level ends after the last stroke: it breaks the swatter. See `SWATTER` in
// `content/swatter.ts`.

/** The seconds since the level started. */
function swatterSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** A wave of the fly swatter has no enemies at its start: the flies come on time. */
export function addFlies(): void {
  // Nothing to add.
}

/** The first state of the level: the first stroke and the first group of flies are next. */
export function firstSwatterAttack(): GameState["attacks"]["lazyfly"] {
  return { nextFlies: 0, nextSwat: 0, swats: [], spare: false, toCome: 0, brokenTicks: null };
}

/** The strokes that are over the field now. */
export function swatsOf(state: GameState): SwatNow[] {
  return state.wave.swatter === undefined ? [] : state.attacks.lazyfly.swats;
}

/** The whole time of the level: until the broken swatter lay there for a moment. */
export function swatterLength({ swats }: SwatterGroup): number {
  return (
    Math.max(0, ...swats.map(({ at, follow, lock }) => at + follow + lock)) + SWATTER.endSeconds
  );
}

/** True until the last stroke is over: the level is not won before. */
export function isSwatterComing(state: GameState): boolean {
  const { swatter } = state.wave;
  if (swatter === undefined) return false;
  const { nextSwat, nextFlies, swats, brokenTicks } = state.attacks.lazyfly;
  if (nextSwat < swatter.swats.length || nextFlies < swatter.flies.length) return true;
  return brokenTicks === null ? swats.length > 0 : brokenTicks < ticksOf(SWATTER.endSeconds);
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without a fly swatter. */
export function swatterPart(state: GameState): number {
  const { swatter } = state.wave;
  return swatter === undefined ? 0 : Math.min(swatterSeconds(state) / swatterLength(swatter), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsSwatterHint(state: GameState): boolean {
  return state.wave.swatter !== undefined && swatterSeconds(state) < SWATTER.hintSeconds;
}

/** The direction from the head of a swatter to the hand. */
export function handWay(turn: number): Point {
  return { x: Math.sin(turn), y: -Math.cos(turn) };
}

/** A place of the field, seen from the middle of the head: `y` goes away from the hand. */
export function onHead({ x, y, swat }: SwatNow, at: Point): Point {
  const cos = Math.cos(swat.turn);
  const sin = Math.sin(swat.turn);
  return { x: (at.x - x) * cos + (at.y - y) * sin, y: (at.y - y) * cos - (at.x - x) * sin };
}

/** A place on the head, in the field. */
export function inField({ x, y, swat }: Pick<SwatNow, "x" | "y" | "swat">, on: Point): Point {
  const cos = Math.cos(swat.turn);
  const sin = Math.sin(swat.turn);
  return { x: x + on.x * cos - on.y * sin, y: y + on.x * sin + on.y * cos };
}

/** The size of a swatter: the last one swings wide. */
export function swatSize(swat: Swat): number {
  return swat.move === "last" ? SWATTER.lastSize : 1;
}

/** The sides of the area that a tool hits, from the middle of its head: a swatter is a plate, the newspaper is a bar. */
export function swatArea(swat: Swat): { half: number; low: number; high: number } {
  if (swat.tool === "paper") {
    const { half, beyond, length } = SWATTER.paper;
    return { half, low: beyond - length, high: beyond };
  }
  const { width, height } = SWATTER.head;
  const size = swatSize(swat);
  return { half: (width / 2) * size, low: (-height / 2) * size, high: (height / 2) * size };
}

/** The round hole of a swatter, from the middle of its head. The newspaper has none. */
export function swatHole(swat: Swat): { x: number; y: number; radius: number } | null {
  if (swat.tool === "paper") return null;
  const { x, y, radius } = SWATTER.head.hole;
  const size = swatSize(swat);
  // The hole of the green swatter is on the other side.
  return { x: x * size * (swat.tool === "green" ? -1 : 1), y: y * size, radius: radius * size };
}

/** True if a circle at this place is under the tool, and not in its hole. */
export function underSwat(now: SwatNow, at: Point, radius: number): boolean {
  const { half, low, high } = swatArea(now.swat);
  const on = onHead(now, at);
  if (Math.abs(on.x) > half + radius || on.y < low - radius || on.y > high + radius) return false;
  const hole = swatHole(now.swat);
  if (hole === null || now.swat.move === "sweep") return true;
  return Math.hypot(on.x - hole.x, on.y - hole.y) > hole.radius - SWATTER.holeEdge;
}

/** True while the tool hits what is under it. */
export function isSwatHitting({ phase, ticks }: SwatNow): boolean {
  return phase === "sweep" || (phase === "down" && ticks <= ticksOf(SWATTER.slam.hurtSeconds));
}

/** True if the swatter or the newspaper hits Seven now. */
export function swatterHurts(state: GameState): boolean {
  return swatsOf(state).some(
    (now) => isSwatHitting(now) && underSwat(now, state.player, PLAYER_HIT_RADIUS * 0.6),
  );
}

/** The food with the most flies on it, or the first one. */
export function fullestFood(state: GameState): Point {
  const counts = SWATTER.food.map(
    (_, index) =>
      state.enemies.filter(
        (enemy) => enemy.kind === "lazyfly" && enemy.state === "sitting" && enemy.food === index,
      ).length,
  );
  return SWATTER.food[counts.indexOf(Math.max(...counts))] ?? { x: 0, y: 0 };
}

/** The place that the shadow of a stroke wants now. */
function aimOf(state: GameState, now: SwatNow): Point {
  const { swat, aim } = now;
  if (swat.aim === "flies") return aim;
  const { x, y, perSecond } = SWATTER.sway;
  const turn = swatterSeconds(state) * perSecond * 2 * Math.PI;
  // The hand is not steady, but the last stroke is.
  const steady = swat.move === "last" ? 0 : 1;
  return {
    x: state.player.x + Math.sin(turn + now.index) * x * steady,
    y: state.player.y + Math.cos(turn * 1.3 + now.index * 2) * y * steady,
  };
}

/** A new stroke: its shadow comes from the side of the hand, or from the place where the same tool hit just before. */
function newSwat(state: GameState, swat: Swat, index: number, last: SwatNow | undefined): SwatNow {
  const way = handWay(swat.turn);
  const aim = swat.aim === "flies" ? fullestFood(state) : { x: state.player.x, y: state.player.y };
  const { fromOut } = SWATTER;
  const from =
    swat.move === "sweep"
      ? { x: Math.sign(way.x) * sweepStart(swat), y: last?.y ?? aim.y }
      : (last ?? { x: aim.x + way.x * fromOut, y: aim.y + way.y * fromOut });
  return {
    index,
    swat,
    aim,
    ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
    phase: "follow",
    ticks: 0,
    hits: 0,
  };
}

/** A sweep starts here: only the rim of the head looks into the field. */
function sweepStart(swat: Swat): number {
  return FIELD.width / 2 + swatArea(swat).high - 50;
}

/** The speed of a stroke that follows its aim: fast from far away, softer near to it. */
function chase(now: SwatNow, aim: Point): void {
  const { rate, speed } = SWATTER.chase;
  const dx = aim.x - now.x;
  const dy = aim.y - now.y;
  const far = Math.hypot(dx, dy);
  if (far < 0.01) return;
  // A stroke from out of the field is there in time, also with a short follow.
  const left = Math.max(ticksOf(now.swat.follow) - now.ticks, 1) * TICK_SECONDS;
  const wanted = Math.max(Math.min(far * rate, speed), (far - 130) / left);
  const part = Math.min((wanted * TICK_SECONDS) / far, 1);
  now.x += dx * part;
  now.y += dy * part;
}

function setPhase(now: SwatNow, phase: SwatNow["phase"]): void {
  now.phase = phase;
  now.ticks = 0;
}

/** Moves a stroke for one tick. Returns false when it is over. */
function moveSwat(state: GameState, now: SwatNow, events: SimEvent[]): boolean {
  const { swat } = now;
  now.prevX = now.x;
  now.prevY = now.y;
  now.ticks += 1;
  switch (now.phase) {
    case "follow": {
      const aim = aimOf(state, now);
      if (swat.move === "sweep") {
        const { most } = SWATTER.sweep;
        chase(now, { x: now.x, y: clamp(aim.y, -most, most) });
      } else chase(now, aim);
      if (now.ticks < ticksOf(swat.follow)) return true;
      setPhase(now, "lock");
      events.push({ type: "swat-mark", x: now.x, y: now.y });
      return true;
    }
    case "lock":
      if (now.ticks < ticksOf(swat.lock)) return true;
      if (swat.move === "sweep") {
        setPhase(now, "sweep");
        events.push({ type: "swat-sweep", x: now.x, y: now.y });
        return true;
      }
      setPhase(now, "down");
      events.push({
        type: "swat-slam",
        x: now.x,
        y: now.y,
        tool: swat.tool,
        last: swat.move === "last",
      });
      squash(state, now, events);
      scare(state, now);
      if (swat.move === "last") {
        state.attacks.lazyfly.brokenTicks = 0;
        events.push({ type: "swat-broken", x: now.x, y: now.y });
      }
      return true;
    case "down":
      // The broken swatter stays.
      if (swat.move === "last" || now.ticks < ticksOf(SWATTER.slam.lieSeconds)) return true;
      setPhase(now, "lift");
      return true;
    case "lift":
      return now.ticks < ticksOf(SWATTER.slam.liftSeconds);
    case "sweep": {
      const way = -Math.sign(handWay(swat.turn).x);
      now.x += way * SWATTER.sweep.speed * TICK_SECONDS;
      squash(state, now, events);
      return now.x * way < sweepStart(swat) + swatArea(swat).high + 60;
    }
  }
}

/** The tool hits all flies under it: each one gives its pollen, more for each further one of the same stroke. */
function squash(state: GameState, now: SwatNow, events: SimEvent[]): void {
  const { shot, squashed, most } = SWATTER.pollen;
  const dead = state.enemies.filter(
    (enemy): enemy is LazyFly => enemy.kind === "lazyfly" && underSwat(now, enemy, 8),
  );
  if (dead.length === 0) return;
  const gone = new Set(dead.map(({ id }) => id));
  state.enemies = state.enemies.filter(({ id }) => !gone.has(id));
  for (const { id, x, y } of dead) {
    now.hits += 1;
    const others = state.enemies.filter(({ kind }) => kind === "lazyfly").length;
    const spare = openGrains(state) - (others + state.attacks.lazyfly.toCome) * shot;
    const wanted = Math.min(squashed + now.hits - 1, most);
    dropPollen(state, x, y, Math.max(Math.min(wanted, spare), shot));
    events.push({ type: "fly-squashed", id, x, y, count: now.hits });
  }
}

/** The stroke scares the flies beside it: they fly to another food. */
function scare(state: GameState, now: SwatNow): void {
  for (const enemy of state.enemies) {
    if (enemy.kind !== "lazyfly" || enemy.state !== "sitting") continue;
    if (underSwat(now, enemy, SWATTER.fly.scare)) flyOn(state, enemy);
  }
}

/**
 * The level for one tick (`startAttacks` of the kind "lazyfly"): the flies and the strokes come on time, and the strokes
 * move. After the last stroke, the flies that live fly away.
 */
export function swatterSwings(
  state: GameState,
  _free: LazyFly[],
  group: SwatterGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.lazyfly;
  const gone = FIELD.height / 2 + LAZY_FLY.radius * 2;
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "lazyfly" || enemy.state !== "leaving" || enemy.y < gone,
  );
  if (director.brokenTicks !== null) director.brokenTicks += 1;
  const over = director.swats.filter((now) => !moveSwat(state, now, events));
  director.swats = director.swats.filter((now) => !over.includes(now));
  if (state.over !== null) return;
  // The hit of this stroke on Seven counted in the tick before (`playerHits()`).
  if (state.player.safeTicks > 0 && swatterHurts(state)) director.spare = true;
  const now = swatterSeconds(state);
  for (;;) {
    const next = group.swats[director.nextSwat];
    if (next === undefined || next.at > now) break;
    const spared = director.spare && next.aim === "seven" && next.move !== "last";
    const swat: Swat = spared ? { ...next, aim: "flies" } : next;
    if (spared) director.spare = false;
    director.swats.push(newSwat(state, swat, director.nextSwat, lastPlaceOf(state, swat.tool)));
    director.nextSwat += 1;
  }
  for (;;) {
    const flies = group.flies[director.nextFlies];
    if (flies === undefined || flies.at > now) break;
    addGroup(state, flies);
    director.nextFlies += 1;
  }
  director.toCome = group.flies
    .slice(director.nextFlies)
    .reduce((sum, { count }) => sum + count, 0);
  if (director.brokenTicks === null) return;
  for (const enemy of state.enemies) {
    if (enemy.kind === "lazyfly" && enemy.state !== "leaving") setFly(enemy, "leaving");
  }
}

/** The same tool, while it lies or goes up after a slam: the next stroke starts there. */
function lastPlaceOf(state: GameState, tool: SwatTool): SwatNow | undefined {
  return state.attacks.lazyfly.swats.find(
    ({ swat, phase }) => swat.tool === tool && (phase === "down" || phase === "lift"),
  );
}

/** A group of flies over the nearer side of the field: they come one after the other. */
function addGroup(state: GameState, { food, count }: FlyGroup): void {
  const place = SWATTER.food[food] ?? { x: 0, y: 0 };
  const side = place.x >= 0 ? 1 : -1;
  for (let number = 0; number < count; number++) {
    const x = side * (FIELD.width / 2 + 50 + number * 62);
    const y = place.y + 90 - random(state) * 160;
    const fly: LazyFly = {
      id: state.nextId,
      kind: "lazyfly",
      ...{ x, y, prevX: x, prevY: y },
      hitPoints: LAZY_FLY.hitPoints,
      state: "flying",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ aimX: -side, aimY: 0 },
      food,
      ...seatAt(state, food),
      sitTicks: 0,
    };
    state.enemies.push(fly);
    state.nextId += 1;
  }
}

/** A free place on a food, not on top of another fly. */
function seatAt(state: GameState, food: number): { seatX: number; seatY: number } {
  const middle = SWATTER.food[food] ?? { x: 0, y: 0 };
  let best = { seatX: middle.x, seatY: middle.y };
  let widest = -1;
  for (let round = 0; round < 5; round++) {
    const angle = random(state) * 2 * Math.PI;
    const far = SWATTER.fly.seats * (0.45 + 0.55 * random(state));
    const seat = {
      seatX: middle.x + Math.cos(angle) * far,
      seatY: middle.y + Math.sin(angle) * far,
    };
    const room = Math.min(
      ...state.enemies.map((enemy) =>
        enemy.kind === "lazyfly"
          ? Math.hypot(enemy.seatX - seat.seatX, enemy.seatY - seat.seatY)
          : 400,
      ),
      400,
    );
    if (room <= widest) continue;
    widest = room;
    best = seat;
  }
  return best;
}

function setFly(fly: LazyFly, next: LazyFly["state"]): void {
  fly.state = next;
  fly.stateTicks = 0;
}

/** A fly starts to another food. */
function flyOn(state: GameState, fly: LazyFly): void {
  const count = SWATTER.food.length;
  fly.food = (fly.food + 1 + Math.floor(random(state) * (count - 1))) % count;
  Object.assign(fly, seatAt(state, fly.food));
  setFly(fly, "flying");
}

/** Moves a lazy fly for one tick: it flies to its food in soft curves, sits there, and flies on. */
export function moveLazyFly(state: GameState, fly: LazyFly): void {
  const { speed, weave, sitSeconds, fleeSpeed } = SWATTER.fly;
  switch (fly.state) {
    case "flying": {
      const dx = fly.seatX - fly.x;
      const dy = fly.seatY - fly.y;
      const far = Math.hypot(dx, dy);
      if (far < 8) {
        const { least, most } = sitSeconds;
        fly.sitTicks = ticksOf(least + (most - least) * random(state));
        setFly(fly, "sitting");
        return;
      }
      const turn = fly.stateTicks * TICK_SECONDS * weave.perSecond * 2 * Math.PI + fly.id * 1.3;
      // Near to its place, it goes straight and slower.
      const curve = Math.sin(turn) * weave.width * clamp((far - 40) / 200, 0, 1);
      const way = { x: dx - (dy / far) * curve, y: dy + (dx / far) * curve };
      const length = Math.hypot(way.x, way.y);
      const pace = Math.min(speed * clamp(far / 120, 0.4, 1) * TICK_SECONDS, far);
      turnFly(fly, { x: way.x / length, y: way.y / length });
      fly.x += fly.aimX * pace;
      fly.y += fly.aimY * pace;
      return;
    }
    case "sitting":
      if (fly.stateTicks >= fly.sitTicks) flyOn(state, fly);
      return;
    case "leaving": {
      const side = Math.sin(fly.stateTicks * TICK_SECONDS * 9 + fly.id) * 0.5;
      turnFly(fly, { x: side, y: 1 });
      fly.x += side * fleeSpeed * TICK_SECONDS;
      fly.y += fleeSpeed * TICK_SECONDS;
      return;
    }
  }
}

/** The head of a fly turns softly to its way. */
function turnFly(fly: LazyFly, way: Point): void {
  const x = fly.aimX + (way.x - fly.aimX) * 0.12;
  const y = fly.aimY + (way.y - fly.aimY) * 0.12;
  const length = Math.hypot(x, y);
  if (length < 0.01) return;
  fly.aimX = x / length;
  fly.aimY = y / length;
}

/** A shot fly drops its one grain. */
export function lazyFlyDied(state: GameState, { x, y }: LazyFly): void {
  dropPollen(state, x, y, SWATTER.pollen.shot);
}
