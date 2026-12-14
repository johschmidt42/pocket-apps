import { DRAGONFLY as BOSS, type DragonflyGroup } from "../content/dragonfly.ts";
import { clamp, smooth } from "./curves.ts";
import {
  after,
  alongBody,
  dragonflyPhase,
  each,
  pushFan,
  setWay,
  toEdge,
  turnTo,
} from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { Dragonfly, GameState } from "./state.ts";

/**
 * The dragonfly in the air (`dragonfly.ts`), the phases 2 and 3: its hunt to the place where Seven will be, its flight
 * backwards, and its wind. See `hunt`, `retreat` and `wind` in `DRAGONFLY`.
 */

/** The attacks of the dragonfly start. */
export function startHunt(boss: Dragonfly): void {
  boss.hunts += 1;
  setState(boss, "tracking");
}

export function startRetreat(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { ahead, lowest, highest } = BOSS.retreat;
  const { player } = state;
  setWay(boss, clamp(player.x, -520, 520), clamp(player.y + ahead, lowest, highest));
  setState(boss, "darting");
  events.push({ type: "dragonfly-dart", x: boss.x, y: boss.y });
}

export function startWind(boss: Dragonfly, group: DragonflyGroup): void {
  setWay(boss, 0, group.top + 10);
  setState(boss, "going");
}

/** The flights of the hunt now. */
export function flightsOf(boss: Dragonfly): number {
  const { flights } = dragonflyPhase(boss);
  return flights[(boss.hunts - 1) % flights.length] ?? 1;
}

/** The time in which the mark runs ahead of Seven, before it closes. */
export function trackSeconds(boss: Dragonfly): number {
  const { aimSeconds, nextAimSeconds } = dragonflyPhase(boss);
  return boss.fired === 0 ? aimSeconds : nextAimSeconds;
}

/** It watches the flight of Seven in each tick: his mean speed. */
export function watchSeven(state: GameState, boss: Dragonfly): void {
  const { player } = state;
  const part = Math.min(TICK_SECONDS / BOSS.hunt.meanSeconds, 1);
  boss.leadX += ((player.x - boss.sevenX) / TICK_SECONDS - boss.leadX) * part;
  boss.leadY += ((player.y - boss.sevenY) / TICK_SECONDS - boss.leadY) * part;
  boss.sevenX = player.x;
  boss.sevenY = player.y;
}

/** The mark: the place where Seven will be when the dragonfly gets there, if he flies on as now. */
function leadMark(state: GameState, boss: Dragonfly): void {
  const { lockSeconds, flightSeconds, most } = BOSS.hunt;
  const lead = lockSeconds + flightSeconds;
  const far = Math.hypot(boss.leadX, boss.leadY) * lead;
  const part = far > most ? most / far : 1;
  const wide = FIELD.width / 2 - 50;
  const high = FIELD.height / 2 - 50;
  boss.markX = clamp(state.player.x + boss.leadX * lead * part, -wide, wide);
  boss.markY = clamp(state.player.y + boss.leadY * lead * part, -high, high);
}

/** The end of its flight through the mark: `beyond` past it, in the field. */
function endOf(boss: Dragonfly): Point {
  const { beyond, sideEdge, heightEdge } = BOSS.hunt;
  const dx = boss.markX - boss.x;
  const dy = boss.markY - boss.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const mark = { x: boss.markX, y: boss.markY };
  const margin = Math.min(FIELD.width / 2 - sideEdge, FIELD.height / 2 - heightEdge);
  const past = Math.min(beyond, toEdge(mark, dx / far, dy / far, margin));
  return { x: mark.x + (dx / far) * past, y: mark.y + (dy / far) * past };
}

/** The mark of the hunt for the view and the bot, or null. */
export type HuntMark = Point & {
  /** The part of its warning that is over: 0 to 1 while it runs ahead of Seven, 1 when it is closed. */
  part: number;
  locked: boolean;
  /** The line of its flight: from the dragonfly to its end. */
  from: Point;
  to: Point;
};

export function huntMark(boss: Dragonfly): HuntMark | null {
  const tracks = boss.state === "tracking";
  if (!tracks && boss.state !== "locked" && boss.state !== "striking") return null;
  const part = tracks ? Math.min((boss.stateTicks * TICK_SECONDS) / trackSeconds(boss), 1) : 1;
  return {
    x: boss.markX,
    y: boss.markY,
    part,
    locked: !tracks,
    from: { x: boss.x, y: boss.y },
    to: tracks ? endOf(boss) : { x: boss.toX, y: boss.toY },
  };
}

/** The speed of its flight to the mark: it is there after `flightSeconds`. */
function strikeSpeed(boss: Dragonfly): number {
  const { flightSeconds, slowest, fastest } = BOSS.hunt;
  const far = Math.hypot(boss.markX - boss.fromX, boss.markY - boss.fromY);
  return clamp(far / flightSeconds, slowest, fastest);
}

/** Near the end of its flight, it brakes in this distance. */
const BRAKE = 170;

/** It shoots along its line for one tick. Returns true at the end. */
function strike(boss: Dragonfly): boolean {
  const dx = boss.toX - boss.x;
  const dy = boss.toY - boss.y;
  const left = Math.hypot(dx, dy);
  const step = strikeSpeed(boss) * TICK_SECONDS * clamp(left / BRAKE, 0.22, 1);
  if (left <= step) {
    boss.x = boss.toX;
    boss.y = boss.toY;
    return true;
  }
  boss.x += (dx / left) * step;
  boss.y += (dy / left) * step;
  return false;
}

/** It stops dead in the air: the water on its wings flies on, as a fan back to Seven. */
function flingBack(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { stopDrops } = dragonflyPhase(boss);
  const { stopApart, stopSpeed } = BOSS.hunt;
  const angle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  pushFan(state, boss, angle, stopDrops, stopApart, stopSpeed, BOSS.retreat.radius);
  events.push({ type: "dragonfly-fan", x: boss.x, y: boss.y });
}

/** The lily pad for its rest: the one that is nearest to it, but not under Seven. */
function nextPad(state: GameState, boss: Dragonfly): Point {
  const { player } = state;
  const cost = (pad: Point) =>
    Math.hypot(pad.x - boss.x, pad.y - boss.y) +
    (Math.hypot(pad.x - player.x, pad.y - player.y) < 230 ? 2000 : 0);
  return [...BOSS.pads].sort((one, other) => cost(one) - cost(other))[0] ?? boss;
}

/** It flies on its line after Seven, with the jerks of a dragonfly. */
export function hover(state: GameState, boss: Dragonfly, group: DragonflyGroup): void {
  const { speed, side, jerk, jerkSeconds, turnSpeed } = BOSS.hover;
  boss.jerkTicks -= 1;
  if (boss.jerkTicks <= 0) {
    boss.jerkX = (random(state) * 2 - 1) * jerk;
    boss.jerkTicks = ticksOf(jerkSeconds);
  }
  const step = speed * TICK_SECONDS;
  boss.x += clamp(clamp(state.player.x + boss.jerkX, -side, side) - boss.x, -step, step);
  boss.y += clamp(group.top - boss.y, -step, step);
  turnTo(boss, state.player.x - boss.x, state.player.y - boss.y, turnSpeed);
}

/** One fan of drops from its head to Seven. */
function throwFan(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { apart, speed, radius } = BOSS.retreat;
  const { fanDrops } = dragonflyPhase(boss);
  const at = alongBody(boss, 80);
  // Each second fan has one drop less: its drops fly through the gaps of the fan before it.
  const count = boss.fired % 2 === 0 ? fanDrops : fanDrops - 1;
  const angle = Math.atan2(boss.aimY, boss.aimX);
  pushFan(state, at, angle, count, apart, speed, radius);
  boss.fired += 1;
  events.push({ type: "dragonfly-fan", ...at });
}

/** It flies backwards up to its line, in a curve to the left and to the right. */
function flyBack(boss: Dragonfly, group: DragonflyGroup, seconds: number): void {
  const part = Math.min((boss.stateTicks * TICK_SECONDS) / seconds, 1);
  boss.y = boss.fromY + (group.top + 30 - boss.fromY) * smooth(part);
  const weave = Math.sin(part * Math.PI * 2) * BOSS.retreat.weave;
  boss.x = clamp(boss.fromX + weave, -BOSS.hover.side, BOSS.hover.side);
}

/** The speed of the wind to the side for a petal at this height, in units per second. */
export function windAt(tick: number, y: number): number {
  const { strength, swingSeconds } = BOSS.wind;
  return strength * Math.sin((2 * Math.PI * tick * TICK_SECONDS) / swingSeconds + y / 260);
}

/** The wind for one tick: it gets up while the dragonfly beats its wings, and it carries all petals. */
export function blow(state: GameState, boss: Dragonfly): void {
  const beats = boss.state === "beating";
  boss.wind = clamp(boss.wind + (beats ? 1.8 : -0.4) * TICK_SECONDS, 0, 1);
  for (const drop of state.drops) {
    if (drop.look === "petal") drop.speedX = windAt(state.tick, drop.y) * (0.35 + 0.65 * boss.wind);
  }
}

/** A petal falls from the top edge. The petals come from all columns in turns: no column is free for long. */
function dropPetal(state: GameState): void {
  const { fall, radius } = BOSS.wind;
  const x = (random(state) * 2 - 1) * (FIELD.width / 2 - 10);
  const y = FIELD.height / 2 + 24;
  const speedY = -fall * (0.85 + 0.3 * random(state));
  state.drops.push({ x, y, prevX: x, prevY: y, speedX: 0, speedY, radius, look: "petal" });
}

/** The states of an attack of the dragonfly. */
export type FlyMove =
  | "tracking"
  | "locked"
  | "striking"
  | "stopping"
  | "settling"
  | "basking"
  | "starting"
  | "darting"
  | "glaring"
  | "backing"
  | "going"
  | "beating";

/** One tick of an attack of the dragonfly. Returns true when the attack is over. `move` is its state now. */
export function flyAttack(
  state: GameState,
  boss: Dragonfly,
  move: FlyMove,
  group: DragonflyGroup,
  events: SimEvent[],
): boolean {
  const { hunt, retreat, wind } = BOSS;
  const { player } = state;
  const seconds = boss.stateTicks * TICK_SECONDS;
  const phase = dragonflyPhase(boss);
  switch (move) {
    case "tracking":
      leadMark(state, boss);
      turnTo(boss, boss.markX - boss.x, boss.markY - boss.y, 11);
      if (seconds < trackSeconds(boss)) return false;
      boss.fromX = boss.x;
      boss.fromY = boss.y;
      ({ x: boss.toX, y: boss.toY } = endOf(boss));
      setState(boss, "locked");
      events.push({ type: "dragonfly-lock", x: boss.markX, y: boss.markY });
      return false;
    case "locked": {
      turnTo(boss, boss.markX - boss.fromX, boss.markY - boss.fromY, 30);
      // It pulls back before it shoots off.
      const back = 34 * smooth(seconds / hunt.lockSeconds);
      boss.x = boss.fromX - boss.aimX * back;
      boss.y = boss.fromY - boss.aimY * back;
      if (seconds < hunt.lockSeconds) return false;
      setState(boss, "striking");
      events.push({ type: "dragonfly-strike", x: boss.x, y: boss.y });
      return false;
    }
    case "striking":
      if (each(boss, 0.06)) events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 0.9 });
      if (!strike(boss)) return false;
      boss.fired += 1;
      flingBack(state, boss, events);
      if (boss.fired < flightsOf(boss)) {
        setState(boss, "stopping");
        return false;
      }
      {
        const pad = nextPad(state, boss);
        setWay(boss, pad.x, pad.y);
      }
      setState(boss, "settling");
      events.push({ type: "dragonfly-dart", x: boss.x, y: boss.y });
      return false;
    case "stopping":
      turnTo(boss, player.x - boss.x, player.y - boss.y, 16);
      if (after(boss, hunt.stopSeconds)) setState(boss, "tracking");
      return false;
    case "settling":
      if (after(boss, hunt.settleSeconds * 0.5)) turnTo(boss, 0, -1, 9);
      else turnTo(boss, boss.toX - boss.fromX, boss.toY - boss.fromY, 14);
      if (moveOnWay(boss, hunt.settleSeconds) < 1) return false;
      setState(boss, "basking");
      events.push({ type: "dragonfly-perch", x: boss.x, y: boss.y });
      events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 2 });
      return false;
    case "basking":
      if (after(boss, phase.baskSeconds)) startUp(boss, group);
      return false;
    case "starting":
      turnTo(boss, player.x - boss.x, player.y - boss.y, 4);
      return moveOnWay(boss, hunt.startSeconds) >= 1;
    case "darting":
      turnTo(boss, player.x - boss.x, player.y - boss.y, 12);
      if (moveOnWay(boss, retreat.dartSeconds) >= 1) setState(boss, "glaring");
      return false;
    case "glaring":
      turnTo(boss, player.x - boss.x, player.y - boss.y, 6);
      if (!after(boss, retreat.glareSeconds)) return false;
      boss.fromX = boss.x;
      boss.fromY = boss.y;
      setState(boss, "backing");
      return false;
    case "backing": {
      const length = retreat.everySeconds * phase.fans;
      flyBack(boss, group, length);
      turnTo(boss, player.x - boss.x, player.y - boss.y, 2.2);
      if (boss.fired < phase.fans) {
        if (seconds >= retreat.everySeconds * boss.fired) throwFan(state, boss, events);
        return false;
      }
      return after(boss, length + retreat.afterSeconds);
    }
    case "going":
      turnTo(boss, 0, -1, 8);
      if (moveOnWay(boss, wind.goSeconds) < 1) return false;
      setState(boss, "beating");
      events.push({ type: "dragonfly-wind", x: boss.x, y: boss.y });
      return false;
    case "beating":
      turnTo(boss, 0, -1, 8);
      if (each(boss, wind.everySeconds)) dropPetal(state);
      if (each(boss, 0.5)) {
        events.push({ type: "dragonfly-beat", x: boss.x, y: boss.y });
        events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 3.4 });
      }
      return after(boss, wind.beatSeconds);
  }
}

/** It flies up from the lily pad to its line. */
export function startUp(boss: Dragonfly, group: DragonflyGroup): void {
  setWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), group.top);
  setState(boss, "starting");
}
