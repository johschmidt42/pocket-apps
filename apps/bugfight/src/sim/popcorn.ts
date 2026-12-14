import {
  POPCORN,
  type KernelBody,
  type KernelSize,
  type KernelStart,
  type PopcornGroup,
} from "../content/popcorn.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen, sendPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import type { GameState, Kernel, Muffin, PopBurst } from "./state.ts";

// The popcorn ("Popcorn!"): a hazard level at the grill of the picnic. Hot kernels of corn fly out of a pan and fall to
// five muffins. A shot kernel pops, and its burst pops the kernels near to it: a chain. A kernel that lands on a muffin
// burns it. At the end, each fresh muffin gives its pollen. See `POPCORN` in `content/popcorn.ts`.

/** The seconds since the level started. */
function popcornSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The numbers of a kernel of its size. */
export function kernelBodyOf(size: KernelSize): KernelBody {
  return POPCORN.sizes[size];
}

/** A wave of popcorn has no enemies at its start: the kernels come on time. */
export function addKernels(): void {
  // Nothing to add.
}

/** The first state of the level: the first kernel is next, and all muffins are fresh. */
export function firstPopcornAttack(): GameState["attacks"]["kernel"] {
  return {
    next: 0,
    bursts: [],
    chains: 0,
    wordTicks: 0,
    endTicks: 0,
    muffins: POPCORN.muffins.map((): Muffin => "fresh"),
  };
}

/** The muffins of the level now, from the left. None in other levels. */
export function muffinsOf(state: GameState): Muffin[] {
  return state.wave.popcorn === undefined ? [] : state.attacks.kernel.muffins;
}

/** The bursts of the popped kernels now. */
export function popBurstsOf(state: GameState): PopBurst[] {
  return state.wave.popcorn === undefined ? [] : state.attacks.kernel.bursts;
}

/** The time of the whole level, about: until the last kernel is gone and the muffins gave their pollen. */
export function popcornLength({ kernels }: PopcornGroup): number {
  const { restSeconds, muffinSeconds, pictureSeconds } = POPCORN.end;
  const last = Math.max(0, ...kernels.map(({ at, fly }) => at + fly));
  return last + restSeconds + muffinSeconds * POPCORN.muffins.length + pictureSeconds;
}

/** True until the last kernel is gone, the fresh muffins gave their pollen and Seven has it. */
export function isPopcornPopping(state: GameState): boolean {
  const { popcorn } = state.wave;
  if (popcorn === undefined) return false;
  const { next, endTicks } = state.attacks.kernel;
  const { restSeconds, muffinSeconds, pictureSeconds } = POPCORN.end;
  const all = ticksOf(restSeconds + muffinSeconds * POPCORN.muffins.length + pictureSeconds);
  return (
    next < popcorn.kernels.length ||
    endTicks < all ||
    state.loot.some((piece) => piece.kind === "pollen" && piece.homing === true)
  );
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without popcorn. */
export function popcornPart(state: GameState): number {
  const { popcorn } = state.wave;
  return popcorn === undefined ? 0 : Math.min(popcornSeconds(state) / popcornLength(popcorn), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsPopcornHint(state: GameState): boolean {
  return state.wave.popcorn !== undefined && popcornSeconds(state) < POPCORN.hintSeconds;
}

/** True for a moment after a big chain: its words show. */
export function showsChainHint(state: GameState): boolean {
  return state.attacks.kernel.wordTicks > 0;
}

/** How much the pan shakes now, from 0 to 1: it rattles before a round, and it trembles while kernels jump out of it. */
export function panShake(state: GameState): number {
  const { popcorn } = state.wave;
  if (popcorn === undefined) return 0;
  const now = popcornSeconds(state);
  const rattle = Math.max(
    0,
    ...popcorn.rattles.map((at) => (now < at || now > at + 1.1 ? 0 : 1 - Math.abs(now - at - 0.5))),
  );
  const jumps = popcorn.kernels.some(({ at }) => Math.abs(at - now) < 0.16) ? 0.6 : 0;
  return clamp(Math.max(rattle, jumps), 0, 1);
}

/** Where a kernel is at the part `way` of its flight: a curve with one bend. */
export function kernelPlace(
  { from, bend, goal }: Pick<Kernel, "from" | "bend" | "goal">,
  way: number,
): Point {
  const left = 1 - way;
  return {
    x: left * left * from.x + 2 * left * way * bend.x + way * way * goal.x,
    y: left * left * from.y + 2 * left * way * bend.y + way * way * goal.y,
  };
}

/** The height of a kernel that jumps out of the pan, from 0 to 1. Over 0, no weapon and no burst reaches it. */
export function kernelHeight({ way, from }: Pick<Kernel, "way" | "from">): number {
  const { hop, pan } = POPCORN;
  // The pieces of a kernel that split start in the air of the field: they do not jump.
  if (way >= hop || from.y < pan.y - 60) return 0;
  return Math.sin((Math.max(way, 0.001) / hop) * Math.PI);
}

/** True while a kernel blinks: it splits soon. */
export function isSplitting({ size, way }: Kernel): boolean {
  const { part, warn } = POPCORN.split;
  return size === "split" && way > part - warn;
}

/** A new kernel that flies from a place to a goal. */
function newKernel(
  state: GameState,
  size: KernelSize,
  path: Pick<Kernel, "from" | "bend" | "goal" | "muffin">,
  fly: number,
): Kernel {
  const id = state.nextId;
  state.nextId += 1;
  const { x, y } = path.from;
  return {
    id,
    kind: "kernel",
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: kernelBodyOf(size).hitPoints,
    state: "flying",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    size,
    ...path,
    way: 0,
    flyTicks: ticksOf(fly),
    chain: null,
  };
}

/** A kernel jumps out of the pan. A burnt muffin is no goal any more: the kernel takes the nearest fresh one. */
function jump(state: GameState, start: KernelStart): Kernel {
  const { pan, bow, muffins } = POPCORN;
  const { goal, muffin } = goalOf(state, start);
  const most = FIELD.width / 2 - 40;
  const side = clamp(goal.x / (muffins.at(-1)?.x ?? 1), -1, 1);
  const from = {
    x: pan.x + side * pan.mouth + (random(state) - 0.5) * 50,
    y: pan.y - random(state) * 40,
  };
  const bend = { x: clamp(goal.x * bow.out, -most, most), y: pan.y + bow.up };
  return newKernel(state, start.size, { from, bend, goal, muffin }, start.fly);
}

function goalOf(
  state: GameState,
  { to, beside }: KernelStart,
): { goal: Point; muffin: number | null } {
  const bottom = -FIELD.height / 2 + 50;
  const { muffins } = state.attacks.kernel;
  if (to === "seven") return { goal: { x: state.player.x, y: bottom }, muffin: null };
  const fresh = muffins
    .flatMap((muffin, index) => (muffin === "fresh" ? [index] : []))
    .toSorted((one, other) => Math.abs(one - to) - Math.abs(other - to))[0];
  const place = POPCORN.muffins[fresh ?? to];
  if (place === undefined) return { goal: { x: state.player.x, y: bottom }, muffin: null };
  // The second half of a bunch goes a little beside its muffin, but it still burns it.
  const near = POPCORN.muffinRadius * 0.9;
  return {
    goal: { x: place.x + clamp(beside, -near, near), y: place.y },
    muffin: fresh ?? null,
  };
}

/**
 * The level for one tick (`startAttacks` of the kind "kernel"): the kernels jump on time, split, land and pop, and the
 * bursts grow. At the end, the fresh muffins give their pollen.
 */
export function kernelsFly(
  state: GameState,
  _free: Kernel[],
  group: PopcornGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.kernel;
  director.wordTicks = Math.max(director.wordTicks - 1, 0);
  popOnSeven(state);
  spreadBursts(state, events);
  arrive(state, events);
  if (state.over !== null) return;
  const now = popcornSeconds(state);
  for (const at of group.rattles) {
    if (at > now - 1 / TICKS_PER_SECOND && at <= now)
      events.push({ type: "pan-rattle", ...POPCORN.pan });
  }
  for (;;) {
    const start = group.kernels[director.next];
    if (start === undefined) break;
    if (start.at > now) return;
    const kernel = jump(state, start);
    state.enemies.push(kernel);
    events.push({ type: "kernel-jump", x: kernel.x, y: kernel.y });
    director.next += 1;
  }
  const calm = director.bursts.length === 0 && !state.enemies.some(({ kind }) => kind === "kernel");
  if (calm) serve(state, events);
}

/** A kernel that touches Seven pops on him. The hit counts first (`playerHits()`), then it is gone. */
function popOnSeven(state: GameState): void {
  const { player } = state;
  if (player.safeTicks === 0) return;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "kernel" || enemy.size === "giant") return true;
    const far = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (far > kernelBodyOf(enemy.size).radius + POPCORN.sevenReach) return true;
    burst(state, enemy);
    return false;
  });
}

/** A popped kernel makes a burst. It belongs to the chain of the burst that popped it, or it starts a new chain. */
function burst(state: GameState, kernel: Kernel): void {
  const director = state.attacks.kernel;
  let { chain } = kernel;
  if (chain === null) {
    director.chains += 1;
    chain = { id: director.chains, length: 0 };
  }
  chain.length += 1;
  director.bursts.push({
    ...{ x: kernel.x, y: kernel.y, size: kernel.size, chain },
    number: chain.length,
    ticks: 0,
    hit: [kernel.id],
  });
}

/** A weapon or a burst popped a kernel (`onDeath` of its kind). */
export function kernelDied(state: GameState, kernel: Kernel): void {
  burst(state, kernel);
}

/** The time of a burst: it grows, then it stays. */
function burstTicks(size: KernelSize): { grow: number; all: number } {
  const { growSeconds, staySeconds, giantSeconds } = POPCORN.burst;
  const grow = ticksOf(size === "giant" ? giantSeconds : growSeconds);
  return { grow, all: grow + ticksOf(staySeconds) };
}

/** How far a burst reaches now. */
export function burstReach({ size, ticks }: Pick<PopBurst, "size" | "ticks">): number {
  const { grow } = burstTicks(size);
  const part = Math.min(ticks / grow, 1);
  return kernelBodyOf(size).burst * (size === "giant" ? part : 1 - (1 - part) ** 2);
}

/** The bursts for one tick: a new one tells its place and its number in the chain, and each one pops the kernels in its reach. */
function spreadBursts(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.kernel;
  for (const one of director.bursts) {
    if (one.ticks === 0) tellBurst(state, one, events);
    one.ticks += 1;
    popNear(state, one, events);
  }
  director.bursts = director.bursts.filter(({ size, ticks }) => ticks < burstTicks(size).all);
}

function tellBurst(state: GameState, one: PopBurst, events: SimEvent[]): void {
  const { x, y, size, number } = one;
  events.push({ type: "kernel-pop", x, y, size, number });
  if (number < 2) return;
  const { muffins } = state.attacks.kernel;
  const kept = muffins.filter((muffin) => muffin === "fresh").length * POPCORN.pollen.muffin;
  const grains = Math.min(POPCORN.pollen.chain, openGrains(state) - kept);
  if (grains > 0) dropPollen(state, x, y, grains);
  if (number !== POPCORN.bigChain) return;
  state.attacks.kernel.wordTicks = ticksOf(POPCORN.wordSeconds);
  events.push({ type: "big-chain", x, y });
}

/** A burst pops the kernels in its reach. A big one takes damage, one time from each burst. */
function popNear(state: GameState, one: PopBurst, events: SimEvent[]): void {
  const reach = burstReach(one);
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "kernel" || one.hit.includes(enemy.id) || kernelHeight(enemy) > 0)
      return true;
    const { radius } = kernelBodyOf(enemy.size);
    if (Math.hypot(enemy.x - one.x, enemy.y - one.y) > reach + radius * 0.6) return true;
    one.hit.push(enemy.id);
    enemy.hitPoints -= one.size === "giant" ? enemy.hitPoints : POPCORN.burstDamage;
    const { id, kind, x, y } = enemy;
    if (enemy.hitPoints > 0) {
      events.push({ type: "enemy-hit", id, kind });
      return true;
    }
    enemy.chain = one.chain;
    events.push({ type: "enemy-died", id, kind, x, y });
    burst(state, enemy);
    return false;
  });
}

/** The kernels that split, and those that land: on a muffin, or beside it. */
function arrive(state: GameState, events: SimEvent[]): void {
  const pieces: Kernel[] = [];
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "kernel") return true;
    if (enemy.size === "split" && enemy.way >= POPCORN.split.part) {
      events.push({ type: "kernel-split", x: enemy.x, y: enemy.y });
      pieces.push(...piecesOf(state, enemy));
      return false;
    }
    if (enemy.way < 1) return true;
    land(state, enemy, events);
    return false;
  });
  state.enemies.push(...pieces);
}

/** The three small kernels of one that split: to its muffin and to the two beside it. */
function piecesOf(state: GameState, kernel: Kernel): Kernel[] {
  const middle = kernel.muffin ?? 2;
  const last = POPCORN.muffins.length - 1;
  const first = clamp(middle - 1, 0, last - 2);
  const rest = ((1 - kernel.way) * kernel.flyTicks) / TICKS_PER_SECOND;
  return Array.from({ length: POPCORN.split.pieces }, (_, index) => {
    const to = first + index;
    const { goal, muffin } = goalOf(state, { at: 0, size: "small", to, beside: 0, fly: 0 });
    const from = { x: kernel.x, y: kernel.y };
    const bend = { x: from.x + (goal.x - from.x) * 0.75, y: from.y + 40 };
    // The pieces need longer than the whole kernel: they start new.
    return newKernel(state, "small", { from, bend, goal, muffin }, rest * 1.45 + 0.4);
  });
}

/** A kernel lands: it burns the muffin there, or it goes out on the cloth. */
function land(state: GameState, { x, y, size }: Kernel, events: SimEvent[]): void {
  const { muffins } = state.attacks.kernel;
  const reach = size === "giant" ? POPCORN.giantReach : POPCORN.muffinRadius;
  const burnt = POPCORN.muffins.flatMap((place, index) =>
    muffins[index] === "fresh" && Math.abs(place.x - x) <= reach ? [{ place, index }] : [],
  );
  for (const { place, index } of burnt) {
    muffins[index] = "burnt";
    events.push({ type: "muffin-burnt", x: place.x, y: place.y });
  }
  if (burnt.length === 0) events.push({ type: "kernel-out", x, y });
}

/** The end: after a short rest, one fresh muffin after the other gives its pollen. It flies to Seven. */
function serve(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.kernel;
  director.endTicks += 1;
  const { restSeconds, muffinSeconds } = POPCORN.end;
  director.muffins.forEach((muffin, index) => {
    const place = POPCORN.muffins[index];
    const due = ticksOf(restSeconds + muffinSeconds * index);
    if (muffin !== "fresh" || place === undefined || director.endTicks < due) return;
    director.muffins[index] = "saved";
    sendPollen(state, place.x, place.y + 30, POPCORN.pollen.muffin);
    events.push({ type: "muffin-saved", x: place.x, y: place.y });
  });
}

/** Moves a kernel for one tick along its curve. */
export function moveKernel(_state: GameState, kernel: Kernel): void {
  kernel.way = Math.min(kernel.way + 1 / kernel.flyTicks, 1);
  const { x, y } = kernelPlace(kernel, kernel.way);
  kernel.x = x;
  kernel.y = y;
}

/** The seconds until a kernel lands. The bot shoots the most urgent one first. */
export function secondsLeft({ way, flyTicks }: Kernel): number {
  return ((1 - way) * flyTicks) / TICKS_PER_SECOND;
}
