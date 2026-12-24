import { WHIP_SPIDER, type WhipSpiderGroup } from "../content/spinners.ts";
import { clamp, shortestTurn, smooth } from "./curves.ts";
import { rowX, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf, distanceToLine } from "./geometry.ts";
import { random } from "./random.ts";
import type { Side } from "./state-enemy-base.ts";
import {
  PLAYER_HIT_RADIUS,
  type Enemy,
  type GameState,
  type WhipLeg,
  type WhipSpider,
  type WhipSpiderAttack,
} from "./state.ts";
import { aimPointOf } from "./target.ts";

// The whip spider ("Geißelspinne", chapter 8). It rides on a slab of slate that hangs in silk. Its two long front legs feel
// over the field. A leg that touches Seven makes it strike next: the slab comes down, one leg draws back (the warning) and
// cracks as a whip in a wide arc. See `WHIP_SPIDER` in `content/spinners.ts`.

const { swing, feel, strike, coil, crack, drop: DROP, limp } = WHIP_SPIDER;
/** A slab starts this much higher than its place. */
const AWAY = FIELD.height / 2 + 240;
/** The slab stays this far over Seven when it comes down. */
const OVER_SEVEN = 170;
/** The first half of a leg is this part of its length. */
const FIRST_HALF = 0.52;
/** In this first part of a crack, the leg snaps out of its coil and does not hurt yet. */
const SNAP = 0.14;
const TURN = 2 * Math.PI;

const isWhipSpider = (enemy: Enemy): enemy is WhipSpider => enemy.kind === "whipspider";

/** Adds the whip spiders of a wave to the list. Each one waits over the top edge, on its slab. */
export function addWhipSpiders(group: WhipSpiderGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const homeX = rowX(group.count, WHIP_SPIDER.width, slot);
    const homeY = group.top - (slot % 2) * WHIP_SPIDER.rowGap;
    const y = homeY + AWAY;
    const phase = (slot * 0.37) % 1;
    const spider: WhipSpider = {
      ...{ kind: "whipspider", id: enemies.length + 1, x: homeX, y, prevX: homeX, prevY: y },
      ...{ hitPoints: WHIP_SPIDER.hitPoints, state: "waiting", stateTicks: 0 },
      delayTicks: ticksOf(0.2 + slot * WHIP_SPIDER.entryGapSeconds),
      ...{ gasTicks: 0, slot, homeX, homeY, phase, hangTicks: 0, lower: 0, down: 0 },
      ...{ touched: false, side: slot % 2 === 0 ? 1 : -1, arc: -Math.PI / 2, thrown: 0 },
      left: { turn: 0, bend: 0, long: 0 },
      right: { turn: 0, bend: 0, long: 0 },
      ...{ aimX: 0, aimY: -1 },
    };
    spider.left = feelingLeg(spider, -1);
    spider.right = feelingLeg(spider, 1);
    enemies.push(spider);
  }
}

export function firstWhipSpiderAttack(): WhipSpiderAttack {
  return { ticks: ticksOf(strike.firstSeconds) };
}

const frontOf = (spider: WhipSpider): number => Math.atan2(spider.aimY, spider.aimX);

/** A leg that feels: it goes slowly to and fro at its side, and its tip bends as the feeler of an insect. */
function feelingLeg(spider: WhipSpider, side: Side): WhipLeg {
  const time = (spider.hangTicks * TICK_SECONDS) / feel.seconds + spider.phase;
  const own = side === 1 ? time : time * 0.83 + 0.4;
  const out = feel.inner + (feel.outer - feel.inner) * (0.5 + 0.5 * Math.sin(own * TURN));
  return {
    turn: frontOf(spider) + side * out,
    bend: side * (0.25 + 0.55 * Math.sin(own * TURN * 2.3)),
    long: feel.long * (1 + 0.06 * Math.sin(own * TURN * 1.7)),
  };
}

/** The direction of the whip after the part `part` of its crack: from the side of its leg to the other side. */
function sweepAt(spider: WhipSpider, part: number): number {
  return spider.arc + spider.side * crack.spread * (1 - 2 * smooth(part));
}

const coiledLeg = (spider: WhipSpider): WhipLeg => ({
  turn: spider.arc + spider.side * (crack.spread + coil.back),
  bend: spider.side * 1.35,
  long: crack.long * coil.long,
});

/** The leg in its crack: its first half leads, and its tip comes after it. */
function crackingLeg(spider: WhipSpider): WhipLeg {
  const part = crackPart(spider);
  const turn = sweepAt(spider, part + 0.1);
  const tip = sweepAt(spider, part - 0.1);
  const out = smooth(part / SNAP);
  const from = coiledLeg(spider);
  return {
    turn: from.turn + (turn - from.turn) * out,
    bend: from.bend + ((tip - turn) / (1 - FIRST_HALF) - from.bend) * out,
    long: from.long + (crack.long - from.long) * out,
  };
}

/** How far the crack is, from 0 to 1. */
export function crackPart(spider: WhipSpider): number {
  return clamp((spider.stateTicks * TICK_SECONDS) / crack.seconds, 0, 1);
}

/** The leg that does not strike: tucked in at the other side. */
const tuckedLeg = (spider: WhipSpider): WhipLeg => ({
  turn: spider.arc - spider.side * 1.5,
  bend: -spider.side * 1.1,
  long: 170,
});

/** Turns a leg a part of the way to another place. */
function ease(leg: WhipLeg, to: WhipLeg, perSecond: number): void {
  const share = 1 - Math.exp(-perSecond * TICK_SECONDS);
  leg.turn += shortestTurn(leg.turn, to.turn) * share;
  leg.bend += (to.bend - leg.bend) * share;
  leg.long += (to.long - leg.long) * share;
}

function moveLegs(spider: WhipSpider): void {
  const [whip, other] =
    spider.side === 1 ? [spider.right, spider.left] : [spider.left, spider.right];
  switch (spider.state) {
    case "waiting":
    case "coming":
    case "feeling":
      ease(spider.left, feelingLeg(spider, -1), 3.2);
      ease(spider.right, feelingLeg(spider, 1), 3.2);
      return;
    case "coiling":
      ease(whip, coiledLeg(spider), 5);
      ease(other, tuckedLeg(spider), 5);
      return;
    case "cracking":
      Object.assign(whip, crackingLeg(spider));
      ease(other, tuckedLeg(spider), 5);
      return;
    case "limp":
      // The whip lies limp: it hangs down and gets shorter.
      ease(whip, { turn: -Math.PI / 2 - spider.side * 0.5, bend: 0.4, long: 250 }, 2.2);
      ease(other, feelingLeg(spider, spider.side === 1 ? -1 : 1), 2.5);
  }
}

/** A leg as a soft bow: its root at the front of the spider, the point that bends it, and its tip. */
export type WhipBow = { root: Point; bend: Point; tip: Point };

export function bowOf(spider: WhipSpider, side: Side, at: Point = spider): WhipBow {
  const { turn, bend, long } = side === 1 ? spider.right : spider.left;
  const root = {
    x: at.x + spider.aimX * 17 - spider.aimY * side * 12,
    y: at.y + spider.aimY * 17 + spider.aimX * side * 12,
  };
  const middle = {
    x: root.x + Math.cos(turn) * long * FIRST_HALF,
    y: root.y + Math.sin(turn) * long * FIRST_HALF,
  };
  return {
    root,
    bend: middle,
    tip: {
      x: middle.x + Math.cos(turn + bend) * long * (1 - FIRST_HALF),
      y: middle.y + Math.sin(turn + bend) * long * (1 - FIRST_HALF),
    },
  };
}

/** The place on a bow after the part `part` of its way. */
export function onBow({ root, bend, tip }: WhipBow, part: number): Point {
  const rest = 1 - part;
  const [a, b, c] = [rest * rest, 2 * rest * part, part * part];
  return { x: a * root.x + b * bend.x + c * tip.x, y: a * root.y + b * bend.y + c * tip.y };
}

/** The distance from a place to the line of a bow. */
export function distanceToBow(bow: WhipBow, place: Point): number {
  const steps = 10;
  let least = Infinity;
  let from = bow.root;
  for (let step = 1; step <= steps; step++) {
    const to = onBow(bow, step / steps);
    least = Math.min(least, distanceToLine({ from, to }, place));
    from = to;
  }
  return least;
}

/** On its turn, the next spider strikes: one whose leg touched Seven comes first, then the one nearest to him. */
export function startWhipSpiderAttacks(
  state: GameState,
  free: WhipSpider[],
  _group: WhipSpiderGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.whipspider;
  const ready = free.filter(({ state: now, down }) => now === "feeling" && down === 0);
  for (const spider of ready) {
    if (spider.touched || !feels(state, spider)) continue;
    spider.touched = true;
    attack.ticks = Math.min(attack.ticks, ticksOf(strike.touchedSeconds));
    events.push({ type: "whip-touch", x: spider.x, y: spider.y });
  }
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const striking = free.filter(({ state: now }) => now === "coiling" || now === "cracking").length;
  if (striking >= strike.most) return;
  const far = (spider: WhipSpider) =>
    distanceOf(spider, aimPointOf(state, spider)) - (spider.touched ? 10_000 : 0);
  const next = ready.toSorted((one, other) => far(one) - far(other))[0];
  if (next === undefined) return;
  attack.ticks = ticksOf(strike.everySeconds);
  const target = aimPointOf(state, next);
  next.touched = false;
  next.side = random(state) < 0.5 ? 1 : -1;
  next.lower = clamp(
    next.homeY - target.y - Math.max(crack.long * coil.near, OVER_SEVEN),
    0,
    coil.lower,
  );
  next.thrown = 0;
  setState(next, "coiling");
  events.push({ type: "whip-coil", x: next.x, y: next.y });
}

/** True if the tip of a leg is at Seven. */
function feels(state: GameState, spider: WhipSpider): boolean {
  const target = aimPointOf(state, spider);
  return ([-1, 1] as const).some(
    (side) => distanceOf(bowOf(spider, side).tip, target) < feel.touch,
  );
}

/** The place of the slab now: it swings on its silk, and it comes down for a strike. */
function hang(spider: WhipSpider, shift: number): void {
  const time = spider.hangTicks * TICK_SECONDS;
  spider.x = spider.homeX + swing.side * Math.sin((time / swing.sideSeconds + spider.phase) * TURN);
  spider.y =
    spider.homeY +
    swing.up * Math.sin((time / swing.upSeconds + spider.phase) * TURN) +
    shift -
    spider.lower * smooth(spider.down);
}

/** Turns the front softly to an angle. */
function face(spider: WhipSpider, to: number, perSecond: number): void {
  const from = frontOf(spider);
  const angle = from + shortestTurn(from, to) * (1 - Math.exp(-perSecond * TICK_SECONDS));
  spider.aimX = Math.cos(angle);
  spider.aimY = Math.sin(angle);
}

/** Moves one whip spider for one tick. */
export function moveWhipSpider(
  state: GameState,
  spider: WhipSpider,
  _group: WhipSpiderGroup,
  events: SimEvent[],
): void {
  const seconds = spider.stateTicks * TICK_SECONDS;
  if (spider.state !== "waiting") spider.hangTicks += 1;
  let shift = 0;
  switch (spider.state) {
    case "waiting":
      if (spider.stateTicks < spider.delayTicks) return;
      setState(spider, "coming");
      shift = AWAY;
      break;
    case "coming": {
      // Down on its silk: fast at first, soft at the end.
      const rest = 1 - clamp(seconds / WHIP_SPIDER.entrySeconds, 0, 1);
      shift = rest * rest * AWAY;
      if (rest <= 0) setState(spider, "feeling");
      break;
    }
    case "feeling":
      spider.down = Math.max(spider.down - TICK_SECONDS / WHIP_SPIDER.hoistSeconds, 0);
      face(spider, -Math.PI / 2, 2);
      break;
    case "coiling": {
      spider.down = Math.min(spider.down + TICK_SECONDS / (coil.seconds * 0.85), 1);
      if (seconds < coil.seconds * coil.aimPart) {
        const target = aimPointOf(state, spider);
        // It aims from the place where its slab will hang.
        const from = { x: spider.x, y: spider.homeY - spider.lower };
        spider.arc = Math.atan2(target.y - from.y, target.x - from.x);
      }
      face(spider, spider.arc, 6);
      if (seconds < coil.seconds) break;
      setState(spider, "cracking");
      events.push({ type: "whip-crack", x: spider.x, y: spider.y });
      break;
    }
    case "cracking":
      throwDrops(state, spider);
      if (seconds >= crack.seconds) setState(spider, "limp");
      break;
    case "limp":
      if (seconds >= limp.seconds) setState(spider, "feeling");
      break;
  }
  hang(spider, shift);
  moveLegs(spider);
}

/** The tip of the whip throws its drops one after the other: a curved row. */
function throwDrops(state: GameState, spider: WhipSpider): void {
  const part = crackPart(spider);
  while (spider.thrown < crack.drops && part >= (spider.thrown + 1) / (crack.drops + 1)) {
    spider.thrown += 1;
    const { tip } = bowOf(spider, spider.side);
    const out = Math.atan2(tip.y - spider.y, tip.x - spider.x);
    // The whip sweeps to the other side.
    const along = out - (spider.side * Math.PI) / 2;
    state.drops.push({
      ...{ x: tip.x, y: tip.y, prevX: tip.x, prevY: tip.y, radius: DROP.radius },
      speedX: Math.cos(out) * DROP.out + Math.cos(along) * DROP.along,
      speedY: Math.sin(out) * DROP.out + Math.sin(along) * DROP.along,
    });
  }
}

/** The whip that hurts now, or null. */
export function hotWhip(spider: WhipSpider): WhipBow | null {
  return spider.state === "cracking" && crackPart(spider) > SNAP
    ? bowOf(spider, spider.side)
    : null;
}

/** True if a whip hits Seven. */
export function whipHurts(state: GameState): boolean {
  return state.enemies.some((enemy) => {
    if (!isWhipSpider(enemy)) return false;
    const whip = hotWhip(enemy);
    return whip !== null && distanceToBow(whip, state.player) < crack.half + PLAYER_HIT_RADIUS;
  });
}

/** With a limp leg, it takes more damage. */
export function whipSpiderDamage(spider: WhipSpider, damage: number): number {
  return spider.state === "limp" ? damage * limp.damage : damage;
}

/** The arc that the next crack will sweep, for its mark on the floor and for the bot. Null without a warning. */
export function arcOf(
  spider: WhipSpider,
): { x: number; y: number; turn: number; warn: number } | null {
  if (spider.state !== "coiling" && spider.state !== "cracking") return null;
  const y = spider.homeY - spider.lower;
  const warn =
    spider.state === "cracking"
      ? 1
      : clamp((spider.stateTicks * TICK_SECONDS) / coil.seconds, 0, 1);
  return { x: spider.x, y, turn: spider.arc, warn };
}
