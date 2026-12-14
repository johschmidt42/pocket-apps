import {
  COAL,
  type CoalStuff,
  type FossilName,
  type LumpBody,
  type LumpSize,
} from "../content/coal.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Lump } from "./state.ts";

// The lumps of the coal chute (`coal.ts`): how they roll, bounce and break. A lump breaks across the way of the stone that
// hit it: its pieces fly to the left and to the right of this way, never back at Seven. A stone beside its middle pushes the
// pieces to the other side: the player decides where they go.

const FRESH_TICKS = ticksOf(COAL.freshSeconds);
const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };
/** A bounce over this speed is loud. */
const LOUD = 70;

export const isLump = (enemy: Enemy): enemy is Lump => enemy.kind === "lump";

export const lumpsOf = (state: GameState): Lump[] => state.enemies.filter(isLump);

/** The rock: nothing breaks it, and nothing moves it. */
export const isRock = ({ stuff }: Pick<Lump, "stuff">): boolean => stuff === "rock";

/** The numbers of a lump of its stuff and its size. The block gets smaller each time it loses lumps at its sides. */
export function lumpBodyOf({ stuff, size, shed }: Pick<Lump, "stuff" | "size" | "shed">): LumpBody {
  if (stuff !== "coal") return COAL.others[stuff];
  const body = COAL.sizes[size];
  return shed === 0 ? body : { ...body, radius: body.radius * (1 - COAL.block.shrink * shed) };
}

/** A new lump at this place with this speed. */
export function newLump(
  state: GameState,
  look: { stuff: CoalStuff; size: LumpSize; fossil: FossilName | null },
  { x, y, speedX, speedY }: Point & { speedX: number; speedY: number },
  fresh: boolean,
): Lump {
  const id = state.nextId;
  state.nextId += 1;
  return {
    id,
    kind: "lump",
    ...look,
    ...{ x, y, prevX: x, prevY: y, speedX, speedY },
    hitPoints: lumpBodyOf({ ...look, shed: 0 }).hitPoints,
    state: "rolling",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    freshTicks: fresh ? FRESH_TICKS : 0,
    fuseTicks: look.stuff === "briquette" ? ticksOf(COAL.briquette.fuseSeconds) : 0,
    struck: null,
    shed: 0,
    last: false,
    crushed: false,
  };
}

/** The slope pulls a lump down for this time, and it goes back to its own speed. */
function roll(
  lump: { speedX: number; speedY: number },
  speed: number,
  slope: number,
  seconds: number,
): void {
  lump.speedY -= slope * seconds;
  const now = Math.hypot(lump.speedX, lump.speedY);
  if (now <= speed) return;
  const slower = 1 - (1 - speed / now) * COAL.calm * seconds;
  lump.speedX *= slower;
  lump.speedY *= slower;
}

/** The ways that a lump tries when it aims: up to 80 degrees off the straight way, with the steps of its look ahead. */
const AIM = { most: 1.4, ways: 29, steps: 90, seconds: 0.07 };

/**
 * The way out of the chute on which a lump comes nearest to this place, in radians. The slope bends its way: a lump that
 * rolls at Seven from the side starts higher than he is.
 */
export function aimOf(
  from: Point,
  goal: Point,
  { straight, speed, fast }: { straight: number; speed: number; fast: number },
): number {
  let best = straight;
  let least = Infinity;
  for (let way = 0; way < AIM.ways; way++) {
    const turn = straight + AIM.most * ((2 * way) / (AIM.ways - 1) - 1);
    const lump = { ...from, speedX: Math.cos(turn) * fast, speedY: Math.sin(turn) * fast };
    for (let step = 0; step < AIM.steps; step++) {
      roll(lump, speed, COAL.slope, AIM.seconds);
      lump.x += lump.speedX * AIM.seconds;
      lump.y += lump.speedY * AIM.seconds;
      // A little later is as good as a little beside.
      const miss = distanceOf(lump, goal) + step;
      if (miss >= least) continue;
      least = miss;
      best = turn;
    }
  }
  return best;
}

/** Moves a lump for one tick: the slope pulls it down, it goes back to its own speed, and the walls send it back. */
export function moveLump(_state: GameState, lump: Lump, _group: unknown, events: SimEvent[]): void {
  lump.freshTicks = Math.max(lump.freshTicks - 1, 0);
  if (lump.stuff === "briquette") lump.fuseTicks -= 1;
  const { radius, speed } = lumpBodyOf(lump);
  // The heavy rock and the block only roll down.
  const heavy = isRock(lump) || lump.size === "block";
  roll(lump, speed, heavy ? 0 : COAL.slope, TICK_SECONDS);
  const { slideIn } = COAL.block;
  const slide =
    lump.size === "block" && !isRock(lump) && lump.y > slideIn.until ? slideIn.speed : 1;
  lump.x += lump.speedX * TICK_SECONDS * slide;
  lump.y += lump.speedY * TICK_SECONDS * slide;
  const wall = HALF.width - radius;
  // Only a lump on its way out bounces: a load rolls in over the edge.
  if (Math.abs(lump.x) > wall && lump.speedX * lump.x > 0) {
    tellBounce(lump, Math.abs(lump.speedX), events);
    lump.speedX *= -COAL.bounce.wall;
  }
  if (lump.y > HALF.height - radius && lump.speedY > 0) {
    tellBounce(lump, lump.speedY, events);
    lump.speedY *= -COAL.bounce.wall;
  }
}

function tellBounce(lump: Lump, speed: number, events: SimEvent[]): void {
  if (speed < LOUD || lump.size === "small") return;
  events.push({ type: "lump-bounce", x: lump.x, y: lump.y });
}

/**
 * The lumps bounce off each other: a heavy one pushes a light one away. A lump of anthracite that a stone made fast
 * smashes the coal that it hits: it returns these lumps.
 */
export function lumpsClash(lumps: readonly Lump[], events: SimEvent[]): Lump[] {
  const smashed: Lump[] = [];
  lumps.forEach((one, index) => {
    if (one.freshTicks > 0) return;
    const mine = lumpBodyOf(one).radius;
    for (let next = index + 1; next < lumps.length; next++) {
      const other = lumps[next];
      if (other === undefined || other.freshTicks > 0) continue;
      const dx = other.x - one.x;
      const dy = other.y - one.y;
      const room = mine + lumpBodyOf(other).radius;
      const far = dx * dx + dy * dy;
      if (far >= room * room || far === 0) continue;
      const hit = clash(one, other, Math.sqrt(far), room, events);
      if (hit !== null && !smashed.includes(hit)) smashed.push(hit);
    }
  });
  return smashed;
}

/** Two lumps touch. Returns the lump that the anthracite smashes, or null. */
function clash(one: Lump, other: Lump, far: number, room: number, events: SimEvent[]): Lump | null {
  const x = (other.x - one.x) / far;
  const y = (other.y - one.y) / far;
  const massOf = (lump: Lump) =>
    isRock(lump) || lump.size === "block" ? Infinity : lumpBodyOf(lump).radius ** 2;
  // The part of the push that each one gets: a lump beside a much heavier one gets all of it.
  const [mine, others] = [massOf(one), massOf(other)];
  const share =
    mine === others
      ? 0.5
      : mine === Infinity
        ? 0
        : others === Infinity
          ? 1
          : others / (mine + others);
  // They slide out of each other softly: no jump in the picture.
  const push = Math.min(room - far, 1.2);
  one.x -= x * push * share;
  one.y -= y * push * share;
  other.x += x * push * (1 - share);
  other.y += y * push * (1 - share);
  const near = (one.speedX - other.speedX) * x + (one.speedY - other.speedY) * y;
  if (near <= 0) return null;
  const hard = smasher(one, other, near) ?? smasher(other, one, near);
  if (hard !== null) return hard;
  if (near > LOUD && one.size !== "small" && other.size !== "small")
    events.push({ type: "lump-bounce", x: one.x + x * far * 0.5, y: one.y + y * far * 0.5 });
  const kick = (1 + COAL.bounce.lump) * near;
  one.speedX -= x * kick * share;
  one.speedY -= y * kick * share;
  other.speedX += x * kick * (1 - share);
  other.speedY += y * kick * (1 - share);
  return null;
}

/** The lump of coal that a fast lump of anthracite smashes, with the way of the blow, or null. The anthracite rolls on. */
function smasher(hard: Lump, soft: Lump, speed: number): Lump | null {
  if (hard.stuff !== "anthracite" || soft.stuff !== "coal" || soft.size === "block") return null;
  if (speed < COAL.anthracite.smash) return null;
  const fast = Math.max(Math.hypot(hard.speedX, hard.speedY), 1);
  soft.struck = { x: hard.speedX / fast, y: hard.speedY / fast, side: 0 };
  hard.speedX *= 0.94;
  hard.speedY *= 0.94;
  return soft;
}

/**
 * A stone hits a lump (`push` of its kind): the lump remembers the way of the stone, and where it hit. A lump of
 * anthracite gets a push away from it.
 */
export function pushLump(
  lump: Lump,
  from: Point & { speedX?: number; speedY?: number },
  _damage: number,
  events: SimEvent[],
): void {
  const length = Math.hypot(from.speedX ?? 0, from.speedY ?? 0);
  const way =
    length === 0
      ? { x: 0, y: 1 }
      : { x: (from.speedX ?? 0) / length, y: (from.speedY ?? 0) / length };
  const { radius } = lumpBodyOf(lump);
  // How far its middle is to the right of the way of the stone.
  const right = (lump.x - from.x) * way.y - (lump.y - from.y) * way.x;
  const side = clamp(right / radius, -1, 1);
  lump.struck = { ...way, side };
  if (lump.stuff !== "anthracite") return;
  const { push, fastest } = COAL.anthracite;
  lump.speedX += (way.x * 0.8 + way.y * side * 0.75) * push;
  lump.speedY += (way.y * 0.8 - way.x * side * 0.75) * push;
  const fast = Math.hypot(lump.speedX, lump.speedY);
  if (fast > fastest) {
    lump.speedX *= fastest / fast;
    lump.speedY *= fastest / fast;
  }
  events.push({ type: "lump-push", x: lump.x, y: lump.y });
}

/** How many pieces a lump of coal breaks into: two to the sides, and one of a big lump flies ahead. */
const PIECES: Record<LumpSize, { size: LumpSize; ways: readonly number[] } | null> = {
  block: { size: "big", ways: [0.12, 0.38, 0.62, 0.88] },
  big: { size: "middle", ways: [-1, 1, 0] },
  middle: { size: "small", ways: [-1, 1] },
  small: null,
};

/**
 * The pieces of a broken lump of coal. One of them takes the print with it: the one that flies ahead, far from Seven. A
 * middle lump with a print has no more to hide: its slab gets free (`coal.ts`).
 */
export function piecesOf(state: GameState, lump: Lump, dust: boolean): Lump[] {
  const plan = PIECES[lump.size];
  if (lump.stuff !== "coal" || dust || plan === null) return [];
  const { radius } = lumpBodyOf(lump);
  if (lump.size === "block") return heartOf(state, lump, plan.ways, radius);
  const { aside, ahead, push, keep } = COAL.burst;
  const way = lump.struck ?? { x: 0, y: 1, side: 0 };
  const right = { x: way.y, y: -way.x };
  const apart = radius * 0.58;
  return plan.ways.map((to) => {
    const fast = aside * to * (0.92 + 0.16 * random(state)) + push * way.side;
    const on = to === 0 ? ahead * 1.9 : ahead;
    return newLump(
      state,
      { stuff: "coal", size: plan.size, fossil: to === 0 ? lump.fossil : null },
      {
        x: lump.x + right.x * to * apart + way.x * (to === 0 ? apart : 0),
        y: lump.y + right.y * to * apart + way.y * (to === 0 ? apart : 0),
        speedX: lump.speedX * keep + right.x * fast + way.x * on,
        speedY: lump.speedY * keep + right.y * fast + way.y * on,
      },
      true,
    );
  });
}

/** The block breaks: its last big lumps fly out of its middle in a half circle up, and one of them has its print. */
function heartOf(state: GameState, block: Lump, ways: readonly number[], radius: number): Lump[] {
  return ways.map((part, index) => {
    const turn = part * Math.PI;
    const out = { x: Math.cos(turn), y: Math.sin(turn) };
    return newLump(
      state,
      { stuff: "coal", size: "big", fossil: index === 1 ? block.fossil : null },
      {
        x: block.x + out.x * radius * 0.6,
        y: block.y + out.y * radius * 0.4,
        speedX: out.x * 190,
        speedY: out.y * 130,
      },
      true,
    );
  });
}

/** The two big lumps that the block loses at its sides. */
export function shedOf(state: GameState, block: Lump): Lump[] {
  const { radius } = lumpBodyOf(block);
  return [-1, 1].map((side) =>
    newLump(
      state,
      { stuff: "coal", size: "big", fossil: null },
      {
        x: block.x + side * radius * 0.9,
        y: block.y + radius * 0.2,
        speedX: side * (190 + 50 * random(state)),
        speedY: 40 + 90 * random(state),
      },
      true,
    ),
  );
}
