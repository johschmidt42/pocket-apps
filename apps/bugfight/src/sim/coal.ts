import {
  COAL,
  type Chute,
  type CoalGroup,
  type CoalLoad,
  type LumpStart,
} from "../content/coal.ts";
import { freeSlab, moveSlabs, moveWakes, wakeParts } from "./coal-fossils.ts";
import {
  aimOf,
  isLump,
  isRock,
  lumpBodyOf,
  lumpsClash,
  lumpsOf,
  newLump,
  piecesOf,
  shedOf,
} from "./coal-lumps.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import type { LessonHint } from "./lesson.ts";
import { dropHelp, dropPollen, sendPollen, isPollenFlying } from "./loot.ts";
import type { GameState, Lump } from "./state.ts";

// The coal chute ("The Coal Chute"): a hazard level in the coal cellar. Five loads of coal come down a chute, one after the
// other, and each lump breaks into smaller ones. This file has the loads and what happens when a lump breaks. The lumps
// themselves are in `coal-lumps.ts`, the fossils in `coal-fossils.ts`. See `COAL` in `content/coal.ts`.

export { isRock, lumpBodyOf, moveLump, pushLump } from "./coal-lumps.ts";

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };

/** A wave of the coal chute has no enemies at its start: the lumps come down on time. */
export function addLumps(): void {
  // Nothing to add.
}

/** The first state of the level: the first load is next. */
export function firstCoalAttack(): GameState["attacks"]["lump"] {
  return {
    ...{ load: 0, loadTicks: 0, next: 0, restTicks: null, escaped: 0 },
    ...{ broken: [], bursts: [], slabs: [], wakes: [] },
    ...{ bombed: 0, cleanTicks: 0, endTicks: 0 },
  };
}

/** The load that comes now, or undefined after the last one. */
const loadOf = (state: GameState): CoalLoad | undefined =>
  state.wave.coal?.loads[state.attacks.lump.load];

/** True until the last lump is gone, the creatures sleep again, and Seven has their pollen. */
export function isCoalComing(state: GameState): boolean {
  if (state.wave.coal === undefined) return false;
  return state.attacks.lump.endTicks < ticksOf(COAL.endSeconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1: its loads, and in a load the lumps that came. 0 without coal. */
export function coalPart(state: GameState): number {
  const { coal } = state.wave;
  if (coal === undefined) return 0;
  const { load, next } = state.attacks.lump;
  const lumps = coal.loads[load]?.lumps.length ?? 1;
  return Math.min((load + (0.8 * next) / lumps) / coal.loads.length, 1);
}

/** The hint at the start, the one for a free slab, and the words after a load of which no lump got past Seven. */
export function coalHint(state: GameState): LessonHint | null {
  const { slabs, cleanTicks } = state.attacks.lump;
  if (cleanTicks > 0) return "cleanFloor";
  if (slabs.length > 0) return "fossil";
  return state.tick - state.round.startTick < ticksOf(COAL.hintSeconds) ? "coal" : null;
}

/** A chute of the load now: how far it is in the field, and how much it shakes, each from 0 to 1. */
export type ChuteNow = Chute & { out: number; shake: number };

/** A chute slides into the field in this time, and it stays so long after its last lump. */
const SLIDE_SECONDS = 0.45;
const STAY_SECONDS = 0.7;

/** The chutes of the load now. A chute comes with a rattle before its first lump, and it goes after its last one. */
export function chutesNow(state: GameState): ChuteNow[] {
  const load = loadOf(state);
  if (load === undefined) return [];
  const now = state.attacks.lump.loadTicks / TICKS_PER_SECOND;
  return load.chutes.map((chute, index) => {
    const times = load.lumps.filter((lump) => lump.chute === index).map(({ at }) => at);
    const last = Math.max(...times) + STAY_SECONDS;
    const tips = times.some((at) => now > at - 0.15 && now < at + 0.2);
    const warns = now > SLIDE_SECONDS * 0.6 && now < Math.min(...times);
    return {
      ...chute,
      out: clamp(Math.min(now, last + SLIDE_SECONDS - now) / SLIDE_SECONDS, 0, 1),
      shake: warns ? 1 : tips ? 0.7 : 0,
    };
  });
}

/** The middle of the mouth of a chute, and the way out of it. */
export function chuteMouth({ side, at }: Chute): { at: Point; out: Point } {
  switch (side) {
    case "top":
      return { at: { x: at, y: HALF.height }, out: { x: 0, y: -1 } };
    case "left":
      return { at: { x: -HALF.width, y: at }, out: { x: 1, y: 0 } };
    case "right":
      return { at: { x: HALF.width, y: at }, out: { x: -1, y: 0 } };
  }
}

/** A lump comes out of its chute, a little faster than it rolls later. */
function tip(state: GameState, load: CoalLoad, start: LumpStart, events: SimEvent[]): void {
  const chute = load.chutes[start.chute];
  if (chute === undefined) return;
  const { at, out } = chuteMouth(chute);
  const { stuff, size, fossil = null } = start;
  const { radius, speed } = lumpBodyOf({ stuff, size, shed: 0 });
  const beside = (start.aside ?? 0) * Math.max(chute.wide / 2 - 10, 0);
  const x = at.x - out.x * (radius + 6) + Math.abs(out.y) * beside;
  const y = at.y - out.y * (radius + 6) + Math.abs(out.x) * beside;
  const fast = stuff === "rock" || size === "block" ? speed : speed * 1.3;
  const straight = Math.atan2(out.y, out.x);
  const turn =
    start.aims === true
      ? aimOf({ x, y }, state.player, { straight, speed, fast })
      : straight + ((start.turn ?? 0) * Math.PI) / 180;
  const lump = newLump(
    state,
    { stuff, size, fossil },
    { x, y, speedX: Math.cos(turn) * fast, speedY: Math.sin(turn) * fast },
    false,
  );
  // In the chute, the iron covers it. The two giants fill their chute: a stone hits them at once.
  const giant = stuff === "rock" || size === "block";
  if (!giant) lump.freshTicks = ticksOf((COAL.chuteLength + radius) / fast);
  state.enemies.push(lump);
  events.push({ type: "lump-tip", x: at.x, y: at.y, size });
}

/**
 * The level for one tick (`startAttacks` of the kind "lump"): the broken lumps give their pieces, the lumps bounce off each
 * other, the creatures crush what they touch, and the next lumps come down the chutes.
 */
export function coalFalls(
  state: GameState,
  free: Lump[],
  group: CoalGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.lump;
  director.cleanTicks = Math.max(director.cleanTicks - 1, 0);
  const { broken } = director;
  director.broken = [];
  for (const lump of broken) open(state, lump, events);
  // A briquette that burst took some lumps with it.
  const left = free.filter((lump) => state.enemies.includes(lump));
  for (const lump of lumpsClash(left, events)) take(state, lump, events);
  for (const burst of director.bursts) burst.ticks += 1;
  director.bursts = director.bursts.filter(({ ticks }) => ticks < BURST_TICKS);
  moveWakes(state);
  crushAlong(state, events);
  moveSlabs(state, events);
  rollOut(state);
  if (state.over !== null) return;
  markLast(state, group);
  const load = loadOf(state);
  if (load === undefined) {
    const calm = director.slabs.length + director.wakes.length === 0;
    if (calm) director.endTicks += 1;
    return;
  }
  runLoad(state, load, events);
}

/** The picture of a burst stays for this time. */
export const BURST_TICKS = ticksOf(0.55);

/** A load for one tick: its warning, its lumps, its end, and the rest after it. */
function runLoad(state: GameState, load: CoalLoad, events: SimEvent[]): void {
  const director = state.attacks.lump;
  if (director.restTicks !== null) {
    director.restTicks -= 1;
    if (director.restTicks > 0) return;
    Object.assign(director, { load: director.load + 1, loadTicks: 0, next: 0, restTicks: null });
    director.escaped = 0;
    return;
  }
  if (director.loadTicks === 0) {
    for (const chute of load.chutes) {
      const { at, out } = chuteMouth(chute);
      events.push({ type: "chute-rattle", x: at.x + out.x * 60, y: at.y + out.y * 60 });
    }
  }
  director.loadTicks += 1;
  const now = director.loadTicks / TICKS_PER_SECOND;
  for (let start = load.lumps[director.next]; start !== undefined && start.at <= now;) {
    tip(state, load, start, events);
    director.next += 1;
    start = load.lumps[director.next];
  }
  if (director.next < load.lumps.length || director.broken.length > 0) return;
  const empty = lumpsOf(state).every(isRock);
  if (!empty && now < load.most) return;
  director.restTicks = ticksOf(COAL.restSeconds);
  if (!empty) return;
  // A clean floor: the fewer lumps rolled past Seven, the more pollen.
  const { x, y } = state.player;
  const past = Math.max(director.escaped - (load.spare ?? 0), 0);
  const grains = Math.max(COAL.pollen.clean - past, 0);
  const perfect = director.escaped === 0;
  if (grains > 0) sendPollen(state, x * 0.6, Math.min(y + 260, 300), grains);
  if (perfect) director.cleanTicks = ticksOf(COAL.wordSeconds);
  events.push({ type: "load-done", x: x * 0.6, y: Math.min(y + 260, 300), perfect });
}

/** A lump under the bottom edge is gone. Coal that rolls past Seven costs a part of the bonus of its load. */
function rollOut(state: GameState): void {
  const director = state.attacks.lump;
  state.enemies = state.enemies.filter((enemy) => {
    if (!isLump(enemy) || enemy.y > -HALF.height - lumpBodyOf(enemy).radius) return true;
    if (enemy.stuff === "coal") director.escaped += 1;
    return false;
  });
}

/** The last small lump of a load glows: the player sees it, and it pays. */
function markLast(state: GameState, { loads }: CoalGroup): void {
  const { load, next, broken, restTicks } = state.attacks.lump;
  const all = loads[load];
  if (all === undefined || next < all.lumps.length || broken.length > 0 || restTicks !== null)
    return;
  const coal = lumpsOf(state).filter(({ stuff }) => stuff === "coal");
  const [only] = coal;
  if (coal.length === 1 && only?.size === "small") only.last = true;
}

/** A hit on a lump (`onHurt`): the block loses two lumps at its sides at each quarter of its hit points. */
export function lumpHurt(state: GameState, lump: Lump, _before: number, events: SimEvent[]): void {
  const part = COAL.block.sheds[lump.shed];
  if (lump.size !== "block" || lump.stuff !== "coal" || part === undefined) return;
  if (lump.hitPoints <= 0 || lump.hitPoints > lumpBodyOf(lump).hitPoints * part) return;
  state.attacks.lump.broken.push({ ...lump, crushed: false });
  lump.shed += 1;
  events.push({ type: "block-crack", x: lump.x, y: lump.y });
}

/** A weapon broke a lump, or the fuse of a briquette is over (`onDeath`): it opens in the next tick. */
export function lumpDied(state: GameState, lump: Lump): void {
  state.attacks.lump.broken.push(lump);
}

/** Something else than a weapon breaks a lump: it is out of the list at once, and it opens in the next tick. */
function take(state: GameState, lump: Lump, events: SimEvent[]): void {
  const { id, kind, x, y } = lump;
  state.enemies = state.enemies.filter((enemy) => enemy.id !== id);
  events.push({ type: "enemy-died", id, kind, x, y });
  state.attacks.lump.broken.push(lump);
}

/** A broken lump opens: it gives its pieces, its pollen, and what was in it. */
function open(state: GameState, lump: Lump, events: SimEvent[]): void {
  const { x, y, stuff, size, hitPoints } = lump;
  // The block lives: it only lost two lumps.
  if (size === "block" && hitPoints > 0 && !lump.crushed && stuff === "coal") {
    state.enemies.push(...shedOf(state, lump));
    return;
  }
  const { pollen, mostLumps } = COAL;
  switch (stuff) {
    case "coal": {
      const full = size === "middle" && state.enemies.length >= mostLumps;
      const pieces = piecesOf(state, lump, lump.crushed || full);
      state.enemies.push(...pieces);
      if (lump.fossil !== null && pieces.every(({ fossil }) => fossil === null)) {
        freeSlab(state, lump.fossil, lump);
        events.push({ type: "fossil-free", x, y });
      }
      if (size === "big") dropPollen(state, x, y, pollen.big);
      if (size === "block") dropPollen(state, x, y, pollen.block);
      if (lump.last) sendPollen(state, x, y, pollen.last);
      const dust = pieces.length === 0;
      events.push({ type: "lump-break", x, y, size, stuff, dust, last: lump.last });
      return;
    }
    case "briquette":
      explode(state, lump, events);
      return;
    case "pyrite":
      spark(state, lump);
      break;
    case "anthracite":
      dropPollen(state, x, y, pollen.anthracite);
      break;
    case "boot":
      dropHelp(state, x, y);
      dropPollen(state, x, y, pollen.boot);
      events.push({ type: "boot-squeak", x, y });
      break;
    case "rock":
      break;
  }
  events.push({ type: "lump-break", x, y, size, stuff, dust: true, last: false });
}

/** Breaks each lump that touches this circle. `full`: to dust, else a big one only breaks into its pieces. */
function crushIn(state: GameState, circle: Circle, full: boolean, events: SimEvent[]): number {
  let count = 0;
  for (const lump of lumpsOf(state)) {
    const far = Math.hypot(lump.x - circle.x, lump.y - circle.y);
    if (isRock(lump) || far > circle.radius + lumpBodyOf(lump).radius * 0.7) continue;
    if (lump.freshTicks > 0 && !full) continue;
    const length = Math.max(far, 1);
    const way = { x: (lump.x - circle.x) / length, y: (lump.y - circle.y) / length };
    if (lump.size === "block" && lump.stuff === "coal") {
      if (!full) hitBlock(state, lump, events);
      continue;
    }
    if (lump.stuff === "anthracite" && !full) {
      lump.speedX += way.x * COAL.anthracite.fastest * 0.7;
      lump.speedY += way.y * COAL.anthracite.fastest * 0.7;
      continue;
    }
    lump.struck = { ...way, side: 0 };
    lump.crushed = full || lump.size !== "big";
    // A briquette in a burst bursts too, as if a stone hit it.
    if (lump.stuff === "briquette") lump.fuseTicks = Math.max(lump.fuseTicks, 1);
    take(state, lump, events);
    count += 1;
  }
  return count;
}

/** A burst hurts the block, but it does not break it to dust. */
function hitBlock(state: GameState, block: Lump, events: SimEvent[]): void {
  const before = block.hitPoints;
  block.hitPoints -= COAL.briquette.blockDamage;
  events.push({ type: "enemy-hit", id: block.id, kind: block.kind });
  if (block.hitPoints <= 0) take(state, block, events);
  else lumpHurt(state, block, before, events);
}

/** A briquette bursts: it breaks the coal around it. If nobody shot it in time, its embers fly out to all sides. */
function explode(state: GameState, lump: Lump, events: SimEvent[]): void {
  const { x, y } = lump;
  const { radius, embers } = COAL.briquette;
  const wild = lump.fuseTicks <= 0;
  const director = state.attacks.lump;
  director.bursts.push({ x, y, ticks: 0, wild });
  events.push({ type: "briquette-burst", x, y, wild });
  const broken = crushIn(state, { x, y, radius }, false, events);
  if (!wild) {
    const grains = Math.min(broken, COAL.pollen.bombs - director.bombed);
    director.bombed += grains;
    if (grains > 0) dropPollen(state, x, y, grains);
    return;
  }
  for (let index = 0; index < embers.count; index++) {
    const turn = ((index + 0.5) / embers.count) * 2 * Math.PI - Math.PI / 2;
    state.drops.push({
      ...{ x, y, prevX: x, prevY: y, radius: embers.radius },
      speedX: Math.cos(turn) * embers.speed,
      speedY: Math.sin(turn) * embers.speed,
    });
  }
}

/** The veins of a pyrite lump give sparks: they fly out as stones of Seven, to the sides and up. */
function spark(state: GameState, { x, y }: Lump): void {
  const { sparks, speed, damage, radius } = COAL.pyrite;
  for (let index = 0; index < sparks; index++) {
    const turn = (index / (sparks - 1)) * 1.2 * Math.PI - 0.1 * Math.PI;
    state.seeds.push({
      ...{ x, y, prevX: x, prevY: y, radius, damage },
      speedX: Math.cos(turn) * speed,
      speedY: Math.sin(turn) * speed,
      ...{ kind: "splinter", pierce: 0, finale: false, hit: [], glow: { kind: "fresh" } },
    });
  }
}

/** The creatures that are awake crush the coal that they touch. */
function crushAlong(state: GameState, events: SimEvent[]): void {
  for (const one of state.attacks.lump.wakes) {
    for (const part of wakeParts(one)) {
      if (part.radius > 0) crushIn(state, part, true, events);
    }
  }
}
