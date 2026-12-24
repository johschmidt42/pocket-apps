import {
  GREAT_WEAVER as BOSS,
  type GreatWeaverGroup,
  type WeaverPhase,
} from "../content/greatweaver.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, shortestTurn, smooth } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { distanceOf } from "./geometry.ts";
import {
  hasWeaverStopped,
  isWeaverWeak,
  soarSeconds,
  weaverEntrance,
  weaverRise,
} from "./greatweaver-body.ts";
import { moveFeet, newFeet } from "./greatweaver-legs.ts";
import { pourYoung, throwCocoon, throwNet } from "./greatweaver-prey.ts";
import {
  answerLanding,
  hushHarp,
  moveHarp,
  pluckRing,
  pluckStrings,
} from "./greatweaver-strings.ts";
import {
  holeAt,
  holeToMend,
  isWayWhole,
  knotOf,
  mendPanel,
  movePanels,
  nearestStrong,
  newPanels,
  onWeb,
  panelAt,
  spokeAngle,
  tearPanel,
  webPlace,
} from "./greatweaver-web.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, GreatWeaver } from "./state.ts";

/**
 * The Great Weaver, the boss of chapter 8: her entrance out of the shaft, her ways over the web, her attacks, her fall into a
 * hole, and her five phases. See `GREAT_WEAVER` in `content/greatweaver.ts`. Her web is in `greatweaver-web.ts`, her harp in
 * `greatweaver-strings.ts`, her body in `greatweaver-body.ts`, her legs in `greatweaver-legs.ts`, and her nets, her cocoons and
 * her young in `greatweaver-prey.ts`.
 */

const { harp: HARP, ring: RING, rush: RUSH, hang: HANG, climb: CLIMB, throwing: THROW } = BOSS;

/** Straight down the screen. */
const DOWN = -Math.PI / 2;

/** Adds the Great Weaver of a boss fight to the list. She waits in the shaft under the hub of her web. */
export function addGreatWeaver(group: GreatWeaverGroup, enemies: Enemy[]): void {
  const boss: GreatWeaver = {
    kind: "greatweaver",
    id: enemies.length + 1,
    ...{ x: 0, y: group.hub, prevX: 0, prevY: group.hub },
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 1 },
    ...{ hub: group.hub, aimX: 0, aimY: -1, air: 0, attacks: 0, next: null, path: [] },
    ...{ left: 0, stroke: 0, lane: null, mended: -1, caught: -1, panels: newPanels() },
    ...{ strings: [], rings: [], answers: [], feet: [], youngTicks: 0, side: 1 },
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  };
  boss.feet = newFeet(boss);
  enemies.push(boss);
}

/** The rules of her phase now. */
function phaseOf(boss: GreatWeaver): WeaverPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: GreatWeaver, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** Her body turns to an angle, at most `perSecond` radians in a second. */
function turnTo(boss: GreatWeaver, angle: number, perSecond: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const most = perSecond * TICK_SECONDS;
  const next = now + clamp(shortestTurn(now, angle), -most, most);
  boss.aimX = Math.cos(next);
  boss.aimY = Math.sin(next);
}

/** The angle from her to Seven. */
function toSeven(state: GameState, boss: Point): number {
  return Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
}

/** Her way from her place now to a point, for `moveOnWay()`. */
function setWay(boss: GreatWeaver, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

// Her entrance.

/** Her entrance in one tick: the empty web, the tremble, her climb out of the shaft, and the moment in which she sees Seven. */
function enterWeb(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const times = weaverEntrance(state);
  if (boss.state === "waiting") setState(boss, "entering");
  else if (boss.state === "entering") {
    const quiet = times.arrivalSeconds + times.stillSeconds;
    const rises = quiet + times.trembleSeconds;
    if (boss.stateTicks === ticksOf(quiet) + 1)
      events.push({ type: "greatweaver-tremble", x: boss.x, y: boss.y });
    if (boss.stateTicks === ticksOf(rises))
      events.push({ type: "greatweaver-rise", x: boss.x, y: boss.y });
    boss.up = weaverRise(state, boss).risen;
    if (!after(boss, rises + times.riseSeconds)) return;
    boss.up = 1;
    boss.feet = newFeet(boss);
    setState(boss, "noticing");
    events.push({ type: "greatweaver-notice", x: boss.x, y: boss.y });
  } else {
    turnTo(boss, toSeven(state, boss), BOSS.turn);
    if (after(boss, times.noticeSeconds)) roar(boss, events);
  }
}

// Her ways.

function startStand(boss: GreatWeaver): void {
  boss.lane = null;
  boss.path = [];
  boss.next = null;
  boss.left = 0;
  setState(boss, "standing");
}

/** The ways over the web: straight, if no hole is in between, else along the strong threads and over the hub. */
export function wayOver(boss: GreatWeaver, to: Point): Point[] {
  if (isWayWhole(boss, boss, to)) return [to];
  const hub = { x: 0, y: boss.hub };
  const near = nearestStrong(boss.hub, boss).place;
  return [near, hub, to];
}

/** She walks to a place. What comes there stands in `next`. */
function walkTo(boss: GreatWeaver, to: Point): void {
  boss.lane = null;
  boss.path = wayOver(boss, to).filter((place) => distanceOf(place, boss) > 8);
  setState(boss, "walking");
}

/** One of her places on the strong threads: not the one where she is, and not one between two holes. */
function chooseStand(state: GameState, boss: GreatWeaver): Point {
  const places = BOSS.stands.map(({ spoke, part }) => webPlace(boss.hub, spokeAngle(spoke), part));
  const free = places.filter((place) => distanceOf(place, boss) > 90 && holeAt(boss, place) === -1);
  // The hub is always free, or she is there now.
  return free[Math.floor(random(state) * free.length)] ?? { x: 0, y: boss.hub };
}

/** One tick of her walk. At the end, `next` starts. */
function walk(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss), BOSS.turn);
  let step = phaseOf(boss).walkSpeed * smooth(0.3 + boss.stateTicks / ticksOf(0.25)) * TICK_SECONDS;
  while (step > 0) {
    const [to] = boss.path;
    if (to === undefined) {
      startNext(state, boss, events);
      return;
    }
    const far = distanceOf(to, boss);
    if (far > step) {
      boss.x += ((to.x - boss.x) / far) * step;
      boss.y += ((to.y - boss.y) / far) * step;
      return;
    }
    boss.x = to.x;
    boss.y = to.y;
    boss.path.shift();
    step -= far;
  }
}

// Her attacks.

/** The next attack of her phase: first she walks to its place. Before it, she mends an old hole. */
function chooseAttack(state: GameState, boss: GreatWeaver): void {
  const phase = phaseOf(boss);
  const hole = phase.mends ? holeToMend(boss) : -1;
  if (hole !== -1 && boss.mended !== hole) {
    boss.mended = hole;
    boss.next = "mend";
    const knot = knotOf(boss.hub, hole);
    walkTo(boss, nearestStrong(boss.hub, knot).place);
    return;
  }
  boss.mended = -1;
  const next = phase.attacks[boss.attacks % phase.attacks.length] ?? "harp";
  boss.attacks += 1;
  boss.next = next;
  switch (next) {
    // She rushes and climbs from where she is.
    case "rush":
    case "climb":
      boss.path = [];
      setState(boss, "walking");
      return;
    case "pour":
      walkTo(boss, { x: 0, y: boss.hub });
      return;
    case "harp":
    case "ring":
    case "nets":
    case "cocoons":
      walkTo(boss, chooseStand(state, boss));
      return;
  }
}

/** She came to her place: `next` starts. */
function startNext(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const phase = phaseOf(boss);
  boss.stroke = 0;
  switch (boss.next) {
    case "harp":
      boss.left = phase.strokes.length;
      setState(boss, "plucking");
      return;
    case "ring":
      boss.left = phase.rings;
      setState(boss, "ringing");
      return;
    case "rush":
      boss.left = phase.rushes;
      brace(state, boss, events);
      return;
    case "nets":
      boss.left = phase.nets;
      setState(boss, "throwing");
      return;
    case "cocoons":
      boss.left = phase.cocoons;
      setState(boss, "throwing");
      return;
    case "climb":
      boss.left = phase.drops;
      crouch(boss, events);
      return;
    case "pour":
      setState(boss, "pouring");
      events.push({ type: "greatweaver-shake", x: boss.x, y: boss.y });
      return;
    case "mend":
      setState(boss, "mending");
      events.push({ type: "greatweaver-spin", x: boss.x, y: boss.y });
      return;
    case null:
      startStand(boss);
      return;
  }
}

/** One tick of her harp: a stroke each `strokeSeconds`. */
function pluck(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss), BOSS.turn);
  const { strokes, strokeSeconds } = phaseOf(boss);
  const stroke = strokes[boss.stroke];
  if (stroke !== undefined && after(boss, HARP.liftSeconds + boss.stroke * strokeSeconds)) {
    pluckStrings(state, boss, stroke, events);
    boss.stroke += 1;
    boss.left -= 1;
  }
  if (after(boss, HARP.liftSeconds + (strokes.length - 1) * strokeSeconds + HARP.endSeconds))
    startStand(boss);
}

/** One tick of her rings. */
function ring(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss), BOSS.turn);
  if (boss.left > 0 && after(boss, HARP.liftSeconds + boss.stroke * RING.againSeconds)) {
    pluckRing(state, boss, events);
    boss.stroke += 1;
    boss.left -= 1;
  }
  const { rings } = phaseOf(boss);
  if (after(boss, HARP.liftSeconds + (rings - 1) * RING.againSeconds + RING.endSeconds))
    startStand(boss);
}

// Her rush.

/** Her lane shows: the warning of a rush. */
function brace(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  setState(boss, "bracing");
  boss.lane = laneTo(state, boss);
  events.push({ type: "greatweaver-brace", x: boss.x, y: boss.y });
}

/** The lane from her at Seven, past him, but not over the edge of her web. In phase 5 it does not end over a dead hole. */
function laneTo(state: GameState, boss: GreatWeaver): NonNullable<GreatWeaver["lane"]> {
  const angle = toSeven(state, boss);
  const aimX = Math.cos(angle);
  const aimY = Math.sin(angle);
  const far = distanceOf(state.player, boss);
  const at = (long: number) => ({ x: boss.x + aimX * long, y: boss.y + aimY * long });
  const holds = (long: number) =>
    onWeb(boss.hub, at(long)).part < 0.93 &&
    boss.panels[panelAt(boss.hub, at(long))]?.state !== "gone";
  let long = far + RUSH.beyond;
  while (long > 60 && !holds(long)) long -= 15;
  return { x: boss.x, y: boss.y, aimX, aimY, long };
}

/** One tick of the warning: the lane follows Seven, and it is fixed at the end. */
function waitToRush(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const { braceSeconds } = phaseOf(boss);
  if (!after(boss, braceSeconds - RUSH.lockSeconds)) boss.lane = laneTo(state, boss);
  else if (boss.stateTicks === ticksOf(braceSeconds - RUSH.lockSeconds))
    events.push({ type: "greatweaver-lock", x: boss.x, y: boss.y });
  if (boss.lane !== null) turnTo(boss, Math.atan2(boss.lane.aimY, boss.lane.aimX), BOSS.fastTurn);
  if (!after(boss, braceSeconds)) return;
  setState(boss, "rushing");
  events.push({ type: "greatweaver-rush", x: boss.x, y: boss.y });
}

/** One tick of her rush: along her lane to its end. */
function rushOn(boss: GreatWeaver): void {
  const { lane } = boss;
  if (lane === null) {
    startStand(boss);
    return;
  }
  turnTo(boss, Math.atan2(lane.aimY, lane.aimX), BOSS.fastTurn);
  const done = distanceOf(lane, boss);
  const speed = phaseOf(boss).rushSpeed * smooth(0.3 + boss.stateTicks / ticksOf(0.16));
  // Near the end she brakes.
  const slow = clamp((lane.long - done) / 130, 0.25, 1);
  const step = speed * slow * TICK_SECONDS;
  boss.x += lane.aimX * step;
  boss.y += lane.aimY * step;
  if (done + step < lane.long) return;
  boss.lane = null;
  boss.left -= 1;
  setState(boss, "braking");
}

// Her climb.

function crouch(boss: GreatWeaver, events: SimEvent[]): void {
  setState(boss, "crouching");
  events.push({ type: "greatweaver-crouch", x: boss.x, y: boss.y });
}

/** One tick near the camera: up, her shadow hunts Seven, it stops, and she falls down on it. */
function soar(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const up = ticksOf(CLIMB.upSeconds);
  const end = ticksOf(soarSeconds(boss));
  const now = boss.stateTicks;
  turnTo(boss, DOWN, BOSS.turn);
  if (now <= up) {
    boss.air = smooth(now / up);
    return;
  }
  if (!hasWeaverStopped(boss)) {
    boss.air = 1;
    const far = distanceOf(state.player, boss);
    // Over a dead hole she cannot land: her shadow stays on the strong thread beside it.
    const over = boss.panels[panelAt(boss.hub, state.player)]?.state === "gone";
    const goal = over ? nearestStrong(boss.hub, state.player).place : state.player;
    const step = Math.min(CLIMB.shadowSpeed * TICK_SECONDS, over ? distanceOf(goal, boss) : far);
    const way = Math.atan2(goal.y - boss.y, goal.x - boss.x);
    boss.x += Math.cos(way) * step;
    boss.y += Math.sin(way) * step;
    if (hasWeaverStopped({ ...boss, stateTicks: now + 1 }))
      events.push({ type: "greatweaver-stop", x: boss.x, y: boss.y });
    return;
  }
  boss.air = clamp((end - now) / ticksOf(CLIMB.fallSeconds), 0, 1);
  if (now < end) return;
  boss.air = 0;
  boss.left -= 1;
  setState(boss, "landed");
  events.push({ type: "greatweaver-land", x: boss.x, y: boss.y });
  answerLanding(boss);
}

/** She sits where she landed. Then she climbs again, or her attack is over. */
function sit(boss: GreatWeaver, events: SimEvent[]): void {
  if (boss.left > 0) {
    if (after(boss, CLIMB.againSeconds)) crouch(boss, events);
    return;
  }
  if (after(boss, CLIMB.riseSeconds)) startStand(boss);
}

// Her throws, her young and her needle.

/** One tick of a throw: a net or a cocoon each `everySeconds`. */
function throwOn(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss), BOSS.turn);
  if (boss.left > 0 && after(boss, THROW.liftSeconds + boss.stroke * THROW.everySeconds)) {
    if (boss.next === "nets") throwNet(state, boss, boss.stroke, events);
    else throwCocoon(state, boss, boss.stroke, events);
    boss.stroke += 1;
    boss.left -= 1;
  }
  if (
    boss.left === 0 &&
    after(boss, THROW.liftSeconds + (boss.stroke - 1) * THROW.everySeconds + THROW.endSeconds)
  )
    startStand(boss);
}

/** One tick of her pour: she shakes, and her young run over the web. */
function pour(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  turnTo(boss, DOWN, BOSS.turn);
  if (boss.stateTicks === ticksOf(BOSS.pour.shakeSeconds)) {
    boss.side = boss.side === 1 ? -1 : 1;
    pourYoung(state, boss, boss.side === 1);
    boss.youngTicks = ticksOf(BOSS.pour.seconds + BOSS.pour.backSeconds);
    events.push({ type: "greatweaver-pour", x: boss.x, y: boss.y });
  }
  if (after(boss, BOSS.pour.shakeSeconds + BOSS.pour.seconds)) startStand(boss);
}

// Her fall into a hole.

/** The states in which a hole under her catches her: she stands or runs on the web. */
const ON_THREADS: ReadonlySet<GreatWeaver["state"]> = new Set([
  "standing",
  "walking",
  "plucking",
  "ringing",
  "bracing",
  "rushing",
  "braking",
  "panting",
  "throwing",
  "mending",
  "crouching",
  "landed",
  "pouring",
]);

/** The web gives way under her: she breaks in and hangs there. A hole that caught her lets her go first. */
function breakIn(boss: GreatWeaver, events: SimEvent[]): void {
  if (!ON_THREADS.has(boss.state)) return;
  const hole = holeAt(boss, boss);
  if (hole === -1) {
    boss.caught = -1;
    return;
  }
  if (hole === boss.caught) return;
  boss.caught = hole;
  boss.lane = null;
  boss.path = [];
  boss.left = 0;
  boss.next = null;
  setState(boss, "hanging");
  events.push({ type: "greatweaver-break", x: boss.x, y: boss.y });
}

// The tick.

/** Moves the Great Weaver for one tick. */
export function moveGreatWeaver(
  state: GameState,
  boss: GreatWeaver,
  _group: GreatWeaverGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  movePanels(boss);
  moveHarp(state, boss, events);
  boss.youngTicks = Math.max(boss.youngTicks - 1, 0);
  const before = { x: boss.x, y: boss.y };
  act(state, boss, events);
  breakIn(boss, events);
  moveFeet(boss, before);
}

/** One tick of what she does now. */
function act(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterWeb(state, boss, events);
      return;
    case "roaring":
      turnTo(boss, DOWN, BOSS.turn);
      if (after(boss, BOSS.roarSeconds)) startStand(boss);
      return;
    case "raging":
      // First she goes back to her hub: the player sees her cry.
      boss.air = Math.max(boss.air - 3 * TICK_SECONDS, 0);
      moveOnWay(boss, 0.5);
      turnTo(boss, DOWN, BOSS.fastTurn);
      if (after(boss, BOSS.rageSeconds)) startStand(boss);
      return;
    case "standing":
      turnTo(boss, toSeven(state, boss), BOSS.turn);
      if (after(boss, phaseOf(boss).standSeconds)) chooseAttack(state, boss);
      return;
    case "walking":
      walk(state, boss, events);
      return;
    case "plucking":
      pluck(state, boss, events);
      return;
    case "ringing":
      ring(state, boss, events);
      return;
    case "bracing":
      waitToRush(state, boss, events);
      return;
    case "rushing":
      rushOn(boss);
      return;
    case "braking":
      turnTo(boss, toSeven(state, boss), BOSS.turn * 1.6);
      if (!after(boss, RUSH.brakeSeconds)) return;
      if (boss.left > 0) brace(state, boss, events);
      else if (phaseOf(boss).rushes > 2) {
        setState(boss, "panting");
        events.push({ type: "greatweaver-pant", x: boss.x, y: boss.y });
      } else goHome(state, boss);
      return;
    case "panting":
      if (after(boss, RUSH.pantSeconds)) goHome(state, boss);
      return;
    case "hanging":
      if (after(boss, HANG.seconds)) goHome(state, boss);
      return;
    case "throwing":
      throwOn(state, boss, events);
      return;
    case "mending":
      if (!after(boss, BOSS.mendSeconds)) return;
      mendPanel(boss, boss.mended);
      events.push({ type: "greatweaver-mend", ...knotOf(boss.hub, boss.mended) });
      startStand(boss);
      return;
    case "crouching": {
      turnTo(boss, toSeven(state, boss), BOSS.turn);
      if (!after(boss, CLIMB.crouchSeconds)) return;
      setState(boss, "soaring");
      events.push({ type: "greatweaver-climb", x: boss.x, y: boss.y });
      return;
    }
    case "soaring":
      soar(state, boss, events);
      return;
    case "landed":
      sit(boss, events);
      return;
    case "pouring":
      pour(state, boss, events);
      return;
  }
}

/** She walks back up to one of her places. Nothing comes there but her stand. */
function goHome(state: GameState, boss: GreatWeaver): void {
  boss.next = null;
  walkTo(boss, chooseStand(state, boss));
}

/**
 * After a hit: she flinches, more in her weak moments. A new phase starts with a cry of rage at her hub: her attack and her harp
 * stop. In phase 4 her young sit on her back. In phase 5 parts of her web tear for good. In some phases a drop falls for Seven.
 */
export function hurtGreatWeaver(
  state: GameState,
  boss: GreatWeaver,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isWeaverWeak(boss));
  if (!nextPhase(boss, events)) return;
  const at = { x: boss.x, y: boss.y };
  boss.attacks = 0;
  boss.next = null;
  boss.lane = null;
  boss.path = [];
  boss.left = 0;
  boss.mended = -1;
  boss.caught = -1;
  hushHarp(boss);
  setWay(boss, { x: 0, y: boss.hub });
  if (boss.phase === 4) boss.youngTicks = ticksOf(1);
  if (boss.phase === 5) for (const panel of BOSS.lastTear) tearPanel(boss, panel, events, true);
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, at.x, at.y);
}

/** Her death: a shower of pollen. */
export function greatWeaverDied(state: GameState, boss: GreatWeaver): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
