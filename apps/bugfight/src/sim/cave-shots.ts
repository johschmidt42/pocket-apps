import type { Circle, Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import { distanceOf } from "./geometry.ts";
import type { GameState } from "./state.ts";

// The shots of Seven on the things of the hazard levels of the cave. The things are no enemies: each level gives a list of
// what a stone can hit now.

/** A thing that Seven can shoot: where it is, and what a hit does. */
export type CaveTarget = Circle & { hit: (damage: number, at: Point) => void };

/** The damage of the burst of a special weapon on a thing, and its reach for a burst of the size 1. */
const BURST = { damage: 400, reach: 130 };
/** The damage of the burning glass in a second. */
const BEAM = 300;
const FLUFF = 8;

/**
 * The stones, the fluff, the beam and the special weapons of Seven for one tick. A stone is gone at its hit. The list is
 * read again for each shot: a hit can change it. `friends`: the shots of the little firefly count too.
 */
export function shotsOnCaveThings(
  state: GameState,
  targets: () => readonly CaveTarget[],
  friends: boolean,
): void {
  if (targets().length === 0) return;
  const hits = (shot: Point, size: number, damage: number): boolean => {
    const target = targets().find((one) => distanceOf(one, shot) < one.radius + size);
    target?.hit(damage, { x: shot.x, y: shot.y });
    return target !== undefined;
  };
  state.seeds = state.seeds.filter(
    (seed) => (!friends && isFriendShot(seed)) || !hits(seed, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !hits(fluff, FLUFF, fluff.damage));
  for (const burst of state.specialBursts)
    for (const target of targets())
      if (distanceOf(target, burst) < BURST.reach * burst.size + target.radius)
        target.hit(BURST.damage, target);
  const { beam } = state;
  if (beam === null) return;
  const inBeam = targets().find(
    ({ x, y, radius }) => Math.abs(x - beam.x) < radius && y > beam.fromY && y < beam.toY,
  );
  inBeam?.hit(BEAM * TICK_SECONDS, inBeam);
}

/** True if a shot of this size touches one of the things: a special shot bursts there. */
export function touchesCaveTarget(
  targets: readonly CaveTarget[],
  shot: Point,
  size: number,
): boolean {
  return targets.some((one) => distanceOf(one, shot) < one.radius + size);
}
