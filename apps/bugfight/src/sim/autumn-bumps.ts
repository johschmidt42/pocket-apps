import { ACORN_WEEVIL, ADMIRAL, WINTER_MOTH } from "../content/autumn-fliers.ts";
import { isAcornWeevil, isOnAcorn, topple } from "./acornweevils.ts";
import { isAdmiral, scatterReel } from "./admirals.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { isFriendShot } from "./friend-shots.ts";
import { hurt, targetRadiusOf } from "./hits.ts";
import { growBranches, moveStars, splintersOfStar, starRadius } from "./ice-stars.ts";
import type { AcornWeevil, Admiral, Enemy, GameState } from "./state.ts";
import type { IceStar } from "./state-autumn-fliers.ts";

// What the guests of the autumn garden do to each other and to the other enemies: two red admirals that bump into each other
// (`admirals.ts`), an acorn that bowls over an enemy (`acornweevils.ts`), and the splinters of a star of ice
// (`ice-stars.ts`). `step()` calls `autumnBumps()` after all things moved, and before the weapons hit.

const { bump: BUMP } = ADMIRAL;
const { acorn: ACORN } = ACORN_WEEVIL;
const { splinters: SPLINTERS } = WINTER_MOTH;

/** The radius of a seed of the "Pusteblume" for a star. */
const FLUFF_RADIUS = 8;
/** The burst of a special weapon breaks the stars this near to its middle, times its size. */
const BURST_REACH = 170;

/** All that they do in this tick. The dead ones leave the list. */
export function autumnBumps(state: GameState, events: SimEvent[]): void {
  const dead = new Set<Enemy>();
  const strike: Strike = (enemy, damage) => {
    if (!dead.has(enemy) && hurt(state, enemy, damage, events)) dead.add(enemy);
  };
  admiralBumps(state, strike, events);
  acornBowls(state, strike, events);
  growBranches(state);
  if (state.attacks.wintermoth.stars.length > 0) {
    moveStars(state, events);
    breakStars(state, strike, events);
  }
  if (dead.size > 0) state.enemies = state.enemies.filter((enemy) => !dead.has(enemy));
}

type Strike = (enemy: Enemy, damage: number) => void;

const isFree = (admiral: Admiral) =>
  admiral.state !== "waiting" && admiral.state !== "spinning" && admiral.bumpRest <= 0;

/** Two red admirals that touch spin away from each other and scatter drops. */
function admiralBumps(state: GameState, strike: Strike, events: SimEvent[]): void {
  const admirals = state.enemies.filter(isAdmiral);
  admirals.forEach((one, index) => {
    for (const other of admirals.slice(index + 1)) {
      if (!isFree(one)) return;
      if (!isFree(other)) continue;
      const dx = other.x - one.x;
      const dy = other.y - one.y;
      const far = Math.hypot(dx, dy);
      if (far > BUMP.reach) continue;
      const wild = one.state === "whizzing" || other.state === "whizzing";
      const first = Math.atan2(dy, dx);
      const pairOf = [
        { admiral: one, way: first + Math.PI },
        { admiral: other, way: first },
      ];
      for (const { admiral, way } of pairOf) {
        admiral.speedX = Math.cos(way) * BUMP.push;
        admiral.speedY = Math.sin(way) * BUMP.push;
        admiral.rowLeft = 0;
        admiral.bumpRest = ticksOf(BUMP.restSeconds);
        setState(admiral, "spinning");
        scatterReel(state, admiral, wild ? BUMP.fewDrops : BUMP.drops, way);
        if (wild) strike(admiral, BUMP.damage);
      }
      events.push({ type: "admiral-bump", x: one.x + dx / 2, y: one.y + dy / 2 });
    }
  });
}

/** An acorn that rolls fast bowls over the first enemy that it touches. */
function acornBowls(state: GameState, strike: Strike, events: SimEvent[]): void {
  for (const weevil of state.enemies.filter(isAcornWeevil)) {
    if (weevil.state !== "rolling" || !isOnAcorn(weevil)) continue;
    if (Math.hypot(weevil.speedX, weevil.speedY) < ACORN.bowlSpeed) continue;
    const pin = state.enemies.find(
      (enemy) =>
        enemy !== weevil &&
        enemy.id !== weevil.bowled &&
        enemy.state !== "waiting" &&
        isReachable(enemy) &&
        Math.hypot(enemy.x - weevil.x, enemy.y - weevil.y) < ACORN.radius + targetRadiusOf(enemy),
    );
    if (pin === undefined) continue;
    weevil.bowled = pin.id;
    events.push({ type: "weevilacorn-bowl", x: (pin.x + weevil.x) / 2, y: (pin.y + weevil.y) / 2 });
    if (isAcornWeevil(pin)) bowlWeevil(weevil, pin, events);
    strike(pin, ACORN.bowl);
  }
}

/** A weevil that an acorn hits: it falls on its back, or its own acorn takes the push. */
function bowlWeevil(weevil: AcornWeevil, pin: AcornWeevil, events: SimEvent[]): void {
  if (!isOnAcorn(pin)) {
    topple(pin);
    return;
  }
  // As two billiard balls: the first one gives its speed to the second one.
  pin.speedX = weevil.speedX * 0.9;
  pin.speedY = weevil.speedY * 0.9;
  pin.bowled = weevil.id;
  weevil.speedX *= -0.35;
  weevil.speedY *= -0.35;
  setState(pin, "rolling");
  events.push({ type: "weevilacorn-roll", x: pin.x, y: pin.y });
}

/** The weapons of Seven and the splinters of the other stars break the stars. */
function breakStars(state: GameState, strike: Strike, events: SimEvent[]): void {
  const attack = state.attacks.wintermoth;
  const struck = new Set<IceStar>();
  const starAt = (shot: Point, radius: number) =>
    attack.stars.find(
      (star) =>
        !struck.has(star) &&
        Math.hypot(star.x - shot.x, star.y - shot.y) < starRadius(star) + radius,
    );
  const stops = (shot: Point, radius: number) => {
    const star = starAt(shot, radius);
    if (star !== undefined) struck.add(star);
    return star !== undefined;
  };
  state.seeds = state.seeds.filter((seed) => isFriendShot(seed) || !stops(seed, seed.radius));
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, FLUFF_RADIUS));
  for (const star of attack.stars) {
    if (star.fuse !== null) star.fuse -= 1;
    const { beam } = state;
    const inBeam =
      beam !== null &&
      star.y > beam.fromY &&
      star.y < beam.toY &&
      Math.abs(star.x - beam.x) < starRadius(star) + beam.halfWidth;
    const inPuff = state.puffs.some(
      ({ x, y, radius }) => Math.hypot(star.x - x, star.y - y) < radius + starRadius(star) * 0.5,
    );
    const inBurst = state.specialBursts.some(
      ({ x, y, size }) => Math.hypot(star.x - x, star.y - y) < BURST_REACH * size,
    );
    if (inBeam || inPuff || inBurst || (star.fuse !== null && star.fuse <= 0)) struck.add(star);
  }
  if (struck.size === 0) return;
  attack.stars = attack.stars.filter((star) => !struck.has(star));
  for (const star of struck) shatter(state, star, strike, events);
}

/** The splinters of a star hurt the enemies around it, and light the fuse of the stars there. */
function shatter(state: GameState, star: IceStar, strike: Strike, events: SimEvent[]): void {
  const { reach, damage } = splintersOfStar(star);
  events.push({ type: "icestar-break", x: star.x, y: star.y, reach });
  for (const enemy of state.enemies) {
    if (enemy.state === "waiting" || !isReachable(enemy)) continue;
    if (Math.hypot(enemy.x - star.x, enemy.y - star.y) < reach + targetRadiusOf(enemy))
      strike(enemy, damage);
  }
  for (const other of state.attacks.wintermoth.stars) {
    if (Math.hypot(other.x - star.x, other.y - star.y) < reach)
      other.fuse ??= ticksOf(SPLINTERS.fuseSeconds);
  }
}
