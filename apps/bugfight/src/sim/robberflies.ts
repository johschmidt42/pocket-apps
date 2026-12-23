import { ROBBER_FLY, type RobberFlyGroup } from "../content/hunters.ts";
import { clamp } from "./curves.ts";
import { aimAt, setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState } from "./state.ts";
import type { Quarry, RobberFly, RobberFlyAttack } from "./state-hunters.ts";
import { aimPointOf } from "./target.ts";

// The robber fly ("Raubfliege", chapter 7): the best hunter of the air. It waits at an edge. Its aim line leads Seven: it goes
// to the place where he will be when the fly arrives, if he flies straight on. Then the line is fixed, and it strikes along
// it. After the strike it must turn: it is slow and open. See `ROBBER_FLY` in `content/hunters.ts`.

const { perch: PERCH, aim, lead, strike, turn } = ROBBER_FLY;
/** They come in from this far out of the field. */
const OUTSIDE = 90;
const MAX_X = FIELD.width / 2 - strike.marginX;
const MAX_Y = FIELD.height / 2 - strike.marginY;
/** A jump of the target that is longer than this in one tick is no flight: the bark doll took his place. */
const JUMP = 45;

const isRobber = (enemy: Enemy): enemy is RobberFly => enemy.kind === "robberfly";

/** The number of places at each side edge and at the top edge. */
const SIDE_PLACES = 4;
const TOP_PLACES = 4;
export const PERCHES = SIDE_PLACES * 2 + TOP_PLACES;

/** A place at an edge. The even ones of the first eight are at the left side, the odd ones at the right side. */
export function perchOf(index: number, top: number): Point {
  const place = index % PERCHES;
  // More flies than places: the next ones sit a little beside the first ones.
  const beside = Math.floor(index / PERCHES) * 46;
  if (place < SIDE_PLACES * 2) {
    const side = place % 2 === 0 ? -1 : 1;
    const row = Math.floor(place / 2);
    return { x: side * (PERCH.x - beside), y: top - (row / (SIDE_PLACES - 1)) * PERCH.down };
  }
  const column = place - SIDE_PLACES * 2;
  return { x: (column / (TOP_PLACES - 1) - 0.5) * 2 * PERCH.topX + beside, y: PERCH.topY };
}

/** The order in which the first flies take the places: the sides and the top in turns. */
const FIRST_PERCHES = [0, 1, 9, 10, 2, 3, 8, 11, 4, 5, 6, 7];

/** Adds the robber flies of a wave to the list. Each one waits out of the edge of its place. */
export function addRobberFlies(group: RobberFlyGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const perch = (FIRST_PERCHES[slot % PERCHES] ?? 0) + Math.floor(slot / PERCHES) * PERCHES;
    const place = perchOf(perch, group.top);
    const atTop = place.y === PERCH.topY;
    const x = atTop ? place.x * 1.2 : Math.sign(place.x) * (FIELD.width / 2 + OUTSIDE);
    const y = atTop ? FIELD.height / 2 + OUTSIDE : place.y + 90;
    enemies.push({
      kind: "robberfly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: ROBBER_FLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * ROBBER_FLY.entryGapSeconds),
      gasTicks: 0,
      perch,
      phase: (slot * 0.37) % 1,
      leadX: 0,
      leadY: 0,
      endX: x,
      endY: y,
      aimX: atTop ? 0 : -Math.sign(place.x),
      aimY: atTop ? -1 : 0,
    });
  }
}

export function firstRobberFlyAttack(): RobberFlyAttack {
  return { ticks: ticksOf(aim.firstSeconds), quarry: null };
}

/** Reads the flight of the target for one tick: its smooth speed. */
export function watchQuarry(last: Quarry | null, { x, y }: Point): Quarry {
  if (last === null || Math.hypot(x - last.x, y - last.y) > JUMP)
    return { x, y, speedX: 0, speedY: 0 };
  const part = Math.min(TICK_SECONDS / lead.smoothSeconds, 1);
  const speedX = last.speedX + ((x - last.x) / TICK_SECONDS - last.speedX) * part;
  const speedY = last.speedY + ((y - last.y) / TICK_SECONDS - last.speedY) * part;
  const fast = Math.max(Math.hypot(speedX, speedY) / lead.most, 1);
  return { x, y, speedX: speedX / fast, speedY: speedY / fast };
}

/**
 * The place where the target will be when a fly from `from` arrives there, if it starts in `wait` seconds and the target
 * flies straight on. The target cannot leave the field.
 */
export function leadPoint(from: Point, quarry: Quarry, wait: number): Point {
  let point: Point = quarry;
  // The time depends on the place, and the place on the time: two rounds are near enough.
  for (let round = 0; round < 2; round++) {
    const seconds = wait + Math.hypot(point.x - from.x, point.y - from.y) / strike.speed;
    const awayX = quarry.speedX * seconds;
    const awayY = quarry.speedY * seconds;
    const less = Math.min(1, lead.far / Math.max(Math.hypot(awayX, awayY), 1));
    point = {
      x: clamp(quarry.x + awayX * less, -FIELD.width / 2 + 28, FIELD.width / 2 - 28),
      y: clamp(quarry.y + awayY * less, -FIELD.height / 2 + 28, FIELD.height / 2 - 28),
    };
  }
  return point;
}

/** The end of a strike: straight on through the field, to the margin of the other edge. */
function endOf(fly: RobberFly): Point {
  const farX = fly.aimX === 0 ? Infinity : (Math.sign(fly.aimX) * MAX_X - fly.x) / fly.aimX;
  const farY = fly.aimY === 0 ? Infinity : (Math.sign(fly.aimY) * MAX_Y - fly.y) / fly.aimY;
  const far = Math.max(Math.min(farX, farY), 0);
  return { x: fly.x + fly.aimX * far, y: fly.y + fly.aimY * far };
}

/** The free place at an edge that is nearest to this fly. */
function nextPerch(state: GameState, fly: RobberFly, top: number): number {
  const taken = state.enemies
    .filter(isRobber)
    .filter(({ id }) => id !== fly.id)
    .map(({ perch }) => perch);
  const free = Array.from({ length: PERCHES * 3 }, (_, index) => index).filter(
    (index) => !taken.includes(index),
  );
  // With so many flies that no place of the first round is free, they sit closer.
  const round = Math.floor((free[0] ?? 0) / PERCHES);
  const far = (index: number) => {
    const place = perchOf(index, top);
    return Math.hypot(place.x - fly.x, place.y - fly.y);
  };
  return (
    free
      .filter((index) => Math.floor(index / PERCHES) === round)
      .toSorted((one, other) => far(one) - far(other))[0] ?? fly.perch
  );
}

/** Reads the flight of Seven, and lets the next fly of the team aim. */
export function startRobberFlyAttacks(
  state: GameState,
  free: RobberFly[],
  _group: RobberFlyGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.robberfly;
  attack.quarry = watchQuarry(attack.quarry, aimPointOf(state, null));
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter((fly) => fly.state === "aiming" || fly.state === "locked").length;
  // The one that hovers longest is next.
  const next = free
    .filter((fly) => fly.state === "hovering" && fly.stateTicks > ticksOf(0.35))
    .toSorted((one, other) => other.stateTicks - one.stateTicks)[0];
  if (busy >= aim.most || next === undefined) {
    attack.ticks = ticksOf(0.12);
    return;
  }
  attack.ticks = ticksOf(aim.everySeconds * (0.8 + 0.4 * random(state)));
  setState(next, "aiming");
  events.push({ type: "robberfly-aim", x: next.x, y: next.y });
}

/** Its line follows the place where Seven will be. */
function follow(state: GameState, fly: RobberFly): void {
  const { quarry } = state.attacks.robberfly;
  const wait = aim.lockSeconds;
  const point = quarry === null ? aimPointOf(state, fly) : leadPoint(fly, quarry, wait);
  fly.leadX = point.x;
  fly.leadY = point.y;
  aimAt(fly, point);
}

/** Moves one robber fly for one tick. */
export function moveRobberFly(
  state: GameState,
  fly: RobberFly,
  group: RobberFlyGroup,
  events: SimEvent[],
): void {
  const place = perchOf(fly.perch, group.top);
  const seconds = fly.stateTicks * TICK_SECONDS;
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks >= fly.delayTicks) setState(fly, "flying");
      return;
    case "flying": {
      const dx = place.x - fly.x;
      const dy = place.y - fly.y;
      const far = Math.hypot(dx, dy);
      // It brakes before its place.
      const most = Math.max(ROBBER_FLY.flySpeed * Math.min(far / 110, 1), 60) * TICK_SECONDS;
      if (far <= most) {
        setState(fly, "hovering");
        return;
      }
      fly.x += (dx / far) * most;
      fly.y += (dy / far) * most;
      aimAt(fly, place);
      return;
    }
    case "hovering":
    case "aiming":
    case "locked": {
      // It bobs, and stands still for its shot.
      const calm = fly.state === "hovering" ? Math.min(seconds * 3, 1) : 0;
      const bob = Math.sin(
        (state.tick * TICK_SECONDS * PERCH.bobsPerSecond + fly.phase) * 2 * Math.PI,
      );
      const wantY = place.y + bob * PERCH.bob * calm;
      fly.y += (wantY - fly.y) * 0.05;
      if (fly.state === "hovering") {
        aimAt(fly, aimPointOf(state, fly));
        return;
      }
      if (fly.state === "aiming") {
        follow(state, fly);
        if (seconds < aim.aimSeconds) return;
        const end = endOf(fly);
        fly.endX = end.x;
        fly.endY = end.y;
        setState(fly, "locked");
        events.push({ type: "robberfly-lock", x: fly.x, y: fly.y });
        return;
      }
      if (seconds < aim.lockSeconds) return;
      setState(fly, "striking");
      events.push({ type: "robberfly-strike", x: fly.x, y: fly.y });
      return;
    }
    case "striking": {
      // The way that is left along its line. The air vortex can move it aside: then it does not come to the end itself.
      const left = (fly.endX - fly.x) * fly.aimX + (fly.endY - fly.y) * fly.aimY;
      const far = Math.max(left, 0);
      const step = Math.min(strike.speed * TICK_SECONDS, far);
      fly.x += fly.aimX * step;
      fly.y += fly.aimY * step;
      if (far > step) return;
      setState(fly, "turning");
      events.push({ type: "robberfly-turn", x: fly.x, y: fly.y });
      return;
    }
    case "turning": {
      // It slides a little on, then it climbs slowly, back to the light.
      const slide = Math.max(1 - seconds * 3, 0) * 60;
      const speed = turn.speed * Math.min(seconds * 2, 1);
      const inX = -Math.sign(fly.x) * 0.45;
      fly.x = clamp(
        fly.x + (fly.aimX * slide + inX * speed) * TICK_SECONDS,
        -MAX_X - 40,
        MAX_X + 40,
      );
      fly.y = clamp(fly.y + speed * TICK_SECONDS, -MAX_Y, MAX_Y);
      if (seconds < turn.seconds) return;
      fly.perch = nextPerch(state, fly, group.top);
      setState(fly, "flying");
      return;
    }
  }
}

/** After its strike, it takes more damage. */
export function robberFlyDamage(fly: RobberFly, damage: number): number {
  return fly.state === "turning" ? damage * turn.damage : damage;
}

/** The line of its strike, from the moment at which it is fixed: the bot gets out of it, and the view draws it. */
export function lineOfRobberFly(fly: RobberFly): Heading | null {
  return fly.state === "locked" || fly.state === "striking" ? fly : null;
}

/** The part of its aim that is over, from 0 to 1: 1 while the line is fixed. */
export function aimOf(fly: RobberFly): number {
  if (fly.state === "locked") return 1;
  return fly.state === "aiming" ? clamp((fly.stateTicks * TICK_SECONDS) / aim.aimSeconds, 0, 1) : 0;
}
