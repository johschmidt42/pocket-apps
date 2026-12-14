import { CADDIS as BOSS } from "../content/caddis.ts";
import { handOf } from "./caddis-ways.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import type { CaddisThing, GameState, LeadSwing } from "./state.ts";

/**
 * The wrecking ball of the Master Builder (`caddis.ts`): the lead of an angler on a thread of silk. It hangs at one side, and
 * the arc of its next swing shows. Then it sweeps through the place where Seven was, and throws drops to the outside. After
 * the last swing the thread lets go, and the lead flies at him. See `CADDIS.wreck`.
 */

/** The angle of a place from the hand, in radians: 0 is straight down, more is to the right. */
const angleTo = (hand: Point, { x, y }: Point): number => Math.atan2(x - hand.x, hand.y - y);

/** The place at the end of a thread. */
export function onThread(hand: Point, angle: number, long: number): Point {
  return { x: hand.x + Math.sin(angle) * long, y: hand.y - Math.cos(angle) * long };
}

/** The swing from the angle `from` through the place of Seven, to the side `side` (1: to the right). */
export function swingThrough(
  hand: Point,
  seven: Point,
  side: number,
  { long, from }: Pick<LeadSwing, "long" | "from">,
): LeadSwing {
  const { beyond, least, widest, shortest, longest } = BOSS.wreck;
  const past = clamp(angleTo(hand, seven) * side + beyond, from * side + least, widest);
  const goal = clamp(Math.hypot(seven.x - hand.x, seven.y - hand.y), shortest, longest);
  return { long, goal, from, to: past * side };
}

/** The part of its time in its state now that is over, `ahead` ticks from now. */
const partOf = (thing: CaddisThing, seconds: number, ahead: number): number =>
  Math.min((thing.stateTicks + ahead) / ticksOf(seconds), 1);

/** The place of the lead on its thread `ahead` ticks from now: also in the sweep after it hung. */
export function leadPlace(
  thing: CaddisThing,
  swing: LeadSwing,
  hand: Point,
  ahead = 0,
): Point & { angle: number } {
  const { hangSeconds, sweepSeconds } = BOSS.wreck;
  const { long, goal, from, to } = swing;
  const hangs = thing.state === "hanging" ? ticksOf(hangSeconds) - thing.stateTicks : 0;
  if (hangs > ahead) {
    const now = long + (goal - long) * smooth(partOf(thing, hangSeconds, ahead));
    return { ...onThread(hand, from, now), angle: from };
  }
  const part =
    thing.state === "hanging"
      ? Math.min((ahead - hangs) / ticksOf(sweepSeconds), 1)
      : partOf(thing, sweepSeconds, ahead);
  const angle = from + (to - from) * smooth(part);
  return { ...onThread(hand, angle, goal), angle };
}

/** True when the lead swung often enough: the thread lets go after it hung. */
export const isLastHang = (thing: CaddisThing): boolean =>
  thing.state === "hanging" && thing.leg >= BOSS.wreck.swings;

/** The end of its flight off the thread: through this place, and out of the field. */
export function flingEnd(from: Point, through: Point): Point {
  const far = Math.max(Math.hypot(through.x - from.x, through.y - from.y), 1);
  const way = FIELD.width * 1.4;
  return {
    x: from.x + ((through.x - from.x) / far) * way,
    y: from.y + ((through.y - from.y) / far) * way,
  };
}

/** The line of its flight: from its place at the end of the hang, when the thread has its full length, through Seven. */
function aimFling(thing: CaddisThing, swing: LeadSwing, hand: Point, seven: Point): void {
  thing.path = [flingEnd(onThread(hand, swing.from, swing.goal), seven)];
}

/** True when the lead flew out of the field. On a long thread, its flight can also start outside: then it still comes in. */
export function isFlungOut({ x, y, path }: CaddisThing): boolean {
  const end = path[0] ?? { x, y };
  return (
    x * Math.sign(end.x - x) > FIELD.width / 2 + 60 ||
    y * Math.sign(end.y - y) > FIELD.height / 2 + 60
  );
}

/** A drop flies off the lead to the outside of its arc. */
function shed(state: GameState, at: Point, angle: number): void {
  const { dropSpeed, dropRadius } = BOSS.wreck;
  state.drops.push({
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    speedX: Math.sin(angle) * dropSpeed,
    speedY: -Math.cos(angle) * dropSpeed,
    radius: dropRadius,
    look: "gravel",
  });
}

/** Moves the lead on its thread for one tick. */
export function swingLead(
  state: GameState,
  thing: CaddisThing,
  boss: Point,
  events: SimEvent[],
): void {
  const { swing } = thing;
  if (swing === null) return;
  const { hangSeconds, sweepSeconds, lock, drops } = BOSS.wreck;
  const hand = handOf(boss);
  const { x, y, angle } = leadPlace(thing, swing, hand);
  thing.x = x;
  thing.y = y;
  // Its eye looks to the hand.
  thing.spin = angle;
  if (thing.state === "hanging") {
    const part = thing.stateTicks / ticksOf(hangSeconds);
    if (isLastHang(thing)) {
      if (part < lock) aimFling(thing, swing, hand, state.player);
      if (part < 1) return;
      thing.swing = null;
      thing.leg = 0;
      thing.turning = 9 * thing.side;
      setState(thing, "flung");
      events.push({ type: "caddis-throw", x, y });
      return;
    }
    if (part < lock) thing.swing = swingThrough(hand, state.player, thing.side, swing);
    if (part < 1) return;
    setState(thing, "sweeping");
    events.push({ type: "caddis-sweep", x, y });
    return;
  }
  const ticks = ticksOf(sweepSeconds);
  const shown = Math.floor((thing.stateTicks * (drops + 1)) / ticks);
  const before = Math.floor(((thing.stateTicks - 1) * (drops + 1)) / ticks);
  if (shown > before && shown <= drops) shed(state, thing, angle);
  if (thing.stateTicks < ticks) return;
  thing.leg += 1;
  thing.side = -thing.side;
  thing.swing = swingThrough(hand, state.player, thing.side, { long: swing.goal, from: swing.to });
  setState(thing, "hanging");
  if (isLastHang(thing)) aimFling(thing, thing.swing, hand, state.player);
}
