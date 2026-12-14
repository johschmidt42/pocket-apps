import {
  DRAGONFLY as BOSS,
  type DragonflyAttack,
  type DragonflyGroup,
} from "../content/dragonfly.ts";
import { flinch, followHit, isShielded, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import {
  after,
  dragonflyPhase,
  dragonflyReach,
  isDragonflyHarmless,
  isDragonflyOpen,
  isHatching,
  isLarva,
  setWay,
  turnTo,
} from "./dragonfly-body.ts";
import {
  blow,
  flyAttack,
  hover,
  startHunt,
  startRetreat,
  startUp,
  startWind,
  watchSeven,
} from "./dragonfly-hunt.ts";
import { bubble, larvaAttack, startJet, startMask, startSurge, swim } from "./dragonfly-larva.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { Dragonfly, Enemy, GameState } from "./state.ts";

/**
 * The Emperor Dragonfly, the first mini boss of chapter 4: its entrance as a shade in the water, its three phases, its
 * hatching, its empty skin and its death. See `DRAGONFLY` in `content/dragonfly.ts`. The attacks of the larva are in
 * `dragonfly-larva.ts`, the attacks of the dragonfly in `dragonfly-hunt.ts`, its body in `dragonfly-body.ts`.
 */

/** Adds the Emperor Dragonfly of a boss fight to the list. It waits out of the field. */
export function addDragonfly(_group: DragonflyGroup, enemies: Enemy[]): void {
  const [start] = SWIM_IN;
  enemies.push({
    kind: "dragonfly",
    id: enemies.length + 1,
    x: start.x,
    y: start.y,
    prevX: start.x,
    prevY: start.y,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    aimX: -1,
    aimY: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    attackTicks: 0,
    attacks: 0,
    hunts: 0,
    masks: 0,
    surges: 0,
    fired: 0,
    deep: 1,
    arm: 0,
    armReach: 0,
    speedX: 0,
    speedY: 0,
    markX: 0,
    markY: 0,
    sevenX: 0,
    sevenY: 0,
    leadX: 0,
    leadY: 0,
    jerkX: 0,
    jerkTicks: 0,
    wind: 0,
    skin: null,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The curve of its entrance: from the right side under Seven to its line, as three points of a Bezier curve. */
const SWIM_IN: readonly [Point, Point, Point] = [
  { x: 1000, y: 260 },
  { x: -1250, y: -520 },
  { x: 0, y: 205 },
];

/** The place on the curve of its entrance at the part `part`. */
function swimIn(part: number): Point {
  const [from, over, to] = SWIM_IN;
  const left = 1 - part;
  const mix = (one: number, two: number, three: number) =>
    left * left * one + 2 * left * part * two + part * part * three;
  return { x: mix(from.x, over.x, to.x), y: mix(from.y, over.y, to.y) };
}

/** The times of its entrance: short in a new try. */
function entranceTimes(state: GameState): { swims: number; boils: number } {
  const { unawareSeconds, noticeSeconds, again } = BOSS.entrance;
  return state.round.again
    ? { swims: again.unawareSeconds, boils: again.noticeSeconds }
    : { swims: BOSS.entrySeconds + unawareSeconds, boils: noticeSeconds };
}

/** A new try starts in this part of its curve. */
const SHORT_WAY = 0.6;

/** Its entrance in one tick: the shade swims in, the water boils, and it breaks the surface. */
function enterArena(
  state: GameState,
  boss: Dragonfly,
  group: DragonflyGroup,
  events: SimEvent[],
): void {
  const times = entranceTimes(state);
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "waiting") {
    setState(boss, "entering");
    if (!state.round.again) return;
    Object.assign(boss, swimIn(SHORT_WAY));
    return;
  }
  if (boss.state === "entering") {
    const part = Math.min(seconds / times.swims, 1);
    const way = smooth(state.round.again ? SHORT_WAY + (1 - SHORT_WAY) * part : part);
    const at = swimIn(way);
    const height = group.top - SWIM_IN[2].y;
    const next = { x: at.x, y: at.y + height * way };
    turnTo(boss, next.x - boss.x, next.y - boss.y, 8);
    boss.x = next.x;
    boss.y = next.y;
    bubble(state, boss, 0.18, events);
    if (part >= 1) setState(boss, "noticing");
    return;
  }
  turnTo(boss, 0, -1, 4);
  boss.deep = 1 - smooth((seconds / times.boils - 0.7) / 0.3);
  if (boss.deep > 0.3) bubble(state, boss, 0.05, events, 90);
  if (seconds < times.boils) return;
  boss.deep = 0;
  roar(boss, events);
  events.push({ type: "dragonfly-surge", x: boss.x, y: boss.y });
  events.push({ type: "water-splash", x: boss.x, y: boss.y, size: 3 });
}

/** It waits for its next attack: the larva on the water, the dragonfly in the air. */
function rest(boss: Dragonfly): void {
  setState(boss, isLarva(boss) ? "floating" : "hovering");
  boss.arm = 0;
  boss.attackTicks = ticksOf(dragonflyPhase(boss).pauseSeconds);
}

/** Its next attack: the next one in the list of its phase. Thus no attack comes two times in a row. */
function attack(
  state: GameState,
  boss: Dragonfly,
  group: DragonflyGroup,
  events: SimEvent[],
): void {
  const { attacks } = dragonflyPhase(boss);
  const next: DragonflyAttack | undefined = attacks[boss.attacks % attacks.length];
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "mask":
      startMask(boss);
      return;
    case "jet":
      startJet(boss);
      return;
    case "surge":
      startSurge(boss, events);
      return;
    case "hunt":
      startHunt(boss);
      return;
    case "retreat":
      startRetreat(state, boss, events);
      return;
    case "wind":
      startWind(boss, group);
      return;
    case undefined:
  }
}

/** The pad of the hatching: the one in the middle. */
const HATCH_PAD = { x: 0, y: 232 } satisfies Point;

/** The dragonfly comes this far out of its skin, to the front. */
const OUT_OF_SKIN = 78;

/** One tick of the hatching: it climbs on the lily pad, its skin cracks, it comes out, its wings unfold. */
function hatch(boss: Dragonfly, group: DragonflyGroup, events: SimEvent[]): void {
  const { climbSeconds, crackSeconds, outSeconds, unfoldSeconds } = BOSS.hatch;
  turnTo(boss, 0, -1, 4);
  if (boss.state === "climbing") {
    if (moveOnWay(boss, climbSeconds) < 1) return;
    setState(boss, "cracking");
    events.push({ type: "dragonfly-crack", x: boss.x, y: boss.y });
    events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 2.4 });
    return;
  }
  if (boss.state === "cracking") {
    if (!after(boss, crackSeconds)) return;
    setState(boss, "hatching");
    boss.skin = { x: boss.x, y: boss.y, homeX: boss.x, turn: 0, ticks: 0, caught: 0 };
    setWay(boss, boss.x, boss.y - OUT_OF_SKIN);
    events.push({ type: "dragonfly-hatch", x: boss.x, y: boss.y });
    return;
  }
  if (boss.state === "hatching") {
    if (moveOnWay(boss, outSeconds) < 1) return;
    setState(boss, "unfolding");
    events.push({ type: "dragonfly-unfold", x: boss.x, y: boss.y });
    return;
  }
  if (after(boss, unfoldSeconds)) startUp(boss, group);
}

/** The empty skin for one tick: it drifts, catches drops, and tears. */
function moveSkin(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { skin } = boss;
  if (skin === null || isHatching(boss)) return;
  const { radius, catches, speedX, speedY, sway, lowest, seconds } = BOSS.skin;
  skin.ticks += 1;
  const time = skin.ticks * TICK_SECONDS;
  const slow = smooth(time / 2);
  skin.homeX += speedX * slow * TICK_SECONDS;
  skin.x = skin.homeX + sway * Math.sin(time * 0.9) * slow;
  skin.y = Math.max(skin.y + speedY * slow * TICK_SECONDS, lowest);
  skin.turn = 0.5 * Math.sin(time * 0.35) * slow;
  const before = state.drops.length;
  state.drops = state.drops.filter(
    (drop) => Math.hypot(drop.x - skin.x, drop.y - skin.y) >= radius + drop.radius,
  );
  if (state.drops.length < before) {
    skin.caught += before - state.drops.length;
    events.push({ type: "dragonfly-skin-hit", x: skin.x, y: skin.y });
  }
  const rams =
    boss.state === "striking" &&
    Math.hypot(boss.x - skin.x, boss.y - skin.y) < radius + BOSS.flyRadius * 0.5;
  if (!rams && skin.caught < catches && time < seconds) return;
  boss.skin = null;
  events.push({ type: "dragonfly-skin-torn", x: skin.x, y: skin.y });
}

/** In its cry of rage, the dragonfly slides back into the field for this time, for example from a corner. */
const SLIDE_SECONDS = 0.6;
/** The arm of the larva snaps back in this part of a second at its cry of rage. */
const ARM_BACK = 6;

/** Its cry of rage. Then the larva climbs out of the water, and the dragonfly gets up to its line. */
function rage(boss: Dragonfly, group: DragonflyGroup): void {
  const larva = isLarva(boss);
  boss.arm = Math.max(boss.arm - boss.armReach * ARM_BACK * TICK_SECONDS, 0);
  boss.deep = Math.max(boss.deep - 4 * TICK_SECONDS, 0);
  moveOnWay(boss, SLIDE_SECONDS);
  turnTo(boss, 0, -1, 6);
  if (!after(boss, BOSS.rageSeconds)) return;
  if (larva) {
    setWay(boss, HATCH_PAD.x, HATCH_PAD.y);
    setState(boss, "climbing");
    return;
  }
  startUp(boss, group);
}

/** Moves the Emperor Dragonfly for one tick. */
export function moveDragonfly(
  state: GameState,
  boss: Dragonfly,
  group: DragonflyGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  watchSeven(state, boss);
  blow(state, boss);
  moveSkin(state, boss, events);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      turnTo(boss, 0, -1, 4);
      if (after(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      rage(boss, group);
      return;
    case "climbing":
    case "cracking":
    case "hatching":
    case "unfolding":
      hatch(boss, group, events);
      return;
    case "floating":
    case "hovering":
      if (boss.state === "floating") swim(state, boss, group, events);
      else hover(state, boss, group);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, group, events);
      return;
    case "masking":
    case "shooting":
    case "snapping":
    case "stuck":
    case "reeling":
    case "sucking":
    case "jetting":
    case "diving":
    case "stalking":
    case "boiling":
    case "surging":
    case "swimming":
      if (larvaAttack(state, boss, boss.state, group, events)) rest(boss);
      return;
    case "tracking":
    case "locked":
    case "striking":
    case "stopping":
    case "settling":
    case "basking":
    case "starting":
    case "darting":
    case "glaring":
    case "backing":
    case "going":
    case "beating":
      if (flyAttack(state, boss, boss.state, group, events)) rest(boss);
  }
}

/** At a new phase, it slides back to at least this height: Seven has room for the next attack. */
const RAGE_LOW = 110;

/**
 * After a hit: it flinches. A new phase starts with a cry of rage. In the hatching, no phase starts: first its new body is
 * ready. At the start of the last phase, a drop falls for Seven.
 */
export function hurtDragonfly(
  state: GameState,
  boss: Dragonfly,
  before: number,
  events: SimEvent[],
): void {
  // In the hatching, the strong flash of a weak spot would hide the scene.
  flinch(boss, before, isDragonflyOpen(boss) && !isHatching(boss));
  if (isHatching(boss) || !nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.hunts = 0;
  boss.fired = 0;
  const side = FIELD.width / 2 - 190;
  setWay(boss, clamp(boss.x, -side, side), clamp(boss.y, RAGE_LOW, 230));
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** Its death: a shower of pollen. */
export function dragonflyDied(state: GameState, boss: Dragonfly): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The states in which it shoots through the field: the bot gets out of its way, and does not follow it. */
const ON_THE_WAY: ReadonlySet<Dragonfly["state"]> = new Set([
  "locked",
  "striking",
  "stopping",
  "stalking",
  "boiling",
  "diving",
]);

/** True while the bot does not take it as its target. */
export function botIgnoresDragonfly(boss: Dragonfly): boolean {
  return isShielded(boss) || ON_THE_WAY.has(boss.state);
}

/** The distance that the bot keeps from its middle. In its flights, `bot-dragonfly.ts` knows better. */
export function dragonflyKeep(boss: Dragonfly): number | null {
  if (isDragonflyHarmless(boss) || ON_THE_WAY.has(boss.state) || boss.deep > 0) return null;
  return dragonflyReach(boss) + (isLarva(boss) ? 90 : BOSS.hover.keep - BOSS.flyRadius);
}
