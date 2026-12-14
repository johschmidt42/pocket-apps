import { CELLAR_SPIDER } from "../content/longlegs.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { PLAYER_HIT_RADIUS, type GameState, type SilkLoop, type SilkRope } from "./state.ts";

// The silk of the cellar spiders (`cellarspiders.ts`): the loops that they throw, and the skipping rope that two of them
// swing. The picture (`render/cellarspiders-view.ts`) uses the same functions.

const { lasso, rope: ROPE } = CELLAR_SPIDER;
const FLIGHT = ticksOf(lasso.flightSeconds);
const OPEN = FLIGHT + ticksOf(lasso.openSeconds);
const SHUT = OPEN + ticksOf(lasso.closeSeconds);
const BACK = SHUT + ticksOf(lasso.backSeconds);
/** A slack loop and a torn rope lie on the floor for this time and fade. */
export const SLACK_TICKS = ticksOf(ROPE.fallSeconds);
/** The ticks of a loop from the throw until it is back. */
export const LOOP_TICKS = BACK;

/** A loop now: its place, its radius, what it does, and the part of that which is over (0 to 1). */
export type LoopNow = Point & {
  radius: number;
  phase: "flying" | "open" | "closing" | "back";
  part: number;
};

/** Where a loop is now, how large it is, and what it does. `ticks` can be a part of a tick, for the picture. */
export function loopNow(loop: SilkLoop, ticks = loop.ticks): LoopNow {
  const { radius, tight } = lasso;
  if (ticks < FLIGHT) {
    const part = clamp(ticks / FLIGHT, 0, 1);
    const way = 1 - (1 - part) ** 2;
    const dx = loop.x - loop.fromX;
    const dy = loop.y - loop.fromY;
    const long = Math.max(Math.hypot(dx, dy), 1);
    const aside = loop.bend * Math.sin(part * Math.PI);
    return {
      x: loop.fromX + dx * way - (dy / long) * aside,
      y: loop.fromY + dy * way + (dx / long) * aside,
      radius: radius * (0.3 + 0.7 * smooth(part)),
      phase: "flying",
      part,
    };
  }
  const { x, y } = loop;
  if (ticks < OPEN)
    return { x, y, radius, phase: "open", part: (ticks - FLIGHT) / (OPEN - FLIGHT) };
  if (ticks < SHUT) {
    const part = (ticks - OPEN) / (SHUT - OPEN);
    return { x, y, radius: radius + (tight - radius) * part ** 1.6, phase: "closing", part };
  }
  const part = clamp((ticks - SHUT) / (BACK - SHUT), 0, 1);
  return {
    x: x + (loop.fromX - x) * part ** 2,
    y: y + (loop.fromY - y) * part ** 2,
    radius: tight,
    phase: "back",
    part,
  };
}

/** Moves the loops for one tick. `holds` tells if a spider still holds its thread: without it, the loop goes slack. */
export function moveLoops(
  state: GameState,
  holds: (owner: number) => boolean,
  events: SimEvent[],
): void {
  const attack = state.attacks.cellarspider;
  for (const loop of attack.loops) {
    if (loop.slackTicks !== null) {
      loop.slackTicks += 1;
      continue;
    }
    // A loop that closes already does not stop.
    if (loop.ticks < OPEN && !holds(loop.owner)) {
      loop.slackTicks = 0;
      continue;
    }
    loop.ticks += 1;
    const { x, y } = loop;
    if (loop.ticks === FLIGHT) events.push({ type: "loop-land", x, y });
    if (loop.ticks === SHUT) events.push({ type: "loop-shut", x, y });
  }
  attack.loops = attack.loops.filter(
    ({ ticks, slackTicks }) => ticks < BACK && (slackTicks ?? 0) < SLACK_TICKS,
  );
}

/** A point of the rope: its place in the field, and how high it is over the floor. */
export type RopePoint = Point & { high: number };

/** How far the rope is out at a part of its length: 0 at its ends, 1 in its middle. */
const belly = (part: number) => Math.sin(clamp(part, 0, 1) * Math.PI) ** 0.75;

/** How far the swing has grown: the rope starts flat and goes up in its first half turn. */
function grown(rope: SilkRope): number {
  return rope.phase === "swinging" ? smooth(rope.ticks / ticksOf(ROPE.turnSeconds * 0.4)) : 0;
}

/** The point of the rope at a part of its length, from the left end (0) to the right end (1). */
export function ropeAt(rope: SilkRope, part: number): RopePoint {
  const out = belly(part) * grown(rope);
  return {
    x: (part * 2 - 1) * ROPE.post.x,
    // Near the floor, it sweeps down the field. High up, it comes back.
    y: rope.y - ROPE.swing * out * Math.sin(rope.turn),
    high: (ROPE.high * out * (1 - Math.cos(rope.turn))) / 2,
  };
}

/** True while this point of the rope is so near to the floor that it hurts. */
export function ropeHurts(rope: SilkRope, point: RopePoint): boolean {
  return rope.phase === "swinging" && grown(rope) >= 1 && point.high < ROPE.harms;
}

/** Swings the rope for one tick, and takes it down the field. `holds`: both ends are in the feet of their spiders. */
export function moveRope(
  state: GameState,
  holds: (owner: number) => boolean,
  events: SimEvent[],
): void {
  const attack = state.attacks.cellarspider;
  const { rope } = attack;
  if (rope === null) return;
  rope.ticks += 1;
  if (rope.phase !== "falling" && !(holds(rope.left) && holds(rope.right))) {
    // Nothing tears while both still walk to their posts.
    if (rope.phase === "walking") {
      attack.rope = null;
      return;
    }
    rope.phase = "falling";
    rope.ticks = 0;
    const { x, y } = ropeAt(rope, 0.5);
    events.push({ type: "rope-torn", x, y });
  }
  const next = (phase: SilkRope["phase"]) => {
    rope.phase = phase;
    rope.ticks = 0;
  };
  switch (rope.phase) {
    case "walking":
      if (rope.ticks >= ticksOf(ROPE.walkSeconds)) next("stretching");
      return;
    case "stretching":
      if (rope.ticks < ticksOf(ROPE.stretchSeconds)) return;
      next("swinging");
      // It starts with the way up.
      rope.turn = Math.PI * 0.35;
      return;
    case "swinging": {
      const before = Math.floor(rope.turn / (2 * Math.PI));
      rope.turn += (2 * Math.PI) / ticksOf(ROPE.turnSeconds);
      rope.y = Math.max(rope.y - ROPE.speed / ticksOf(1), ROPE.lowest);
      if (Math.floor(rope.turn / (2 * Math.PI)) === before) return;
      events.push({ type: "rope-slap", x: 0, y: rope.y });
      // One slap at the lowest place, then it is over.
      if (rope.y <= ROPE.lowest) next("falling");
      return;
    }
    case "falling":
      if (rope.ticks >= SLACK_TICKS) attack.rope = null;
      return;
  }
}

/** True while the silk of the cellar spiders hurts Seven: a loop that closes around him, or the rope near the floor. */
export function silkHurts(state: GameState): boolean {
  const { player } = state;
  const { loops, rope } = state.attacks.cellarspider;
  const inLoop = loops.some((loop) => {
    if (loop.slackTicks !== null) return false;
    const now = loopNow(loop);
    if (now.phase !== "closing") return false;
    const distance = Math.hypot(player.x - now.x, player.y - now.y);
    return Math.abs(distance - now.radius) < lasso.half + PLAYER_HIT_RADIUS * 0.6;
  });
  if (inLoop || rope === null) return inLoop;
  const point = ropeAt(rope, (player.x / ROPE.post.x + 1) / 2);
  return (
    Math.abs(player.x) < ROPE.post.x &&
    ropeHurts(rope, point) &&
    Math.abs(player.y - point.y) < ROPE.half + PLAYER_HIT_RADIUS
  );
}

/** A place for the middle of a loop: the loop lies in the field. */
export function inField({ x, y }: Point): Point {
  const edge = 70;
  return {
    x: clamp(x, edge - FIELD.width / 2, FIELD.width / 2 - edge),
    y: clamp(y, edge - FIELD.height / 2, FIELD.height / 2 - edge),
  };
}
