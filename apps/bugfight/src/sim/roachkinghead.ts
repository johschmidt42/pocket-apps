import {
  ROACH_KING as BOSS,
  ROACH_KING_HEAD as HEAD,
  type RoachKingHeadGroup,
} from "../content/roachking.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { random } from "./random.ts";
import { courtLeaves } from "./roachking-court.ts";
import { hurtRoachKing, isLightOn, isRoachKingUntouchable, roachKingOf } from "./roachking.ts";
import type { Enemy, GameState, RoachKing, RoachKingHead } from "./state.ts";

/**
 * The head of the Cockroach King after it came off (phase 2). It stands on its long antennas as on stilts, hops around,
 * curses, and shows the body where to run. Fire on it confuses it: then its order is wrong, and the body runs against
 * the boiler. The big light blinds it: that is a wrong order too. Its hits go to the life of the king.
 */

const FAR_OUT = 2000;

/** Adds the head to the list. It waits: it sits on his body. */
export function addRoachKingHead(group: RoachKingHeadGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    enemies.push({
      kind: "roachkinghead",
      id: enemies.length + 1,
      ...{ x: 0, y: FAR_OUT, prevX: 0, prevY: FAR_OUT },
      hitPoints: HEAD.hitPoints,
      ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ aimX: 0, aimY: -1, fromX: 0, fromY: 0, toX: 0, toY: 0, markX: 0, markY: 0 },
      ...{ fireTicks: 0, confusion: 0, fired: 0 },
    });
  }
}

/** The head, if the wave has one. */
export function headOf(state: GameState): RoachKingHead | undefined {
  return state.enemies.find((enemy): enemy is RoachKingHead => enemy.kind === "roachkinghead");
}

/** True while nothing can hurt the head: it sits on the body, or it flies. */
export function isHeadAway(head: RoachKingHead): boolean {
  return head.state === "waiting" || head.state === "popping" || head.state === "returning";
}

/** The part of the damage of a hit on the head that the king takes. */
export function roachHeadDamage(head: RoachKingHead, damage: number): number {
  if (isHeadAway(head)) return 0;
  return damage * (head.state === "blinded" ? BOSS.damage.blinded : BOSS.damage.head);
}

/** The height of its hop now, from 0 to 1. */
export function hopHeight(head: RoachKingHead): number {
  const seconds =
    head.state === "hopping" ? HEAD.hopSeconds : isHeadAway(head) ? HEAD.popSeconds : null;
  if (seconds === null || head.state === "waiting") return 0;
  const part = Math.min(head.stateTicks / ticksOf(seconds), 1);
  return 4 * part * (1 - part);
}

/** How confused it is, from 0 to 1. The view paints stars with it. */
export function confusionPart(head: RoachKingHead): number {
  if (head.state === "confused" || head.state === "blinded") return 1;
  return Math.min(head.confusion / ticksOf(BOSS.order.confuseSeconds), 1);
}

function setHop(head: RoachKingHead, to: Point): void {
  head.fromX = head.x;
  head.fromY = head.y;
  head.toX = to.x;
  head.toY = to.y;
}

/** It comes off the neck, with a plop, and flies to the side that is farther from Seven. */
export function popOff(state: GameState, from: Point): void {
  const head = headOf(state);
  if (head === undefined) return;
  Object.assign(head, { x: from.x, y: from.y, prevX: from.x, prevY: from.y, confusion: 0 });
  setHop(head, { x: state.player.x > 0 ? -330 : 330, y: 110 });
  setState(head, "popping");
}

/** It is back on the neck: it is no target of its own any more. */
export function headJoins(state: GameState): void {
  const head = headOf(state);
  if (head === undefined) return;
  setState(head, "waiting");
  Object.assign(head, { y: FAR_OUT, prevY: FAR_OUT });
}

/** It gives an order: it shows the place of Seven to the body. */
export function orderHead(state: GameState, events: SimEvent[]): void {
  const head = headOf(state);
  if (head === undefined) return;
  head.markX = state.player.x;
  head.markY = state.player.y;
  setState(head, "pointing");
  events.push({ type: "roachking-order", x: head.x, y: head.y });
}

export function startCurse(state: GameState): void {
  const head = headOf(state);
  if (head === undefined) return;
  head.fired = 0;
  setState(head, "cursing");
}

/** The big light went on: it covers its eyes with its antennas. */
export function blindHead(state: GameState, events: SimEvent[]): void {
  const head = headOf(state);
  if (head === undefined || isHeadAway(head) || head.state === "blinded") return;
  setState(head, "blinded");
  events.push({ type: "roachking-cower", x: head.x, y: head.y });
}

/** Its next place: a hop to a random side, not near Seven and not near the body. */
function nextPlace(state: GameState, head: RoachKingHead, boss: RoachKing | undefined): Point {
  const side = FIELD.width / 2 - HEAD.edge;
  let best: Point = head;
  let most = -Infinity;
  for (let look = 0; look < 8; look++) {
    const angle = random(state) * 2 * Math.PI;
    const place = {
      x: clamp(head.x + Math.cos(angle) * HEAD.hop, -side, side),
      y: clamp(head.y + Math.sin(angle) * HEAD.hop, HEAD.lowest, HEAD.highest),
    };
    const { player } = state;
    const seven = Math.min(Math.hypot(place.x - player.x, place.y - player.y), HEAD.keep);
    const body =
      boss === undefined ? 0 : Math.min(Math.hypot(place.x - boss.x, place.y - boss.y), 230);
    // It does not hide behind the ball of the cord, and it makes real hops.
    const score = seven * 2 + body * 2 + Math.hypot(place.x - head.x, place.y - head.y);
    if (score <= most) continue;
    most = score;
    best = place;
  }
  return best;
}

function hopOn(state: GameState, head: RoachKingHead, events: SimEvent[]): void {
  setHop(head, nextPlace(state, head, roachKingOf(state)));
  setState(head, "hopping");
  events.push({ type: "roachking-stilt", x: head.x, y: head.y });
}

/** It flies or hops for one tick. Returns true at the end. */
function fly(head: RoachKingHead, seconds: number): boolean {
  const part = Math.min(head.stateTicks / ticksOf(seconds), 1);
  const way = smooth(part);
  head.x = head.fromX + (head.toX - head.fromX) * way;
  head.y = head.fromY + (head.toY - head.fromY) * way;
  return part >= 1;
}

/** A volley of its curses: a fan of drops at Seven. */
function curse(state: GameState, head: RoachKingHead, events: SimEvent[]): void {
  const { drops, apart, speed, radius } = BOSS.curse;
  const { player } = state;
  const angle = Math.atan2(player.y - head.y, player.x - head.x);
  // Each second fan has its gap where Seven is.
  const shift = head.fired % 2 === 0 ? 0 : apart / 2;
  for (let number = 0; number < drops; number++) {
    const way = angle + (number - (drops - 1) / 2) * apart + shift;
    const x = head.x + Math.cos(way) * 34;
    const y = head.y + Math.sin(way) * 34;
    const flight = { speedX: Math.cos(way) * speed, speedY: Math.sin(way) * speed };
    state.drops.push({ ...{ x, y, prevX: x, prevY: y }, ...flight, radius });
  }
  head.fired += 1;
  events.push({ type: "roachking-curse", x: head.x, y: head.y });
}

/** One volley of curses while the body runs, if the head can see. */
export function swear(state: GameState, events: SimEvent[]): void {
  const head = headOf(state);
  if (head?.state === "standing" || head?.state === "hopping") curse(state, head, events);
}

/** Its order for one tick: the mark follows Seven, then it is fixed. */
function point(state: GameState, head: RoachKingHead): void {
  const { seconds, lockSeconds } = BOSS.order;
  if (head.stateTicks < ticksOf(seconds - lockSeconds)) {
    head.markX = state.player.x;
    head.markY = state.player.y;
  }
  aimAt(head, { x: head.markX, y: head.markY });
}

/** Enough fire: it does not know any more where Seven is. Its order of this moment is wrong. */
function getConfused(boss: RoachKing, head: RoachKingHead, events: SimEvent[]): void {
  if (boss.wary) return;
  if (head.confusion < ticksOf(BOSS.order.confuseSeconds)) return;
  boss.wrong = true;
  head.confusion = 0;
  setState(head, "confused");
  events.push({ type: "roachking-confused", x: head.x, y: head.y });
}

/** Moves the head for one tick. */
export function moveRoachKingHead(state: GameState, head: RoachKingHead, events: SimEvent[]): void {
  const boss = roachKingOf(state);
  if (head.fireTicks > 0) {
    head.fireTicks -= 1;
    head.confusion += 1;
  } else head.confusion = Math.max(head.confusion - BOSS.order.calmPerSecond, 0);
  switch (head.state) {
    case "waiting":
      return;
    case "popping":
      if (fly(head, HEAD.popSeconds)) setState(head, "standing");
      return;
    case "returning":
      if (boss !== undefined) {
        head.toX = boss.x;
        head.toY = boss.y + BOSS.ends.reach;
      }
      fly(head, HEAD.popSeconds);
      return;
    case "standing":
      aimAt(head, state.player);
      if (head.stateTicks >= ticksOf(HEAD.restSeconds)) hopOn(state, head, events);
      return;
    case "hopping":
      aimAt(head, state.player);
      if (fly(head, HEAD.hopSeconds)) setState(head, "standing");
      return;
    case "pointing":
      point(state, head);
      if (boss?.state !== "pawing") setState(head, "standing");
      else getConfused(boss, head, events);
      return;
    case "confused":
      if (boss === undefined || (boss.state !== "pawing" && boss.state !== "charging"))
        setState(head, "standing");
      return;
    case "blinded":
      if (!isLightOn(state)) setState(head, "standing");
      return;
    case "cursing": {
      aimAt(head, state.player);
      const { warnSeconds, everySeconds, volleys } = BOSS.curse;
      if (head.fired >= volleys) setState(head, "standing");
      else if (head.stateTicks >= ticksOf(warnSeconds + everySeconds * head.fired))
        curse(state, head, events);
      return;
    }
  }
}

/** A hit on the head: the king loses the life, and it is fire on its order. The head itself is whole again. */
export function hurtRoachHead(
  state: GameState,
  head: RoachKingHead,
  before: number,
  events: SimEvent[],
): void {
  const loss = before - head.hitPoints;
  head.hitPoints = HEAD.hitPoints;
  const boss = roachKingOf(state);
  // In his cry, nothing hurts him: not through his head either.
  if (boss === undefined || loss <= 0 || isRoachKingUntouchable(boss)) return;
  head.fireTicks = ticksOf(BOSS.order.fireSeconds);
  const life = boss.hitPoints;
  // His last hit points are in his body.
  boss.hitPoints = Math.max(life - loss, 1);
  hurtRoachKing(state, boss, life, events);
  if (boss.phase === 3 && isRoachKingUntouchable(boss)) callBack(head);
}

/** The cry of rage at the start of phase 3: it flies back to the neck. */
function callBack(head: RoachKingHead): void {
  if (isHeadAway(head)) return;
  setHop(head, head);
  setState(head, "returning");
}

/** For each tick (`startAttacks` of the kind): the head goes back at phase 3, and the court that ran out is gone. */
export function tendHead(state: GameState): void {
  courtLeaves(state);
  const head = headOf(state);
  const boss = roachKingOf(state);
  if (head !== undefined && boss?.phase === 3 && boss.state === "raging" && boss.beheaded)
    callBack(head);
}
