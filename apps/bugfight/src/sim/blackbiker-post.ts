import { BIKER_POST as POST, BLACK_BIKER, type BikerPostGroup } from "../content/blackbiker.ts";
import { arrivalLeft } from "./arrival.ts";
import { bikerPostOf, onPost } from "./blackbiker-body.ts";
import { clamp } from "./curves.ts";
import { joinFight, setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { BikerPost, Enemy, GameState } from "./state.ts";

/**
 * The post of the old fence in the field of the Black Biker (`blackbiker.ts`). It lies on the ground and comes with it. The
 * biker drills into it, and it crashes into it when Seven lures it there. The stones of Seven break it. In its next phase,
 * its cry shakes the next post off the fence: it rolls in from the top edge.
 */

/** The place of the post with this number. */
function placeOf(place: number): { x: number; y: number; angle: number } {
  return POST.places[place % POST.places.length] ?? { x: 0, y: 0, angle: 0 };
}

function newPost(id: number, place: number, y: number): BikerPost {
  const at = placeOf(place);
  return {
    kind: "bikerpost",
    id,
    ...{ x: at.x, y, prevX: at.x, prevY: y },
    hitPoints: POST.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ angle: at.angle, place, gnawed: [], occupied: false },
  };
}

/** Adds the post of a boss fight to the list: it waits out of the field. */
export function addBikerPosts(group: BikerPostGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++)
    enemies.push(newPost(enemies.length + 1, index, FIELD.height));
}

/** The next post rolls in from the top edge, if the last one is broken: to the other side of the field. */
export function rollNextPost(state: GameState, phase: number, events: SimEvent[]): void {
  if (bikerPostOf(state) !== undefined) return;
  const post = newPost(state.nextId, phase - 1, FIELD.height / 2 + POST.half);
  post.state = "rolling";
  joinFight(state, [post]);
  events.push({ type: "blackbiker-post", x: post.x, y: FIELD.height / 2 });
}

/** How far the roll of the post is over, from 0 to 1: fast at first, slow at its end. */
export function rollPart(post: BikerPost): number {
  if (post.state !== "rolling") return 1;
  const rest = 1 - Math.min(post.stateTicks / ticksOf(POST.rollSeconds), 1);
  return 1 - rest * rest;
}

/** Moves the post for one tick: with the ground of the arrival, or in its roll. */
export function moveBikerPost(state: GameState, post: BikerPost): void {
  const at = placeOf(post.place);
  if (post.state === "waiting") setState(post, "lying");
  if (post.state === "rolling") {
    const top = FIELD.height / 2 + POST.half;
    post.y = top + (at.y - top) * rollPart(post);
    if (rollPart(post) >= 1) setState(post, "lying");
    return;
  }
  const seconds = post.stateTicks * TICK_SECONDS;
  const coming = !state.round.again && seconds < BLACK_BIKER.entrySeconds;
  post.y = at.y + (coming ? arrivalLeft(seconds) : 0);
}

/** The circles along the post where a stone hits it, besides the one in its middle. */
export function postCircles(post: BikerPost): Circle[] {
  return POST.circles.map((along) => ({ ...onPost(post, along), radius: POST.thick }));
}

/** True if a circle around `at` touches the wood of the post. */
export function touchesPost(post: BikerPost, at: Point, radius: number): boolean {
  const dx = at.x - post.x;
  const dy = at.y - post.y;
  const along = clamp(
    dx * Math.cos(post.angle) + dy * Math.sin(post.angle),
    -POST.half + POST.thick,
    POST.half - POST.thick,
  );
  const nearest = onPost(post, along);
  return Math.hypot(at.x - nearest.x, at.y - nearest.y) < radius + POST.thick;
}

/** The crash of the biker breaks a part of the post. Returns true if the post is broken. */
export function wreckPost(
  state: GameState,
  post: BikerPost,
  part: number,
  events: SimEvent[],
): boolean {
  post.hitPoints -= POST.hitPoints * part;
  if (post.hitPoints > 0) return false;
  state.enemies = state.enemies.filter((enemy) => enemy !== post);
  events.push({ type: "enemy-died", id: post.id, kind: post.kind, x: post.x, y: post.y });
  return true;
}
