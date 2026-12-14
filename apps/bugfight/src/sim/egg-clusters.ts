import { EGG_CLUSTER } from "../content/flies.ts";
import { ticksOf, type Heading } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Eggcluster, GameState } from "./state.ts";

// The egg clusters of the greenbottles. A cluster falls straight down, faster and faster. On the ground, it bursts into
// pieces that fly up and hurt Seven. Shot in the air, it bursts early: it leaves no pieces, and its burst hurts the enemies
// near it (`egg-bursts.ts`). A cluster in such a burst bursts too: a chain. See `EGG_CLUSTER` in `content/flies.ts`.

/** The bot gets out from under a cluster that is lower than this. Higher, it shoots it. */
const LOW = 120;

/** Moves one egg cluster for one tick. */
export function moveEggcluster(_state: GameState, cluster: Eggcluster): void {
  cluster.fallSpeed += EGG_CLUSTER.gravity * TICK_SECONDS;
  cluster.y -= cluster.fallSpeed * TICK_SECONDS;
}

/** True when it reached the ground: it bursts. */
export function isOnGround(cluster: Eggcluster): boolean {
  return cluster.y <= EGG_CLUSTER.ground;
}

/** On the ground, pieces fly up out of it. Shot in the air, it bursts after a moment (`egg-bursts.ts`). */
export function eggclusterDied(state: GameState, cluster: Eggcluster): void {
  if (!isOnGround(cluster)) {
    state.eggBursts.push({ x: cluster.x, y: cluster.y, ticks: ticksOf(EGG_CLUSTER.burstDelay) });
    return;
  }
  for (const angle of EGG_CLUSTER.pieces) {
    state.drops.push({
      x: cluster.x,
      y: cluster.y,
      prevX: cluster.x,
      prevY: cluster.y,
      speedX: Math.cos(angle) * EGG_CLUSTER.pieceSpeed,
      speedY: Math.sin(angle) * EGG_CLUSTER.pieceSpeed,
      radius: EGG_CLUSTER.pieceRadius,
    });
  }
}

/** The line of its fall, when it is low: straight down. */
export function clusterLine(cluster: Eggcluster): Heading | null {
  return cluster.y < LOW ? { x: cluster.x, y: cluster.y, aimX: 0, aimY: -1 } : null;
}
