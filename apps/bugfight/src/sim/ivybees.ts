import { IVY_BEE, type IvyBeeGroup } from "../content/ivy-guests.ts";
import { clamp } from "./curves.ts";
import { aimAt, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, IvyBee } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The ivy bee ("Efeubiene", chapter 9): many males hang on to one female, a ball that rolls through the field and bounces off
// its edges. Hits peel bees off it: they turn, shoot and come back. The coat of bees protects the female. When she is dead,
// all of them burst out of the ball. See `IVY_BEE` in `content/ivy-guests.ts`.

const { ball: BALL, coat: COAT, shake: SHAKE, sortie: SORTIE, bee: BEE, burst, loose } = IVY_BEE;
/** The angle between two places on the ball: the places are even all around it. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** A bee sits with its belly in the ball: its middle is at this part of the radius. */
const SEAT = 0.86;
/** With more shots in the field, the balls shake off no more. */
const MOST_DROPS = 90;
/** Two bees on a ball keep this distance (on a ball with the radius 1). */
const ELBOW = 0.52;

export const isIvyBee = (enemy: Enemy): enemy is IvyBee => enemy.kind === "ivybee";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** The radius of a ball with so many bees. */
export function ivyBallSize(bees: number): number {
  return BALL.least + BALL.perRoot * Math.sqrt(bees);
}

/** How full the coat of a ball is, from 0 to 1. */
const fullness = (core: IvyBee) => clamp(core.coat / BALL.most, 0, 1);

/** Adds the ivy bees of a wave to the list: for each ball first its female, then her males. They wait over the top edge. */
export function addIvyBees(group: IvyBeeGroup, enemies: Enemy[]): void {
  const balls = Math.max(Math.ceil(group.count / BALL.most), 1);
  for (let ball = 0; ball < balls; ball++) {
    const males = Math.floor((group.count + balls - 1 - ball) / balls);
    const size = ivyBallSize(males);
    const x = balls === 1 ? 0 : ((ball + 0.5) / balls - 0.5) * FIELD.width * 0.7;
    const y = FIELD.height / 2 + size + 30;
    for (let index = -1; index < males; index++) {
      const core = index === -1;
      // The places of a ball: from its top to its bottom, each one a golden angle farther around.
      const spotZ = core ? 0 : 1 - (2 * (index + 0.5)) / males;
      const flat = Math.sqrt(1 - spotZ * spotZ);
      const spotX = core ? 0 : Math.cos(index * GOLDEN) * flat;
      const spotY = core ? 0 : Math.sin(index * GOLDEN) * flat;
      const at = { x: x + spotX * size * SEAT, y: y + spotY * size * SEAT };
      enemies.push({
        kind: "ivybee",
        id: enemies.length + 1,
        ...{ ...at, prevX: at.x, prevY: at.y },
        hitPoints: core ? IVY_BEE.core.hitPoints : IVY_BEE.hitPoints,
        ...{ state: "waiting", stateTicks: 0, gasTicks: 0 },
        delayTicks: ticksOf(0.3 + ball * BALL.entryGapSeconds),
        ...{ ball, core, spotX, spotY, spotZ, speedX: 0, speedY: 0 },
        phase: (index * 0.618 + ball * 0.37 + 1) % 1,
        ...{ coat: core ? males : 0, peeled: 0, size: core ? size : 0 },
        ...{ homeX: x, homeY: y, shotTicks: 0, aimX: 0, aimY: -1 },
      });
    }
  }
}

export function firstIvyBeeAttack(): { ticks: number } {
  return { ticks: ticksOf(SORTIE.firstSeconds) };
}

/** The females that live, with their balls in the field. */
const ballsOf = (state: GameState) =>
  state.enemies.filter(isIvyBee).filter((bee) => bee.core && bee.state === "rolling");

/** The female of a ball, while she lives. */
const coreOf = (state: GameState, ball: number) =>
  state.enemies.find(
    (enemy): enemy is IvyBee => isIvyBee(enemy) && enemy.core && enemy.ball === ball,
  );

const clingingOn = (state: GameState, ball: number) =>
  state.enemies.filter(isIvyBee).filter((bee) => bee.state === "clinging" && bee.ball === ball);

/** A pink drop from a place, in a direction. */
function dropFrom(state: GameState, at: Point, angle: number, speed: number, radius: number): void {
  if (state.drops.length >= MOST_DROPS) return;
  state.drops.push({
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y, radius },
    ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
  });
}

/** The ball hit an edge of the field: `inward` is the angle into the field. The bees shake off a fan of drops. */
function bounce(state: GameState, core: IvyBee, inward: number, events: SimEvent[]): void {
  const at = {
    x: core.x - Math.cos(inward) * core.size * 0.8,
    y: core.y - Math.sin(inward) * core.size * 0.8,
  };
  // A thin ball shakes off fewer drops.
  const drops = Math.max(Math.round(SHAKE.drops * fullness(core)), 2);
  for (let index = 0; index < drops; index++) {
    const part = (index + 0.5) / drops - 0.5;
    dropFrom(state, at, inward + part * SHAKE.spread, SHAKE.speed, SHAKE.radius);
  }
  events.push({ type: "ivyball-bounce", x: at.x, y: at.y });
}

/** The female rolls on with her ball, off the edges of the field. */
function roll(state: GameState, core: IvyBee, events: SimEvent[]): void {
  core.coat = clingingOn(state, core.ball).length;
  core.size += (ivyBallSize(core.coat) - core.size) * Math.min(TICK_SECONDS * 6, 1);
  const { left, right, top, bottom } = state.field;
  const room = core.size + BALL.edge;
  const inside = core.y < top - room;
  const speed = inside
    ? BALL.lightSpeed + (BALL.speed - BALL.lightSpeed) * fullness(core)
    : BALL.entrySpeed;
  const now = Math.hypot(core.speedX, core.speedY) || 1;
  core.speedX *= speed / now;
  core.speedY *= speed / now;
  core.x += core.speedX * TICK_SECONDS;
  core.y += core.speedY * TICK_SECONDS;
  if (core.x < left + room && core.speedX < 0) {
    core.speedX *= -1;
    bounce(state, core, 0, events);
  } else if (core.x > right - room && core.speedX > 0) {
    core.speedX *= -1;
    bounce(state, core, Math.PI, events);
  }
  if (core.y < bottom + room && core.speedY < 0) {
    core.speedY *= -1;
    bounce(state, core, Math.PI / 2, events);
  } else if (core.y > top - room && core.speedY > 0) {
    core.speedY *= -1;
    bounce(state, core, -Math.PI / 2, events);
  }
  aimAt(core, { x: core.x + core.speedX, y: core.y + core.speedY });
}

/** The ball turns under its way: the place of a bee turns with it. */
function turnWithBall(bee: IvyBee, core: IvyBee): void {
  const dx = core.x - core.prevX;
  const dy = core.y - core.prevY;
  const way = Math.hypot(dx, dy);
  if (way > 0.001) {
    const ux = dx / way;
    const uy = dy / way;
    const along = bee.spotX * ux + bee.spotY * uy;
    const angle = way / core.size;
    const moved = along * Math.cos(angle) + bee.spotZ * Math.sin(angle) - along;
    bee.spotZ = bee.spotZ * Math.cos(angle) - along * Math.sin(angle);
    bee.spotX += ux * moved;
    bee.spotY += uy * moved;
  }
  const long = Math.hypot(bee.spotX, bee.spotY, bee.spotZ) || 1;
  bee.spotX /= long;
  bee.spotY /= long;
  bee.spotZ /= long;
}

/** Two bees that sit on each other push each other away. */
function makeRoom(state: GameState, bee: IvyBee): void {
  for (const other of state.enemies) {
    if (!isIvyBee(other) || other.id <= bee.id) continue;
    if (other.state !== "clinging" || other.ball !== bee.ball) continue;
    const dx = bee.spotX - other.spotX;
    const dy = bee.spotY - other.spotY;
    const dz = bee.spotZ - other.spotZ;
    const far = Math.hypot(dx, dy, dz);
    if (far >= ELBOW) continue;
    const push = (0.04 * (ELBOW - far)) / Math.max(far, 0.05);
    for (const [one, sign] of [
      [bee, push],
      [other, -push],
    ] as const) {
      one.spotX += dx * sign;
      one.spotY += dy * sign;
      one.spotZ += (dz + 0.01) * sign;
    }
  }
}

/** The bee sits on the ball. */
function sitOn(bee: IvyBee, core: IvyBee): void {
  bee.x = core.x + bee.spotX * core.size * SEAT;
  bee.y = core.y + bee.spotY * core.size * SEAT;
  // Its head looks along the ball: around the way of the roll, each one a little in its own direction.
  const angle = Math.atan2(bee.spotY, bee.spotX) + Math.PI / 2 + (bee.phase - 0.5) * 1.6;
  bee.aimX = Math.cos(angle);
  bee.aimY = Math.sin(angle);
}

/** A bee leaves the ball in this direction. */
function throwOut(state: GameState, bee: IvyBee, angle: number): void {
  const speed = between(BEE.outSpeed, random(state));
  bee.speedX = Math.cos(angle) * speed;
  bee.speedY = Math.sin(angle) * speed;
  setState(bee, "thrown");
}

/** The `count` bees of a ball nearest to `from` leave it, away from its middle. */
function peel(
  state: GameState,
  core: IvyBee,
  from: Point,
  count: number,
  events: SimEvent[],
): void {
  const farOf = (bee: IvyBee) =>
    Math.hypot(bee.x - from.x, bee.y - from.y) - bee.spotZ * core.size * 0.4;
  const leaving = clingingOn(state, core.ball)
    .toSorted((one, other) => farOf(one) - farOf(other))
    .slice(0, count);
  for (const bee of leaving) {
    const out = Math.atan2(bee.y - core.y, bee.x - core.x);
    throwOut(state, bee, out + (random(state) - 0.5) * 1.5);
  }
  core.coat -= leaving.length;
  if (leaving.length > 0)
    events.push({ type: "ivyball-peel", x: from.x, y: from.y, bees: leaving.length });
}

/** The female is dead: her ball bursts into all directions. */
function burstBall(state: GameState, core: IvyBee, events: SimEvent[]): void {
  const bees = clingingOn(state, core.ball);
  const first = random(state) * Math.PI * 2;
  bees.forEach((bee, index) => {
    const angle = first + (index / bees.length) * Math.PI * 2;
    bee.speedX = Math.cos(angle) * burst.speed * (0.8 + 0.4 * bee.phase);
    bee.speedY = Math.sin(angle) * burst.speed * (0.8 + 0.4 * bee.phase);
    setState(bee, "thrown");
    if (index % 2 === 0) dropFrom(state, core, angle, burst.dropSpeed, SHAKE.radius);
  });
  events.push({ type: "ivyball-burst", x: core.x, y: core.y });
}

/** A stone on the ball pushes it up a little, and marks the place where bees come off. */
export function pushIvyBall(bee: IvyBee, from: Point & { speedY?: number }): void {
  if (!bee.core) return;
  bee.homeX = from.x;
  bee.homeY = from.y;
  if (from.speedY !== undefined) bee.speedY += COAT.push;
}

/**
 * A hit on the female: her coat takes a part of it (she gets it back), and bees come off. A dead one bursts. Each kind of
 * damage works like this, also a burst.
 */
export function hurtIvyBee(
  state: GameState,
  bee: IvyBee,
  before: number,
  events: SimEvent[],
): void {
  if (!bee.core) return;
  const damage = before - bee.hitPoints;
  bee.hitPoints += damage * (1 - COAT.thick) * fullness(bee);
  if (bee.hitPoints <= 0) {
    burstBall(state, bee, events);
    return;
  }
  bee.peeled += Math.min(damage, COAT.most);
  const times = Math.floor(bee.peeled / COAT.peelDamage);
  if (times === 0) return;
  bee.peeled -= times * COAT.peelDamage;
  peel(state, bee, { x: bee.homeX, y: bee.homeY }, times * COAT.peel, events);
}

/** A bee without a ball stays around this place, over Seven. */
function setHome(state: GameState, bee: IvyBee): void {
  const { left, right, top } = state.field;
  bee.homeX = clamp(bee.x, left + 130, right - 130);
  bee.homeY = clamp(bee.y, 40, top - 110);
}

/** It shoots at Seven. */
function shoot(state: GameState, bee: IvyBee, events: SimEvent[]): void {
  dropFrom(state, bee, Math.atan2(bee.aimY, bee.aimX), BEE.shotSpeed, BEE.shotRadius);
  events.push({ type: "ivybee-shoot", x: bee.x, y: bee.y });
}

/** It flies to a point at this speed. Returns the way that is left. */
function flyTo(bee: IvyBee, goal: Point, speed: number): number {
  const dx = goal.x - bee.x;
  const dy = goal.y - bee.y;
  const far = Math.hypot(dx, dy);
  const step = Math.min(speed * TICK_SECONDS, far);
  if (far > 0.01) {
    bee.x += (dx / far) * step;
    bee.y += (dy / far) * step;
  }
  return far - step;
}

/** The ball to which a bee flies back: its own one, or another one that still rolls. */
function ballFor(state: GameState, bee: IvyBee): IvyBee | undefined {
  const own = coreOf(state, bee.ball);
  if (own !== undefined) return own;
  const other = ballsOf(state)[0];
  if (other !== undefined) bee.ball = other.ball;
  return other;
}

/** It goes back to its ball. It holds on where it touches it. */
function comeBack(state: GameState, bee: IvyBee): void {
  const core = ballFor(state, bee);
  if (core === undefined) {
    setHome(state, bee);
    bee.shotTicks = ticksOf(between(loose.shootSeconds, random(state)));
    setState(bee, "loose");
    return;
  }
  aimAt(bee, core);
  const left = flyTo(bee, core, BEE.backSpeed + Math.hypot(core.speedX, core.speedY));
  if (left > core.size) return;
  bee.spotX = (bee.x - core.x) / core.size;
  bee.spotY = (bee.y - core.y) / core.size;
  bee.spotZ = 0.35;
  setState(bee, "clinging");
}

/** Without a ball, it circles over Seven and shoots from time to time. */
function hunt(state: GameState, bee: IvyBee, events: SimEvent[]): void {
  if (bee.stateTicks % ticksOf(0.5) === 0 && ballsOf(state).length > 0) {
    setState(bee, "returning");
    return;
  }
  const angle = (bee.stateTicks * TICK_SECONDS * loose.perSecond + bee.phase) * Math.PI * 2;
  // Its place glides over Seven: no bee stays alone in a corner.
  const seven = aimPointOf(state, bee);
  bee.homeX += clamp(seven.x - bee.homeX, -1, 1) * 46 * TICK_SECONDS;
  const goal = {
    x: bee.homeX + Math.cos(angle) * loose.circle,
    y: bee.homeY + Math.sin(angle) * loose.circle * 0.7,
  };
  flyTo(bee, goal, loose.speed);
  aimAt(bee, seven);
  bee.shotTicks -= 1;
  if (bee.shotTicks > 0) return;
  bee.shotTicks = ticksOf(between(loose.shootSeconds, random(state)));
  shoot(state, bee, events);
}

/** Moves one ivy bee for one tick. */
export function moveIvyBee(
  state: GameState,
  bee: IvyBee,
  _group: IvyBeeGroup,
  events: SimEvent[],
): void {
  switch (bee.state) {
    case "waiting": {
      if (bee.stateTicks < bee.delayTicks) return;
      if (!bee.core) {
        setState(bee, "clinging");
        return;
      }
      const slant = -Math.PI / 2 + (bee.ball % 2 === 0 ? BALL.slant : -BALL.slant);
      bee.speedX = Math.cos(slant) * BALL.entrySpeed;
      bee.speedY = Math.sin(slant) * BALL.entrySpeed;
      setState(bee, "rolling");
      return;
    }
    case "rolling":
      roll(state, bee, events);
      return;
    case "clinging": {
      const core = coreOf(state, bee.ball);
      if (core === undefined) {
        // Something took the female away (for example the burst of a boss): the ball falls apart.
        throwOut(state, bee, bee.phase * Math.PI * 2);
        return;
      }
      turnWithBall(bee, core);
      makeRoom(state, bee);
      sitOn(bee, core);
      return;
    }
    case "thrown": {
      const slower = Math.exp(-3.2 * TICK_SECONDS);
      bee.x = clamp(
        bee.x + bee.speedX * TICK_SECONDS,
        state.field.left + 25,
        state.field.right - 25,
      );
      bee.y = clamp(
        bee.y + bee.speedY * TICK_SECONDS,
        state.field.bottom + 25,
        state.field.top - 25,
      );
      bee.speedX *= slower;
      bee.speedY *= slower;
      if (bee.stateTicks >= ticksOf(BEE.outSeconds)) setState(bee, "turning");
      return;
    }
    case "turning":
      aimAt(bee, aimPointOf(state, bee));
      // It leans back a little before the shot.
      bee.x -= bee.aimX * 26 * TICK_SECONDS;
      bee.y -= bee.aimY * 26 * TICK_SECONDS;
      if (bee.stateTicks < ticksOf(BEE.turnSeconds)) return;
      shoot(state, bee, events);
      setState(bee, "hovering");
      return;
    case "hovering":
      if (bee.stateTicks === ticksOf(BEE.secondSeconds)) {
        // A second shot: it aims again.
        aimAt(bee, aimPointOf(state, bee));
        shoot(state, bee, events);
      }
      bee.y += Math.cos(bee.stateTicks * 0.05 + bee.phase * 6) * 18 * TICK_SECONDS;
      if (bee.stateTicks >= ticksOf(BEE.staySeconds)) setState(bee, "returning");
      return;
    case "returning":
      comeBack(state, bee);
      return;
    case "loose":
      hunt(state, bee, events);
      return;
  }
}

/** From time to time, some bees of a ball leave by themselves, from the side of Seven. */
export function startIvyBeeAttacks(
  state: GameState,
  _free: IvyBee[],
  _group: IvyBeeGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.ivybee;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const { top } = state.field;
  const balls = ballsOf(state).filter((core) => core.coat > 0 && core.y < top - core.size);
  const core = balls[Math.floor(random(state) * balls.length)];
  if (core === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(SORTIE.everySeconds / balls.length);
  peel(state, core, aimPointOf(state, core), SORTIE.bees, events);
}
