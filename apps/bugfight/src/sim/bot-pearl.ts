import { distanceOf } from "./geometry.ts";
import { PEARL } from "../content/pearl.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { EDGE, landingAt, offBack, touchOf } from "./pearl-physics.ts";
import { boxOf, isBreakable, tilesOf } from "./pearl-plants.ts";
import { backOf, pearlsOf } from "./pearl.ts";
import type { GameState, Pearl } from "./state.ts";

// What the bot does in the level of the water pearl: it flies under the pearl that falls first and turns it to the plants
// that are worth the most. In between, it fetches pollen and gifts, and it gets out of the way of the midges.

/** The bot flies at this height. */
const HEIGHT = -262;
/** It is under a pearl this long before it lands. */
const EARLY_SECONDS = 0.1;
/** It tries these places of its back, from its left edge (-1) to its right edge (1). */
const OFFSETS = [-0.75, -0.5, -0.28, -0.1, 0.1, 0.28, 0.5, 0.75];
/** Nearer than this, a midge is a danger. */
const MIDGE_KEEP = 78;
/** The step of the look ahead along the way of a pearl, and its length. */
const LOOK = { step: 16, most: 90 };

/** How good the way of a pearl from this place is: what it would hit first. */
function worthOf(state: GameState, from: Point, way: Point): number {
  const length = Math.hypot(way.x, way.y);
  let stepX = (way.x / length) * LOOK.step;
  const stepY = (way.y / length) * LOOK.step;
  const tiles = tilesOf(state).filter(({ state: now }) => now === "resting");
  const at = { ...from };
  for (let step = 0; step < LOOK.most; step++) {
    at.x += stepX;
    at.y += stepY;
    if (Math.abs(at.x) > EDGE.side) stepX = -stepX;
    if (at.y > EDGE.top) return 0.2;
    const hit = tiles.find((tile) => touchOf(at, PEARL.ball.radius, boxOf(tile)) !== null);
    if (hit !== undefined)
      return isBreakable(hit) ? 1 + hit.grains * 0.4 + hit.gifts.length * 0.5 : 0.1;
  }
  return 0;
}

/** The pearl that falls first, with the place where it meets the bot. */
function nextLanding(
  state: GameState,
  y: number,
): { pearl: Pearl; x: number; seconds: number } | null {
  return (
    pearlsOf(state)
      .flatMap((pearl) => {
        const landing = pearl.state === "bouncing" ? landingAt(pearl, y) : null;
        return landing === null ? [] : [{ pearl, ...landing }];
      })
      .toSorted((one, other) => one.seconds - other.seconds)[0] ?? null
  );
}

/**
 * Where the bot flies in the level of the water pearl, and if it fires. Undefined in other levels. `speed`: the speed of
 * the bot.
 */
export function playPearl(
  state: GameState,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  if (state.wave.pearl === undefined) return undefined;
  const { player } = state;
  const back = backOf(state);
  const wide = back.halfX + back.round + PEARL.ball.radius;
  const meetY = player.y + PEARL.back.round * 0.8 + PEARL.ball.radius;
  const landing = nextLanding(state, meetY);
  const want = { x: player.x, y: HEIGHT };
  let seconds = Infinity;
  if (landing !== null) {
    const { pearl, x } = landing;
    seconds = landing.seconds - EARLY_SECONDS;
    const old = { x: pearl.speedX, y: pearl.speedY };
    const best = OFFSETS.map((offset) => ({
      offset,
      worth: worthOf(state, { x, y: meetY }, offBack(offset, old, 1)) - Math.abs(offset) * 0.15,
    })).toSorted((one, other) => other.worth - one.worth)[0];
    want.x = x - (best?.offset ?? 0) * wide;
  } else {
    // A pearl that flies up comes down somewhere near.
    const rising = pearlsOf(state)[0];
    if (rising !== undefined) want.x = rising.x * 0.7;
  }
  // Pollen and gifts on the way, if there is time to be back.
  const errand = [...state.attacks.pearl.gifts, ...state.loot]
    .filter(
      (thing) =>
        distanceOf(thing, player) + distanceOf(thing, want) <
        (Math.min(seconds, 1.6) - 0.05) * speed,
    )
    .toSorted((one, other) => distanceOf(one, player) - distanceOf(other, player))[0];
  const goal = errand === undefined ? want : { x: errand.x, y: Math.min(errand.y, 60) };
  const midge = state.enemies.find(
    (enemy) => enemy.kind === "dancemidge" && distanceOf(enemy, player) < MIDGE_KEEP,
  );
  if (midge !== undefined && seconds > 0.3) {
    goal.x = player.x + (player.x >= midge.x ? 150 : -150);
    goal.y = player.y - 40;
  }
  const above = (thing: Point, reach: number) =>
    thing.y > player.y && Math.abs(thing.x - player.x) < reach;
  const lost = landing !== null && Math.abs(want.x - player.x) / speed > landing.seconds + 0.1;
  const pearlAbove = pearlsOf(state).some((pearl) => above(pearl, 44));
  const aimed = state.enemies.some((enemy) => enemy.kind !== "pearl" && above(enemy, 44));
  const edge = FIELD.width / 2 - 34;
  return {
    x: Math.min(Math.max(goal.x, -edge), edge),
    y: goal.y,
    fire: pearlAbove ? lost : aimed,
  };
}
