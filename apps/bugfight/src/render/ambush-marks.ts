import { DIVING_BEETLE, WATER_SCORPION } from "../content/ambush.ts";
import { beetleHeight, beetleWarning } from "../sim/divingbeetles.ts";
import { ticksOf, type Point } from "../sim/enemy-helpers.ts";
import type { Divingbeetle, Waterscorpion } from "../sim/state.ts";
import { isAsleep, strikeWarning } from "../sim/waterscorpions.ts";

/**
 * The places of the marks around the two hunters from under the water, without three.js: the bubbles, the ring of the
 * warning, the ring of the weak moment and the cone of the strike. `ambush-view.ts` draws them.
 */

export type Bubble = Point & { size: number };

/** A bubble grows, wobbles and bursts in this time. */
const BUBBLE_SECONDS = 0.5;

/** A number from 0 to 1 that looks random, and is the same for the same `index`. */
const mixed = (index: number) => Math.abs((Math.sin(index * 127.1 + 11.7) * 43758.5453) % 1);

/**
 * Bubbles that come up around a place and burst: `count` at a time, `spread` wide, each at another moment. `time` is in
 * seconds. `size` is the radius of the largest one.
 */
export function bubblesAt(
  at: Point,
  time: number,
  count: number,
  spread: number,
  size: number,
  seed: number,
): Bubble[] {
  return Array.from({ length: count }, (_, index) => {
    const age = time / BUBBLE_SECONDS + index / count;
    const part = age % 1;
    const turn = seed * 17.3 + index * 12.9898 + Math.floor(age) * 78.233;
    const angle = mixed(turn) * Math.PI * 2;
    const far = Math.sqrt(mixed(turn + 0.37)) * spread;
    return {
      x: at.x + Math.cos(angle) * far + Math.sin(age * 9) * 1.5,
      y: at.y + Math.sin(angle) * far,
      // It grows until it bursts.
      size: size * (0.35 + 0.65 * mixed(turn + 0.81)) * Math.min(part * 2.2, 1),
    };
  });
}

/** The bubbles of a diving beetle: many where it comes up, a few along its way as a shade. */
export function beetleBubbles(beetle: Divingbeetle, at: Point, time: number): Bubble[] {
  const warning = beetleWarning(beetle);
  if (warning > 0) {
    const count = 5 + Math.round(9 * warning);
    return bubblesAt(at, time, count, 14 + 26 * warning, 8.5, beetle.id);
  }
  // Its tail loses a bubble now and then: the eye can follow the shade.
  const tail = { x: at.x - beetle.aimX * 40, y: at.y - beetle.aimY * 40 };
  if (beetle.state === "hunting") return bubblesAt(tail, time * 0.7, 2, 7, 4.5, beetle.id);
  if (beetle.state === "sinking" || beetle.state === "rising")
    return bubblesAt(at, time, 6, 24, 6, beetle.id);
  return [];
}

/** The breathing tube of a sleeping water scorpion ends this far behind its middle. */
const TUBE_END = 50;

/** The small bubbles at the tube of a sleeping water scorpion: the sign that this leaf is alive. */
export function scorpionBubbles(scorpion: Waterscorpion, at: Point, time: number): Bubble[] {
  if (!isAsleep(scorpion)) return [];
  const mouth = { x: at.x - scorpion.aimX * TUBE_END, y: at.y - scorpion.aimY * TUBE_END };
  return bubblesAt(mouth, time * 0.8, 3, 8, 4.6, scorpion.id);
}

/** A ring on the water: its radius and how clear it is, from 0 to 1. */
export type RingMark = { radius: number; clear: number };

/** The ring that closes around the place where a beetle comes up. At the leap, it is as wide as the beetle. */
export function warningRing(beetle: Divingbeetle): RingMark | null {
  const warning = beetleWarning(beetle);
  if (warning === 0) return null;
  return {
    radius: DIVING_BEETLE.radius * (3.3 - 2 * warning),
    clear: 0.5 + 0.5 * warning,
  };
}

/** The ring around a breathing beetle. It closes while its time to breathe runs out. */
export function breathRing(beetle: Divingbeetle): RingMark | null {
  if (beetle.state !== "breathing") return null;
  const part = Math.min(beetle.stateTicks / ticksOf(DIVING_BEETLE.breathSeconds), 1);
  return { radius: DIVING_BEETLE.radius * (2 - 0.75 * part), clear: part < 0.06 ? part / 0.06 : 1 };
}

/** The shadow of a beetle in the air on the water: smaller and lighter, the higher it is. Null on the water. */
export function beetleShadow(
  beetle: Divingbeetle,
): { down: number; size: number; dark: number } | null {
  const height = beetleHeight(beetle);
  if (height <= 0) return null;
  return {
    down: 70 * height,
    size: DIVING_BEETLE.radius * (1.15 - 0.3 * height),
    dark: 0.5 - 0.25 * height,
  };
}

/** The cone in front of a water scorpion: `warn` fills it while the legs rise, `slash` is the strike, both from 0 to 1. */
export function strikeCone(scorpion: Waterscorpion): { warn: number; slash: number } | null {
  if (scorpion.state === "raising") return { warn: strikeWarning(scorpion), slash: 0 };
  if (scorpion.state === "striking") return { warn: 0, slash: 1 };
  if (scorpion.state !== "folding") return null;
  const slash = 1 - scorpion.stateTicks / ticksOf(WATER_SCORPION.foldSeconds * 0.35);
  return slash > 0 ? { warn: 0, slash } : null;
}
