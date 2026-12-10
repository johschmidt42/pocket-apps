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
import { floorEntrance } from "./floor-entrance.ts";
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

/** True while her body does not hurt Seven: in her entrance and her cries, and while she pants (her sting hangs limp). */
export function isBulletAntHarmless(boss: BulletAnt): boolean {
  return isBulletAntUntouchable(boss) || boss.state === "panting";
}

/** True while her weak spot is open: she pants after her sprints. */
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

/** The states in which the bot keeps away from her body: she moves, or she turns her sting to Seven. */
const KEEP_STATES: ReadonlySet<BulletAnt["state"]> = new Set([
  "stalking",
  "turning",
  "rearing",
  "spraying",
]);

/** The distance that the bot keeps from her while she stalks, turns and aims her sting: it does not fly into her. */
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
 * The mark of her sprint for the view: its start, its end, the part of her aim that is over (0 to 1), and true while
 * she sprints. Null at other times.
 */
export function sprintMark(
  boss: BulletAnt,
): { from: Point; to: Point; part: number; sprinting: boolean } | null {
  if (boss.state !== "aiming" && boss.state !== "sprinting") return null;
  const sprinting = boss.state === "sprinting";
  const part = sprinting ? 1 : Math.min(boss.stateTicks / Math.max(aimTicks(boss), 1), 1);
  return {
    from: { x: boss.fromX, y: boss.fromY },
    to: { x: boss.toX, y: boss.toY },
    part,
    sprinting,
  };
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

/**
 * She aims a sprint: through the place of Seven now and `overshoot` past it on the same line, but at most `drop` under
 * his height (no lower than `lowest`) and in the field.
 */
function aimSprint(state: GameState, boss: BulletAnt): void {
  const { overshoot, drop, lowest, edge } = BOSS.sprint;
  const { player } = state;
  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const length = Math.hypot(dx, dy);
  const aimX = length < 1 ? 0 : dx / length;
  const aimY = length < 1 ? -1 : dy / length;
  const floor = Math.max(player.y - drop, lowest);
  // On the way down, the line ends at the floor: she does not go much lower than Seven.
  const past = aimY < 0 ? Math.min(overshoot, (player.y - floor) / -aimY) : overshoot;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(player.x + aimX * past, -FIELD.width / 2 + edge, FIELD.width / 2 - edge);
  boss.toY = within(player.y + aimY * past, lowest, FIELD.height / 2 - edge);
  face(boss, { x: boss.toX, y: boss.toY });
  setState(boss, "aiming");
}

/** Her sprint in one tick: fast at the start, she brakes at its end. Returns true at its end. */
function sprint(boss: BulletAnt): boolean {
  const length = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  const seconds = length / (BOSS.sprint.speed * rageOf(boss));
  const part = Math.min(boss.stateTicks / Math.max(ticksOf(seconds), 1), 1);
  const way = 1 - (1 - part) ** 2;
  boss.x = boss.fromX + (boss.toX - boss.fromX) * way;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * way;
  return part >= 1;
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

/** Her entrance in one tick: she sits on the floor, sees Seven, lifts off and cries out. */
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
      if (boss.stateTicks < aimTicks(boss)) return;
      setState(boss, "sprinting");
      events.push({ type: "bullet-sprint", x: boss.x, y: boss.y });
      return;
    case "sprinting":
      if (!sprint(boss)) return;
      boss.fired += 1;
      events.push({ type: "bullet-brake", x: boss.x, y: boss.y });
      setState(boss, boss.fired < sprints ? "turning" : "panting");
      return;
    case "turning":
      if (after(boss, BOSS.sprint.turnSeconds)) aimSprint(state, boss);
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
      if (after(boss, afterSeconds + (shots - 1) * shotGapSeconds)) startStalk(state, boss);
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
