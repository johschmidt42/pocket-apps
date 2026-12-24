import {
  THORN_KING as BOSS,
  type ThornAttack,
  type ThornKingGroup,
  type ThornPhase,
} from "../content/thornking.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, ThornKing } from "./state.ts";
import {
  hitsRake,
  isThornBall,
  isThornDug,
  isThornUntouchable,
  isThornWeak,
  nextCrestAfter,
  quillsAt,
  isRakeSet,
  isSnoutOut,
  thornAxis,
  thornNose,
  thornPhaseOf,
  thornRollSpeed,
} from "./thornking-body.ts";
import {
  blowStorm,
  breachRing,
  flingBow,
  huskAt,
  moveHusks,
  moveRake,
  shakeOffFruit,
  shootCrests,
  sneezeFan,
  throwHusk,
  throwWake,
} from "./thornking-weapons.ts";

/**
 * The Thorn King, the boss of chapter 9: his entrance under the leaves, his sneeze, his husks, the waves of his spines, his
 * ball and the rake, his hunt under the leaves, his paws, the storm and his five phases. See `THORN_KING` in
 * `content/thornking.ts`. His body is in `thornking-body.ts`, his shots in `thornking-weapons.ts`.
 */

const { stand: STAND, ball: BALL, rake: RAKE, hunt: HUNT, sniff: SNIFF } = BOSS;

/** The height of his place. */
const HOME_Y = 215;

/** Straight down the screen. */
const DOWN = -Math.PI / 2;

/** Adds the Thorn King of a boss fight to the list. He sleeps under his heap. */
export function addThornKing(group: ThornKingGroup, enemies: Enemy[]): void {
  enemies.push({
    kind: "thornking",
    id: enemies.length + 1,
    ...{ x: 0, y: group.top, prevX: 0, prevY: group.top },
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 1 },
    ...{ attacks: 0, next: null, aimX: 0, aimY: -1, head: 0 },
    ...{ snout: 0, quills: 0, curl: 0, belly: 0, dug: 0, cover: 1, roll: 0 },
    ...{ tickle: 0, fired: 0, lane: null, bounces: 0, wake: 0, side: 1, windSide: 1 },
    ...{ stormTicks: 0, windTicks: 0, husks: [] },
    rake: { x: RAKE.x, y: RAKE.y, side: 1, state: "lying", ticks: 0 },
    ...{ hitPart: "back", hitRaised: false },
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: ThornKing, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** True in the one tick of the state that is `seconds` after its start. */
function isAt(boss: ThornKing, seconds: number): boolean {
  return boss.stateTicks === ticksOf(seconds);
}

function setAxis(boss: ThornKing, angle: number): void {
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** His body turns to an angle, at most `perSecond` radians in a second. */
function turnTo(boss: ThornKing, angle: number, perSecond: number): void {
  const now = thornAxis(boss);
  const most = perSecond * TICK_SECONDS;
  setAxis(boss, now + clamp(shortestTurn(now, angle), -most, most));
}

/** The angle from a place to Seven. */
function toSeven(state: GameState, from: Point): number {
  return Math.atan2(state.player.y - from.y, state.player.x - from.x);
}

/** His way from his place now to a point, for `moveOnWay()`. */
function setWay(boss: ThornKing, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

/** A value goes to its goal, at most `perSecond` in a second. */
function follow(value: number, goal: number, perSecond: number): number {
  const most = perSecond * TICK_SECONDS;
  return value + clamp(goal - value, -most, most);
}

// The shape of his body.

/** What his body does in each state: his snout, his spines, his ball, his back and his depth, each from 0 to 1. */
type Shape = { snout: number; quills: number; curl: number; belly: number; dug: number };

const SHAPE: Shape = { snout: 1, quills: 0.05, curl: 0, belly: 0, dug: 0 };
const BALL_SHAPE: Shape = { snout: 0, quills: 1, curl: 1, belly: 0, dug: 0 };
const DUG_SHAPE: Shape = { snout: 0, quills: 1, curl: 0, belly: 0, dug: 1 };

function shapeOf(boss: ThornKing): Shape {
  // In phase 1, he stays under his heap: only his snout comes out.
  const hidden = boss.phase === 1 ? 0 : 1;
  // In the last phase, his spines never lie flat while he is strong.
  const rest = thornPhaseOf(boss).bristles ? 0.8 : 0.05;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      return { ...SHAPE, snout: 0 };
    case "roaring":
    case "raging":
      return { ...SHAPE, quills: 1 };
    case "guarding":
    case "crawling":
    case "heaving":
      return { ...SHAPE, snout: hidden, quills: rest };
    case "flinging":
      return { ...SHAPE, quills: rest };
    case "sniffing":
      return { ...SHAPE, quills: rest };
    case "sneezing":
      return { ...SHAPE, quills: Math.max(rest, 0.3) };
    case "shivering":
      return { ...SHAPE, quills: 0.34 };
    case "rippling":
      return { ...SHAPE, quills: rest > 0.5 ? 0.3 : 0.05 };
    case "curling":
    case "rolling":
    case "bouncing":
      return BALL_SHAPE;
    case "tumbling":
      return { ...SHAPE, snout: 0.7, quills: 0.3, belly: 1 };
    case "flipped":
      return { ...SHAPE, quills: 0, belly: 1 };
    case "sinking":
    case "hunting":
    case "homing":
    case "breaching":
      return DUG_SHAPE;
    case "dazed":
    case "panting":
    case "uncurling":
      return { ...SHAPE, quills: 0 };
  }
}

/** True while the leaves lie over him. */
function isCovered(boss: ThornKing): boolean {
  if (boss.phase === 1) return boss.state !== "dazed" && boss.state !== "raging";
  return (
    boss.state === "sinking" ||
    boss.state === "hunting" ||
    boss.state === "homing" ||
    boss.state === "breaching"
  );
}

/** One tick of the shape of his body, of the leaves over him and of his head. */
function shapeBody(state: GameState, boss: ThornKing): void {
  const goal = shapeOf(boss);
  boss.snout = follow(boss.snout, goal.snout, goal.snout < 0.5 ? 4 : 2.6);
  boss.quills = follow(boss.quills, goal.quills, goal.quills > boss.quills ? 4.5 : 2.4);
  boss.curl = follow(boss.curl, goal.curl, goal.curl > 0.5 ? 2.6 : 1.8);
  boss.belly = follow(boss.belly, goal.belly, goal.belly > 0.5 ? 3 : 2);
  boss.dug = follow(boss.dug, goal.dug, goal.dug > 0.5 ? 1 / HUNT.sinkSeconds : 5);
  boss.cover = follow(boss.cover, isCovered(boss) ? 1 : 0, isCovered(boss) ? 1.5 : 5);
  const looks = isSnoutOut(boss) && !isThornWeak(boss);
  const { most, turn } = BOSS.head;
  const off = looks
    ? clamp(shortestTurn(thornAxis(boss), toSeven(state, thornNose(boss))), -most, most)
    : 0;
  boss.head = follow(boss.head, off, turn);
}

// His entrance.

/** The times of his entrance: the first time, or short in a new try after a death. */
export function thornEntrance(state: GameState) {
  return state.round.again ? BOSS.entrance.again : BOSS.entrance;
}

/** His entrance in one tick: his heap comes with the ground and snores. It lifts, one eye opens, and he cries out. */
function enterArena(
  state: GameState,
  boss: ThornKing,
  group: ThornKingGroup,
  events: SimEvent[],
): void {
  const { arriveSeconds, snoreEvery, noticeSeconds } = thornEntrance(state);
  if (boss.state === "waiting") setState(boss, "entering");
  const left = state.round.again ? 0 : arrivalLeft(boss.stateTicks * TICK_SECONDS);
  if (boss.state === "entering") {
    boss.y = group.top + left;
    boss.rake.y = RAKE.y + left;
    if (boss.stateTicks % ticksOf(snoreEvery) === ticksOf(0.3))
      events.push({ type: "thornking-snore", x: boss.x, y: boss.y });
    if (!after(boss, arriveSeconds)) return;
    boss.y = group.top;
    boss.rake.y = RAKE.y;
    setState(boss, "noticing");
    events.push({ type: "thornking-lift", x: boss.x, y: boss.y });
    return;
  }
  // The heap lifts, and one eye finds Seven.
  if (isAt(boss, noticeSeconds * 0.4))
    events.push({ type: "thornking-notice", x: boss.x, y: boss.y - 60 });
  if (after(boss, noticeSeconds)) roar(boss, events);
}

// His place and his ways.

/** He waits: his next attack comes after the time of his phase. */
function startGuard(boss: ThornKing): void {
  boss.lane = null;
  boss.next = null;
  setState(boss, "guarding");
}

/** One tick of his wait: he turns to Seven and paces after him. */
function guard(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const { reach, pace, turn } = STAND;
  turnTo(boss, faceSeven(state, boss), turn);
  const goal = clamp(state.player.x, -reach, reach);
  boss.x = follow(boss.x, goal, pace);
  if (after(boss, thornPhaseOf(boss).guardSeconds)) startAttack(state, boss, events);
}

/** His direction at his place: to Seven, but never far from straight down. */
function faceSeven(state: GameState, boss: ThornKing): number {
  return DOWN + clamp(shortestTurn(DOWN, toSeven(state, boss)), -0.75, 0.75);
}

/** After an attack: the next wait. In the last phase he is out of breath after each round of his attacks. */
function endAttack(boss: ThornKing, events: SimEvent[]): void {
  const { attacks, bristles } = thornPhaseOf(boss);
  if (bristles && boss.attacks % attacks.length === 0) {
    setState(boss, "panting");
    events.push({ type: "thornking-pant", x: boss.x, y: boss.y });
    return;
  }
  startGuard(boss);
}

/** The place for an attack: near Seven for his snout, near the middle for his waves. */
function placeFor(state: GameState, attack: ThornAttack): Point {
  const { reach } = STAND;
  const { player } = state;
  switch (attack) {
    case "sniff":
      return { x: clamp(player.x + (random(state) - 0.5) * 260, -reach, reach), y: HOME_Y };
    case "heave":
      return { x: clamp(player.x * 0.4 + (random(state) - 0.5) * 560, -reach, reach), y: HOME_Y };
    case "ripple":
    case "fling":
      return { x: clamp(player.x * 0.55, -260, 260), y: HOME_Y };
    case "ball":
    case "hunt":
      return { x: clamp(player.x * 0.4, -reach, reach), y: HOME_Y };
  }
}

/** His next attack starts: first he goes to its place. */
function startAttack(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const { attacks } = thornPhaseOf(boss);
  const next = attacks[boss.attacks % attacks.length] ?? "sniff";
  boss.attacks += 1;
  boss.next = next;
  setWay(boss, placeFor(state, next));
  setState(boss, "crawling");
  if (Math.abs(boss.toX - boss.x) > 60)
    events.push({ type: "thornking-crawl", x: boss.x, y: boss.y });
}

/** One tick of his way to a place. Then the attack starts that waits. */
function crawl(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const { covered, open, near } = BOSS.crawl;
  const dx = boss.toX - boss.x;
  const dy = boss.toY - boss.y;
  const far = Math.hypot(dx, dy);
  turnTo(boss, faceSeven(state, boss), STAND.turn);
  if (far > near) {
    const most = boss.cover > 0.5 ? covered : open;
    // He starts and stops softly: he is heavy.
    const speed = most * clamp(boss.stateTicks / 28, 0.15, 1) * clamp(far / 90, 0.35, 1);
    boss.x += (dx / far) * speed * TICK_SECONDS;
    boss.y += (dy / far) * speed * TICK_SECONDS;
    return;
  }
  beginAttack(state, boss, events);
}

function beginAttack(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const at = { x: boss.x, y: boss.y };
  boss.fired = 0;
  boss.tickle = 0;
  switch (boss.next) {
    case "sniff":
      setState(boss, "sniffing");
      events.push({ type: "thornking-sniff", ...at });
      return;
    case "heave":
      setState(boss, "heaving");
      events.push({ type: "thornking-heave", ...at });
      return;
    case "ripple":
      setState(boss, "shivering");
      events.push({ type: "thornking-shiver", ...at });
      return;
    case "ball":
      boss.bounces = thornPhaseOf(boss).bounces;
      setState(boss, "curling");
      setLane(boss, toSeven(state, boss));
      events.push({ type: "thornking-curl", ...at });
      return;
    case "hunt":
      boss.wake = 0;
      setState(boss, "sinking");
      events.push({ type: "thornking-sink", ...at });
      return;
    case "fling":
      setState(boss, "flinging");
      return;
    case null:
      startGuard(boss);
      return;
  }
}

// His nose.

/** One tick of his sniff. Enough stones on his nose: he sneezes into his own leaves, and he is dazed. */
function sniffAt(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  turnTo(boss, faceSeven(state, boss), 1.4);
  if (boss.tickle >= SNIFF.tickle) {
    const nose = thornNose(boss);
    events.push({ type: "thornking-tickled", x: nose.x, y: nose.y });
    daze(boss, { x: boss.x - boss.aimX * 24, y: boss.y - boss.aimY * 24 });
    return;
  }
  if (!after(boss, phase.sniffSeconds)) return;
  boss.fired = 0;
  setState(boss, "sneezing");
}

/** He is dazed. He slides to this place: Seven must be able to shoot at him. */
function daze(boss: ThornKing, to: Point): void {
  boss.tickle = 0;
  setWay(boss, { x: clamp(to.x, -560, 560), y: clamp(to.y, 90, 235) });
  setState(boss, "dazed");
}

/** One tick of his sneeze: one fan after the other. */
function sneeze(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  if (boss.fired < phase.sneezes) {
    if (!after(boss, 0.05 + boss.fired * SNIFF.everySeconds)) return;
    const nose = thornNose(boss);
    sneezeFan(state, boss, boss.fired);
    boss.fired += 1;
    events.push({ type: "thornking-sneeze", x: nose.x, y: nose.y });
    return;
  }
  if (after(boss, phase.sneezes * SNIFF.everySeconds + SNIFF.endSeconds)) endAttack(boss, events);
}

// His husks, his waves and his paws.

function heave(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  const { liftSeconds, everySeconds, endSeconds } = BOSS.heave;
  turnTo(boss, faceSeven(state, boss), STAND.turn);
  if (boss.fired < phase.husks) {
    if (!after(boss, liftSeconds + boss.fired * everySeconds)) return;
    throwHusk(state, boss);
    boss.fired += 1;
    events.push({ type: "thornking-throw", x: boss.x, y: boss.y });
    return;
  }
  if (after(boss, liftSeconds + phase.husks * everySeconds + endSeconds)) endAttack(boss, events);
}

/** One tick of the waves over his back. */
function ripple(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  const every = nextCrestAfter(boss);
  const started = phase.crests.findIndex((_, index) => isAt(boss, index * every + TICK_SECONDS));
  if (started >= 0) events.push({ type: "thornking-wave", x: boss.x, y: boss.y });
  if (shootCrests(state, boss) && boss.stateTicks % 24 < 7)
    events.push({ type: "thornking-spines", x: boss.x, y: boss.y });
  const all = (phase.crests.length - 1) * every + phase.crestSeconds;
  if (after(boss, all + BOSS.ripple.restSeconds)) endAttack(boss, events);
}

function fling(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  const { everySeconds, endSeconds } = BOSS.fling;
  turnTo(boss, faceSeven(state, boss), 1.6);
  if (boss.fired < phase.flings) {
    if (!after(boss, 0.5 + boss.fired * everySeconds)) return;
    boss.side = boss.side === 1 ? -1 : 1;
    flingBow(state, boss);
    boss.fired += 1;
    events.push({ type: "thornking-fling", x: boss.x + boss.side * 90, y: boss.y - 80 });
    return;
  }
  if (after(boss, 0.5 + phase.flings * everySeconds + endSeconds)) endAttack(boss, events);
}

// His ball and the rake.

/** The lane of his ball: from his place now, in this direction. */
function setLane(boss: ThornKing, angle: number): void {
  boss.lane = { x: boss.x, y: boss.y, aimX: Math.cos(angle), aimY: Math.sin(angle) };
}

/** One tick of the warning of his ball: his lane follows Seven, and it is fixed at the end. */
function curl(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  const { curlSeconds } = phase;
  if (!after(boss, curlSeconds - BALL.lockSeconds)) {
    turnTo(boss, toSeven(state, boss), BALL.turn);
    setLane(boss, thornAxis(boss));
  } else if (isAt(boss, curlSeconds - BALL.lockSeconds))
    events.push({ type: "thornking-lock", x: boss.x, y: boss.y });
  if (!after(boss, curlSeconds)) return;
  startRoll(boss, events);
}

function startRoll(boss: ThornKing, events: SimEvent[]): void {
  if (boss.lane !== null) {
    boss.aimX = boss.lane.aimX;
    boss.aimY = boss.lane.aimY;
  }
  setState(boss, "rolling");
  events.push({
    type: "thornking-roll",
    ...{ x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY },
  });
}

/** One tick of his ball: along its lane to the next edge. The rake stops it. After its last bounce it rolls home. */
function roll(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const step = thornRollSpeed(boss) * clamp(boss.stateTicks / 18, 0.3, 1) * TICK_SECONDS;
  const { rake } = boss;
  boss.x += boss.aimX * step;
  boss.y += boss.aimY * step;
  boss.roll += step / BALL.radius;
  if (isRakeSet(boss) && Math.hypot(rake.x - boss.x, rake.y - boss.y) < RAKE.catch) {
    stepOnRake(boss, events);
    return;
  }
  const isHome = boss.bounces < 0 && Math.hypot(boss.toX - boss.x, boss.toY - boss.y) < step * 1.5;
  if (isHome) {
    boss.x = boss.toX;
    boss.y = boss.toY;
    boss.lane = null;
    setState(boss, "uncurling");
    events.push({ type: "thornking-uncurl", x: boss.x, y: boss.y });
    return;
  }
  const edgeX = FIELD.width / 2 - BALL.radius;
  const edgeY = FIELD.height / 2 - BALL.radius;
  const overX = Math.abs(boss.x) >= edgeX && boss.x * boss.aimX > 0;
  const overY = Math.abs(boss.y) >= edgeY && boss.y * boss.aimY > 0;
  if (!overX && !overY) return;
  boss.x = clamp(boss.x, -edgeX, edgeX);
  boss.y = clamp(boss.y, -edgeY, edgeY);
  bounce(state, boss, overX, overY, events);
}

/** His ball hits an edge: fruit flies off, and the next lane shows. He turns a part of the way to Seven. */
function bounce(
  state: GameState,
  boss: ThornKing,
  overX: boolean,
  overY: boolean,
  events: SimEvent[],
): void {
  shakeOffFruit(state, boss);
  boss.bounces -= 1;
  const mirrored = Math.atan2(overY ? -boss.aimY : boss.aimY, overX ? -boss.aimX : boss.aimX);
  let angle = mirrored + shortestTurn(mirrored, toSeven(state, boss)) * BALL.hunts;
  if (boss.bounces < 0) {
    boss.toX = clamp(boss.x * 0.4, -300, 300);
    boss.toY = HOME_Y;
    angle = Math.atan2(boss.toY - boss.y, boss.toX - boss.x);
  }
  // Never along the edge: always back into the field.
  let aimX = Math.cos(angle);
  let aimY = Math.sin(angle);
  if (overX) aimX = -Math.sign(boss.x) * Math.max(-Math.sign(boss.x) * aimX, 0.3);
  if (overY) aimY = -Math.sign(boss.y) * Math.max(-Math.sign(boss.y) * aimY, 0.3);
  if (boss.bounces >= 0) angle = Math.atan2(aimY, aimX);
  setLane(boss, angle);
  setState(boss, "bouncing");
  events.push({ type: "thornking-bounce", x: boss.x, y: boss.y });
}

/** He rolled over the teeth of the rake: the handle swings up and hits him. He turns over and lies on his back. */
function stepOnRake(boss: ThornKing, events: SimEvent[]): void {
  const { rake } = boss;
  rake.state = "swinging";
  rake.ticks = 0;
  boss.lane = null;
  setWay(boss, {
    x: clamp(rake.x - rake.side * 210, -560, 560),
    y: clamp(boss.y + 230, RAKE.lowest, RAKE.highest),
  });
  setState(boss, "tumbling");
  events.push({ type: "thornking-rake", x: rake.x, y: rake.y });
}

/** One tick of his fall after the rake: first the handle comes, then he flies over and lands on his back. */
function tumble(boss: ThornKing, events: SimEvent[]): void {
  const waits = ticksOf(RAKE.swingSeconds);
  if (boss.stateTicks < waits) return;
  if (boss.stateTicks === waits) events.push({ type: "thornking-whack", x: boss.x, y: boss.y });
  const part = Math.min((boss.stateTicks - waits) / ticksOf(RAKE.tumbleSeconds), 1);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
  turnTo(boss, DOWN, 9);
  if (part < 1) return;
  setAxis(boss, DOWN);
  setState(boss, "flipped");
  events.push({ type: "thornking-flip", x: boss.x, y: boss.y });
}

/** A stone turns the way of his rolling ball a little: away from the side that it hit. */
function nudgeBall(boss: ThornKing, from: Point, damage: number): void {
  if (boss.state !== "rolling" || boss.bounces < 0) return;
  const across = (boss.x - from.x) * -boss.aimY + (boss.y - from.y) * boss.aimX;
  const turn = clamp(across / BALL.radius, -1, 1) * BALL.nudge * damage;
  setAxis(boss, thornAxis(boss) + turn);
  setLane(boss, thornAxis(boss));
}

// His hunt.

/** One tick of his hunt: his crown turns to Seven, as the fin of a shark. Leaves fly out of his furrow. */
function hunt(state: GameState, boss: ThornKing, phase: ThornPhase, events: SimEvent[]): void {
  if (boss.tickle >= HUNT.stop) {
    events.push({ type: "thornking-stop", x: boss.x, y: boss.y });
    boss.cover = 0;
    daze(boss, { x: boss.x, y: boss.y });
    return;
  }
  turnTo(boss, toSeven(state, boss), HUNT.turn);
  const step = phase.huntSpeed * clamp(boss.stateTicks / 60, 0.3, 1) * TICK_SECONDS;
  boss.x = clamp(boss.x + boss.aimX * step, -FIELD.width / 2 + 40, FIELD.width / 2 - 40);
  boss.y = clamp(boss.y + boss.aimY * step, -FIELD.height / 2 + 30, FIELD.height / 2 - 40);
  boss.wake += step;
  if (boss.wake >= HUNT.wakeEvery) {
    boss.wake -= HUNT.wakeEvery;
    throwWake(state, boss);
    events.push({ type: "thornking-wake", x: boss.x, y: boss.y });
  }
  if (!after(boss, phase.huntSeconds)) return;
  boss.toX = clamp(state.player.x * 0.4, -300, 300);
  boss.toY = HOME_Y;
  setState(boss, "homing");
}

/** One tick of his way home under the leaves. There the heap trembles: he breaks out. */
function goHome(boss: ThornKing, events: SimEvent[]): void {
  const way = Math.atan2(boss.toY - boss.y, boss.toX - boss.x);
  turnTo(boss, way, 11);
  const far = Math.hypot(boss.toX - boss.x, boss.toY - boss.y);
  const step = HUNT.homeSpeed * TICK_SECONDS;
  boss.x += Math.cos(way) * Math.min(step, far);
  boss.y += Math.sin(way) * Math.min(step, far);
  if (far > step) return;
  setState(boss, "breaching");
  events.push({ type: "thornking-tremble", x: boss.x, y: boss.y });
}

/** One tick of the warning before he breaks out of the heap, and the ring of leaves at its end. */
function breach(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  turnTo(boss, faceSeven(state, boss), 6);
  if (!after(boss, HUNT.breachSeconds)) return;
  boss.cover = 0;
  breachRing(state, boss);
  events.push({ type: "thornking-burst", x: boss.x, y: boss.y });
  endAttack(boss, events);
}

// The tick.

/** Moves the Thorn King for one tick. */
export function moveThornKing(
  state: GameState,
  boss: ThornKing,
  group: ThornKingGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  shapeBody(state, boss);
  moveRake(boss);
  moveHusks(state, boss, events);
  const phase = thornPhaseOf(boss);
  if (!isThornUntouchable(boss)) blowStorm(state, boss, events);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      turnTo(boss, faceSeven(state, boss), STAND.turn);
      if (after(boss, BOSS.roarSeconds)) startGuard(boss);
      return;
    case "raging":
      // First he goes to a place where the player sees his cry.
      moveOnWay(boss, 0.5);
      turnTo(boss, faceSeven(state, boss), 7);
      if (after(boss, BOSS.rageSeconds)) startGuard(boss);
      return;
    case "guarding":
      guard(state, boss, events);
      return;
    case "crawling":
      crawl(state, boss, events);
      return;
    case "sniffing":
      sniffAt(state, boss, phase, events);
      return;
    case "sneezing":
      sneeze(state, boss, phase, events);
      return;
    case "dazed":
      moveOnWay(boss, 0.4);
      turnTo(boss, DOWN, 3);
      if (after(boss, SNIFF.dazedSeconds)) startGuard(boss);
      return;
    case "heaving":
      heave(state, boss, phase, events);
      return;
    case "shivering":
      turnTo(boss, faceSeven(state, boss), 1.6);
      if (after(boss, BOSS.ripple.shiverSeconds)) setState(boss, "rippling");
      return;
    case "rippling":
      ripple(state, boss, phase, events);
      return;
    case "curling":
      curl(state, boss, phase, events);
      return;
    case "rolling":
      roll(state, boss, events);
      return;
    case "bouncing":
      if (after(boss, BALL.bounceSeconds)) startRoll(boss, events);
      return;
    case "tumbling":
      tumble(boss, events);
      return;
    case "flipped":
      if (after(boss, RAKE.lieSeconds)) endAttack(boss, events);
      return;
    case "uncurling":
      turnTo(boss, faceSeven(state, boss), 4);
      if (after(boss, BALL.uncurlSeconds)) endAttack(boss, events);
      return;
    case "sinking":
      turnTo(boss, toSeven(state, boss), 2);
      if (!after(boss, HUNT.sinkSeconds)) return;
      setState(boss, "hunting");
      events.push({ type: "thornking-hunt", x: boss.x, y: boss.y });
      return;
    case "hunting":
      hunt(state, boss, phase, events);
      return;
    case "homing":
      goHome(boss, events);
      return;
    case "breaching":
      breach(state, boss, events);
      return;
    case "flinging":
      fling(state, boss, phase, events);
      return;
    case "panting":
      if (after(boss, BOSS.pantSeconds)) startGuard(boss);
      return;
  }
}

// Hits.

/** A weapon hits him at the place `from`: what does it find there? It comes just before the damage. */
export function hitThornKing(
  boss: ThornKing,
  from: Point,
  damage: number,
  events: SimEvent[],
): void {
  boss.hitRaised = false;
  const husk = huskAt(boss, from);
  if (husk !== undefined) {
    boss.hitPart = "husk";
    boss.husks = boss.husks.filter((each) => each !== husk);
    events.push({ type: "thornking-pop", x: from.x, y: from.y });
    return;
  }
  boss.hitPart = partAt(boss, from);
  if (isThornUntouchable(boss)) return;
  if (boss.hitPart === "nose" && boss.state === "sniffing") boss.tickle += damage;
  if (boss.hitPart === "fin" && boss.state === "hunting") boss.tickle += damage;
  if (boss.hitPart !== "back") return;
  boss.hitRaised = isThornBall(boss) || quillsAt(boss, from) > BOSS.raisedFrom;
  nudgeBall(boss, from, damage);
}

function partAt(boss: ThornKing, from: Point): ThornKing["hitPart"] {
  if (isThornDug(boss)) return "fin";
  if (boss.belly > 0.6) return "belly";
  if (isSnoutOut(boss)) {
    const nose = thornNose(boss);
    const far = Math.hypot(from.x - nose.x, from.y - nose.y);
    if (far < nose.radius + 20) return "nose";
    if (far < nose.radius + BOSS.head.radius + 14) return "face";
  }
  return boss.cover > 0.5 ? "leaves" : "back";
}

/** The damage that he takes from the last hit (`hitThornKing()` came before). */
export function thornKingDamage(boss: ThornKing, damage: number): number {
  const { damage: PART } = BOSS;
  if (isThornUntouchable(boss) || boss.hitPart === "husk") return 0;
  if (boss.hitPart === "belly") return damage * PART.belly;
  if (boss.hitPart === "fin") return damage * PART.fin;
  if (isThornWeak(boss)) return damage * PART.weak;
  switch (boss.hitPart) {
    case "nose":
      return damage * PART.nose;
    case "face":
      return damage * PART.face;
    case "leaves":
      return damage * PART.leaves;
    case "back":
      return damage * (boss.hitRaised ? PART.raised : PART.flat);
  }
}

/** True while the last hit found raised spines: it makes sparks. */
export function thornKingSparks(boss: ThornKing): boolean {
  return !isThornUntouchable(boss) && boss.hitRaised && !isThornWeak(boss);
}

/**
 * After a hit: he flinches, more on his nose and in his weak moments. A new phase starts with a cry of rage: his attack stops,
 * and he goes to a place where the player sees him. In phase 2 he breaks out of his heap. In some phases a drop falls.
 */
export function hurtThornKing(
  state: GameState,
  boss: ThornKing,
  before: number,
  events: SimEvent[],
): void {
  if (boss.hitPart === "husk") return;
  flinch(boss, before, isThornWeak(boss) || boss.hitPart === "nose");
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.tickle = 0;
  boss.next = null;
  boss.lane = null;
  if (boss.cover > 0.5) events.push({ type: "thornking-burst", x: boss.x, y: boss.y });
  boss.cover = 0;
  setWay(boss, { x: clamp(boss.x, -480, 480), y: clamp(boss.y, 110, HOME_Y) });
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function thornKingDied(state: GameState, boss: ThornKing): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** For the picture and the bot: true if the lane that shows now leads over the teeth of the rake. */
export function willStepOnRake(boss: ThornKing): boolean {
  return boss.lane !== null && hitsRake(boss, boss.lane);
}
