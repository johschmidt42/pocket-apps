import { TOUCH_ME_NOT } from "../content/weapons.ts";
import { blastEnemies, blastThings } from "./blast-circle.ts";
import { clamp } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { targetRadiusOf, touch } from "./hits.ts";
import type { GameState, Pod, SpecialBurst } from "./state.ts";

/**
 * The ripe pods of the touch-me-not (`TOUCH_ME_NOT`): the big pod that Seven throws opens into them. They spread out, hang in
 * the field, and wait. A pod bursts at the touch of an enemy or at the end of its time. Its seeds hurt the enemies in a
 * circle, and touch the pods in it: they burst a moment later, one after the other.
 */

export const OPEN_TICKS = ticksOf(TOUCH_ME_NOT.openSeconds);
export const STAY_TICKS = ticksOf(TOUCH_ME_NOT.staySeconds);
export const WARN_TICKS = ticksOf(TOUCH_ME_NOT.warnSeconds);
const CHAIN_TICKS = ticksOf(TOUCH_ME_NOT.chainSeconds);

/** A pod keeps this far from the edges of the field: all pods of a throw move to the middle together. */
const EDGE = 40;

/** The big pod opens: the ripe pods fly out to their places. */
export function openPods(state: GameState, { x, y, size, power }: SpecialBurst): void {
  const wide = Math.max(...TOUCH_ME_NOT.places.map((place) => place.x));
  const high = Math.max(...TOUCH_ME_NOT.places.map((place) => place.y));
  const middleX = clamp(x, -FIELD.width / 2 + wide + EDGE, FIELD.width / 2 - wide - EDGE);
  const middleY = Math.min(y, FIELD.height / 2 - high - EDGE);
  for (const place of TOUCH_ME_NOT.places) {
    state.pods.push({
      x,
      y,
      fromX: x,
      fromY: y,
      toX: middleX + place.x,
      toY: middleY + place.y,
      age: 0,
      fuseTicks: null,
      chain: 1,
      size,
      power,
    });
  }
}

/** True while the pod hangs at its place: before, nothing sets it off. */
export function isRipe(pod: Pod): boolean {
  return pod.age >= OPEN_TICKS;
}

/** The pods for one tick: they fly to their places, and their time runs. */
export function movePods({ pods }: GameState): void {
  for (const pod of pods) {
    pod.age += 1;
    if (pod.fuseTicks !== null) pod.fuseTicks -= 1;
    const part = Math.min(pod.age / OPEN_TICKS, 1);
    const ease = 1 - (1 - part) ** 2;
    pod.x = pod.fromX + (pod.toX - pod.fromX) * ease;
    pod.y = pod.fromY + (pod.toY - pod.fromY) * ease;
  }
}

/** True if the pod bursts in this tick. */
function bursts(state: GameState, pod: Pod): boolean {
  if (pod.fuseTicks !== null) return pod.fuseTicks <= 0;
  if (!isRipe(pod)) return false;
  return (
    pod.age >= OPEN_TICKS + STAY_TICKS ||
    state.enemies.some(
      (enemy) =>
        isReachable(enemy) &&
        touch(pod.x, pod.y, enemy.x, enemy.y, TOUCH_ME_NOT.touchRadius + targetRadiusOf(enemy)),
    )
  );
}

/** The pods burst, and their seeds set off the next ones. Call it with the bursts of the special shots. */
export function podHits(state: GameState, events: SimEvent[]): void {
  if (state.pods.length === 0) return;
  const ready = state.pods.filter((pod) => bursts(state, pod));
  if (ready.length === 0) return;
  state.pods = state.pods.filter((pod) => !ready.includes(pod));
  for (const { x, y, size, power, chain } of ready) {
    const circle = { x, y, radius: TOUCH_ME_NOT.blastRadius * size };
    events.push({ type: "pod-burst", x, y, size, chain });
    blastEnemies(state, circle, () => TOUCH_ME_NOT.damage * power, events);
    blastThings(state, circle, events);
    for (const pod of state.pods) {
      const reached = touch(x, y, pod.x, pod.y, circle.radius + TOUCH_ME_NOT.touchRadius);
      if (!reached || pod.fuseTicks !== null || !isRipe(pod)) continue;
      pod.fuseTicks = CHAIN_TICKS;
      pod.chain = chain + 1;
    }
  }
}
