import { CROW_THING as THING, FOG_CROW as BOSS } from "../content/fogcrow.ts";
import { BOT_SPEED, cheapest, placesAround } from "./bot-places.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { aimSecondsOf } from "./fogcrow-attacks.ts";
import { crowAfter, crowBirdAt, fogCrowOf, isCrowUntouchable, onCrow } from "./fogcrow-body.ts";
import { crowThingsOf, isThingAway, isThingCalm } from "./fogcrow-things.ts";
import { distanceToLine } from "./geometry.ts";
import type { FogCrow, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Fog Crow: it gets out of the mark of her beak and of her shade when they are fixed, out
 * of the lanes of her flock, and through the gaps of her feathers. It shoots a shiny thing when she can be lured, then it
 * shoots at her bare neck. Else it flies under her head.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot keeps this much more than the reach of an attack. */
const MARGIN = 40;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [80, 170, 290];
/** As a player, the bot needs this time to see that a mark is fixed or that a lane shows. */
const SEES_SECONDS = 0.14;
/** The bot flies this far under her head, and under a thing that it shoots. */
const UNDER_HEAD = 250;
const UNDER_THING = 170;
/** It looks at feathers and things that are nearer than this. */
const NEAR = 240;

const at = (point: Point, keep: number): Danger => ({ from: point, to: point, keep });

/** All areas that the attacks of the Fog Crow will hit soon. */
function dangersOf(boss: FogCrow): Danger[] {
  const mark = { x: boss.markX, y: boss.markY };
  const dangers: Danger[] = [];
  const { peck, shade, flock } = BOSS;
  const seen = (seconds: number) => crowAfter(boss, seconds + SEES_SECONDS);
  const { state } = boss;
  if (state === "aiming" && seen(aimSecondsOf(boss) - peck.lockSeconds))
    dangers.push({ from: onCrow(boss, BOSS.body.head, 0), to: mark, keep: peck.radius + MARGIN });
  if (state === "pecking") dangers.push({ from: boss, to: mark, keep: peck.radius + MARGIN });
  if (state === "falling" || (state === "gliding" && seen(shade.glideSeconds - shade.lockSeconds)))
    dangers.push(at(mark, shade.thudRadius + MARGIN));
  if (state === "hopping") dangers.push(at({ x: boss.toX, y: boss.toY }, BOSS.radius + MARGIN));
  if (boss.air < 0.2 && boss.state !== "entering") dangers.push(at(boss, BOSS.radius + MARGIN));
  for (const bird of boss.flock) {
    if (bird.ticks < ticksOf(SEES_SECONDS)) continue;
    const from = crowBirdAt(bird) ?? bird;
    const to = { x: bird.x + bird.aimX * flock.length, y: bird.y + bird.aimY * flock.length };
    dangers.push({ from, to, keep: flock.radius + 20 });
  }
  return dangers;
}

/** The place where the bot can hit the most now: under a shiny thing that can lure her, or under her head. */
function goalOf(state: GameState, boss: FogCrow, usual: Point): { place: Point; fire: boolean } {
  const low = -FIELD.height / 2 + EDGE;
  if (boss.lureTicks === 0 && boss.state !== "craving" && !isCrowUntouchable(boss)) {
    const things = crowThingsOf(state).filter(
      (thing) => !isThingAway(thing) && thing.y > low + 90 && isThingCalm(thing),
    );
    // The one that has the most stones in it already.
    const [best] = things.sort((one, two) => two.shoved - one.shoved);
    if (best !== undefined)
      return { place: { x: best.x, y: Math.max(best.y - UNDER_THING, low) }, fire: true };
  }
  if (isCrowUntouchable(boss)) return { place: { x: 0, y: usual.y }, fire: false };
  const head = onCrow(boss, BOSS.body.head + boss.neck, 0);
  const bare = boss.state === "craving";
  return {
    place: {
      x: head.x,
      y: clamp(bare ? head.y - UNDER_HEAD * 0.7 : head.y - UNDER_HEAD, low, usual.y),
    },
    fire: true,
  };
}

/** The place that the bot wants in the fight with the Fog Crow, and whether it fires; `undefined` without her. */
export function fightFogCrow(
  state: GameState,
  usual: Point,
): (Point & { fire: boolean }) | undefined {
  const boss = fogCrowOf(state);
  if (boss === undefined || boss.state === "waiting") return undefined;
  const { player } = state;
  const { place: want, fire } = goalOf(state, boss, usual);
  const dangers = dangersOf(boss);
  const moving = [
    ...state.drops,
    ...crowThingsOf(state).filter((thing) => !isThingCalm(thing)),
  ].filter((each) => Math.hypot(each.x - player.x, each.y - player.y) < NEAR);
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceToLine(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const each of moving) {
      const x = each.x + each.speedX * seconds;
      const y = each.y + each.speedY * seconds;
      const radius = "radius" in each ? each.radius : THING.radius + 12;
      sum += Math.max(radius + 34 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  // The danger at a place and on the way to it, where the feathers will be then.
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / BOT_SPEED,
      );
    return (
      dangerAt(place, far / BOT_SPEED) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1))
    );
  };
  // A step on the way to the place that it wants: it looks only so far ahead.
  const far = Math.hypot(want.x - player.x, want.y - player.y);
  const part = Math.min((BOT_SPEED * 0.25) / Math.max(far, 1), 1);
  const ahead = {
    x: player.x + (want.x - player.x) * part,
    y: player.y + (want.y - player.y) * part,
  };
  // A row of feathers: the bot goes to the gap in time.
  const goal = gapIn(state) ?? ahead;
  const places = [
    ahead,
    { x: player.x, y: player.y },
    ...placesAround(player, DIRECTIONS, DISTANCES),
  ];
  const best = cheapest(
    goal,
    places,
    (place) => dangerOf(place) * 100 + Math.hypot(place.x - goal.x, place.y - goal.y),
  );
  return { x: best.x, y: best.y, fire };
}

/** The middle of the gap in the next row of large feathers over Seven, or null when none is near. */
function gapIn(state: GameState): Point | null {
  const { player } = state;
  const blades = state.drops.filter(
    (drop) => drop.look === "crowblade" && drop.y > player.y - 30 && drop.y < player.y + 330,
  );
  if (blades.length === 0) return null;
  const lowest = Math.min(...blades.map(({ y }) => y));
  const row = blades
    .filter(({ y }) => y < lowest + 80)
    .map(({ x }) => x)
    .sort((one, two) => one - two);
  let gap: Point | null = null;
  let width = BOSS.gale.apart * 1.5;
  for (const [number, x] of row.entries()) {
    const next = row[number + 1];
    if (next === undefined || next - x < width) continue;
    width = next - x;
    gap = { x: (x + next) / 2, y: player.y };
  }
  return gap;
}
