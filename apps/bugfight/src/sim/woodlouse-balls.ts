import { WOODLOUSE } from "../content/crawlers.ts";
import { IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import { isWrapped } from "./cocoons.ts";
import { ignite, stick } from "./core-effects.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { hurt, touchesTarget } from "./hits.ts";
import { youngHitsIron } from "./ironwoodlouse.ts";
import { dropPollen } from "./loot.ts";
import { lootersLeft, openGrains } from "./pollen-budget.ts";
import type { Enemy, GameState, Woodlouse } from "./state.ts";
import { curlUp, isOut, isWoodlouseBall, setRolling } from "./woodlice.ts";

// The billiards of the woodlice: what a ball does to the others. It is a file of its own because it needs `hurt()`, and
// `hits.ts` needs the kinds of the enemies.

const { ball: BALL, clash: CLASH, chain: CHAIN } = WOODLOUSE;
/** Two balls touch at this distance. */
const TOUCH = 2 * BALL.radius;

const isSticky = (state: GameState, { id }: Enemy): boolean =>
  state.sticky.some((sticky) => sticky.id === id);

/** The damage of a clash with this speed, from 0. */
export function clashDamage(speed: number): number {
  if (speed < CLASH.leastSpeed) return 0;
  return CLASH.damage * Math.min(speed / CLASH.fullSpeed, 1);
}

/** The next clash of the chain: its number, and the pollen that jumps out of it, if the level has some left. */
function countClash(state: GameState, x: number, y: number): { count: number; grains: number } {
  const attack = state.attacks.woodlouse;
  if (attack.chain === 0) attack.chains += 1;
  attack.chain += 1;
  attack.chainTicks = ticksOf(CHAIN.seconds);
  const wanted = CHAIN.pollen.find(({ at }) => at === attack.chain)?.grains ?? 0;
  if (wanted === 0) return { count: attack.chain, grains: 0 };
  // Each enemy that still lives keeps about one grain of the pollen of the wave.
  const grains = Math.max(Math.min(wanted, openGrains(state) - lootersLeft(state)), 0);
  if (grains > 0) dropPollen(state, x, y, grains);
  return { count: attack.chain, grains };
}

/** The fire of one ball jumps over to the other one. */
function shareFire(state: GameState, from: Enemy, to: Enemy): void {
  const burn = state.burns.find(({ id }) => id === from.id);
  if (burn === undefined || state.burns.some(({ id }) => id === to.id)) return;
  ignite(state, to, burn.stone * CLASH.fire);
}

/**
 * Two woodlice touch. They swap their speeds along the line between them, as two balls of the same weight do. A woodlouse
 * that walks rolls up first. With resin on one of them, they stick together and roll on as one.
 */
function clash(state: GameState, one: Woodlouse, other: Woodlouse, events: SimEvent[]): void {
  const dx = other.x - one.x;
  const dy = other.y - one.y;
  const far = Math.hypot(dx, dy);
  if (far >= TOUCH) return;
  const way = far < 0.5 ? { x: 1, y: 0 } : { x: dx / far, y: dy / far };
  const nearer = (one.speedX - other.speedX) * way.x + (one.speedY - other.speedY) * way.y;
  // They never lie on each other: each ball gives way by half.
  const overlap = Math.min(TOUCH - far, 4) / 2;
  if (!isWrapped(state, one)) {
    one.x -= way.x * overlap;
    one.y -= way.y * overlap;
  }
  if (!isWrapped(state, other)) {
    other.x += way.x * overlap;
    other.y += way.y * overlap;
  }
  if (nearer < 12) return;
  for (const louse of [one, other]) {
    if (!isWoodlouseBall(louse)) curlUp(louse, events);
  }
  const sticky = isSticky(state, one) || isSticky(state, other);
  // With resin, both get the middle of their speeds (0.5). Else they swap them, and lose a little.
  const part = sticky ? 0.5 : (1 + BALL.bounce) / 2;
  const struck = one.struck || other.struck;
  const bowling = { one: one.bowling && !struck, other: other.bowling && !struck };
  setRolling(one, {
    x: one.speedX - way.x * nearer * part,
    y: one.speedY - way.y * nearer * part,
  });
  setRolling(other, {
    x: other.speedX + way.x * nearer * part,
    y: other.speedY + way.y * nearer * part,
  });
  // A ball that rolls at Seven does not stop for another one that is in its way.
  one.bowling = bowling.one && one.speedY < -200;
  other.bowling = bowling.other && other.speedY < -200;
  one.struck = struck;
  other.struck = struck;
  if (sticky) {
    stick(state, one);
    stick(state, other);
  }
  const at = { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
  const damage = struck ? clashDamage(nearer) : 0;
  if (damage === 0) {
    if (nearer > 40) events.push({ type: "woodlouse-tick", ...at, speed: nearer });
    return;
  }
  one.clinkTicks = 0;
  other.clinkTicks = 0;
  const { chains } = state.attacks.woodlouse;
  const { count, grains } = countClash(state, at.x, at.y);
  events.push({
    type: "woodlouse-clack",
    ...at,
    speed: nearer,
    count,
    chain: count === 1 ? chains + 1 : chains,
    grains,
  });
  shareFire(state, one, other);
  shareFire(state, other, one);
  for (const louse of [one, other]) {
    if (hurt(state, louse, damage, events)) state.enemies.splice(state.enemies.indexOf(louse), 1);
  }
}

/** A ball that Seven set off hits another kind of enemy: it hurts it, and bounces off one that still lives. */
function hitOthers(state: GameState, ball: Woodlouse, events: SimEvent[]): void {
  const speed = Math.hypot(ball.speedX, ball.speedY);
  if (!ball.struck || ball.state !== "rolling" || speed < 2 * CLASH.leastSpeed) return;
  for (const enemy of [...state.enemies]) {
    if (enemy.kind === "woodlouse" || !isReachable(enemy)) continue;
    if (ball.hitList.some(({ id }) => id === enemy.id)) continue;
    const dx = ball.x - enemy.x;
    const dy = ball.y - enemy.y;
    const far = Math.hypot(dx, dy);
    if (!touchesTarget(enemy, ball.x, ball.y, BALL.radius)) continue;
    ball.hitList.push({ id: enemy.id, ticks: ticksOf(CLASH.againSeconds) });
    ball.clinkTicks = 0;
    const { chains } = state.attacks.woodlouse;
    const { count, grains } = countClash(state, ball.x, ball.y);
    events.push({
      type: "woodlouse-clack",
      x: (ball.x + enemy.x) / 2,
      y: (ball.y + enemy.y) / 2,
      speed,
      count,
      chain: count === 1 ? chains + 1 : chains,
      grains,
    });
    // The armor of the Iron Woodlouse has one weak point: its own young.
    const iron = enemy.kind === "ironwoodlouse";
    const force = iron ? IRON_WOODLOUSE.young.damage : CLASH.others;
    const damage = force * Math.min(speed / CLASH.fullSpeed, 1);
    simOf(enemy.kind).push?.(enemy, ball, damage, events);
    if (iron) youngHitsIron(enemy, ball, events);
    if (hurt(state, enemy, damage, events)) {
      state.enemies.splice(state.enemies.indexOf(enemy), 1);
      continue;
    }
    // It bounces off: its speed turns away from the enemy.
    if (far < 1) continue;
    const into = Math.min((ball.speedX * dx + ball.speedY * dy) / far, 0);
    ball.speedX -= (2 * into * dx) / far;
    ball.speedY -= (2 * into * dy) / far;
  }
}

/** True for a ball that rolls: it can hit another one. */
const rolls = ({ state, y }: Woodlouse) => state === "rolling" && y < FIELD.height;

/** All clashes of this tick. */
export function woodlouseClashes(state: GameState, events: SimEvent[]): void {
  const lice = state.enemies.filter(
    (enemy): enemy is Woodlouse => enemy.kind === "woodlouse" && !isOut(enemy),
  );
  if (!lice.some(rolls)) return;
  lice.forEach((one, index) => {
    for (const other of lice.slice(index + 1)) {
      if (one.hitPoints <= 0) return;
      if (other.hitPoints <= 0 || (!rolls(one) && !rolls(other))) continue;
      clash(state, one, other, events);
    }
  });
  for (const ball of lice) {
    if (ball.hitPoints > 0) hitOthers(state, ball, events);
  }
}
