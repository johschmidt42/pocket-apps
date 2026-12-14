import {
  HARVESTMAN as BOSS,
  type HarvestmanAttack,
  type HarvestmanGroup,
  type HarvestmanPhase,
} from "../content/harvestman.ts";
import { BOSS_RULES } from "../content/enemies.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, isShielded, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, smooth, smoother } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import {
  breakLeg,
  isFree,
  legsOf,
  livingLegs,
  moveLegs,
  newLegs,
  restPlace,
  setOf,
  startStep,
  startSweep,
  stepHome,
} from "./harvestman-legs.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type Harvestman } from "./state.ts";

/**
 * The harvestman, the second mini boss of chapter 3: the moves of its body, its five attacks (the stamps, the sweep, the
 * plunge, the walk and the stink) and its three phases. See `HARVESTMAN` in `content/harvestman.ts`. Its legs are in
 * `harvestman-legs.ts`, its feet as targets in `harvestman-feet.ts`.
 *
 * Its body hangs high over the field: there it hurts nobody. `x` and `y` are its place in the picture. A shot that flies
 * over this place hits it.
 */

/** Adds the harvestman of a boss fight to the list. Its body is over the camera, out of sight. */
export function addHarvestman(group: HarvestmanGroup, enemies: Enemy[]): void {
  enemies.push({
    kind: "harvestman",
    id: enemies.length + 1,
    x: 0,
    y: group.top + BOSS.entrance.above,
    prevX: 0,
    prevY: group.top + BOSS.entrance.above,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attacks: 0,
    fired: 0,
    height: BOSS.entrance.height,
    targetX: 0,
    targetY: group.top,
    legs: newLegs(),
    sweeps: [],
    side: 1,
    way: [],
    beatTicks: 0,
    arrival: 0,
    over: 0,
    glands: 0,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of its phase now. */
function phaseOf(boss: Harvestman): HarvestmanPhase {
  return BOSS.phases[boss.phase];
}

/** True while its body is not in the picture: over the camera, in its entrance. No weapon finds it. */
export function isHarvestmanHidden(boss: Harvestman): boolean {
  return boss.state === "entering" || boss.state === "noticing";
}

/** True while nothing can hurt it and it hurts nobody: in its entrance and its cries. */
export function isHarvestmanCalm(boss: Harvestman): boolean {
  return isShielded(boss) || boss.state === "descending";
}

/** True in its weak moment: its body sits low. */
export function isHarvestmanOpen(boss: Harvestman): boolean {
  return boss.state === "sitting";
}

/** Under this height, its body touches Seven. */
const LOW = 110;

/** True while its body does not hurt Seven: high over the field, and while it is calm. */
export function isHarvestmanHarmless(boss: Harvestman): boolean {
  return isHarvestmanCalm(boss) || boss.height > LOW;
}

/** The radius in which its body hurts Seven: wider when it lands. `hits.ts` counts 80 % of it. */
export function harvestmanReach(boss: Harvestman): number {
  const lands =
    (boss.state === "sitting" || boss.state === "springing") &&
    boss.stateTicks < ticksOf(BOSS.plunge.hurtSeconds);
  return lands ? BOSS.plunge.reach / 0.8 : BOSS.radius;
}

/** The part of the damage of a hit on its body that it takes. */
export function harvestmanDamage(boss: Harvestman, damage: number): number {
  if (isHarvestmanCalm(boss)) return 0;
  return damage * (isHarvestmanOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** The length of its cry now, or null: its cry at its entrance and its cry of rage at a new phase. */
export function harvestmanCry(boss: Harvestman): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: Harvestman, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** Its body glides to a place, at most with this speed, and slower near it. */
function glideTo(boss: Harvestman, place: Point, speed: number): void {
  const dx = place.x - boss.x;
  const dy = place.y - boss.y;
  const far = Math.hypot(dx, dy);
  if (far < 0.01) return;
  const step = Math.min(Math.min(speed, far * 5) * TICK_SECONDS, far);
  boss.x += (dx / far) * step;
  boss.y += (dy / far) * step;
}

/** The speed of its body up and down on its legs. */
const RISE_SPEED = 480;

/** Its body goes to this height over the ground. */
function liftTo(boss: Harvestman, height: number, speed = RISE_SPEED): void {
  const step = speed * TICK_SECONDS;
  boss.height += clamp(height - boss.height, -step, step);
}

/** It walks to its next place over Seven, a little to one side of him. Its feet step with it. */
function stroll(state: GameState, boss: Harvestman, group: HarvestmanGroup): void {
  const { edge, beside } = BOSS.stage;
  boss.targetX = clamp(state.player.x + (random(state) * 2 - 1) * beside, -edge, edge);
  boss.targetY = group.top;
  boss.way = [];
  setState(boss, "strolling");
  stepHome(boss, { x: boss.targetX, y: boss.targetY });
}

/** True if a foot of it steps or sweeps now. */
function isStepping(boss: Harvestman): boolean {
  return boss.sweeps.length > 0 || livingLegs(boss).some(({ step }) => step !== null);
}

/** Its next attack in the order of its phase. */
function attack(state: GameState, boss: Harvestman): void {
  const { attacks } = phaseOf(boss);
  const next: HarvestmanAttack = attacks[boss.attacks % attacks.length] ?? "stamp";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "stamp":
      setState(boss, "stamping");
      return;
    case "sweep":
      setState(boss, "sweeping");
      return;
    case "plunge":
      setState(boss, "hunting");
      return;
    case "walk":
      startWalk(state, boss);
      return;
    case "stink":
      setState(boss, "swelling");
      return;
  }
}

/** The leg that stamps next: near Seven, but not one that came down just now. */
function stampLeg(state: GameState, boss: Harvestman) {
  const { player } = state;
  const far = (leg: Harvestman["legs"][number]) =>
    Math.hypot(leg.x - player.x, leg.y - player.y) +
    (leg.landedTicks < ticksOf(1.2) ? 900 : 0) +
    (Math.sign(player.x - boss.x) === leg.side ? 0 : 130);
  return livingLegs(boss)
    .filter((leg) => isFree(boss, leg))
    .sort((a, b) => far(a) - far(b))[0];
}

/** Its stamps for one tick: one foot after the other, each with a mark that follows Seven. */
function stampOn(state: GameState, boss: Harvestman, group: HarvestmanGroup): void {
  const { stamps, gapSeconds, twins } = phaseOf(boss);
  const { warnSeconds, lockSeconds, reach, aside, restSeconds } = BOSS.stamp;
  if (boss.fired < stamps) {
    if (!after(boss, boss.fired * gapSeconds)) return;
    const leg = stampLeg(state, boss);
    // All feet are in the air: the next one that stands stamps.
    if (leg === undefined) return;
    const options = { warnSeconds, followSeconds: warnSeconds - lockSeconds, reach };
    startStep(leg, state.player, options);
    boss.fired += 1;
    const second = twins ? stampLeg(state, boss) : undefined;
    if (second === undefined) return;
    // Beside Seven, by turns on the left and on the right.
    startStep(second, state.player, { ...options, aside: boss.fired % 2 === 0 ? aside : -aside });
    return;
  }
  const rested = livingLegs(boss).every(({ landedTicks }) => landedTicks > ticksOf(restSeconds));
  if (!isStepping(boss) && rested) stroll(state, boss, group);
}

/** Its sweeps for one tick: the first one from the side of Seven, then by turns. */
function sweepOn(state: GameState, boss: Harvestman, group: HarvestmanGroup): void {
  const { againSeconds, restSeconds, warnSeconds, seconds } = BOSS.sweep;
  const { sweeps } = phaseOf(boss);
  if (boss.fired < sweeps) {
    if (!after(boss, boss.fired * againSeconds)) return;
    if (boss.fired === 0) boss.side = state.player.x < boss.x ? -1 : 1;
    if (!startSweep(state, boss, boss.side)) return;
    boss.side = boss.side === 1 ? -1 : 1;
    boss.fired += 1;
    return;
  }
  const last = (sweeps - 1) * againSeconds + warnSeconds + seconds + restSeconds;
  if (boss.sweeps.length === 0 && after(boss, last)) stroll(state, boss, group);
}

/** Its walk: to the side of Seven, over the field to the other side, and back to the middle. */
function startWalk(state: GameState, boss: Harvestman): void {
  const side = state.player.x < boss.x ? -1 : 1;
  const { dip } = phaseOf(boss);
  const { side: far, warnSeconds } = BOSS.walk;
  boss.way = [
    { x: side * far, y: (boss.y + dip) / 2 },
    { x: 0, y: dip },
    { x: -side * far, y: (boss.y + dip) / 2 },
    { x: 0, y: boss.y },
  ];
  boss.beatTicks = ticksOf(warnSeconds);
  setState(boss, "walking");
}

/** The place on its way that it reaches after this distance. */
export function wayAhead(from: Point, way: readonly Point[], distance: number): Point {
  let at = from;
  let rest = distance;
  for (const next of way) {
    const length = Math.hypot(next.x - at.x, next.y - at.y);
    if (length > rest) {
      const part = rest / length;
      return { x: at.x + (next.x - at.x) * part, y: at.y + (next.y - at.y) * part };
    }
    rest -= length;
    at = next;
  }
  return { x: at.x, y: at.y };
}

/** A foot of its walk comes down on Seven if its place is nearer than this. */
const AIMED = 340;

/**
 * A beat of its walk: one set of its legs lifts and comes down around the place where its body is then. The foot that is
 * the nearest to Seven comes down on him.
 */
function walkBeat(state: GameState, boss: Harvestman, seconds: number): void {
  const { spread, jitter } = BOSS.walk;
  const { reach, dropSeconds } = BOSS.step;
  const { walkSpeed } = phaseOf(boss);
  const body = wayAhead(boss, boss.way, walkSpeed * seconds);
  const places = livingLegs(boss)
    .filter((leg) => setOf(leg) === boss.fired % 2 && isFree(boss, leg))
    .map((leg) => {
      const rest = restPlace(boss, leg, { x: 0, y: 0 });
      return {
        leg,
        x: body.x + rest.x * spread + (random(state) * 2 - 1) * jitter,
        y: body.y + rest.y * spread + (random(state) * 2 - 1) * jitter,
      };
    });
  const { player } = state;
  const far = (place: Point) => Math.hypot(place.x - player.x, place.y - player.y);
  const aimed = [...places].sort((a, b) => far(a) - far(b))[0];
  for (const place of places) {
    const to = place === aimed && far(place) < AIMED ? player : place;
    startStep(place.leg, to, { warnSeconds: seconds - dropSeconds, reach });
  }
  boss.fired += 1;
}

/** Its walk for one tick. Its body runs along its way, its feet come down in the rhythm of its beats. */
function walkOn(state: GameState, boss: Harvestman, group: HarvestmanGroup): void {
  const { walkSpeed, beats } = phaseOf(boss);
  // First it lifts its feet, then its body follows.
  const speed = walkSpeed * smooth((boss.stateTicks * TICK_SECONDS) / 0.6);
  const next = wayAhead(boss, boss.way, speed * TICK_SECONDS);
  boss.x = next.x;
  boss.y = next.y;
  const goal = boss.way[0];
  if (goal !== undefined && Math.hypot(goal.x - boss.x, goal.y - boss.y) < 4) boss.way.shift();
  if (boss.way.length === 0) {
    if (!isStepping(boss)) stroll(state, boss, group);
    return;
  }
  boss.beatTicks -= 1;
  if (boss.beatTicks > 0) return;
  const seconds = beats[boss.fired % beats.length] ?? 0.6;
  walkBeat(state, boss, seconds);
  boss.beatTicks = ticksOf(seconds);
}

/** Its hunt over Seven: its body follows him, then it stands still over its mark. */
function huntOn(state: GameState, boss: Harvestman): void {
  const { huntSeconds, lockSeconds, speed, lowest, highest } = BOSS.plunge;
  liftTo(boss, phaseOf(boss).height * 1.12);
  if (!after(boss, huntSeconds)) {
    const edge = 690;
    boss.targetX = clamp(state.player.x, -edge, edge);
    boss.targetY = clamp(state.player.y, lowest, highest);
    glideTo(boss, { x: boss.targetX, y: boss.targetY }, speed * 1.6);
    return;
  }
  if (after(boss, huntSeconds + lockSeconds)) setState(boss, "plunging");
}

/** The mark of its plunge: its place, its radius, and the part of the warning that is over. Null at other times. */
export function plungeMark(
  boss: Harvestman,
): (Point & { radius: number; part: number; fixed: boolean }) | null {
  if (boss.state !== "hunting" && boss.state !== "plunging") return null;
  const { huntSeconds, lockSeconds, reach } = BOSS.plunge;
  const seconds =
    boss.state === "plunging" ? huntSeconds + lockSeconds : boss.stateTicks * TICK_SECONDS;
  return {
    x: boss.x,
    y: boss.y,
    radius: reach,
    part: Math.min(seconds / (huntSeconds + lockSeconds), 1),
    fixed: seconds >= huntSeconds,
  };
}

/** A drop of its stink flies off. */
function shoot(state: GameState, from: Point, angle: number, speed: number): void {
  state.drops.push({
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: BOSS.stink.radius,
  });
}

/** Its body drops. On the ground, drops of stink fly off around it. */
function plungeOn(state: GameState, boss: Harvestman, events: SimEvent[]): void {
  const { dropSeconds, height, splashSpeed } = BOSS.plunge;
  const { plunges, splash } = phaseOf(boss);
  const part = boss.stateTicks / ticksOf(dropSeconds);
  const from = phaseOf(boss).height * 1.12;
  boss.height = from + (height - from) * Math.min(part, 1) ** 2;
  if (part < 1) return;
  boss.fired += 1;
  const toSeven = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  // Seven is between two drops.
  for (let shot = 0; shot < splash; shot++)
    shoot(state, boss, toSeven + ((shot + 0.5) * 2 * Math.PI) / splash, splashSpeed);
  setState(boss, boss.fired < plunges ? "springing" : "sitting");
  events.push({ type: "harvestman-plunge", x: boss.x, y: boss.y });
}

/** The direction of the jet of one gland, `seconds` after the start: it swings from side to side. */
function jetAngle(side: 1 | -1, seconds: number): number {
  const { middle, swing, swingSeconds } = BOSS.stink;
  const turn = Math.cos((2 * Math.PI * seconds) / swingSeconds);
  return -Math.PI / 2 + side * (middle + swing * turn);
}

/** Its stink for one tick: both glands send a drop, and in its last phase a drop flies to Seven from time to time. */
function squirtOn(
  state: GameState,
  boss: Harvestman,
  group: HarvestmanGroup,
  events: SimEvent[],
): void {
  const { everySeconds, speed, gland, restSeconds } = BOSS.stink;
  const { stinkSeconds, aimedSeconds } = phaseOf(boss);
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (after(boss, stinkSeconds)) {
    if (after(boss, stinkSeconds + restSeconds)) stroll(state, boss, group);
    return;
  }
  if (boss.stateTicks % ticksOf(everySeconds) !== 0) return;
  for (const side of [1, -1] as const) {
    const from = { x: boss.x + side * gland.x, y: boss.y + gland.y };
    shoot(state, from, jetAngle(side, seconds), speed);
  }
  boss.fired += 1;
  if (boss.fired % 3 === 1) events.push({ type: "harvestman-squirt", x: boss.x, y: boss.y });
  if (aimedSeconds === null || boss.stateTicks % ticksOf(aimedSeconds) !== 0) return;
  const { player } = state;
  shoot(state, boss, Math.atan2(player.y - boss.y, player.x - boss.x), speed * 1.3);
}

/** Its entrance in one tick: the stems come, tremble, its body sinks down, its feet step to their places, it cries out. */
function enterArena(
  state: GameState,
  boss: Harvestman,
  group: HarvestmanGroup,
  events: SimEvent[],
): void {
  const { entrance } = BOSS;
  const { again } = state.round;
  const seconds = boss.stateTicks * TICK_SECONDS;
  boss.arrival = again || boss.state !== "entering" ? 0 : arrivalLeft(seconds);
  if (boss.state === "waiting") {
    setState(boss, "entering");
    boss.arrival = again ? 0 : arrivalLeft(0);
    return;
  }
  if (boss.state === "entering") {
    const unaware = again
      ? entrance.again.unawareSeconds
      : BOSS.entrySeconds + entrance.unawareSeconds;
    if (seconds < unaware) return;
    setState(boss, "noticing");
    events.push({ type: "harvestman-wake", x: 0, y: group.top });
    return;
  }
  if (boss.state === "noticing") {
    if (seconds < (again ? entrance.again.noticeSeconds : entrance.noticeSeconds)) return;
    setState(boss, "descending");
    const { descendSeconds } = again ? entrance.again : entrance;
    // Its feet come one after the other, a set at a time.
    [...boss.legs]
      .sort((a, b) => setOf(a) - setOf(b) || a.row - b.row)
      .forEach((leg, index) => {
        startStep(leg, restPlace(boss, leg, { x: 0, y: group.top }), {
          warnSeconds: 0.5,
          reach: BOSS.step.reach,
          waitSeconds: (index * (descendSeconds - 0.75)) / boss.legs.length,
        });
      });
    return;
  }
  const { descendSeconds } = again ? entrance.again : entrance;
  const part = smoother(seconds / (descendSeconds - 0.2));
  boss.y = group.top + entrance.above * (1 - part);
  boss.height = entrance.height + (phaseOf(boss).height - entrance.height) * part;
  if (seconds >= descendSeconds) roar(boss, events);
}

/** The state of the body that the view needs: how much it covers Seven, and how much its glands swell. */
function followParts(state: GameState, boss: Harvestman): void {
  const { player } = state;
  const covers =
    Math.hypot(player.x - boss.x, player.y - boss.y) < BOSS.radius + PLAYER_HIT_RADIUS + 55 &&
    boss.height > LOW;
  const step = TICK_SECONDS / 0.18;
  boss.over += clamp((covers ? 1 : 0) - boss.over, -step, step);
  const swells = boss.state === "swelling" || boss.state === "squirting";
  const swell = TICK_SECONDS / (swells ? BOSS.stink.warnSeconds : 0.4);
  boss.glands += clamp((swells ? 1 : 0) - boss.glands, -swell, swell);
}

/** Moves the harvestman for one tick: its body, and its legs. */
export function moveHarvestman(
  state: GameState,
  boss: Harvestman,
  group: HarvestmanGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  followParts(state, boss);
  moveBody(state, boss, group, events);
  moveLegs(state, boss, events);
}

function moveBody(
  state: GameState,
  boss: Harvestman,
  group: HarvestmanGroup,
  events: SimEvent[],
): void {
  const { height, strollSeconds } = phaseOf(boss);
  const { plunge, stage, stink } = BOSS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "descending":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) attack(state, boss);
      return;
    case "raging":
      liftTo(boss, height * 1.1);
      if (after(boss, BOSS.rageSeconds)) stroll(state, boss, group);
      return;
    case "strolling":
      liftTo(boss, height);
      glideTo(boss, { x: boss.targetX, y: boss.targetY }, stage.speed);
      if (after(boss, strollSeconds) && !isStepping(boss)) attack(state, boss);
      return;
    case "stamping":
      liftTo(boss, height);
      stampOn(state, boss, group);
      return;
    case "sweeping":
      liftTo(boss, height);
      sweepOn(state, boss, group);
      return;
    case "walking":
      liftTo(boss, height);
      walkOn(state, boss, group);
      return;
    case "hunting":
      huntOn(state, boss);
      return;
    case "plunging":
      plungeOn(state, boss, events);
      return;
    case "springing":
      liftTo(boss, height, (height / plunge.springSeconds) * 1.1);
      // The next hunt is shorter: it starts in the air.
      if (!after(boss, plunge.springSeconds)) return;
      setState(boss, "hunting");
      boss.stateTicks = ticksOf(plunge.huntSeconds * 0.35);
      return;
    case "sitting":
      if (after(boss, plunge.sitSeconds)) setState(boss, "rising");
      return;
    case "rising":
      liftTo(boss, height, (height / plunge.riseSeconds) * 1.1);
      if (after(boss, plunge.riseSeconds)) stroll(state, boss, group);
      return;
    case "swelling":
      liftTo(boss, height * 0.8);
      if (after(boss, stink.warnSeconds)) setState(boss, "squirting");
      return;
    case "squirting":
      squirtOn(state, boss, group, events);
      return;
  }
}

/**
 * It lost life: its legs break off one by one. A new phase starts with a cry of rage, and with the first attack of its
 * order. At the start of phase 3, a drop falls for Seven.
 */
function lostLife(state: GameState, boss: Harvestman, events: SimEvent[]): void {
  const wanted = legsOf(boss.hitPoints / BOSS.hitPoints);
  if (boss.hitPoints > 0 && livingLegs(boss).length > wanted) breakLeg(boss, events);
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.sweeps = [];
  boss.way = [];
  // The feet in the air come down at once where they are.
  for (const { step } of boss.legs) if (step !== null) step.followTicks = 0;
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** After a hit on its body: it flinches. */
export function hurtHarvestman(
  state: GameState,
  boss: Harvestman,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isHarvestmanOpen(boss));
  if (boss.hitPoints < before) lostLife(state, boss, events);
}

/** After a hit on a foot: it loses this life. Its body does not flinch. With no life left, it dies in the next tick. */
export function hurtByFoot(
  state: GameState,
  boss: Harvestman,
  loss: number,
  events: SimEvent[],
): void {
  if (isHarvestmanCalm(boss)) return;
  boss.hitPoints = Math.max(boss.hitPoints - loss, 0);
  boss.trailTicks = ticksOf(BOSS_RULES.trailSeconds);
  lostLife(state, boss, events);
}

/** Its death: a shower of pollen. */
export function harvestmanDied(state: GameState, boss: Harvestman): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** True while the bot does not take it as its target. */
export function botIgnoresHarvestman(boss: Harvestman): boolean {
  return isHarvestmanCalm(boss);
}
