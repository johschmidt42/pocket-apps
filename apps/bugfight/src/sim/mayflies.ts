import { MAYFLY, type MayflyGroup } from "../content/dancers.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Circle, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Attacks, Enemy, GameState, Mayfly } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The mayflies of the pond. They come up out of the water and dance in columns: steeply up, slowly down, each column in its
// own time. The first hit takes only their skin (`moult()`): the empty skin sinks and catches stones. Some fall at the place
// of Seven. The last ones wind together into one ball of light. See `MAYFLY` in `content/dancers.ts`.

/** The number of the columns of a wave. */
const columnsOf = (group: MayflyGroup): number =>
  Math.max(Math.round(group.count / MAYFLY.inColumn), 1);

/** The middle of a column without its sway. */
function columnX(column: number, columns: number): number {
  return columns <= 1 ? 0 : (column / (columns - 1) - 0.5) * MAYFLY.width;
}

/** Adds the mayflies of a wave: column by column, they wait deep in the water under the foot of their dance. */
export function addMayflies(group: MayflyGroup, enemies: Enemy[]): void {
  const columns = columnsOf(group);
  const foot = group.top - MAYFLY.dance.high;
  for (let slot = 0; slot < group.count; slot++) {
    const column = slot % columns;
    const place = Math.floor(slot / columns);
    const x = columnX(column, columns) + (place % 2 === 0 ? -1 : 1) * 22;
    const y = foot - 12 - (place % 3) * 22;
    enemies.push({
      kind: "mayfly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: MAYFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(column * MAYFLY.columnGapSeconds + place * MAYFLY.entryGapSeconds),
      gasTicks: 0,
      column,
      place,
      phase: 0,
      bright: false,
      columnX: columnX(column, columns),
      markX: 0,
      markY: 0,
      aimX: 0,
      aimY: 1,
    });
  }
}

/** The height of the dance at a time in it (in dances): 0 at its foot, 1 at its top. Steeply up, slowly down. */
export function danceHeight(phase: number): number {
  const { up } = MAYFLY.dance;
  const at = phase - Math.floor(phase);
  return at < up ? smooth(at / up) : 1 - smooth((at - up) / (1 - up));
}

/** The place of a mayfly in its dance. */
function inDance(state: GameState, fly: Mayfly, top: number): Point {
  const { dance, sway, swaySeconds, moult } = MAYFLY;
  const phase = fly.phase - fly.place * dance.lag;
  const height = danceHeight(phase);
  const wide = dance.wide * (fly.bright ? moult.wider : 1);
  const turn = 2 * Math.PI * (phase * dance.winds + fly.place * 0.5);
  const drift = Math.sin((2 * Math.PI * state.tick * TICK_SECONDS) / swaySeconds + fly.column);
  return {
    x: fly.columnX + drift * sway + Math.sin(turn) * wide,
    y: top - dance.high * (1 - height),
  };
}

/** It flies after a place: softly, but not faster than its most speed. */
function flyTo(fly: Mayfly, { x, y }: Point): void {
  const dx = (x - fly.x) * MAYFLY.pull;
  const dy = (y - fly.y) * MAYFLY.pull;
  const speed = Math.hypot(dx, dy);
  const part = (speed > MAYFLY.speed ? MAYFLY.speed / speed : 1) * TICK_SECONDS;
  fly.x += dx * part;
  fly.y += dy * part;
}

/** How deep it is in the water: only before it came up. */
export function depthOfMayfly(fly: Mayfly): number {
  if (fly.state !== "rising") return 0;
  return 1 - smooth((fly.stateTicks - ticksOf(MAYFLY.ringSeconds)) / ticksOf(MAYFLY.riseSeconds));
}

/** True while no weapon reaches it: it leaps out of its skin. */
export function isMoulting(fly: Mayfly): boolean {
  return fly.state === "moulting";
}

/** True while its body does not hurt: tired on the water, and on its way back up. */
export function isTired(fly: Mayfly): boolean {
  return fly.state === "resting" || fly.state === "climbing";
}

/** It comes up out of the water: first two rings show the place, then it breaks the surface. */
function rise(fly: Mayfly, events: SimEvent[]): void {
  const ring = ticksOf(MAYFLY.ringSeconds);
  const { x, y, stateTicks } = fly;
  if (stateTicks === 1 || stateTicks === Math.round(ring * 0.5))
    events.push({ type: "water-ring", x, y, size: 0.55 });
  if (stateTicks === ring + ticksOf(MAYFLY.riseSeconds * 0.5))
    events.push({ type: "water-splash", x, y, size: 0.4 });
  if (stateTicks >= ring + ticksOf(MAYFLY.riseSeconds)) {
    // It starts at the foot of the dance and shoots up, also the last one of its column.
    fly.phase = fly.place * MAYFLY.dance.lag;
    setState(fly, "dancing");
  }
}

/** Moves one mayfly for one tick. */
export function moveMayfly(
  state: GameState,
  fly: Mayfly,
  group: MayflyGroup,
  events: SimEvent[],
): void {
  const { dance, moult, fall } = MAYFLY;
  if (fly.state !== "waiting" && fly.state !== "rising")
    fly.phase += (TICK_SECONDS / dance.seconds) * (fly.bright ? moult.faster : 1);
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks >= fly.delayTicks) setState(fly, "rising");
      return;
    case "rising":
      rise(fly, events);
      return;
    case "dancing":
      flyTo(fly, inDance(state, fly, group.top));
      return;
    case "moulting":
      // It leaps up out of its skin.
      fly.y += (moult.leap / moult.seconds) * TICK_SECONDS;
      if (fly.stateTicks >= ticksOf(moult.seconds)) setState(fly, "dancing");
      return;
    case "hanging": {
      // It hangs over its mark, higher than its dance, until it falls.
      const over = clamp(fly.markY + fall.over, 60, FIELD.height / 2 - 50);
      flyTo(fly, { x: fly.markX, y: over });
      if (fly.stateTicks < ticksOf(fall.warnSeconds)) return;
      fly.x = fly.markX;
      setState(fly, "falling");
      return;
    }
    case "falling": {
      // Faster and faster, straight down.
      const speed = fall.speed * Math.min(0.35 + fly.stateTicks / ticksOf(0.3), 1);
      fly.y = Math.max(fly.y - speed * TICK_SECONDS, fly.markY);
      if (fly.y > fly.markY) return;
      events.push({ type: "water-splash", x: fly.x, y: fly.y, size: 0.7 });
      setState(fly, "resting");
      return;
    }
    case "resting":
      if (fly.stateTicks >= ticksOf(fall.restSeconds)) setState(fly, "climbing");
      return;
    case "climbing":
      flyTo(fly, inDance(state, fly, group.top));
      if (fly.stateTicks >= ticksOf(fall.backSeconds)) setState(fly, "dancing");
      return;
    case "gathering":
      flyTo(fly, inBall(state, fly));
      return;
  }
}

/**
 * A hit on a mayfly with its skin: the hit takes only the skin. The skin stays in the air and sinks. Returns true if the skin
 * took the hit. (The ball of light has no skins.)
 */
export function moult(state: GameState, fly: Mayfly, events: SimEvent[]): boolean {
  if (fly.bright) return false;
  shed(state, fly);
  events.push({ type: "mayfly-moult", x: fly.x, y: fly.y });
  setState(fly, "moulting");
  return true;
}

/** It leaves its skin in the air. */
function shed(state: GameState, fly: Mayfly): void {
  const { x, y } = fly;
  fly.bright = true;
  const look = random(state);
  state.attacks.mayfly.skins.push({ x, y, prevX: x, prevY: y, startX: x, age: 0, look });
}

/** A skin melts for this time at its end. */
export const MELT_SECONDS = 1;

/** True while its empty skin still catches stones: on the water, it melts. */
const isFirm = (age: number): boolean => age < ticksOf(MAYFLY.skin.seconds);

/**
 * The skins sink and swing for one tick. A puff of gas breaks them. After the death of the last mayfly, the skins that are
 * left melt soon.
 */
export function moveSkins(state: GameState, events: SimEvent[]): void {
  const { skins } = state.attacks.mayfly;
  const { sink, sway, swaySeconds, radius } = MAYFLY.skin;
  const alone = skins.length > 0 && !state.enemies.some((enemy) => enemy.kind === "mayfly");
  let kept = 0;
  for (const skin of skins) {
    if (alone) skin.age = Math.max(skin.age, ticksOf(MAYFLY.skin.seconds - MELT_SECONDS));
    skin.prevX = skin.x;
    skin.prevY = skin.y;
    skin.age += 1;
    const time = skin.age * TICK_SECONDS;
    skin.x =
      skin.startX +
      Math.sin((2 * Math.PI * time) / swaySeconds + skin.look * 6.28) * sway * Math.min(time, 1);
    skin.y -= sink * TICK_SECONDS;
    const { x, y } = skin;
    if (!isFirm(skin.age) || y < -FIELD.height / 2 - radius) continue;
    if (state.puffs.some((puff) => Math.hypot(puff.x - x, puff.y - y) < puff.radius + radius)) {
      events.push({ type: "skin-tear", x, y });
      continue;
    }
    skins[kept] = skin;
    kept += 1;
  }
  skins.length = kept;
}

/** Breaks all skins that a circle touches. Returns true if there was one. `one`: only the first one. */
function breakSkins(state: GameState, circle: Circle, events: SimEvent[], one = false): boolean {
  const { mayfly } = state.attacks;
  let broken = 0;
  mayfly.skins = mayfly.skins.filter(({ x, y }) => {
    const distance = Math.hypot(x - circle.x, y - circle.y);
    if ((one && broken > 0) || distance > circle.radius + MAYFLY.skin.radius) return true;
    broken += 1;
    events.push({ type: "skin-tear", x, y });
    return false;
  });
  return broken > 0;
}

/** An empty skin catches a stone or a seed: both are gone. */
export function catchInSkin(state: GameState, shot: Circle, events: SimEvent[]): boolean {
  return breakSkins(state, shot, events, true);
}

/** A burst breaks each skin in its circle. */
export function blowSkins(state: GameState, circle: Circle, events: SimEvent[]): void {
  breakSkins(state, circle, events);
}

/** The beam burns at once through all skins in its line: they are too thin to stop it. */
export function burnSkins(
  state: GameState,
  beam: { x: number; fromY: number; toY: number; halfWidth: number },
  events: SimEvent[],
): void {
  const { mayfly } = state.attacks;
  const { radius } = MAYFLY.skin;
  mayfly.skins = mayfly.skins.filter(({ x, y }) => {
    if (Math.abs(x - beam.x) > radius + beam.halfWidth) return true;
    if (y < beam.fromY || y > beam.toY) return true;
    events.push({ type: "skin-tear", x, y });
    return false;
  });
}

/** The start of the attacks of the mayflies, with no skin in the air. */
export function firstMayflies(): Attacks["mayfly"] {
  return { ticks: ticksOf(MAYFLY.firstAttackSeconds), skins: [], ball: null, turned: 0 };
}

/** True while it can fall: it dances, high over the water. */
const canFall = (fly: Mayfly): boolean => fly.state === "dancing" && fly.phase > 0.3;

/** The mark of the fall of a mayfly: the place on the water, or null while it does not fall. */
export function markOfMayfly(fly: Mayfly): Point | null {
  return fly.state === "hanging" || fly.state === "falling" ? { x: fly.markX, y: fly.markY } : null;
}

/** How near the fall is: from 0 (the mark just shows) to 1 (it falls). */
export function warnOfMayfly(fly: Mayfly): number {
  if (fly.state === "falling") return 1;
  return fly.state === "hanging" ? fly.stateTicks / ticksOf(MAYFLY.fall.warnSeconds) : 0;
}

/** The line of its fall, from the second half of its warning on. Null at other times. */
export function fallLine(fly: Mayfly): Heading | null {
  return warnOfMayfly(fly) < 0.5 ? null : { x: fly.markX, y: fly.y, aimX: 0, aimY: -1 };
}

/** The next ones fall: the first one at the place of Seven, the next ones beside him. */
function startFall(state: GameState, free: Mayfly[]): void {
  const attack = state.attacks.mayfly;
  const player = aimPointOf(state, null);
  const { apart } = MAYFLY.fall;
  const edge = FIELD.width / 2 - 40;
  const count = Math.max(Math.floor(free.length / MAYFLY.perFaller), 1);
  // The marks lie side by side. Which one is at Seven changes: the way out is not always the same.
  const first = Math.floor(random(state) * count);
  let before = 0;
  for (let index = 0; index < count; index++) {
    const x = clamp(player.x + (index - first) * apart, -edge, edge);
    // At the side of the field, two marks would lie on one place.
    if (index > 0 && Math.abs(x - before) < apart * 0.6) continue;
    before = x;
    const [next] = free
      .filter(canFall)
      .toSorted((one, other) => Math.abs(one.x - x) - Math.abs(other.x - x));
    if (next === undefined) break;
    next.markX = x;
    next.markY = Math.max(player.y, -FIELD.height / 2 + 40);
    setState(next, "hanging");
  }
  attack.ticks = ticksOf(MAYFLY.attackEverySeconds);
}

/** The place of a mayfly in the ball of light: on one of three tilted circles around its middle. */
function inBall(state: GameState, fly: Mayfly): Point {
  const ball = state.attacks.mayfly.ball ?? { x: 0, y: MAYFLY.ball.height };
  const { radius, turns } = MAYFLY.ball;
  const angle = 2 * Math.PI * (state.attacks.mayfly.turned * turns + fly.id * 0.382);
  const tilt = (fly.id % 3) * 1.05;
  const along = Math.cos(angle) * radius;
  const across = Math.sin(angle) * radius * 0.5;
  return {
    x: ball.x + along * Math.cos(tilt) - across * Math.sin(tilt),
    y: ball.y + along * Math.sin(tilt) + across * Math.cos(tilt),
  };
}

/** The last ones drop their skins and wind together into one ball of light. */
function gather(state: GameState, free: Mayfly[], events: SimEvent[]): void {
  const attack = state.attacks.mayfly;
  const x = free.reduce((sum, fly) => sum + fly.x, 0) / free.length;
  attack.ball = { x, y: MAYFLY.ball.height };
  attack.ticks = ticksOf(MAYFLY.ball.firstSeconds);
  events.push({ type: "mayfly-gather", x, y: MAYFLY.ball.height });
  for (const fly of free) {
    if (!fly.bright) shed(state, fly);
    setState(fly, "gathering");
  }
}

/** The ball of light follows Seven and sends its rings of sparks. */
function moveBall(state: GameState, ball: Point, events: SimEvent[]): void {
  const attack = state.attacks.mayfly;
  const { follow, everySeconds, drops, gap, dropSpeed, dropRadius } = MAYFLY.ball;
  attack.turned += TICK_SECONDS;
  const step = follow * TICK_SECONDS;
  const aim = aimPointOf(state, null);
  ball.x += clamp(aim.x - ball.x, -step, step);
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  attack.ticks = ticksOf(everySeconds);
  events.push({ type: "mayfly-ring", x: ball.x, y: ball.y });
  // A ring of sparks with a gap. The gap is not at Seven, but near him.
  const all = drops + gap;
  const atSeven = Math.atan2(aim.y - ball.y, aim.x - ball.x);
  const side = random(state) < 0.5 ? -1 : 1;
  const start = atSeven + (side * 2.2 * 2 * Math.PI) / all;
  for (let index = 0; index < drops; index++) {
    const angle = start + (2 * Math.PI * (index + (gap + 1) / 2)) / all;
    state.drops.push({
      x: ball.x,
      y: ball.y,
      prevX: ball.x,
      prevY: ball.y,
      speedX: Math.cos(angle) * dropSpeed,
      speedY: Math.sin(angle) * dropSpeed,
      radius: dropRadius,
    });
  }
}

/** One tick of the swarm: its falls, and at the end its ball of light. `free` are the ones that are not wrapped. */
export function moveSwarmOfMayflies(
  state: GameState,
  free: Mayfly[],
  group: MayflyGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.mayfly;
  const all = state.enemies.filter((enemy) => enemy.kind === "mayfly");
  const isInBall = (fly: Mayfly) => fly.state === "gathering";
  if (attack.ball !== null && all.some(isInBall)) {
    if (free.some(isInBall)) moveBall(state, attack.ball, events);
    return;
  }
  // The ball is gone, but mayflies that were in silk can still be there.
  attack.ball = null;
  const last = Math.min(MAYFLY.ball.from, Math.max(Math.floor(group.count / 4), 1));
  // The ones in silk count too: else the ball comes while most of the swarm is still there.
  const ready = free.length === all.length && free.every((fly) => fly.state === "dancing");
  if (free.length > 0 && all.length <= last && ready) {
    gather(state, free, events);
    return;
  }
  if (state.over !== null || free.length === 0 || all.length <= last) return;
  attack.ticks -= 1;
  if (attack.ticks <= 0) startFall(state, free);
}
