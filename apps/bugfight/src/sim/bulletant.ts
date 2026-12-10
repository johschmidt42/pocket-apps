import {
  BULLET_ANT as BOSS,
  type BulletAntAttack,
  type BulletAntGroup,
  type BulletAntPhase,
} from "../content/minibosses.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { setState, ticksOf, type Circle, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { BulletAnt, Enemy, GameState } from "./state.ts";

/**
 * The bullet ant, a prototype of a mini boss: her entrance, her stalk, her two attacks (the sprint and the salvo), her
 * rage and her three phases. See `BULLET_ANT` in `content/minibosses.ts`.
 */

/** Adds the bullet ant of a boss fight to the list. She waits over the field. */
export function addBulletAnt(_group: BulletAntGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "bulletant",
    id: enemies.length + 1,
    x: 0,
    y: start,
    prevX: 0,
    prevY: start,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attackTicks: 0,
    attacks: 0,
    fired: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    up: 0,
    aimX: 0,
    aimY: -1,
    ending: false,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of her phase now. */
function phaseOf(boss: BulletAnt): BulletAntPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt her: in her entrance (also while she rises) and her cries. */
export function isBulletAntUntouchable(boss: BulletAnt): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** True while her weak spot is open: she pants after her run of sprints, near the top and away from Seven. */
export function isBulletAntOpen(boss: BulletAnt): boolean {
  return boss.state === "panting";
}

/** The part of the damage of a hit that she takes: none in her cries, much on her weak spot, little else. */
export function bulletAntDamage(boss: BulletAnt, damage: number): number {
  if (isBulletAntUntouchable(boss)) return 0;
  return damage * (isBulletAntOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** The length of her cry now, or null: her roar at her entrance and her cry of rage at a new phase. */
export function bulletAntCry(boss: BulletAnt): number | null {
  switch (boss.state) {
    case "roaring":
      return BOSS.roarSeconds;
    case "raging":
      return BOSS.rageSeconds;
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "stalking":
    case "aiming":
    case "sprinting":
    case "turning":
    case "returning":
    case "panting":
    case "rearing":
    case "spraying":
      return null;
  }
}

/** Her rage: 1 with her full life, up to `1 + rage` near her death. Her speeds grow with it, her waits shrink. */
export function rageOf(boss: BulletAnt): number {
  const lost = Math.min(Math.max(1 - boss.hitPoints / BOSS.hitPoints, 0), 1);
  return 1 + BOSS.rage * lost;
}

/** The states in which the bot keeps away from her body. While she aims and sprints, it gets out of her lane. */
const KEEP_STATES: ReadonlySet<BulletAnt["state"]> = new Set([
  "stalking",
  "turning",
  "returning",
  "rearing",
  "spraying",
  "panting",
]);

/** The distance that the bot keeps from her body: it does not fly into her, also not while she pants. */
export function bulletAntKeep(boss: BulletAnt): number | null {
  return KEEP_STATES.has(boss.state) ? BOSS.stalk.keep : null;
}

/** Her head and her back part with the sting: they reach out of the circle of her body and hurt Seven too. */
export function bulletAntParts(boss: BulletAnt): Circle[] {
  const { head, headRadius, tail, tailRadius } = BOSS.parts;
  return [
    { x: boss.x + boss.aimX * head, y: boss.y + boss.aimY * head, radius: headRadius },
    { x: boss.x - boss.aimX * tail, y: boss.y - boss.aimY * tail, radius: tailRadius },
  ];
}

/** A number between `low` and `high`. */
function within(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/**
 * The line of her sprint while she aims and sprints: from her place in its fixed direction. The bot gets out of it.
 * Null at other times.
 */
export function sprintLine(boss: BulletAnt): Heading | null {
  if (boss.state !== "aiming" && boss.state !== "sprinting") return null;
  return { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
}

/**
 * The mark of her sprint for the view: its start, the place where it leaves the field, the part of her aim that is over
 * (0 to 1), true when the lane is locked, and true while she sprints. Null at other times.
 */
export function sprintMark(
  boss: BulletAnt,
): { from: Point; to: Point; part: number; locked: boolean; sprinting: boolean } | null {
  if (boss.state !== "aiming" && boss.state !== "sprinting") return null;
  const sprinting = boss.state === "sprinting";
  const part = sprinting ? 1 : Math.min(boss.stateTicks / Math.max(aimTicks(boss), 1), 1);
  const from = { x: boss.fromX, y: boss.fromY };
  return {
    from,
    to: exitOf(from, boss.aimX, boss.aimY, 0),
    part,
    locked: isLocked(boss),
    sprinting,
  };
}

/**
 * The place where a straight way from `from` in the direction `aimX`, `aimY` leaves the field: `beyond` past its edge.
 * `from` is in the field.
 */
export function exitOf(from: Point, aimX: number, aimY: number, beyond: number): Point {
  const reach = (place: number, aim: number, half: number) =>
    aim === 0 ? Infinity : ((aim > 0 ? half : -half) - place) / aim;
  const way = Math.min(
    reach(from.x, aimX, FIELD.width / 2 + beyond),
    reach(from.y, aimY, FIELD.height / 2 + beyond),
  );
  return { x: from.x + aimX * way, y: from.y + aimY * way };
}

/** The ticks of her aim now: shorter in her rage, and for the next sprint in a row. */
function aimTicks(boss: BulletAnt): number {
  const { aimSeconds, nextAimSeconds, leastAimSeconds } = BOSS.sprint;
  const seconds = boss.fired === 0 ? aimSeconds : nextAimSeconds;
  return ticksOf(Math.max(seconds / rageOf(boss), leastAimSeconds));
}

/** She turns her head to a point. */
function face(boss: BulletAnt, point: Point): void {
  const dx = point.x - boss.x;
  const dy = point.y - boss.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  boss.aimX = dx / length;
  boss.aimY = dy / length;
}

/** The side of Seven where she stalks him: after each attack the other side. */
function sideOf(boss: BulletAnt): number {
  return boss.attacks % 2 === 0 ? 1 : -1;
}

/** The place where she stalks Seven: to one side of him and over him, in the field. */
function stalkPlace(state: GameState, boss: BulletAnt): Point {
  const { side, height, highest, lowest, edge } = BOSS.stalk;
  const reach = FIELD.width / 2 - edge;
  let x = state.player.x + sideOf(boss) * side;
  // Near an edge of the field, she takes the other side.
  if (Math.abs(x) > reach) x = state.player.x - sideOf(boss) * side;
  return { x: within(x, -reach, reach), y: within(state.player.y + height, lowest, highest) };
}

/** She stalks Seven for one tick: she flies to her place over him, faster in her rage, and looks at him. */
function stalk(state: GameState, boss: BulletAnt): void {
  const place = stalkPlace(state, boss);
  const dx = place.x - boss.x;
  const dy = place.y - boss.y;
  const distance = Math.hypot(dx, dy);
  const step = BOSS.stalk.speed * rageOf(boss) * TICK_SECONDS;
  if (distance > step) {
    boss.x += (dx / distance) * step;
    boss.y += (dy / distance) * step;
  } else {
    boss.x = place.x;
    boss.y = place.y;
  }
  face(boss, state.player);
}

/**
 * She stalks Seven: her next attack comes after the wait of her phase, a little longer or shorter by chance (`spread`),
 * and shorter in her rage.
 */
function startStalk(state: GameState, boss: BulletAnt): void {
  setState(boss, "stalking");
  const chance = 1 + (random(state) * 2 - 1) * BOSS.stalk.spread;
  boss.attackTicks = ticksOf((phaseOf(boss).stalkSeconds * chance) / rageOf(boss));
}

/** True when her lane is locked: in the last `lockSeconds` of her aim, and while she sprints. */
export function isLocked(boss: BulletAnt): boolean {
  if (boss.state === "sprinting") return true;
  return boss.stateTicks >= aimTicks(boss) - ticksOf(BOSS.sprint.lockSeconds);
}

/** She aims a sprint: her lane follows Seven until it locks. */
function aimSprint(state: GameState, boss: BulletAnt): void {
  pointLane(state, boss);
  setState(boss, "aiming");
}

/** Her lane from her place through the place of Seven now, across the whole field and out of it. */
function pointLane(state: GameState, boss: BulletAnt): void {
  const { player } = state;
  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const length = Math.hypot(dx, dy);
  boss.aimX = length < 1 ? 0 : dx / length;
  boss.aimY = length < 1 ? -1 : dy / length;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  const exit = exitOf(boss, boss.aimX, boss.aimY, BOSS.sprint.out);
  boss.toX = exit.x;
  boss.toY = exit.y;
}

/** Her sprint in one tick: straight and fast, out of the field. Returns true at its end. */
function sprint(boss: BulletAnt): boolean {
  const length = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  const seconds = length / (BOSS.sprint.speed * rageOf(boss));
  const part = Math.min(boss.stateTicks / Math.max(ticksOf(seconds), 1), 1);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
  return part >= 1;
}

/** Out of sight, she turns and comes back in at the same edge, a little inside it, for her next sprint. */
function startTurn(state: GameState, boss: BulletAnt): void {
  const { inset } = BOSS.sprint;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(boss.x, -FIELD.width / 2 + inset, FIELD.width / 2 - inset);
  boss.toY = within(boss.y, -FIELD.height / 2 + inset, FIELD.height / 2 - inset);
  face(boss, state.player);
  setState(boss, "turning");
}

/**
 * After her last sprint, she comes in over the top edge to her place to pant: near the top, on the side away from
 * Seven. There she shoots a salvo, then she pants.
 */
function startReturn(state: GameState, boss: BulletAnt): void {
  const { pantY, pantSide, out } = BOSS.sprint;
  const x = state.player.x > 0 ? -pantSide : pantSide;
  boss.x = x;
  boss.y = FIELD.height / 2 + out;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = x;
  boss.toY = pantY;
  boss.ending = true;
  face(boss, { x, y: pantY });
  setState(boss, "returning");
}

/** One shot of venom from the tip of her sting at Seven: the shots of a salvo sweep across him. */
function shoot(state: GameState, boss: BulletAnt, events: SimEvent[]): void {
  const { shots } = phaseOf(boss);
  const { shotSpeed, shotRadius, spread, sting } = BOSS.salvo;
  const tip = { x: boss.x - boss.aimX * sting, y: boss.y - boss.aimY * sting };
  const offset = (boss.fired - (shots - 1) / 2) * spread;
  const angle = Math.atan2(state.player.y - tip.y, state.player.x - tip.x) + offset;
  state.drops.push({
    x: tip.x,
    y: tip.y,
    prevX: tip.x,
    prevY: tip.y,
    speedX: Math.cos(angle) * shotSpeed,
    speedY: Math.sin(angle) * shotSpeed,
    radius: shotRadius,
  });
  boss.fired += 1;
  events.push({ type: "venom-shot", x: tip.x, y: tip.y });
}

/** Her next attack in the order of her phase. */
function attack(state: GameState, boss: BulletAnt): void {
  const { attacks } = phaseOf(boss);
  const next: BulletAntAttack = attacks[boss.attacks % attacks.length] ?? "sprint";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "sprint":
      aimSprint(state, boss);
      return;
    case "salvo":
      setState(boss, "rearing");
      return;
  }
}

/** True when the time of the state is over: `seconds` after its start, shorter in her rage. */
function after(boss: BulletAnt, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds / rageOf(boss));
}

/** Her entrance in one tick: she lurks in her burrow, sees Seven, bursts out and cries out. */
function enterArena(
  state: GameState,
  boss: BulletAnt,
  group: BulletAntGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const next = floorEntrance(state, boss, boss.state, BOSS.entrance, BOSS.entrySeconds, group.top);
  // She bursts out of her burrow.
  if (next === "rising" && boss.state !== "rising") {
    events.push({ type: "burrow-burst", x: boss.x, y: boss.y });
  }
  if (next === "roar") roar(boss, events);
  else if (next !== boss.state) setState(boss, next);
}

/** Moves the bullet ant for one tick. */
export function moveBulletAnt(
  state: GameState,
  boss: BulletAnt,
  group: BulletAntGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  const { sprints, shots } = phaseOf(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (boss.stateTicks >= ticksOf(BOSS.roarSeconds)) startStalk(state, boss);
      return;
    case "raging":
      if (boss.stateTicks >= ticksOf(BOSS.rageSeconds)) startStalk(state, boss);
      return;
    case "stalking":
      stalk(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss);
      return;
    case "aiming":
      // Her lane follows Seven until it locks, a moment before she runs.
      if (!isLocked(boss)) pointLane(state, boss);
      if (boss.stateTicks < aimTicks(boss)) return;
      setState(boss, "sprinting");
      events.push({ type: "bullet-sprint", x: boss.x, y: boss.y });
      return;
    case "sprinting":
      if (!sprint(boss)) return;
      boss.fired += 1;
      if (boss.fired < sprints) startTurn(state, boss);
      else startReturn(state, boss);
      return;
    case "turning":
      face(boss, state.player);
      if (moveOnWay(boss, BOSS.sprint.turnSeconds / rageOf(boss)) < 1) return;
      events.push({ type: "bullet-brake", x: boss.x, y: boss.y });
      aimSprint(state, boss);
      return;
    case "returning":
      if (moveOnWay(boss, BOSS.sprint.returnSeconds) < 1) return;
      boss.fired = 0;
      setState(boss, "rearing");
      return;
    case "panting":
      if (boss.stateTicks >= ticksOf(BOSS.sprint.pantSeconds)) startStalk(state, boss);
      return;
    case "rearing":
      // She turns her back on Seven: her sting points at him.
      face(boss, { x: 2 * boss.x - state.player.x, y: 2 * boss.y - state.player.y });
      if (after(boss, BOSS.salvo.rearSeconds)) setState(boss, "spraying");
      return;
    case "spraying": {
      const { shotGapSeconds, afterSeconds } = BOSS.salvo;
      if (boss.fired < shots && after(boss, boss.fired * shotGapSeconds))
        shoot(state, boss, events);
      if (!after(boss, afterSeconds + (shots - 1) * shotGapSeconds)) return;
      // The salvo at the end of a run of sprints: then she pants.
      if (boss.ending) {
        boss.ending = false;
        setState(boss, "panting");
      } else startStalk(state, boss);
      return;
    }
  }
}

/** After a hit: she flinches. A new phase starts with a cry of rage, and with the first attack of its order. */
export function hurtBulletAnt(boss: BulletAnt, before: number, events: SimEvent[]): void {
  flinch(boss, before, isBulletAntOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
}

/** Her death: a shower of pollen. */
export function bulletAntDied(state: GameState, boss: BulletAnt): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
