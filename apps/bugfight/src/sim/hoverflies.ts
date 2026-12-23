import { HOVERFLY, type AntGroup } from "../content/enemies.ts";
import { clamp, smooth, smoother } from "./curves.ts";
import { aimAt, RETRY_SECONDS, setState, ticksOf, type Countdown } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { blockStarts, enterBlock, motionTick, placeOf } from "./formations.ts";
import { mayAttack } from "./motions.ts";
import type { Enemy, GameState, Hoverfly } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The hover fly ("Schwebfliege", chapter 3): harmless, but dressed as a wasp. No insect hovers better: it stands still
// in the air, then it darts so fast that the eye loses it. A male shadows his rival and copies each of his moves.
//
// Its idea is the shadow. In turns, the hover fly at its place nearest over Seven darts to a place beside his line of
// fire and copies his moves to the left and to the right, a moment later. It blinks (the warning). At the end of the
// blinking, it darts over the place where Seven will be if he flies on as he does. There it stands still, shoots a
// string of drops straight down, and darts back. Seven changes his direction at the last moment. Or he shoots it: when
// he turns around, his shadow comes a moment too late and is in his line of fire, and it stands still when it shoots. Away from its block, it
// does nothing else: the block itself does not shoot. See `HOVERFLY` in `content/enemies.ts`.

/** Adds the block of hover flies of a wave to the list. All wait out of the field. */
export function addHoverflies(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "hoverfly")) {
    enemies.push({
      kind: "hoverfly",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: HOVERFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      aimX: 0,
      aimY: -1,
      fromX: start.x,
      fromY: start.y,
      aside: 0,
      seenX: 0,
      paceX: 0,
    });
  }
}

/** True while a hover fly is away from its place: it shadows Seven, or it darts. */
export function isShadowing(fly: Hoverfly): boolean {
  return fly.state !== "waiting" && fly.state !== "entering" && fly.state !== "formation";
}

/** Faster than this, its aim did not fly: it is another one. */
const FASTEST_AIM = 3000;

/** The height at which a hover fly stands over Seven (or over the bark doll: it shadows the doll while it stands). */
function heightOver(state: GameState): number {
  return Math.min(aimPointOf(state, null).y + HOVERFLY.over, HOVERFLY.highest);
}

/** A place to the side, inside the field. */
const inside = ({ field }: GameState, x: number): number => {
  const most = field.right - HOVERFLY.radius - 12;
  return clamp(x, -most, most);
};

/** It starts a dart from where it is. */
function dart(fly: Hoverfly, to: "darting" | "returning", events: SimEvent[]): void {
  fly.fromX = fly.x;
  fly.fromY = fly.y;
  setState(fly, to);
  events.push({ type: "hover-dart", x: fly.x, y: fly.y });
}

/** The speed of Seven to the side, as the hover fly sees it: smooth, over a short time. */
function watch(state: GameState, fly: Hoverfly): void {
  const { x } = aimPointOf(state, fly);
  const now = (x - fly.seenX) / TICK_SECONDS;
  fly.seenX = x;
  // Its aim changed between Seven and the bark doll: that is no move.
  if (Math.abs(now) > FASTEST_AIM) return;
  fly.paceX += (now - fly.paceX) * Math.min(TICK_SECONDS / HOVERFLY.watchSeconds, 1);
}

/** It flies after a place to the side, and to its height over Seven. It is `lag` seconds behind. */
function follow(state: GameState, fly: Hoverfly, x: number, lag: number): void {
  const share = 1 - Math.exp(-TICK_SECONDS / lag);
  fly.x += (inside(state, x) - fly.x) * share;
  // It is slow up and down: Seven can fly up to it, and he sees that it stands there.
  fly.y += (heightOver(state) - fly.y) * share * 0.3;
}

/** One drop of its string falls straight down from under its head. */
function shootDrop(state: GameState, fly: Hoverfly): void {
  const y = fly.y - HOVERFLY.radius * 0.8;
  state.drops.push({
    x: fly.x,
    y,
    prevX: fly.x,
    prevY: y,
    speedX: 0,
    speedY: -HOVERFLY.string.speed,
    radius: HOVERFLY.string.radius,
  });
}

/** Moves one hover fly for one tick: in its block, in its darts, and while it shadows Seven. */
export function moveHoverfly(
  state: GameState,
  fly: Hoverfly,
  block: AntGroup,
  events: SimEvent[],
): void {
  const place = placeOf(block, fly, motionTick(state, block));
  watch(state, fly);
  // After the end of the game, each one flies home.
  if (state.over !== null && isShadowing(fly) && fly.state !== "returning")
    dart(fly, "returning", events);
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks < fly.delayTicks) return;
      setState(fly, "entering");
      enterBlock(fly, block, place, events);
      return;
    case "entering":
      enterBlock(fly, block, place, events);
      return;
    case "formation":
      fly.x = place.x;
      fly.y = place.y;
      // Each one looks at Seven: a hover fly turns on the spot.
      aimAt(fly, aimPointOf(state, fly));
      return;
    case "darting": {
      const part = fly.stateTicks / ticksOf(HOVERFLY.dartSeconds);
      const to = { x: inside(state, aimPointOf(state, null).x + fly.aside), y: heightOver(state) };
      fly.x = fly.fromX + (to.x - fly.fromX) * smoother(part);
      fly.y = fly.fromY + (to.y - fly.fromY) * smoother(part);
      lookDown(fly);
      if (part >= 1) setState(fly, "shadowing");
      return;
    }
    case "shadowing":
      follow(state, fly, aimPointOf(state, null).x + fly.aside, HOVERFLY.lagSeconds);
      if (fly.stateTicks < ticksOf(HOVERFLY.shadowSeconds)) return;
      setState(fly, "warning");
      events.push({ type: "hover-warn", x: fly.x, y: fly.y });
      return;
    case "warning": {
      const { leadSeconds, mostLead, lagSeconds, strikeLagSeconds, strikeSeconds } = HOVERFLY;
      const left = ticksOf(HOVERFLY.warnSeconds) - fly.stateTicks;
      if (left > ticksOf(strikeSeconds)) {
        follow(state, fly, aimPointOf(state, null).x + fly.aside, lagSeconds);
        return;
      }
      // It no longer copies him: it darts to the place where he will be when its drops arrive.
      if (left === ticksOf(strikeSeconds)) events.push({ type: "hover-dart", x: fly.x, y: fly.y });
      const lead = clamp(fly.paceX * leadSeconds, -mostLead, mostLead);
      follow(state, fly, aimPointOf(state, null).x + lead, strikeLagSeconds);
      if (left <= 0) setState(fly, "shooting");
      return;
    }
    case "shooting": {
      // It stands still.
      const { drops, firstSeconds, everySeconds, restSeconds } = HOVERFLY.string;
      const shot = fly.stateTicks - ticksOf(firstSeconds);
      const every = ticksOf(everySeconds);
      if (shot >= 0 && shot % every === 0 && shot / every < drops) {
        if (shot === 0) events.push({ type: "hover-string", x: fly.x, y: fly.y });
        shootDrop(state, fly);
      }
      if (shot >= every * (drops - 1) + ticksOf(restSeconds)) dart(fly, "returning", events);
      return;
    }
    case "returning": {
      const part = fly.stateTicks / ticksOf(HOVERFLY.returnSeconds);
      fly.x = fly.fromX + (place.x - fly.fromX) * smooth(part);
      fly.y = fly.fromY + (place.y - fly.fromY) * smooth(part);
      if (part >= 1) setState(fly, "formation");
      return;
    }
  }
}

/** Over Seven, its head points straight down: there its drops fall. */
function lookDown(fly: Hoverfly): void {
  fly.aimX = 0;
  fly.aimY = -1;
}

/** The first shadow comes after a time. */
export function firstHoverflyAttack(): Countdown {
  return { ticks: ticksOf(HOVERFLY.firstAttackSeconds) };
}

/**
 * The hover flies shadow Seven one after the other. When it is time, the one at its place nearest over him darts, if
 * not too many are away. Two of them stand at his two sides. While Seven flies so high that a hover fly
 * has no room over him, none comes. The last ones come one at a time, with a pause (`HOVERFLY.last`). `free` are the hover flies that are not wrapped.
 */
export function startHoverflyAttacks(
  state: GameState,
  free: Hoverfly[],
  _block: AntGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const attack = state.attacks.hoverfly;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const away = free.filter(isShadowing);
  const hasRoom = heightOver(state) - aimPointOf(state, null).y >= HOVERFLY.leastOver;
  let nearest: Hoverfly | undefined;
  let nearestSide = Infinity;
  for (const fly of free) {
    const side = Math.abs(fly.x - aimPointOf(state, null).x);
    if (mayAttack(state, fly) && side < nearestSide) {
      nearest = fly;
      nearestSide = side;
    }
  }
  const last = free.length <= HOVERFLY.last.flies;
  const most = last ? 1 : HOVERFLY.mostShadows;
  if (nearest === undefined || !hasRoom || away.length >= most) {
    // The last ones wait at their places between two shadows: there Seven gets them.
    attack.ticks = ticksOf(last ? HOVERFLY.last.restSeconds : RETRY_SECONDS);
    return;
  }
  // It comes to the side of its own place, but not between Seven and a near side edge. A second one takes the other side.
  const other = away.find((fly) => fly.state !== "returning");
  const own = nearest.x < aimPointOf(state, null).x ? -1 : 1;
  const wanted = other === undefined ? own : -Math.sign(other.aside);
  const aside = wanted * HOVERFLY.asideDistance;
  const hasSide =
    inside(state, aimPointOf(state, null).x + aside) === aimPointOf(state, null).x + aside;
  nearest.aside = hasSide ? aside : -aside;
  dart(nearest, "darting", events);
  attack.ticks = ticksOf(HOVERFLY.attackEverySeconds);
}
