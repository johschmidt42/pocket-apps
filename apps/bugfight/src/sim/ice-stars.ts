import { WINTER_MOTH } from "../content/autumn-fliers.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { GameState } from "./state.ts";
import type { IceStar } from "./state-autumn-fliers.ts";

// The stars of ice of the winter moths (chapter 9): they hang in the air, grow, glow pink and burst into six arms of drops.
// The player breaks them before that (`autumn-bumps.ts`). See `WINTER_MOTH.star` in `content/autumn-fliers.ts`.

const { star: STAR, splinters: SPLINTERS } = WINTER_MOTH;
const ARMS = 6;
const TIP_TICKS = ticksOf(STAR.branch.seconds);

/** How large a star is, from 0 (new) to 1 (full). `age` can have a part of a tick. */
export function starGrown(star: Pick<IceStar, "age">, age = star.age): number {
  return clamp(age / ticksOf(STAR.growSeconds), 0, 1);
}

/** The radius of a star now. */
export function starRadius(star: Pick<IceStar, "age" | "big">, age = star.age): number {
  const radius = STAR.small + (STAR.large - STAR.small) * starGrown(star, age);
  return star.big ? radius * STAR.pairSize : radius;
}

/** How near it is to its burst, from 0 to 1: the pink glow. */
export function starWarning(star: Pick<IceStar, "age">, age = star.age): number {
  const warn = ticksOf(STAR.warnSeconds);
  return clamp((age - ticksOf(STAR.growSeconds) + warn) / warn, 0, 1);
}

/** How far the splinters of a star fly now, and how much they hurt. */
export function splintersOfStar(star: IceStar): { reach: number; damage: number } {
  const grown = starGrown(star);
  const of = ([from = 0, to = 0]: readonly number[]) =>
    (from + (to - from) * grown) * (star.big ? SPLINTERS.big : 1);
  return { reach: of(SPLINTERS.reach), damage: of(SPLINTERS.damage) };
}

/** A moth drops a star at this place, if the field has room for it. Returns true if it did. */
export function dropStar(state: GameState, { x, y }: Point, big: boolean): boolean {
  const attack = state.attacks.wintermoth;
  if (attack.stars.length >= STAR.most) return false;
  attack.stars.push({
    id: attack.nextStar,
    ...{ x, y, prevX: x, prevY: y },
    age: 0,
    turn: random(state) * Math.PI,
    big,
    fuse: null,
  });
  attack.nextStar += 1;
  return true;
}

/** A drop of ice from this place. `tip`: two side branches grow out of it later. */
function throwIce(state: GameState, from: Point, angle: number, speed: number, tip: boolean): void {
  if (state.drops.length >= STAR.mostDrops) return;
  state.drops.push({
    ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: STAR.dropRadius,
    ...(tip ? { branch: TIP_TICKS } : {}),
  });
}

/** The tips of the arms: when it is time, each one grows its two side branches. */
export function growBranches(state: GameState): void {
  const { angle: aside, speed } = STAR.branch;
  for (const drop of state.drops.filter(({ branch }) => branch !== undefined)) {
    drop.branch = (drop.branch ?? 0) - 1;
    if (drop.branch > 0) continue;
    delete drop.branch;
    const angle = Math.atan2(drop.speedY, drop.speedX);
    throwIce(state, drop, angle + aside, speed, false);
    throwIce(state, drop, angle - aside, speed, false);
  }
}

/** The six arms of drops of a star. */
function burst(state: GameState, star: IceStar): void {
  for (let arm = 0; arm < ARMS; arm++) {
    const angle = star.turn + (arm / ARMS) * 2 * Math.PI;
    const speeds = star.big ? STAR.bigSpeeds : STAR.speeds;
    speeds.forEach((speed, index) => {
      throwIce(state, star, angle, speed, index === speeds.length - 1);
    });
    if (star.big) throwIce(state, star, angle + Math.PI / ARMS, STAR.side, false);
  }
}

/** The stars grow and sink for one tick. A full one bursts. */
export function moveStars(state: GameState, events: SimEvent[]): void {
  const attack = state.attacks.wintermoth;
  attack.stars = attack.stars.filter((star) => {
    star.prevX = star.x;
    star.prevY = star.y;
    star.y -= STAR.sink * TICK_SECONDS;
    star.age += 1;
    if (star.age === ticksOf(STAR.growSeconds - STAR.warnSeconds))
      events.push({ type: "icestar-warn", x: star.x, y: star.y });
    if (star.y < -FIELD.height / 2 - 40) return false;
    if (starGrown(star) < 1) return true;
    burst(state, star);
    events.push({ type: "icestar-burst", x: star.x, y: star.y, big: star.big });
    return false;
  });
}
