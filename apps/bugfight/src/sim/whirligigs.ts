import { WHIRLIGIG, type WhirligigGroup } from "../content/swimmers.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Whirl, Whirligig } from "./state.ts";
import { areLast, placeInWhirl, pointOfWay, startOfWhirl, whirlOf, whirlsOf } from "./whirls.ts";

// One whirligig beetle ("Taumelkäfer", chapter 4). It follows its place in its whirl (`whirls.ts`). A hit near it
// frightens it: it dives, a silver bubble of air at its tail, and comes up with its whirl a little farther on. Then it must
// breathe and cannot dive again: the next shot hits. See `WHIRLIGIG` in `content/swimmers.ts`.

/** The beetles wait this far out of the field, at a side edge. */
const OUTSIDE = FIELD.width / 2 + 60;
/** The curls of the line on its way in: their number, their size, and the wide wave of the line. */
const CURLS = { count: 2.5, radius: 46, wave: 110 };
/** A place that jumps this far in one tick is a new place, not a motion of the whirl. */
const NEW_PLACE = 30;
/** In a fast whirl and under water, it swims faster. */
const HURRY = 1.5;
/** Out of the field, a beetle that skipped waits under water not farther out than this. */
const MOST_OUT = 60;

/** Adds the whirligig beetles of a wave to the list. Each whirl comes as a line, from the side on which it starts. */
export function addWhirligigs(group: WhirligigGroup, enemies: Enemy[]): void {
  const whirls = whirlsOf(group);
  for (let index = 0; index < group.count; index++) {
    const whirl = index % whirls;
    const place = Math.floor(index / whirls);
    const start = pointOfWay(group, startOfWhirl(group, whirl));
    const x = (start.x < 0 ? -1 : 1) * OUTSIDE;
    const value = Math.sin((index + 1) * 12.9898) * 43758.5453;
    enemies.push({
      kind: "whirligig",
      id: enemies.length + 1,
      x,
      y: start.y,
      prevX: x,
      prevY: start.y,
      hitPoints: WHIRLIGIG.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(place * WHIRLIGIG.entryGapSeconds),
      gasTicks: 0,
      whirl,
      part: place / Math.ceil(group.count / whirls),
      far: 1,
      phase: value - Math.floor(value),
      speedX: 0,
      speedY: 0,
      goalX: x,
      goalY: start.y,
      breathTicks: 0,
      diveTicks: 0,
      fromX: x,
      fromY: start.y,
      lineX: 0,
      lineY: -1,
      lineLength: 0,
      aimX: start.x < 0 ? 1 : -1,
      aimY: 0,
    });
  }
}

/** The place of a beetle in the curling line at the part `part` (0 to 1) of the way in. */
function placeInLine(beetle: Whirligig, whirl: Whirl, part: number): Point {
  const left = 1 - part;
  const curl = 2 * Math.PI * CURLS.count * part;
  const side = beetle.fromX < 0 ? 1 : -1;
  // The curls start flat at the edge and get wide.
  const radius = CURLS.radius * smooth(part * 2.5);
  return {
    x: whirl.x + (beetle.fromX - whirl.x) * left + side * Math.sin(curl) * radius,
    y:
      whirl.y +
      Math.sin(part * Math.PI * 1.6) * CURLS.wave * left +
      (Math.cos(curl) - 1) * radius * whirl.spin,
  };
}

/** It swims after a place that moves, with its own speed, and its head follows its way. */
function follow(beetle: Whirligig, goal: Point, most: number): void {
  const stepX = goal.x - beetle.goalX;
  const stepY = goal.y - beetle.goalY;
  const follows = Math.hypot(stepX, stepY) < NEW_PLACE;
  beetle.goalX = goal.x;
  beetle.goalY = goal.y;
  let wantX = (goal.x - beetle.x) * WHIRLIGIG.pull + (follows ? stepX / TICK_SECONDS : 0);
  let wantY = (goal.y - beetle.y) * WHIRLIGIG.pull + (follows ? stepY / TICK_SECONDS : 0);
  const wanted = Math.hypot(wantX, wantY);
  if (wanted > most) {
    wantX *= most / wanted;
    wantY *= most / wanted;
  }
  const turn = clamp(WHIRLIGIG.turn * TICK_SECONDS, 0, 1);
  beetle.speedX += (wantX - beetle.speedX) * turn;
  beetle.speedY += (wantY - beetle.speedY) * turn;
  beetle.x += beetle.speedX * TICK_SECONDS;
  beetle.y += beetle.speedY * TICK_SECONDS;
  face(beetle, beetle.speedX, beetle.speedY);
}

function face(beetle: Whirligig, x: number, y: number): void {
  const speed = Math.hypot(x, y);
  if (speed < 30) return;
  beetle.aimX = x / speed;
  beetle.aimY = y / speed;
}

/** The whirligig beetle goes under the water for `seconds`. */
function dive(beetle: Whirligig, seconds: number): void {
  setState(beetle, "diving");
  beetle.diveTicks = ticksOf(seconds);
}

/** One tick of its skip over the water, straight on its line. At the end, it dives and swims back to its whirl. */
function skip(beetle: Whirligig, events: SimEvent[]): void {
  const { speed, hopLength } = WHIRLIGIG.skip;
  const before = (beetle.stateTicks - 1) * TICK_SECONDS * speed;
  const way = beetle.stateTicks * TICK_SECONDS * speed;
  beetle.x = beetle.fromX + beetle.lineX * way;
  beetle.y = beetle.fromY + beetle.lineY * way;
  beetle.speedX = beetle.lineX * speed;
  beetle.speedY = beetle.lineY * speed;
  face(beetle, beetle.speedX, beetle.speedY);
  const out =
    Math.abs(beetle.x) > FIELD.width / 2 + MOST_OUT ||
    Math.abs(beetle.y) > FIELD.height / 2 + MOST_OUT;
  if (way >= beetle.lineLength || out) {
    events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 0.8 });
    beetle.speedX *= 0.35;
    beetle.speedY *= 0.35;
    const [, longest = 1] = WHIRLIGIG.fright.seconds;
    dive(beetle, longest * 1.3);
    return;
  }
  if (Math.floor(before / hopLength) !== Math.floor(way / hopLength))
    events.push({ type: "water-ring", x: beetle.x, y: beetle.y, size: 0.7 });
}

/** Moves one whirligig beetle for one tick. */
export function moveWhirligig(
  state: GameState,
  beetle: Whirligig,
  _group: WhirligigGroup,
  events: SimEvent[],
): void {
  const whirl = whirlOf(state, beetle.whirl);
  // Only for a beetle whose whirls are all in silk since the start: then it waits.
  if (whirl === undefined) return;
  beetle.breathTicks = Math.max(beetle.breathTicks - 1, 0);
  const fast = whirl.phase !== "roaming" || beetle.state === "diving";
  const most = WHIRLIGIG.speed * (fast ? HURRY : 1);
  switch (beetle.state) {
    case "waiting":
      if (beetle.stateTicks >= beetle.delayTicks) setState(beetle, "entering");
      return;
    case "entering": {
      const part = beetle.stateTicks / ticksOf(WHIRLIGIG.entrySeconds);
      follow(beetle, placeInLine(beetle, whirl, Math.min(part, 1)), most * HURRY);
      if (part >= 1) setState(beetle, "whirling");
      return;
    }
    case "whirling":
      follow(beetle, placeInWhirl(whirl, beetle, state.tick), most);
      return;
    case "loosing": {
      // It goes to the point of the whirl where it flies off, if nothing frightened the whirl.
      const left = ticksOf(WHIRLIGIG.skip.lockSeconds) - beetle.stateTicks;
      if (whirl.phase !== "locking" && left > 1) {
        setState(beetle, "whirling");
        return;
      }
      const near = { x: beetle.fromX, y: beetle.fromY };
      const inWhirl = placeInWhirl(whirl, beetle, state.tick);
      const share = smooth(1 - left / ticksOf(WHIRLIGIG.skip.lockSeconds));
      follow(
        beetle,
        {
          x: inWhirl.x + (near.x - inWhirl.x) * share,
          y: inWhirl.y + (near.y - inWhirl.y) * share,
        },
        most * HURRY,
      );
      if (left > 0) return;
      beetle.fromX = beetle.x;
      beetle.fromY = beetle.y;
      setState(beetle, "skipping");
      events.push({ type: "whirligig-throw", x: beetle.x, y: beetle.y });
      return;
    }
    case "skipping":
      skip(beetle, events);
      return;
    case "diving":
      follow(beetle, placeInWhirl(whirl, beetle, state.tick), most);
      if (beetle.stateTicks < beetle.diveTicks) return;
      setState(beetle, "whirling");
      beetle.breathTicks = ticksOf(WHIRLIGIG.breathSeconds);
      return;
  }
}

/** How deep it is under the water now, from 0 to 1. */
export function depthOfWhirligig(beetle: Whirligig): number {
  if (beetle.state !== "diving") return 0;
  const { downSeconds, upSeconds } = WHIRLIGIG;
  const left = beetle.diveTicks - beetle.stateTicks;
  return smooth(beetle.stateTicks / ticksOf(downSeconds)) * smooth(left / ticksOf(upSeconds));
}

/** How high it is over the water in its skip, from 0 (it touches the water) to 1. */
export function hopOfWhirligig(beetle: Whirligig): number {
  if (beetle.state !== "skipping") return 0;
  const { speed, hopLength } = WHIRLIGIG.skip;
  return Math.abs(Math.sin((Math.PI * beetle.stateTicks * TICK_SECONDS * speed) / hopLength));
}

/** The places where it will still touch the water in its skip: the marks on the water. The last one is its dive. */
export function skipMarks(beetle: Whirligig): Point[] {
  if (beetle.state !== "loosing" && beetle.state !== "skipping") return [];
  const { speed, hopLength } = WHIRLIGIG.skip;
  const way = beetle.state === "skipping" ? beetle.stateTicks * TICK_SECONDS * speed : 0;
  const count = Math.round(beetle.lineLength / hopLength);
  return Array.from({ length: count }, (_, index) => (index + 1) * hopLength)
    .filter((at) => at > way)
    .map((at) => ({ x: beetle.fromX + beetle.lineX * at, y: beetle.fromY + beetle.lineY * at }));
}

/** The line of its skip: while its whirl holds it ready, and in its flight. */
export function lineOfWhirligig(beetle: Whirligig): Heading | null {
  if (beetle.state !== "loosing" && beetle.state !== "skipping") return null;
  const { x, y } = beetle.state === "loosing" ? { x: beetle.fromX, y: beetle.fromY } : beetle;
  return { x, y, aimX: beetle.lineX, aimY: beetle.lineY };
}

/**
 * A hit frightens the beetles around it: each one that has breath dives, and its whirl flees. The hit beetle itself stays up.
 * The last beetles have no breath left. The gas comes without a sound and without a wave: it frightens nobody.
 */
export function frightenWhirl(state: GameState, hit: Whirligig, events: SimEvent[]): void {
  if (areLast(state) || hit.gasTicks > 0) return;
  const { radius, seconds, fleeSeconds } = WHIRLIGIG.fright;
  const [shortest = 1, longest = 1] = seconds;
  let count = 0;
  for (const beetle of state.enemies) {
    if (beetle.kind !== "whirligig" || beetle.id === hit.id || beetle.hitPoints <= 0) continue;
    if (beetle.breathTicks > 0) continue;
    if (beetle.state !== "whirling" && beetle.state !== "loosing") continue;
    if (Math.hypot(beetle.x - hit.x, beetle.y - hit.y) > radius) continue;
    dive(beetle, shortest + (longest - shortest) * random(state));
    const whirl = whirlOf(state, beetle.whirl);
    if (whirl !== undefined) whirl.fleeTicks = ticksOf(fleeSeconds);
    count += 1;
  }
  if (count > 0) events.push({ type: "whirligig-dive", x: hit.x, y: hit.y, count });
}
