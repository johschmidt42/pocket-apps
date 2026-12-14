import { distanceToLine } from "./geometry.ts";
import { CADDIS as BOSS } from "../content/caddis.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { isCaddisHarmless, isCaddisOpen, isCaddisUntouchable } from "./caddis.ts";
import { caddisOf, frontPiece, houseOf, isNaked } from "./caddis-house.ts";
import { loopPlace, thingRadius } from "./caddis-things.ts";
import { handOf } from "./caddis-ways.ts";
import { isLastHang, leadPlace } from "./caddis-wreck.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type Caddis,
  type CaddisPart,
  type CaddisThing,
  type GameState,
} from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Master Builder: it aims at the holes of the house, and at the weakest piece if there is
 * none. It keeps off the lane of the roll, the landings of the stones, the loop of the button, the way of the marble, and
 * the arcs of the lead and the wave of a dart. It looks at some places around it and takes the best one.
 */

/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** The bot looks at places in this many directions, in these distances. */
const DIRECTIONS = 16;
const DISTANCES = [40, 95, 170, 270];
/** It flies so fast (`bot.ts`), and it looks at the dangers so long before and after it is at a place, in seconds. */
const SPEED = 700;
const LOOKS = [0, 0.12, 0.26, 0.42];
/** It keeps this much more than needed from a danger. */
const MARGIN = 24;
/** It likes to be this far under its target. */
const UNDER = 300;

/** A danger at a time from now: a circle, or null if it is not there then. */
type Danger = (time: number) => Circle | null;

/** The middle of the way that it follows after `far` units, from its place and its next point on. */
function onPath(from: Point, path: readonly Point[], leg: number, far: number): Point {
  let at = from;
  let left = far;
  for (const next of path.slice(leg)) {
    const distance = Math.hypot(next.x - at.x, next.y - at.y);
    if (distance > left) {
      const part = left / distance;
      return { x: at.x + (next.x - at.x) * part, y: at.y + (next.y - at.y) * part };
    }
    left -= distance;
    at = next;
  }
  return at;
}

/** The danger of a thing in the water or in the air. */
function dangerOf(thing: CaddisThing, boss: Caddis): Danger | null {
  const radius = thingRadius(thing) * 0.8;
  switch (thing.state) {
    case "hopping": {
      const hop = ticksOf(BOSS.skip.hopSeconds);
      return (time) => {
        // Only the landing hurts: shortly before and after it.
        const ticks = thing.stateTicks + time / TICK_SECONDS;
        const landing = Math.round(ticks / hop);
        const at = landing < 1 ? undefined : thing.path[landing - 1];
        if (at === undefined || Math.abs(ticks - landing * hop) > hop * 0.3) return null;
        // It is low a little before and after its landing.
        return { ...at, radius: radius + 18 };
      };
    }
    case "looping":
      return (time) => ({ ...loopPlace(thing, boss, time / TICK_SECONDS), radius });
    case "bouncing":
      return (time) => ({
        ...onPath(thing, thing.path, thing.leg, BOSS.marble.speed * time),
        radius,
      });
    case "hanging":
    case "sweeping": {
      const { swing } = thing;
      if (swing === null) return null;
      const hand = handOf(boss);
      if (isLastHang(thing)) {
        // No more sweep: it flies off its thread soon.
        const wait = BOSS.wreck.hangSeconds - thing.stateTicks * TICK_SECONDS;
        return (time) => ({
          ...onPath(thing, thing.path, 0, BOSS.wreck.flingSpeed * Math.max(time - wait, 0)),
          radius,
        });
      }
      return (time) => ({ ...leadPlace(thing, swing, hand, time / TICK_SECONDS), radius });
    }
    case "flung":
      return (time) => ({
        ...onPath(thing, thing.path, thing.leg, BOSS.wreck.flingSpeed * time),
        radius,
      });
    case "flying":
    case "drifting":
    case "reeling":
      return null;
  }
}

/** Half the width of the lane of the roll. */
const LANE = (BOSS.house.columns * BOSS.house.apart) / 2 + 45;

/** How bad a place is for the body of the boss and its ways. 0 is free. */
function harmOfBoss(parts: readonly CaddisPart[], boss: Caddis, place: Point): number {
  let harm = 0;
  const near = (distance: number, least: number, weight: number) => {
    if (distance < least) harm += weight * (1 + (least - distance) / least);
  };
  if (boss.attack === "log" && boss.path.length > 0) {
    const from = houseOf(boss);
    const next = boss.path[boss.leg];
    const after = boss.path[boss.leg + 1];
    if (next !== undefined) near(distanceToLine({ from, to: next }, place), LANE + 30, 900);
    if (next !== undefined && after !== undefined)
      near(distanceToLine({ from: next, to: after }, place), LANE + 30, 350);
  }
  if (boss.state === "coiling" || boss.state === "darting")
    for (let index = boss.leg; index < boss.path.length; index += 3) {
      const at = boss.path[index];
      if (at !== undefined) near(Math.hypot(place.x - at.x, place.y - at.y), BOSS.radius + 62, 260);
    }
  if (boss.state === "whirling") near(Math.hypot(place.x - boss.x, place.y - boss.y), 250, 600);
  if (isCaddisHarmless(boss)) return harm;
  const reach = boss.hat === null ? BOSS.radius : 60;
  near(Math.hypot(place.x - boss.x, place.y - boss.y), reach + PLAYER_HIT_RADIUS + 45, 900);
  for (const part of parts) {
    if (part.harmless) continue;
    const { x, y, radius } = part.tube ?? { x: part.x, y: part.y, radius: 31 };
    near(Math.hypot(place.x - x, place.y - y), radius + PLAYER_HIT_RADIUS + 40, 700);
  }
  return harm;
}

/** How bad a place is at these times from now: a thing or a drop is there. */
function harmOfThings(
  state: GameState,
  dangers: readonly Danger[],
  place: Point,
  arrive: number,
): number {
  let harm = 0;
  for (const look of LOOKS) {
    const time = arrive + look;
    for (const danger of dangers) {
      const at = danger(time);
      if (at === null) continue;
      const free = Math.hypot(place.x - at.x, place.y - at.y) - at.radius - PLAYER_HIT_RADIUS;
      if (free < MARGIN) harm += (300 + (MARGIN - free) * 10) / (1 + time);
    }
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * time;
      const y = drop.y + drop.speedY * time;
      const free = Math.hypot(place.x - x, place.y - y) - drop.radius - PLAYER_HIT_RADIUS;
      if (free < MARGIN) harm += (420 + (MARGIN - free) * 14) / (1 + time * 3);
    }
  }
  return harm;
}

/** The soft part or the weakest piece that the bot shoots at, with the place where its stones meet it. */
function aimOf(state: GameState, boss: Caddis): Point {
  const { player } = state;
  const parts = state.enemies.filter(
    (enemy): enemy is CaddisPart => enemy.kind === "caddispart" && enemy.state !== "hidden",
  );
  let best: Point = boss;
  let prevX = boss.prevX;
  let least = Infinity;
  if (!isNaked(boss) || boss.hat === null)
    for (const part of parts) {
      const piece = frontPiece(boss, part.column);
      const life = part.state === "piece" ? 140 + (piece?.hitPoints ?? 0) * 3 : 0;
      const cost = Math.abs(part.x - player.x) * 0.7 + life;
      if (cost >= least) continue;
      least = cost;
      best = part;
      prevX = part.prevX;
    }
  const time = Math.max(best.y - player.y, 0) / SEED_SHOOTER.speed;
  return { x: best.x + ((best.x - prevX) / TICK_SECONDS) * time, y: best.y };
}

/** The place that the bot wants in the fight with the Master Builder; `undefined` without it, and while it is calm. */
export function fightCaddis(state: GameState): (Point & { fire: boolean }) | undefined {
  const boss = caddisOf(state);
  if (boss === undefined || boss.state === "waiting") return undefined;
  const { player } = state;
  const maxX = FIELD.width / 2 - EDGE;
  const maxY = FIELD.height / 2 - EDGE;
  const aim = aimOf(state, boss);
  // Low under the boss, it has time to see what comes. In a weak moment, it comes nearer.
  const under = isCaddisOpen(boss) ? UNDER - 60 : UNDER;
  const wish = {
    x: clamp(aim.x, -maxX, maxX),
    y: clamp(aim.y - under, -maxY + 50, isCaddisOpen(boss) ? 0 : -120),
  };
  if (isCaddisUntouchable(boss)) return { ...wish, fire: false };
  const dangers = state.enemies.flatMap((enemy) =>
    enemy.kind === "caddisthing" ? (dangerOf(enemy, boss) ?? []) : [],
  );
  const parts = state.enemies.filter((enemy): enemy is CaddisPart => enemy.kind === "caddispart");
  let best: Point = player;
  let least = Infinity;
  const look = (place: Point) => {
    if (Math.abs(place.x) > maxX || Math.abs(place.y) > maxY) return;
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const arrive = far / SPEED;
    const middle = { x: (place.x + player.x) / 2, y: (place.y + player.y) / 2 };
    // The way there costs least to count: a place that is too bad already needs no more.
    let harm = Math.abs(place.x - wish.x) * 0.9 + Math.abs(place.y - wish.y) * 0.35;
    if (harm < least) harm += harmOfBoss(parts, boss, place);
    if (harm < least) harm += harmOfThings(state, dangers, place, arrive);
    if (harm < least) harm += harmOfThings(state, dangers, middle, arrive / 2) * 0.5;
    if (harm < least) {
      least = harm;
      best = place;
    }
  };
  look({ x: player.x, y: player.y });
  const gap = Math.hypot(wish.x - player.x, wish.y - player.y);
  if (gap < 120) look(wish);
  else
    look({
      x: player.x + ((wish.x - player.x) / gap) * 120,
      y: player.y + ((wish.y - player.y) / gap) * 120,
    });
  for (let index = 0; index < DIRECTIONS; index++) {
    const angle = (index * 2 * Math.PI) / DIRECTIONS;
    for (const distance of DISTANCES)
      look({
        x: player.x + Math.cos(angle) * distance,
        y: player.y + Math.sin(angle) * distance,
      });
  }
  // It fires when something is over it: the boss, a net, or a thing that comes.
  const over = state.enemies.some(
    (enemy) =>
      enemy.y > player.y &&
      enemy.kind.startsWith("caddis") &&
      Math.abs(enemy.x - player.x) < (enemy.kind === "caddisnet" ? 48 : 42),
  );
  return { ...best, fire: over };
}
