import { bodyOf, CATERPILLAR, type CaterpillarGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Caterpillar, Enemy, GameState, Peacock } from "./state.ts";

/** A caterpillar on a silk thread: the caterpillar or its variant, the caterpillar of the peacock butterfly. */
export type OnThread = Caterpillar | Peacock;

/** Adds the caterpillars of a wave to the list. They wait over the field and come one after the other. */
export function addCaterpillars(group: CaterpillarGroup, enemies: Enemy[]): void {
  addOnThread(group, enemies, "caterpillar", CATERPILLAR);
}

/**
 * Adds the caterpillars of a kind on a silk thread to the list. They wait over the field and come one after the
 * other: the first after `firstSeconds`, then one in each `everySeconds`.
 */
export function addOnThread(
  group: CaterpillarGroup,
  enemies: Enemy[],
  kind: OnThread["kind"],
  times: { firstSeconds: number; everySeconds: number },
): void {
  for (let index = 0; index < group.count; index++) {
    enemies.push(
      newOnThread(
        kind,
        enemies.length + 1,
        caterpillarX(index),
        times.firstSeconds + index * times.everySeconds,
      ),
    );
  }
}

/** A new caterpillar of a kind on its silk thread, over the field at `startX`. It starts after `delaySeconds`. */
export function newOnThread(
  kind: OnThread["kind"],
  id: number,
  startX: number,
  delaySeconds: number,
): OnThread {
  return {
    kind,
    id,
    x: startX,
    y: ABOVE_FIELD,
    prevX: startX,
    prevY: ABOVE_FIELD,
    hitPoints: bodyOf(kind).hitPoints,
    state: "waiting",
    stateTicks: 0,
    startX,
    fuseTicks: ticksOf(CATERPILLAR.fuseSeconds),
    delayTicks: ticksOf(delaySeconds),
    gasTicks: 0,
  };
}

/**
 * The place to the side where a caterpillar comes in. The golden ratio spreads the places over the width
 * of the field: two caterpillars that come one after the other are never near each other.
 */
export function caterpillarX(index: number): number {
  const part = (index * 0.618034 + 0.3) % 1;
  return (part - 0.5) * (FIELD.width - 2 * (CATERPILLAR.swayDistance + 60));
}

/**
 * Moves one caterpillar for one tick. It drifts down and swings. Near Seven, or low in the field, it starts
 * its fuse. A caterpillar whose fuse is over stays in the list: `blastHits()` makes it burst. The caterpillar of the
 * peacock butterfly moves in the same way.
 */
export function moveCaterpillar(state: GameState, caterpillar: OnThread): void {
  switch (caterpillar.state) {
    case "waiting":
      if (caterpillar.stateTicks < caterpillar.delayTicks) return;
      setState(caterpillar, "falling");
      return;
    case "falling": {
      const time = caterpillar.stateTicks * TICK_SECONDS;
      caterpillar.y = ABOVE_FIELD - time * CATERPILLAR.fallSpeed;
      caterpillar.x =
        caterpillar.startX +
        Math.sin((2 * Math.PI * time) / CATERPILLAR.swaySeconds) * CATERPILLAR.swayDistance;
      const near =
        Math.hypot(state.player.x - caterpillar.x, state.player.y - caterpillar.y) <
        CATERPILLAR.triggerDistance;
      const low = caterpillar.y < -FIELD.height / 2 + CATERPILLAR.triggerHeight;
      if ((near && state.over === null) || low) setState(caterpillar, "fusing");
      return;
    }
    case "fusing":
      // It holds still while it swells. `blastHits()` checks the end of the fuse.
      return;
  }
}

/** True if the fuse of a caterpillar is over: it bursts in this tick. */
export function fuseIsOver(caterpillar: OnThread): boolean {
  return caterpillar.state === "fusing" && caterpillar.stateTicks >= caterpillar.fuseTicks;
}

/** A burst lights the fuse of a caterpillar with this short time: a chain. */
const CHAIN_TICKS = ticksOf(CATERPILLAR.chainSeconds);

/** A burst reaches a caterpillar: its fuse burns for a short time. A fuse that ends sooner stays as it is. */
export function lightChain(caterpillar: OnThread): void {
  const left =
    caterpillar.state === "fusing" ? caterpillar.fuseTicks - caterpillar.stateTicks : Infinity;
  if (left <= CHAIN_TICKS) return;
  setState(caterpillar, "fusing");
  caterpillar.fuseTicks = CHAIN_TICKS;
}

/** True if a burst lit the fuse of the caterpillar: its fuse is shorter than the normal fuse. */
export function isChained(caterpillar: OnThread): boolean {
  return caterpillar.fuseTicks < ticksOf(CATERPILLAR.fuseSeconds);
}
