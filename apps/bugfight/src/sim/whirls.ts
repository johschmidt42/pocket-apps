import { WHIRLIGIG, type WhirligigGroup } from "../content/swimmers.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { GameState, Whirl, Whirligig } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The whirls of the whirligig beetles ("Taumelkäfer", chapter 4). All whirls wander on one wide figure of eight. In its
// middle, they cross: two whirls that meet exchange members, a small one joins, a large one splits. A whirl that turns
// faster and faster throws a beetle or drops of water. `whirligigs.ts` moves each beetle to its place in its whirl. See
// `WHIRLIGIG` in `content/swimmers.ts`.

const TURN = 2 * Math.PI;
/** At the start, the whirls are this far from the middle of their way: no two of them come together at first. */
const START = -Math.PI / 2 - 0.5;
/** The middle of a whirl glides to its way with this part of the distance per second, and its radius to its size. */
const GLIDE = 3.2;
const GROW = 4;
/** The places in a whirl glide with this part per second: the whirl closes when a beetle dies. */
const CLOSE_UP = 4;
/** This part of the beetles is in the inner ring, if there are enough of them. */
const INNER_PART = 0.3;
const INNER_FROM = 6;
/** A whirl brakes with another one this near before it on the way (radians). */
const KEEP_BEHIND = 0.75;
const BRAKE = 0.45;
/** The inner ring turns this much faster. */
export const INNER_HURRY = 1.5;

/** The number of whirls of a group. */
export function whirlsOf(group: WhirligigGroup): number {
  return Math.max(Math.round(group.count / WHIRLIGIG.inWhirl), 1);
}

/** The point of the figure of eight at `way` radians. */
export function pointOfWay(group: WhirligigGroup, way: number): Point {
  return {
    x: WHIRLIGIG.way.x * Math.sin(way),
    y: group.top + WHIRLIGIG.way.y * Math.sin(2 * way),
  };
}

/** The place on the way where a whirl starts. They share the way evenly. */
export function startOfWhirl(group: WhirligigGroup, number: number): number {
  return START + (number / whirlsOf(group)) * TURN;
}

function createWhirl(group: WhirligigGroup, number: number): Whirl {
  const way = startOfWhirl(group, number);
  return {
    number,
    way,
    spin: number % 2 === 0 ? 1 : -1,
    ...pointOfWay(group, way),
    turn: number * 0.3,
    pace: WHIRLIGIG.turns,
    radius: WHIRLIGIG.radiusOfWhirl,
    phase: "roaming",
    ticks: 0,
    fleeTicks: 0,
    meetTicks: ticksOf(WHIRLIGIG.entrySeconds + 1),
    aim: 0,
  };
}

/** The whirl with this number, or `undefined` before its first tick. */
export function whirlOf(state: GameState, number: number): Whirl | undefined {
  return state.attacks.whirligig.whirls.find((whirl) => whirl.number === number);
}

/** True while the beetle is on the water, at its place in its whirl. */
const isUp = (beetle: Whirligig) => beetle.state === "whirling";

/** True while the beetle counts for the size and the order of its whirl. */
const isIn = (beetle: Whirligig) => beetle.state !== "waiting" && beetle.state !== "skipping";

/** The place of a beetle in its whirl now: two rings that turn, a little oval and never quite round. */
export function placeInWhirl(whirl: Whirl, beetle: Whirligig, tick: number): Point {
  const time = tick * TICK_SECONDS;
  const inner = 1 - beetle.far;
  const turn = whirl.turn * (1 + (INNER_HURRY - 1) * inner) + beetle.part;
  const angle = turn * TURN * whirl.spin;
  const { innerRing } = WHIRLIGIG;
  const wobble = 1 + 0.13 * Math.sin(time * 3.1 + beetle.phase * TURN);
  const far = whirl.radius * (innerRing + (1 - innerRing) * beetle.far) * wobble;
  // The oval leans slowly.
  const lean = time * 0.5 + whirl.number;
  const x = Math.cos(angle - lean) * far * 1.14;
  const y = Math.sin(angle - lean) * far * 0.88;
  return {
    x: whirl.x + x * Math.cos(lean) - y * Math.sin(lean),
    y: whirl.y + x * Math.sin(lean) + y * Math.cos(lean),
  };
}

/**
 * The point where a whirl lets go of a thing that flies to `goal`: there the thing already flies at it, as a stone out of
 * a sling (the tangent of the whirl).
 */
export function slingPoint(whirl: Whirl, goal: Point): Point {
  const dx = goal.x - whirl.x;
  const dy = goal.y - whirl.y;
  const { radius } = whirl;
  const distance = Math.max(Math.hypot(dx, dy), radius + 1);
  const ahead = Math.sqrt(distance * distance - radius * radius);
  const angle = Math.atan2(dy, dx) - whirl.spin * Math.atan2(ahead, radius);
  return { x: whirl.x + Math.cos(angle) * radius, y: whirl.y + Math.sin(angle) * radius };
}

/** Gives each beetle of a whirl its place: some in the inner ring, the others in the outer one, with even gaps. */
function seat(whirl: Whirl, members: Whirligig[]): void {
  const inner = members.length >= INNER_FROM ? Math.round(members.length * INNER_PART) : 0;
  const step = Math.min(CLOSE_UP * TICK_SECONDS, 1);
  members.forEach((beetle, index) => {
    const isInner = index < inner;
    const wanted = isInner ? index / inner : (index - inner) / (members.length - inner);
    // The shortest way around.
    const gap = wanted - beetle.part;
    beetle.part += (gap - Math.round(gap)) * step;
    beetle.far += ((isInner ? 0 : 1) - beetle.far) * step;
  });
  const size = Math.sqrt(members.length / WHIRLIGIG.inWhirl);
  const tight = whirl.phase === "roaming" ? 1 : WHIRLIGIG.spinTight;
  const radius = WHIRLIGIG.radiusOfWhirl * clamp(size, 0.35, 1.35) * tight;
  whirl.radius += (radius - whirl.radius) * GROW * TICK_SECONDS;
}

/** The whirl wanders on its way: fast while it flees, slow behind another one. */
function wander(group: WhirligigGroup, whirl: Whirl, others: Whirl[]): void {
  const ahead = others.some((other) => {
    const gap = (((other.way - whirl.way) % TURN) + TURN) % TURN;
    return gap > 0 && gap < KEEP_BEHIND;
  });
  const { flee } = WHIRLIGIG.fright;
  const hurry = whirl.fleeTicks > 0 ? flee : whirl.phase !== "roaming" || ahead ? BRAKE : 1;
  whirl.way += WHIRLIGIG.way.turn * TURN * hurry * TICK_SECONDS;
  const goal = pointOfWay(group, whirl.way);
  whirl.x += (goal.x - whirl.x) * GLIDE * TICK_SECONDS;
  whirl.y += (goal.y - whirl.y) * GLIDE * TICK_SECONDS;
  whirl.fleeTicks = Math.max(whirl.fleeTicks - 1, 0);
  whirl.meetTicks = Math.max(whirl.meetTicks - 1, 0);
}

/** The turns of the whirl in a second now: faster and faster before it throws. */
function paceOf(whirl: Whirl): number {
  const { turns, spinTurns, spinSeconds } = WHIRLIGIG;
  if (whirl.phase === "roaming") return turns;
  if (whirl.phase !== "spinning") return spinTurns;
  return turns + (spinTurns - turns) * smooth(whirl.ticks / ticksOf(spinSeconds));
}

/** Two whirls meet: each second beetle goes over to the other one. A small whirl joins the other one. */
function meet(state: GameState, members: Map<Whirl, Whirligig[]>): void {
  const whirls = [...members.keys()];
  const { distance, waitSeconds } = WHIRLIGIG.meet;
  for (const [index, one] of whirls.entries()) {
    for (const other of whirls.slice(index + 1)) {
      if (one.meetTicks > 0 || other.meetTicks > 0) continue;
      if (Math.hypot(one.x - other.x, one.y - other.y) > distance) continue;
      const ones = members.get(one) ?? [];
      const others = members.get(other) ?? [];
      const small = Math.min(ones.length, others.length) <= WHIRLIGIG.join;
      const into = ones.length >= others.length ? one : other;
      for (const [own, goal] of [
        [ones, other],
        [others, one],
      ] as const) {
        own.forEach((beetle, place) => {
          if (beetle.state === "loosing") return;
          if (small) beetle.whirl = into.number;
          else if (place % 2 === 0) beetle.whirl = goal.number;
        });
      }
      one.meetTicks = ticksOf(waitSeconds);
      other.meetTicks = ticksOf(waitSeconds);
    }
  }
  // A large whirl splits: half of it goes on as an empty whirl of the start, on the other side of the way.
  const { whirls: all } = state.attacks.whirligig;
  for (const [whirl, beetles] of members) {
    const empty = all.find((other) => !members.has(other));
    if (beetles.length < WHIRLIGIG.split || empty === undefined || whirl.meetTicks > 0) continue;
    Object.assign(empty, { x: whirl.x, y: whirl.y, way: whirl.way + Math.PI, turn: whirl.turn });
    empty.phase = "roaming";
    beetles.forEach((beetle, place) => {
      if (place % 2 === 0 && beetle.state !== "loosing") beetle.whirl = empty.number;
    });
    whirl.meetTicks = ticksOf(waitSeconds);
    empty.meetTicks = ticksOf(waitSeconds);
    return;
  }
}

/** The last beetles stay together: all of them are in the whirl with the most members. */
function gatherLast(members: Map<Whirl, Whirligig[]>): void {
  const [most] = [...members].toSorted(([, one], [, other]) => other.length - one.length);
  if (most === undefined) return;
  for (const beetle of [...members.values()].flat()) beetle.whirl = most[0].number;
}

function enter(whirl: Whirl, phase: Whirl["phase"]): void {
  whirl.phase = phase;
  whirl.ticks = 0;
}

/** The line of the skip of a beetle is fixed: from the sling point through the place of Seven, and a little farther. */
function loose(state: GameState, whirl: Whirl, up: Whirligig[]): void {
  const player = aimPointOf(state, null);
  const from = slingPoint(whirl, player);
  const near = (beetle: Whirligig) => Math.hypot(beetle.x - from.x, beetle.y - from.y);
  const [beetle] = up.toSorted((one, other) => near(one) - near(other));
  if (beetle === undefined) return;
  const distance = Math.max(Math.hypot(player.x - from.x, player.y - from.y), 1);
  const { hops, hopLength } = WHIRLIGIG.skip;
  Object.assign(beetle, {
    state: "loosing",
    stateTicks: 0,
    fromX: from.x,
    fromY: from.y,
    lineX: (player.x - from.x) / distance,
    lineY: (player.y - from.y) / distance,
    // It touches the water each `hopLength`. It dives at a touch behind Seven.
    lineLength: Math.max(Math.ceil((distance + hopLength * 0.6) / hopLength), hops) * hopLength,
  });
}

/** One drop of the fan. The whirl lets go of it on its tangent. */
function spray(state: GameState, whirl: Whirl, index: number): void {
  const { drops, spread, speed, radius } = WHIRLIGIG.spray;
  const angle = whirl.aim + whirl.spin * (index / (drops - 1) - 0.5) * spread;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const from = slingPoint(whirl, {
    x: whirl.x + direction.x * 2000,
    y: whirl.y + direction.y * 2000,
  });
  state.drops.push({
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    speedX: direction.x * speed,
    speedY: direction.y * speed,
    radius,
  });
}

/** One tick of the throw of a whirl. `up`: its beetles on the water. */
function sling(state: GameState, whirl: Whirl, up: Whirligig[], events: SimEvent[]): void {
  const { attacks } = state;
  whirl.ticks += 1;
  if (whirl.phase === "roaming") return;
  // Frightened, they let go: no throw.
  if (up.length < WHIRLIGIG.leastToThrow || state.over !== null) {
    enter(whirl, "roaming");
    return;
  }
  const at = { x: whirl.x, y: whirl.y };
  switch (whirl.phase) {
    case "spinning": {
      if (whirl.ticks < ticksOf(WHIRLIGIG.spinSeconds)) return;
      attacks.whirligig.throws += 1;
      if (attacks.whirligig.throws % 2 === 1) {
        loose(state, whirl, up);
        enter(whirl, "locking");
        return;
      }
      const target = aimPointOf(state, null);
      whirl.aim = Math.atan2(target.y - whirl.y, target.x - whirl.x);
      events.push({ type: "whirligig-throw", ...at });
      enter(whirl, "spraying");
      return;
    }
    case "locking":
      // The beetle goes on by itself (`whirligigs.ts`).
      if (whirl.ticks >= ticksOf(WHIRLIGIG.skip.lockSeconds)) enter(whirl, "roaming");
      return;
    case "spraying": {
      const { drops, everySeconds } = WHIRLIGIG.spray;
      const every = ticksOf(everySeconds);
      if (whirl.ticks % every !== 0) return;
      spray(state, whirl, whirl.ticks / every - 1);
      if (whirl.ticks >= every * drops) enter(whirl, "roaming");
      return;
    }
  }
}

/** The next throw: any whirl that can, but not the one nearest to the line of fire of Seven, if there is another one. */
function startThrow(state: GameState, ready: Whirl[], events: SimEvent[]): void {
  const attack = state.attacks.whirligig;
  attack.ticks -= 1;
  if (attack.ticks > 0 || ready.length === 0 || state.over !== null) return;
  const aside = (whirl: Whirl) => Math.abs(whirl.x - state.player.x);
  const sorted = ready.toSorted((one, other) => aside(other) - aside(one));
  const choices = sorted.slice(0, Math.max(sorted.length - 1, 1));
  const whirl = choices[Math.floor(random(state) * choices.length)];
  if (whirl === undefined) return;
  enter(whirl, "spinning");
  events.push({ type: "whirligig-spin", x: whirl.x, y: whirl.y });
  attack.ticks = ticksOf(WHIRLIGIG.attackEverySeconds);
}

/** Moves all whirls for one tick, and starts their throws. `free` are the beetles that are not wrapped. */
export function moveWhirls(
  state: GameState,
  free: Whirligig[],
  group: WhirligigGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.whirligig;
  for (let number = attack.whirls.length; number < whirlsOf(group); number++)
    attack.whirls.push(createWhirl(group, number));
  const all = free.filter(isIn);
  const members = new Map<Whirl, Whirligig[]>();
  for (const whirl of attack.whirls) {
    const own = all.filter((beetle) => beetle.whirl === whirl.number);
    if (own.length > 0) members.set(whirl, own);
  }
  for (const whirl of attack.whirls) {
    const own = members.get(whirl) ?? [];
    wander(
      group,
      whirl,
      [...members.keys()].filter((other) => other !== whirl),
    );
    whirl.pace += (paceOf(whirl) - whirl.pace) * Math.min(12 * TICK_SECONDS, 1);
    whirl.turn += whirl.pace * TICK_SECONDS;
    seat(whirl, own);
    sling(
      state,
      whirl,
      own.filter((beetle) => isUp(beetle) || beetle.state === "loosing"),
      events,
    );
  }
  // The ones that still come do not count as the last ones.
  if (areLast(state)) gatherLast(members);
  else meet(state, members);
  const ready = attack.whirls.filter(
    (whirl) =>
      whirl.phase === "roaming" &&
      whirl.fleeTicks === 0 &&
      (members.get(whirl) ?? []).filter(isUp).length >= WHIRLIGIG.leastToThrow,
  );
  startThrow(state, ready, events);
}

/** True when only the last beetles are left: they are out of breath and do not dive. */
export function areLast(state: GameState): boolean {
  return state.enemies.filter((enemy) => enemy.kind === "whirligig").length <= WHIRLIGIG.last;
}

/** The whirls at the start of a wave. */
export function firstWhirls(): GameState["attacks"]["whirligig"] {
  return { ticks: ticksOf(WHIRLIGIG.firstAttackSeconds), throws: 0, whirls: [] };
}
