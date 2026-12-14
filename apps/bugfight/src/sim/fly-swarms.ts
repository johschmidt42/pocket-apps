import {
  FRUIT_FLY,
  SWARM_ATTACKS,
  type FruitflyGroup,
  type SwarmAttack,
  type SwarmShape,
} from "../content/flies.ts";
import { clamp, smooth } from "./curves.ts";
import { ABOVE_FIELD, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Fruitfly, FlySwarm, GameState } from "./state.ts";

// The clouds of fruit flies. A cloud is one living thing: it rests as a whirl or a winding ribbon, then it makes a shape,
// blinks and attacks. The shape tells the attack: an arrow shoots across the field, a ring with a gap gets tight around
// Seven, a wave sweeps down on his side. `placeInShape()` gives each fly its place in the shape; `fruitflies.ts` flies
// it there. See `FRUIT_FLY` in `content/flies.ts`.

/** The way of a resting cloud: a wide figure of eight. A ribbon flies it faster. */
const WAY = { x: 430, y: 72, turn: 0.55 };
const RIBBON_HURRY = 1.8;
/** The middle of a cloud glides to its way with this part of the distance per second. */
const GLIDE = 2.4;
/** The ring stays in the field: its middle is at most here. */
const RING_AREA = { x: 620, lowest: -250 };
/** The arrow follows the height of Seven between these two. */
const ARROW_HEIGHTS = { lowest: -355, highest: 330 };
/** A frightened cloud flies this far to the sides. */
const FRIGHT_WIDTH = 360;
/** The place of a fly in the order of the cloud glides with this part per second when a fly dies. */
const CLOSE_UP = 6;

/** The place of a cloud on its way after `clock` seconds. */
function wayOf(group: FruitflyGroup, swarm: FlySwarm, clock: number): Point {
  const start = swarm.number * 2.4;
  return {
    x: WAY.x * Math.sin(WAY.turn * clock + start),
    y: group.top + WAY.y * Math.sin(2 * WAY.turn * clock + start),
  };
}

/** A new cloud: it comes in as a ribbon. */
export function createSwarm(number: number, group: FruitflyGroup, count: number): FlySwarm {
  const swarm: FlySwarm = {
    number,
    shape: "ribbon",
    phase: "resting",
    ticks: 0,
    restTicks: ticksOf(FRUIT_FLY.firstAttackSeconds * (1 + number * 0.8)),
    x: 0,
    y: group.top,
    side: number % 2 === 0 ? 1 : -1,
    clock: 0,
    last: null,
    flies: count,
    startCount: count,
    frightened: false,
  };
  const { x, y } = wayOf(group, swarm, 0);
  return { ...swarm, x, y };
}

/** The cloud with this number, or `undefined` before its first tick. */
export function swarmOf(state: GameState, number: number): FlySwarm | undefined {
  return state.attacks.fruitfly.swarms.find((swarm) => swarm.number === number);
}

/** The points of the arrow, from the tail over the tip back to the tail. The tip is (0, 0), and it points right. */
function arrowOutline(): Point[] {
  const { length, head, halfHeight } = FRUIT_FLY.arrow;
  const shaft = halfHeight * 0.3;
  return [
    { x: -length, y: shaft },
    { x: -head, y: shaft },
    { x: -head - 26, y: halfHeight },
    { x: 0, y: 0 },
    { x: -head - 26, y: -halfHeight },
    { x: -head, y: -shaft },
    { x: -length, y: -shaft },
  ];
}

const ARROW = arrowOutline();
const ARROW_LENGTHS = ARROW.slice(1).map((point, index) => {
  const before = ARROW[index] ?? point;
  return Math.hypot(point.x - before.x, point.y - before.y);
});
const ARROW_WAY = ARROW_LENGTHS.reduce((sum, length) => sum + length, 0);

/** The point of the outline of the arrow at the part `part` of its way. */
function onArrow(part: number): Point {
  let left = part * ARROW_WAY;
  for (const [index, length] of ARROW_LENGTHS.entries()) {
    const from = ARROW[index];
    const to = ARROW[index + 1];
    if (from === undefined || to === undefined) break;
    if (left <= length) {
      const share = left / length;
      return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
    }
    left -= length;
  }
  return { x: -FRUIT_FLY.arrow.length, y: 0 };
}

/** The radius of the ring now: wide, then tighter and tighter. */
export function ringRadius(swarm: FlySwarm): number {
  const { radius, tight, closeSeconds } = FRUIT_FLY.ring;
  if (swarm.phase !== "striking") return radius;
  return radius + (tight - radius) * smooth(swarm.ticks / ticksOf(closeSeconds));
}

/** The width of the wall of the wave, with this number of flies. */
export function waveWidth(flies: number): number {
  return Math.min(flies * FRUIT_FLY.wave.flyWidth, FRUIT_FLY.wave.mostWidth);
}

/** The place of a fly in the shape of its cloud at this tick. */
export function placeInShape(
  group: FruitflyGroup,
  swarm: FlySwarm,
  fly: Fruitfly,
  tick: number,
): Point {
  const time = tick * TICK_SECONDS;
  const turn = 2 * Math.PI;
  // Each fly trembles a little in its own rhythm. In the warning, all tremble fast.
  const nervous = swarm.phase === "warning" ? 2.2 : 1;
  const shakeX = Math.sin(time * 7 * nervous + fly.phase * turn) * 5;
  const shakeY = Math.cos(time * 6 * nervous + fly.depth * turn) * 5;
  const aside = (fly.depth - 0.5) * 2;
  switch (swarm.shape) {
    case "whirl": {
      const { radius, turns } = FRUIT_FLY.whirl;
      // The disk gets smaller with its flies. It breathes, and it is never round: it turns as a swarm of starlings.
      const size = radius * Math.sqrt(swarm.flies / 55) * (1 + 0.14 * Math.sin(time * 1.7));
      const angle = turn * (fly.phase + time * turns * (1.25 - 0.5 * fly.depth));
      const far = size * Math.sqrt(0.06 + 0.94 * fly.depth);
      const lean = time * 0.6;
      const x = Math.cos(angle) * far * 1.3;
      const y = Math.sin(angle) * far * 0.72;
      return {
        x: swarm.x + x * Math.cos(lean) - y * Math.sin(lean) + shakeX,
        y: swarm.y + x * Math.sin(lean) + y * Math.cos(lean) + shakeY,
      };
    }
    case "ribbon": {
      // Each fly follows the one before it on the way of the cloud, in soft waves.
      const { lagSeconds } = FRUIT_FLY.ribbon;
      const head = wayOf(group, swarm, swarm.clock);
      const own = wayOf(group, swarm, swarm.clock - fly.part * lagSeconds * RIBBON_HURRY);
      // Across its way, the ribbon is wide: the flies lie beside each other.
      const wave = Math.sin(fly.part * 8 - time * 5) * 34 * Math.min(fly.part * 3, 1);
      return {
        x: swarm.x + own.x - head.x + (fly.phase - 0.5) * 50 + shakeX,
        y: swarm.y + own.y - head.y + wave + aside * 38 + shakeY,
      };
    }
    case "ball": {
      const angle = turn * (fly.phase + time * 1.5);
      const far = FRUIT_FLY.fright.radius * Math.sqrt(0.15 + 0.85 * fly.depth);
      return {
        x: swarm.x + Math.cos(angle) * far + shakeX * 1.5,
        y: swarm.y + Math.sin(angle) * far + shakeY * 1.5,
      };
    }
    case "arrow": {
      const point = onArrow(fly.part);
      return {
        x: swarm.x + point.x * swarm.side + shakeX * 0.4,
        y: swarm.y + point.y + shakeY * 0.4,
      };
    }
    case "ring": {
      const { gap, gatherSeconds } = FRUIT_FLY.ring;
      // The arms start at the top and close down along both sides of him. The gap is at the side `swarm.side`.
      const top = Math.PI / 2;
      const end = gap / 2 + fly.part * (turn - gap);
      const closed =
        swarm.phase === "gathering" ? smooth((swarm.ticks / ticksOf(gatherSeconds)) * 1.15) : 1;
      const angle = top + (end - top) * closed;
      const radius = ringRadius(swarm);
      const far = radius + aside * Math.min(radius * 0.4, 9);
      return {
        x: swarm.x + Math.cos(angle) * far * swarm.side + shakeX * 0.4,
        y: swarm.y + Math.sin(angle) * far + shakeY * 0.4,
      };
    }
    case "wave": {
      const width = waveWidth(swarm.flies);
      // The open end curls forward, as the top of a wave.
      const curl = Math.max(fly.part - 0.84, 0) / 0.16;
      const ripple = Math.sin(fly.part * 16 - time * 7) * 13;
      return {
        x: swarm.side * (width * (fly.part - curl * curl * 0.05) - FIELD.width / 2) + shakeX * 0.4,
        y:
          swarm.y +
          Math.sin(Math.PI * fly.part) * 46 +
          ripple -
          curl * curl * 78 +
          aside * 7 +
          shakeY * 0.4,
      };
    }
  }
}

/** The next attack: any but the last one. */
function nextAttack(state: GameState, swarm: FlySwarm): SwarmAttack {
  const choices = SWARM_ATTACKS.filter((attack) => attack !== swarm.last);
  return choices[Math.floor(random(state) * choices.length)] ?? "arrow";
}

function enter(swarm: FlySwarm, phase: FlySwarm["phase"]): void {
  swarm.phase = phase;
  swarm.ticks = 0;
}

/** The cloud rests: it whirls or winds through the upper part of the field. */
function rest(state: GameState, swarm: FlySwarm): void {
  const [from = 0, to = 0] = FRUIT_FLY.restSeconds;
  swarm.shape = random(state) < 0.5 ? "whirl" : "ribbon";
  swarm.restTicks = ticksOf(from + (to - from) * random(state));
  enter(swarm, "resting");
}

/** The cloud starts to make the shape of its next attack. */
function gather(state: GameState, swarm: FlySwarm, events: SimEvent[]): void {
  const { player } = state;
  const shape = nextAttack(state, swarm);
  swarm.shape = shape;
  swarm.last = shape;
  switch (shape) {
    case "arrow":
      // From the side that is farther from him.
      swarm.side = player.x >= 0 ? 1 : -1;
      swarm.x = -swarm.side * FRUIT_FLY.arrow.startX;
      swarm.y = clamp(player.y, ARROW_HEIGHTS.lowest, ARROW_HEIGHTS.highest);
      break;
    case "ring":
      // The gap is at the side with more room.
      swarm.side = player.x >= 0 ? -1 : 1;
      followWithRing(state, swarm, 1);
      break;
    case "wave":
      // The wall is on his side, its open end on the other one.
      swarm.side = player.x >= 0 ? -1 : 1;
      swarm.x = 0;
      swarm.y = FRUIT_FLY.wave.top;
      break;
  }
  enter(swarm, "gathering");
  events.push({ type: "swarm-form", shape, x: swarm.x, y: swarm.y });
}

/** The middle of the ring goes after Seven by a part of the way. */
function followWithRing({ player }: GameState, swarm: FlySwarm, part: number): void {
  const x = clamp(player.x, -RING_AREA.x, RING_AREA.x);
  const y = Math.max(player.y, RING_AREA.lowest);
  swarm.x += (x - swarm.x) * part;
  swarm.y += (y - swarm.y) * part;
}

/** Over the bottom edge, the flies of a wave come back from the top: they do not slide across the picture. */
function backOverTheTop(swarm: FlySwarm, flies: Fruitfly[]): void {
  for (const fly of flies) {
    if (fly.y > -FIELD.height / 2) continue;
    fly.y = ABOVE_FIELD + fly.depth * 120;
    fly.prevX = fly.x;
    fly.prevY = fly.y;
    fly.speedY = -FRUIT_FLY.wave.speed;
    fly.speedX = 0;
  }
  swarm.x = clamp(-swarm.side * 300, -WAY.x, WAY.x);
  swarm.y = ABOVE_FIELD;
}

/** One tick of the attack of a cloud. Returns true at its end. */
function strike(swarm: FlySwarm, flies: Fruitfly[]): boolean {
  const { arrow, ring, wave } = FRUIT_FLY;
  switch (swarm.shape) {
    case "arrow":
      swarm.x += swarm.side * arrow.speed * TICK_SECONDS;
      return swarm.x * swarm.side > arrow.startX + 110;
    case "ring":
      return swarm.ticks >= ticksOf(ring.closeSeconds + ring.holdSeconds);
    case "wave":
      swarm.y -= wave.speed * TICK_SECONDS;
      if (swarm.y > -FIELD.height / 2 - 130) return false;
      backOverTheTop(swarm, flies);
      return true;
    case "whirl":
    case "ribbon":
    case "ball":
      return true;
  }
}

/** The times of the shapes of an attack. */
const TIMES: Record<SwarmAttack, { gatherSeconds: number; warnSeconds: number }> = {
  arrow: FRUIT_FLY.arrow,
  ring: FRUIT_FLY.ring,
  wave: FRUIT_FLY.wave,
};

const timesOf = (shape: SwarmShape) =>
  shape === "arrow" || shape === "ring" || shape === "wave"
    ? TIMES[shape]
    : { gatherSeconds: 0, warnSeconds: 0 };

/** Few flies are left: they are frightened and flee into a tight whirl. They attack no more. */
function frighten(swarm: FlySwarm, flies: Fruitfly[]): void {
  swarm.frightened = true;
  swarm.shape = "ball";
  swarm.phase = "resting";
  swarm.ticks = 0;
  // The ball starts where the flies are.
  swarm.x = flies.reduce((sum, fly) => sum + fly.x, 0) / flies.length;
  swarm.y = Math.max(flies.reduce((sum, fly) => sum + fly.y, 0) / flies.length, 0);
}

/** A frightened cloud flies slowly from side to side, high over Seven. */
function flutter(swarm: FlySwarm): void {
  const { speed, height } = FRUIT_FLY.fright;
  if (swarm.x > FRIGHT_WIDTH) swarm.side = -1;
  if (swarm.x < -FRIGHT_WIDTH) swarm.side = 1;
  swarm.x += swarm.side * speed * TICK_SECONDS;
  swarm.y += (height + 40 * Math.sin(swarm.clock * 2) - swarm.y) * GLIDE * TICK_SECONDS;
}

/** Moves a cloud for one tick. `busy`: another cloud attacks now. */
function moveSwarm(
  state: GameState,
  swarm: FlySwarm,
  flies: Fruitfly[],
  group: FruitflyGroup,
  busy: boolean,
  events: SimEvent[],
): void {
  const { fright } = FRUIT_FLY;
  swarm.ticks += 1;
  swarm.clock += TICK_SECONDS * (swarm.shape === "ribbon" ? RIBBON_HURRY : 1);
  const few = Math.max(swarm.startCount * fright.part, fright.count);
  // An attack that runs goes to its end.
  if (!swarm.frightened && swarm.phase === "resting" && flies.length <= few) frighten(swarm, flies);
  if (swarm.frightened) {
    flutter(swarm);
    return;
  }
  const { gatherSeconds, warnSeconds } = timesOf(swarm.shape);
  switch (swarm.phase) {
    case "resting": {
      const { x, y } = wayOf(group, swarm, swarm.clock);
      swarm.x += (x - swarm.x) * GLIDE * TICK_SECONDS;
      swarm.y += (y - swarm.y) * GLIDE * TICK_SECONDS;
      if (swarm.ticks >= swarm.restTicks && !busy && state.over === null)
        gather(state, swarm, events);
      return;
    }
    case "gathering":
      if (swarm.shape === "arrow") {
        const y = clamp(state.player.y, ARROW_HEIGHTS.lowest, ARROW_HEIGHTS.highest);
        swarm.y += (y - swarm.y) * 5 * TICK_SECONDS;
      }
      if (swarm.shape === "ring") followWithRing(state, swarm, 4 * TICK_SECONDS);
      if (swarm.ticks < ticksOf(gatherSeconds)) return;
      enter(swarm, "warning");
      events.push({ type: "swarm-warn", x: swarm.x, y: swarm.y });
      return;
    case "warning":
      if (swarm.ticks < ticksOf(warnSeconds)) return;
      enter(swarm, "striking");
      events.push({ type: "swarm-strike", x: swarm.x, y: swarm.y });
      return;
    case "striking":
      if (strike(swarm, flies)) rest(state, swarm);
      return;
  }
}

/**
 * Moves all clouds for one tick, and gives each fly its place in the order of its cloud. `free` are the flies that are
 * not wrapped. Only one cloud attacks at a time. A cloud gets its record with its first tick.
 */
export function moveSwarms(
  state: GameState,
  free: Fruitfly[],
  group: FruitflyGroup,
  events: SimEvent[],
): void {
  const { swarms } = state.attacks.fruitfly;
  const clouds = new Map<number, Fruitfly[]>();
  for (const fly of free) {
    const flies = clouds.get(fly.swarm);
    if (flies === undefined) clouds.set(fly.swarm, [fly]);
    else flies.push(fly);
  }
  for (const [number, flies] of clouds) {
    let swarm = swarmOf(state, number);
    if (swarm === undefined) {
      swarm = createSwarm(number, group, flies.length);
      swarms.push(swarm);
    }
    flies.forEach((fly, index) => {
      const wanted = (index + 0.5) / flies.length;
      fly.part += (wanted - fly.part) * CLOSE_UP * TICK_SECONDS;
    });
    swarm.flies = flies.length;
    const busy = swarms.some((other) => other.number !== number && other.phase !== "resting");
    moveSwarm(state, swarm, flies, group, busy, events);
  }
  // A cloud without flies is gone.
  state.attacks.fruitfly.swarms = swarms.filter((swarm) => clouds.has(swarm.number));
}
