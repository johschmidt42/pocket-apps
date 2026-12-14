import { HOUSEFLY, type HouseflyGroup } from "../content/flies.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import { clamp } from "./curves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Housefly } from "./state.ts";

// The house fly ("Stubenfliege"). It dashes through the upper part of the field with sharp turns, lands and rubs its
// front legs. A stone that comes near makes it jump aside (`jumpAside()`). After a jump, it hangs without breath and
// cannot jump: the next stone hits. Now and then, one buzzes and dashes through the place of Seven. See `HOUSEFLY` in
// `content/flies.ts`.

/** The flies wait this far over the side edges of the field. */
const OUTSIDE = FIELD.width / 2 + 70;
/** A fly is at its place when it is this near. */
const ARRIVED = 4;
/** The tries for a new place that is not near another fly. */
const TRIES = 10;
/** After its attack, the fly goes up this far at the side of Seven, not through him. */
const BESIDE_SEVEN = 320;
/** A dash keeps this distance from Seven on its whole way: only the attack goes through him. */
const CLEAR_OF_SEVEN = 120;
/** In the first part of its warning, the fly turns with Seven. Then its way is fixed: Seven can get out of it. */
const TRACK_PART = 0.55;

/** A random number between two numbers. */
function between(state: GameState, [from, to]: readonly number[]): number {
  return (from ?? 0) + ((to ?? 0) - (from ?? 0)) * random(state);
}

/** Adds the house flies of a wave to the list. They wait out of the field, by turns at the left and at the right. */
export function addHouseflies(group: HouseflyGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * OUTSIDE;
    const y = group.top - ((slot * 97) % HOUSEFLY.areaDown);
    enemies.push({
      kind: "housefly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: HOUSEFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * HOUSEFLY.entryGapSeconds),
      gasTicks: 0,
      goalX: x,
      goalY: y,
      // The first landing comes soon: the player sees at once what a house fly does when it sits.
      dashes: 3,
      lastTicks: 0,
      aimX: -side,
      aimY: 0,
    });
  }
}

/** True while it flies away after its attack: low at the side of Seven, then up. */
export function isLeaving(fly: Housefly): boolean {
  return fly.state === "leaving" || (fly.state === "flying" && fly.dashes === 0);
}

/** True while it warns or dashes at Seven. */
export function isCharging(fly: Housefly): boolean {
  return fly.state === "warning" || fly.state === "charging";
}

/** The distance of a point from the straight way between two points. */
function wayDistance(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.max(dx * dx + dy * dy, 1);
  const part = clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / length, 0, 1);
  return Math.hypot(from.x + dx * part - point.x, from.y + dy * part - point.y);
}

/**
 * A new place for a dash: in its area, in the distance of a dash, not near the place of another fly, and not through
 * Seven.
 */
function chooseGoal(state: GameState, fly: Housefly, group: HouseflyGroup): void {
  const others = state.enemies.filter(
    (enemy): enemy is Housefly => enemy.kind === "housefly" && enemy.id !== fly.id,
  );
  const inside = (x: number, y: number) => ({
    x: Math.min(Math.max(x, -HOUSEFLY.areaX), HOUSEFLY.areaX),
    y: Math.min(Math.max(y, group.top - HOUSEFLY.areaDown), group.top),
  });
  let goal = inside(fly.x, fly.y);
  for (let tried = 0; tried < TRIES; tried++) {
    const angle = random(state) * 2 * Math.PI;
    const reach = between(state, [HOUSEFLY.dashLeast, HOUSEFLY.dashMost]);
    goal = inside(fly.x + Math.cos(angle) * reach, fly.y + Math.sin(angle) * reach * 0.8);
    const { x, y } = goal;
    const free = others.every(
      (other) => Math.hypot(other.goalX - x, other.goalY - y) > HOUSEFLY.keepApart,
    );
    const far = Math.hypot(x - fly.x, y - fly.y);
    if (!free || far < HOUSEFLY.dashLeast * 0.7) continue;
    if (wayDistance(state.player, fly, goal) > CLEAR_OF_SEVEN) break;
  }
  fly.goalX = goal.x;
  fly.goalY = goal.y;
}

/** It starts a dash to a new place. */
function startDash(state: GameState, fly: Housefly, group: HouseflyGroup): void {
  chooseGoal(state, fly, group);
  aimAt(fly, { x: fly.goalX, y: fly.goalY });
  setState(fly, "flying");
}

/** Flies straight to its goal with a speed. Returns true when it is there. */
function flyTo(fly: Housefly, speed: number): boolean {
  const dx = fly.goalX - fly.x;
  const dy = fly.goalY - fly.y;
  const distance = Math.hypot(dx, dy);
  const way = speed * TICK_SECONDS;
  if (distance <= Math.max(way, ARRIVED)) {
    fly.x = fly.goalX;
    fly.y = fly.goalY;
    return true;
  }
  fly.x += (dx / distance) * way;
  fly.y += (dy / distance) * way;
  return false;
}

/**
 * The fly sees a stone (or a seed of the "Pusteblume") that comes at it: it jumps aside, to the side on which it is. It
 * jumps only while it flies or hangs: not on the ground, not in its attack, and not without breath.
 */
function jumpAside(state: GameState, fly: Housefly, events: SimEvent[]): boolean {
  if (fly.state !== "flying" && fly.state !== "hanging") return false;
  const { sight, margin, distance } = HOUSEFLY.jump;
  for (const shot of [...state.seeds, ...state.fluffs]) {
    const speed = Math.hypot(shot.speedX, shot.speedY);
    if (speed === 0) continue;
    const alongX = shot.speedX / speed;
    const alongY = shot.speedY / speed;
    const dx = fly.x - shot.x;
    const dy = fly.y - shot.y;
    const ahead = dx * alongX + dy * alongY;
    const across = dx * alongY - dy * alongX;
    if (ahead < 0 || ahead > sight || Math.abs(across) > HOUSEFLY.radius + margin) continue;
    let side = across >= 0 ? 1 : -1;
    if (Math.abs(fly.x + alongY * side * distance) > FIELD.width / 2 - 40) side = -side;
    fly.goalX = fly.x + alongY * side * distance;
    fly.goalY = fly.y - alongX * side * distance;
    setState(fly, "jumping");
    events.push({ type: "fly-jump", x: fly.x, y: fly.y });
    return true;
  }
  return false;
}

/** It dashes through the place of Seven, some way past him. The way is the one at the end of the warning. */
function startCharge(state: GameState, fly: Housefly): void {
  const far = Math.max(
    (state.player.x - fly.x) * fly.aimX + (state.player.y - fly.y) * fly.aimY,
    0,
  );
  const way = far + HOUSEFLY.chargePast;
  const edge = FIELD.width / 2 - 30;
  const floor = -FIELD.height / 2 + 30;
  fly.goalX = Math.min(Math.max(fly.x + fly.aimX * way, -edge), edge);
  fly.goalY = Math.max(fly.y + fly.aimY * way, floor);
  setState(fly, "charging");
}

/** After its attack, it flies low to the side, away from Seven. */
function leave({ player }: GameState, fly: Housefly): void {
  let side = fly.x >= player.x ? 1 : -1;
  if (Math.abs(fly.x + side * BESIDE_SEVEN) > FIELD.width / 2 - 30) side = -side;
  fly.goalX = fly.x + side * BESIDE_SEVEN;
  fly.goalY = fly.y + 40;
  aimAt(fly, { x: fly.goalX, y: fly.goalY });
  setState(fly, "leaving");
}

/** Then it flies up and lands there at once: the player can pay it back. */
function flyUp(state: GameState, fly: Housefly, group: HouseflyGroup): void {
  fly.goalY = group.top - HOUSEFLY.areaDown * (0.4 + 0.5 * random(state));
  fly.dashes = 0;
  aimAt(fly, { x: fly.goalX, y: fly.goalY });
  setState(fly, "flying");
}

/** Moves one house fly for one tick. */
export function moveHousefly(
  state: GameState,
  fly: Housefly,
  group: HouseflyGroup,
  events: SimEvent[],
): void {
  jumpAside(state, fly, events);
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks < fly.delayTicks) return;
      startDash(state, fly, group);
      return;
    case "flying":
      if (!flyTo(fly, HOUSEFLY.dashSpeed)) return;
      fly.dashes -= 1;
      if (fly.dashes <= 0) {
        setState(fly, "landing");
        return;
      }
      fly.lastTicks = ticksOf(between(state, HOUSEFLY.hangSeconds));
      setState(fly, "hanging");
      return;
    case "hanging":
      if (fly.stateTicks >= fly.lastTicks) startDash(state, fly, group);
      return;
    case "landing":
      if (fly.stateTicks < ticksOf(HOUSEFLY.landSeconds)) return;
      fly.lastTicks = ticksOf(between(state, HOUSEFLY.rubSeconds));
      setState(fly, "rubbing");
      return;
    case "rubbing":
      if (fly.stateTicks < fly.lastTicks) return;
      fly.dashes = Math.round(between(state, HOUSEFLY.dashes));
      startDash(state, fly, group);
      return;
    case "jumping":
      if (flyTo(fly, HOUSEFLY.jump.distance / HOUSEFLY.jump.seconds)) setState(fly, "winded");
      return;
    case "winded":
      if (fly.stateTicks < ticksOf(HOUSEFLY.windedSeconds)) return;
      fly.dashes = Math.max(fly.dashes, 2);
      startDash(state, fly, group);
      return;
    case "warning":
      if (fly.stateTicks < ticksOf(HOUSEFLY.warnSeconds * TRACK_PART)) aimAt(fly, state.player);
      if (fly.stateTicks >= ticksOf(HOUSEFLY.warnSeconds)) startCharge(state, fly);
      return;
    case "charging":
      if (flyTo(fly, HOUSEFLY.chargeSpeed)) leave(state, fly);
      return;
    case "leaving":
      if (flyTo(fly, HOUSEFLY.dashSpeed)) flyUp(state, fly, group);
      return;
  }
}

/** The first dash at Seven comes after a time. */
export function firstHouseflyAttack(): Countdown {
  return { ticks: ticksOf(HOUSEFLY.firstAttackSeconds) };
}

/**
 * One house fly after the other attacks. When it is time, the nearest fly in the air that is over Seven starts to buzz,
 * if not too many attack now. A fly on the ground and a fly without breath do not attack. `free` are the flies that are
 * not wrapped.
 */
export function startHouseflyAttacks(state: GameState, free: Housefly[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.housefly;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const { player } = state;
  const far = (fly: Housefly) => Math.hypot(fly.x - player.x, fly.y - player.y);
  const ready = free
    .filter(
      (fly) =>
        (fly.state === "flying" || fly.state === "hanging") &&
        Math.abs(fly.x) < HOUSEFLY.areaX &&
        fly.y > player.y + 120,
    )
    .toSorted((one, other) => far(one) - far(other));
  const [nearest] = ready;
  if (nearest === undefined || free.filter(isCharging).length >= HOUSEFLY.mostAttacking) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  aimAt(nearest, player);
  setState(nearest, "warning");
  attack.ticks = ticksOf(HOUSEFLY.attackEverySeconds);
}
