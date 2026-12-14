import { CUCKOO_WASP } from "../content/cuckoowasps.ts";
import { bumpCuckoo, isCuckooBall, openCuckoo } from "./cuckoowasps.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt, targetRadiusOf } from "./hits.ts";
import type { CuckooWasp, Enemy, GameState } from "./state.ts";

// The billiards of the cuckoo wasps: what a ball does to the enemies that it touches. It is a file of its own because
// it needs `hurt()`, and `hits.ts` needs the kinds of the enemies.

/** Two balls that touch swap their speeds along the line between them, as two balls of the same weight do. */
function knock(one: CuckooWasp, other: CuckooWasp): void {
  const dx = other.x - one.x;
  const dy = other.y - one.y;
  const far = Math.hypot(dx, dy);
  const way = far < 1 ? { x: 1, y: 0 } : { x: dx / far, y: dy / far };
  const nearer = (one.speedX - other.speedX) * way.x + (one.speedY - other.speedY) * way.y;
  if (nearer <= 0) return;
  one.speedX -= way.x * nearer;
  one.speedY -= way.y * nearer;
  other.speedX += way.x * nearer;
  other.speedY += way.y * nearer;
}

/** The ball bounces off an enemy that still lives: its speed turns away from it. */
function bounceOff(ball: CuckooWasp, enemy: Enemy): void {
  const dx = ball.x - enemy.x;
  const dy = ball.y - enemy.y;
  const far = Math.hypot(dx, dy);
  if (far < 1) return;
  const way = { x: dx / far, y: dy / far };
  const into = ball.speedX * way.x + ball.speedY * way.y;
  if (into >= 0) return;
  ball.speedX -= 2 * into * way.x;
  ball.speedY -= 2 * into * way.y;
}

/** The enemies that a ball can hit now. A ball rolls over a thing without a body that counts, for example a boss. */
function touches(ball: CuckooWasp, enemy: Enemy): boolean {
  if (enemy.id === ball.id || !isReachable(enemy)) return false;
  if (ball.struck.some(({ id }) => id === enemy.id)) return false;
  const reach = CUCKOO_WASP.ballRadius + targetRadiusOf(enemy);
  return Math.hypot(enemy.x - ball.x, enemy.y - ball.y) < reach;
}

/**
 * Each ball hits the enemies that it touches. It rolls on through an enemy that it kills, and bounces off an enemy that
 * still lives. A flying cuckoo wasp gets dizzy at once, and two balls knock into each other.
 */
export function cuckooBalls(state: GameState, events: SimEvent[]): void {
  const balls = state.enemies.filter(
    (enemy): enemy is CuckooWasp => enemy.kind === "cuckoowasp" && isCuckooBall(enemy),
  );
  for (const ball of balls) {
    // A ball that another ball opened in this tick hits nothing more.
    if (!isCuckooBall(ball)) continue;
    for (const enemy of state.enemies.filter((candidate) => touches(ball, candidate))) {
      ball.struck.push({ id: enemy.id, ticks: ticksOf(CUCKOO_WASP.againSeconds) });
      events.push({
        type: "cuckoo-strike",
        x: (ball.x + enemy.x) / 2,
        y: (ball.y + enemy.y) / 2,
      });
      ball.clinkTicks = 0;
      if (enemy.kind === "cuckoowasp" && isCuckooBall(enemy)) {
        enemy.struck.push({ id: ball.id, ticks: ticksOf(CUCKOO_WASP.againSeconds) });
        enemy.clinkTicks = 0;
        knock(ball, enemy);
        continue;
      }
      const dead = strike(state, ball, enemy, events);
      if (dead) state.enemies.splice(state.enemies.indexOf(enemy), 1);
      else bounceOff(ball, enemy);
      bumpCuckoo(ball);
    }
  }
}

/** The hit of a ball on an enemy that is no ball. Returns true if the enemy is dead. */
function strike(state: GameState, ball: CuckooWasp, enemy: Enemy, events: SimEvent[]): boolean {
  if (enemy.kind !== "cuckoowasp") {
    simOf(enemy.kind).push?.(enemy, ball, CUCKOO_WASP.ballDamage, events);
    return hurt(state, enemy, CUCKOO_WASP.ballDamage, events);
  }
  if (enemy.state !== "dizzy") {
    // The knock throws it out of its flight: it opens at once, and rolls on a little in the direction of the ball.
    enemy.speedX = ball.speedX;
    enemy.speedY = ball.speedY;
    openCuckoo(enemy, events);
  }
  return hurt(state, enemy, CUCKOO_WASP.cousinDamage / CUCKOO_WASP.soft, events);
}
