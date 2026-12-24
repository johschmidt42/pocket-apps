import { THE_COUNT as BOSS } from "../content/count.ts";
import {
  countAfter,
  countPart,
  countPhase,
  countReach,
  countToField,
  countTurn,
  countWay,
} from "./count-body.ts";
import { countSnacks } from "./count-guests.ts";
import { countCries, hasCountHeard, isCountRingOver } from "./count-sound.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop, pushFan, toEdge } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import type { BatLane, Count, GameState, Side } from "./state.ts";

/**
 * The attacks of the Count (`count.ts`): the echo and its strike, the cape, the swoop, the hunt, the colony and the fall from
 * the roof. Each attack returns true at its end: then he flies on his line again.
 */

/** The side of the field where Seven is, from the middle of the Count. */
export function countSide(state: GameState, boss: Count): Side {
  return state.player.x >= boss.x ? 1 : -1;
}

/** He looks at the place of Seven, at most `speed` radians per second. He does not look up from his line. */
function lookAtSeven(state: GameState, boss: Count, speed: number): void {
  countTurn(boss, state.player.x - boss.x, state.player.y - boss.y, speed);
}

/** He starts an echo: he breathes in. */
export function startCountEcho(boss: Count): void {
  setState(boss, "inhaling");
}

/** The end of a dive through a place: `beyond` past it, in the field. */
function through(boss: Count, at: Point, beyond: number, least: number): Point {
  const far = Math.max(Math.hypot(at.x - boss.x, at.y - boss.y), 1);
  const x = (at.x - boss.x) / far;
  const y = (at.y - boss.y) / far;
  const way = Math.min(Math.max(far + beyond, least), Math.max(toEdge(boss, x, y, 95), 60));
  return { x: boss.x + x * way, y: boss.y + y * way };
}

/** He dives to a place, with his head ahead. */
function dive(boss: Count, to: Point, state: "striking" | "lunging"): void {
  countWay(boss, to.x, to.y);
  const far = Math.max(Math.hypot(to.x - boss.x, to.y - boss.y), 1);
  boss.aimX = (to.x - boss.x) / far;
  boss.aimY = (to.y - boss.y) / far;
  setState(boss, state);
}

/**
 * His fast flight for one tick, at `speed` on his way. He eats the moths on it. Returns true at its end.
 */
function flyFast(state: GameState, boss: Count, speed: number, events: SimEvent[]): boolean {
  const far = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  const part = moveOnWay(boss, Math.max(far / speed, 0.16));
  countSnacks(state, boss, countReach(boss) ?? 0, events);
  return part >= 1;
}

/**
 * In a weak moment, he drags himself up to a height where Seven can fly under him and hit him. He gets nearer to the
 * middle too: at the edge, his wings lie in the way.
 */
function dragUp(boss: Count): void {
  const step = BOSS.weakPlace.speed * TICK_SECONDS;
  boss.y += clamp(BOSS.weakPlace.y - boss.y, 0, step);
  boss.x += clamp(clamp(boss.x, -BOSS.weakPlace.side, BOSS.weakPlace.side) - boss.x, -step, step);
}

/** One tick of the echo. Returns true at its end. */
function echo(
  state: GameState,
  boss: Count,
  now: "inhaling" | "crying" | "pointing" | "striking" | "landing" | "puzzled",
  events: SimEvent[],
): boolean {
  const { inhaleSeconds, nextSeconds, puzzledSeconds } = BOSS.sound;
  const { cries, strikeSeconds, splash } = countPhase(boss);
  switch (now) {
    case "inhaling":
      lookAtSeven(state, boss, 5);
      if (!countAfter(boss, boss.fired === 0 ? inhaleSeconds : nextSeconds)) return false;
      boss.fired += 1;
      setState(boss, "crying");
      countCries(boss, events);
      return false;
    case "crying":
      if (hasCountHeard(boss)) setState(boss, "pointing");
      else if (isCountRingOver(state, boss)) {
        setState(boss, "puzzled");
        events.push({ type: "count-puzzled", x: boss.x, y: boss.y });
      }
      return false;
    case "pointing":
      countTurn(boss, boss.markX - boss.x, boss.markY - boss.y, 9);
      if (!countAfter(boss, strikeSeconds)) return false;
      dive(
        boss,
        through(boss, { x: boss.markX, y: boss.markY }, BOSS.strike.beyond, 0),
        "striking",
      );
      events.push({ type: "count-dive", x: boss.x, y: boss.y });
      return false;
    case "striking":
      if (!flyFast(state, boss, BOSS.strike.speed, events)) return false;
      setState(boss, "landing");
      // His claws tear the floor open.
      if (splash > 0) {
        events.push({ type: "count-claw", x: boss.x, y: boss.y });
        const apart = (2 * Math.PI) / splash;
        pushFan(state, boss, 0, splash, apart, BOSS.roof.ringSlow, BOSS.cape.radius);
      }
      return false;
    case "landing":
      lookAtSeven(state, boss, 6);
      if (!countAfter(boss, BOSS.strike.restSeconds)) return false;
      if (boss.fired >= cries) return true;
      setState(boss, "inhaling");
      return false;
    case "puzzled":
      dragUp(boss);
      return countAfter(boss, puzzledSeconds);
  }
}

/** He wraps himself in his cape. */
export function startCountCape(state: GameState, boss: Count, events: SimEvent[]): void {
  setState(boss, "wrapping");
  boss.side = countSide(state, boss);
  events.push({ type: "count-wrap", x: boss.x, y: boss.y });
}

/** The drops of a sweep up to the part `part` of it: one after the other, from one side to the other one. */
function throwDrops(state: GameState, boss: Count, from: number, to: number): void {
  const { arc, speed, slow, radius } = BOSS.cape;
  const { drops } = countPhase(boss);
  // Each second sweep is half a gap aside: its drops fly through the gaps of the last one.
  const shift = boss.fired % 2 === 0 ? 0 : 0.5;
  for (let drop = Math.floor(from * drops); drop < Math.floor(to * drops); drop++) {
    const turn = ((drop + shift) / (drops - 1) - 0.5) * arc;
    const angle = -Math.PI / 2 + boss.side * turn;
    const at = countToField(boss, boss.side * turn * 55, -BOSS.radius * 0.6);
    pushDrop(state, at, angle, speed, radius);
    // In his last phase, a second, slower wall follows with only each second drop.
    if (boss.phase === 3 && drop % 2 === 0) pushDrop(state, at, angle, slow, radius);
  }
}

/** One tick of the cape. Returns true at its end. */
function cape(
  state: GameState,
  boss: Count,
  now: "wrapping" | "closed" | "sweeping" | "bared",
  events: SimEvent[],
): boolean {
  const { wrapSeconds, closedSeconds, sweepSeconds, betweenSeconds, baredSeconds } = BOSS.cape;
  const { sweeps } = countPhase(boss);
  if (now !== "bared") countTurn(boss, 0, -1, 7);
  switch (now) {
    case "wrapping":
      if (countAfter(boss, wrapSeconds)) setState(boss, "closed");
      return false;
    case "closed": {
      // He glides over Seven, wrapped as a shroud.
      const step = BOSS.cape.glide * TICK_SECONDS;
      const { side } = BOSS.hover;
      boss.x += clamp(clamp(state.player.x, -side, side) - boss.x, -step, step);
      boss.y += clamp(BOSS.cape.from - boss.y, -step * 0.5, step * 0.5);
      if (!countAfter(boss, closedSeconds)) return false;
      setState(boss, "sweeping");
      events.push({ type: "count-sweep", x: boss.x, y: boss.y });
      return false;
    }
    case "sweeping": {
      const before = countPart({ ...boss, stateTicks: boss.stateTicks - 1 }, sweepSeconds);
      throwDrops(state, boss, before, countPart(boss, sweepSeconds));
      if (!countAfter(boss, sweepSeconds)) return false;
      if (boss.fired + 1 < sweeps && !countAfter(boss, sweepSeconds + betweenSeconds)) return false;
      boss.fired += 1;
      if (boss.fired >= sweeps) {
        setState(boss, "bared");
        return false;
      }
      setState(boss, "sweeping");
      boss.side = boss.side === 1 ? -1 : 1;
      events.push({ type: "count-sweep", x: boss.x, y: boss.y });
      return false;
    }
    case "bared":
      return countAfter(boss, baredSeconds);
  }
}

/** He leaves the field for a swoop. */
export function startCountSwoop(state: GameState, boss: Count, events: SimEvent[]): void {
  setState(boss, "leaving");
  boss.side = countSide(state, boss);
  countWay(boss, boss.side * -260, FIELD.height / 2 + 330);
  events.push({ type: "count-leave", x: boss.x, y: boss.y });
}

/** The point of his curve at the part `part`, and his direction there. The curve goes through the mark at its half. */
export function countCurve(boss: Count, part: number): Point & { aimX: number; aimY: number } {
  const { startX, startY } = BOSS.swoop;
  const from = { x: -boss.side * startX, y: startY };
  const to = { x: boss.side * startX, y: startY * 0.75 };
  const over = {
    x: 2 * boss.markX - (from.x + to.x) / 2,
    y: 2 * boss.markY - (from.y + to.y) / 2,
  };
  const rest = 1 - part;
  const x = 2 * rest * (over.x - from.x) + 2 * part * (to.x - over.x);
  const y = 2 * rest * (over.y - from.y) + 2 * part * (to.y - over.y);
  const long = Math.max(Math.hypot(x, y), 1);
  return {
    x: rest * rest * from.x + 2 * rest * part * over.x + part * part * to.x,
    y: rest * rest * from.y + 2 * rest * part * over.y + part * part * to.y,
    aimX: x / long,
    aimY: y / long,
  };
}

/** His shadow starts on the next curve: through the place of Seven now. */
function shadow(state: GameState, boss: Count, events: SimEvent[]): void {
  setState(boss, "shadowing");
  boss.markX = clamp(state.player.x, -520, 520);
  boss.markY = clamp(state.player.y, -330, 60);
  Object.assign(boss, countCurve(boss, 0));
  events.push({ type: "count-shadow", x: boss.markX, y: boss.markY });
}

/** One tick of the swoop. Returns true at its end. */
function swoop(
  state: GameState,
  boss: Count,
  now: "leaving" | "shadowing" | "swooping",
  events: SimEvent[],
): boolean {
  const { leaveSeconds, shadowSeconds, swoopSeconds, shedSeconds, shedSpeed } = BOSS.swoop;
  switch (now) {
    case "leaving":
      moveOnWay(boss, leaveSeconds);
      countTurn(boss, boss.toX - boss.fromX, boss.toY - boss.fromY, 9);
      if (countAfter(boss, leaveSeconds)) shadow(state, boss, events);
      return false;
    case "shadowing":
      if (!countAfter(boss, shadowSeconds)) return false;
      setState(boss, "swooping");
      events.push({ type: "count-swoop", x: boss.markX, y: boss.markY });
      return false;
    case "swooping": {
      Object.assign(boss, countCurve(boss, countPart(boss, swoopSeconds)));
      countSnacks(state, boss, BOSS.swoop.radius, events);
      if (boss.phase > 1 && boss.stateTicks % ticksOf(shedSeconds) === 0) {
        const angle = Math.atan2(boss.aimY, boss.aimX);
        for (const side of [1, -1])
          pushDrop(state, boss, angle + side * 1.9, shedSpeed, BOSS.cape.radius);
      }
      if (!countAfter(boss, swoopSeconds)) return false;
      boss.fired += 1;
      if (boss.fired >= countPhase(boss).swoops) {
        // He comes back from over the top edge.
        Object.assign(boss, { x: boss.side * 260, y: FIELD.height / 2 + 280, aimX: 0, aimY: -1 });
        boss.prevX = boss.x;
        boss.prevY = boss.y;
        return true;
      }
      boss.side = boss.side === 1 ? -1 : 1;
      shadow(state, boss, events);
      return false;
    }
  }
}

/** He starts to hunt: he aims at Seven. */
export function startCountHunt(state: GameState, boss: Count, events: SimEvent[]): void {
  setState(boss, "tracking");
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  events.push({ type: "count-track", x: boss.x, y: boss.y });
}

/** The time of his aim before the next lunge: the first one is longer. */
export function countAimSeconds(boss: Count): number {
  return countPhase(boss).aimSeconds + (boss.fired === 0 ? BOSS.hunt.firstSeconds : 0);
}

/** The end of the next lunge. */
export function countLungeEnd(boss: Count): Point {
  const { beyond, least } = BOSS.hunt;
  return through(boss, { x: boss.markX, y: boss.markY }, beyond, least);
}

/** One tick of the hunt. Returns true at its end. */
function hunt(
  state: GameState,
  boss: Count,
  now: "tracking" | "lunging" | "panting",
  events: SimEvent[],
): boolean {
  const { lockSeconds, speed, pantSeconds } = BOSS.hunt;
  switch (now) {
    case "tracking": {
      const seconds = countAimSeconds(boss);
      if (!countAfter(boss, seconds - lockSeconds)) {
        boss.markX = state.player.x;
        boss.markY = state.player.y;
      }
      countTurn(boss, boss.markX - boss.x, boss.markY - boss.y, 14);
      if (!countAfter(boss, seconds)) return false;
      dive(boss, countLungeEnd(boss), "lunging");
      events.push({ type: "count-lunge", x: boss.x, y: boss.y });
      return false;
    }
    case "lunging":
      if (!flyFast(state, boss, speed, events)) return false;
      boss.fired += 1;
      if (boss.fired < countPhase(boss).lunges) startCountHunt(state, boss, events);
      else setState(boss, "panting");
      return false;
    case "panting":
      dragUp(boss);
      lookAtSeven(state, boss, 2);
      return countAfter(boss, pantSeconds);
  }
}

/** He calls his family. */
export function startCountColony(boss: Count, events: SimEvent[]): void {
  setState(boss, "calling");
  events.push({ type: "count-call", x: boss.x, y: boss.y });
}

/** One tick of the call: the lanes get their marks. Returns true at its end. The bats come while he does the next thing. */
function colony(state: GameState, boss: Count): boolean {
  const { callSeconds, nextSeconds, half } = BOSS.colony;
  const { lanes } = countPhase(boss);
  countTurn(boss, 0, -1, 6);
  const { player } = state;
  const lane = (axis: BatLane["axis"], at: number, side: Side) => {
    boss.lanes.push({ axis, at, side, ticks: 0, sent: false });
  };
  if (boss.stateTicks === ticksOf(callSeconds * 0.45)) {
    const low = -FIELD.height / 2 + half;
    lane("across", clamp(player.y, low, 40), player.x >= 0 ? -1 : 1);
  }
  if (lanes < 2) return countAfter(boss, callSeconds);
  if (boss.stateTicks === ticksOf(callSeconds * 0.45 + nextSeconds)) {
    const wide = FIELD.width / 2 - half;
    lane("down", clamp(player.x, -wide, wide), 1);
  }
  return countAfter(boss, callSeconds * 0.45 + nextSeconds + 0.1);
}

/** He climbs to the roof. */
export function startCountRoof(boss: Count, events: SimEvent[]): void {
  setState(boss, "climbing");
  countWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), BOSS.roof.y);
  events.push({ type: "count-leave", x: boss.x, y: boss.y });
}

/** One tick of the fall from the roof. Returns true at its end. */
function roof(
  state: GameState,
  boss: Count,
  now: "climbing" | "hanging" | "loosening" | "falling" | "kneeling",
  events: SimEvent[],
): boolean {
  const { climbSeconds, up, fallSeconds, ring, ringSpeed, ringSlow, kneelSeconds, lowest } =
    BOSS.roof;
  countTurn(boss, 0, -1, 7);
  switch (now) {
    case "climbing":
      boss.up = 1 + (up - 1) * smooth(countPart(boss, climbSeconds));
      moveOnWay(boss, climbSeconds);
      if (!countAfter(boss, climbSeconds)) return false;
      setState(boss, "hanging");
      return false;
    case "hanging": {
      const cryAt = ticksOf(BOSS.sound.inhaleSeconds);
      if (boss.stateTicks === cryAt) countCries(boss, events);
      if (boss.stateTicks <= cryAt) return false;
      if (hasCountHeard(boss)) {
        setState(boss, "loosening");
      } else if (isCountRingOver(state, boss)) {
        // He heard no one: he flies back to his line.
        events.push({ type: "count-puzzled", x: boss.x, y: boss.y });
        return true;
      }
      return false;
    }
    case "loosening":
      if (!countAfter(boss, countPhase(boss).strikeSeconds)) return false;
      countWay(boss, boss.markX, Math.max(boss.markY, lowest));
      setState(boss, "falling");
      events.push({ type: "count-fall", x: boss.markX, y: boss.markY });
      return false;
    case "falling": {
      const part = moveOnWay(boss, fallSeconds);
      boss.up = up + (1 - up) * part * part;
      if (part < 1) return false;
      setState(boss, "kneeling");
      countSnacks(state, boss, BOSS.roof.slamRadius, events);
      events.push({ type: "count-slam", x: boss.x, y: boss.y });
      const apart = (2 * Math.PI) / ring;
      pushFan(state, boss, 0, ring, apart, ringSpeed, BOSS.cape.radius);
      pushFan(state, boss, apart / 2, ring, apart, ringSlow, BOSS.cape.radius);
      return false;
    }
    case "kneeling":
      if (countAfter(boss, 0.25)) dragUp(boss);
      return countAfter(boss, kneelSeconds);
  }
}

/** The states of the Count in an attack. */
export type CountAttackState = Extract<
  Count["state"],
  | "inhaling"
  | "crying"
  | "pointing"
  | "striking"
  | "landing"
  | "puzzled"
  | "wrapping"
  | "closed"
  | "sweeping"
  | "bared"
  | "leaving"
  | "shadowing"
  | "swooping"
  | "tracking"
  | "lunging"
  | "panting"
  | "calling"
  | "climbing"
  | "hanging"
  | "loosening"
  | "falling"
  | "kneeling"
>;

/** One tick of an attack (`now` is the state of the boss). Returns true at its end. */
export function countAttackTick(
  state: GameState,
  boss: Count,
  now: CountAttackState,
  events: SimEvent[],
): boolean {
  switch (now) {
    case "inhaling":
    case "crying":
    case "pointing":
    case "striking":
    case "landing":
    case "puzzled":
      return echo(state, boss, now, events);
    case "wrapping":
    case "closed":
    case "sweeping":
    case "bared":
      return cape(state, boss, now, events);
    case "leaving":
    case "shadowing":
    case "swooping":
      return swoop(state, boss, now, events);
    case "tracking":
    case "lunging":
    case "panting":
      return hunt(state, boss, now, events);
    case "calling":
      return colony(state, boss);
    case "climbing":
    case "hanging":
    case "loosening":
    case "falling":
    case "kneeling":
      return roof(state, boss, now, events);
  }
}
