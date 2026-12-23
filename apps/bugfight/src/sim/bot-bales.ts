import { BALES } from "../content/bales.ts";
import { baleBody, baleStormOf, lanePart } from "./bales.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

// What the bot does among the rolling bales: it flies to a place that no bale rolls over, also none that the dust warns
// about, and it shoots at one end of the bale that comes next, so that the bale turns out of its lane.

/** The bot looks at the places so far apart, over the whole width of the field. */
const STEP = 30;
/** It wants this much room to a bale at each side. */
const ROOM = 26;
/** It looks so many seconds ahead. */
const AHEAD = 2.6;
const EDGE = 60;

/** Something that rolls down in a lane: where it is now, and how it moves. */
type Rolling = Point & { half: number; deep: number; speedX: number; speedY: number; from: number };

/** The bales, and those that the dust shows: they start later. */
function rollingOf(state: GameState): Rolling[] {
  const storm = baleStormOf(state);
  if (storm === null) return [];
  const room = PLAYER_HIT_RADIUS + ROOM;
  const bales = storm.bales.map(({ x, y, speedX, speedY, size }) => {
    const { wide, radius } = baleBody(size);
    return { ...{ x, y, speedX, speedY, from: 0 }, half: wide / 2 + room, deep: radius + room };
  });
  const lanes = storm.lanes.map((lane) => {
    const { wide, radius, speed } = baleBody(lane.size);
    return {
      ...{ x: lane.x, y: state.field.top + radius, speedX: 0, speedY: -speed },
      ...{ from: (1 - lanePart(lane)) * BALES.warn, half: wide / 2 + room, deep: radius + room },
    };
  });
  return [...bales, ...lanes];
}

/** How bad the way to the place `x` is: a bale on the way there or at the place, sooner is worse. */
function dangerAt(
  state: GameState,
  rolling: readonly Rolling[],
  x: number,
  y: number,
  speed: number,
): number {
  const { player } = state;
  const edge = state.field.right;
  let danger = 0;
  for (let ahead = 0; ahead <= AHEAD; ahead += 0.1) {
    const gone = speed * ahead;
    const far = Math.hypot(x - player.x, y - player.y);
    const part = far <= gone ? 1 : gone / far;
    const at = { x: player.x + (x - player.x) * part, y: player.y + (y - player.y) * part };
    for (const one of rolling) {
      const time = ahead - one.from;
      if (time < 0) continue;
      const bale = {
        x: clamp(one.x + one.speedX * time * 0.8, -edge, edge),
        y: one.y + one.speedY * time,
      };
      const inX = one.half - Math.abs(at.x - bale.x);
      const inY = one.deep - Math.abs(at.y - bale.y);
      if (inX > 0 && inY > 0) danger += (1 + Math.min(inX, inY) / 40) * (3.2 - ahead);
    }
  }
  return danger;
}

/** Where the bot wants to be among the bales, and if it fires. Undefined in other levels. */
export function fightBales(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire?: boolean }) | undefined {
  const rolling = rollingOf(state);
  if (state.wave.bales === undefined) return undefined;
  if (rolling.length === 0) return want;
  const { player, field } = state;
  const storm = baleStormOf(state);
  // The next bale in front of Seven that is still far away: the bot shoots at the end that is nearer to it.
  const target = storm?.bales
    .filter((bale) => bale.y > player.y + 260)
    .toSorted((one, other) => one.y - other.y)[0];
  // With enemies in the field, it turns the bale into them. Else it bursts the bale: it shoots at its middle.
  const enemies = state.enemies.some(({ guest, y }) => guest === true && y < field.top);
  const end = enemies ? (player.x < (target?.x ?? 0) ? -0.38 : 0.38) : 0;
  const aim = target === undefined ? want.x : target.x + end * baleBody(target.size).wide;
  const most = field.right - EDGE;
  let best = { x: player.x, y: want.y };
  let least = Infinity;
  for (let x = -most; x <= most; x += STEP) {
    const cost =
      dangerAt(state, rolling, x, want.y, speed) * 100 +
      Math.abs(x - aim) +
      Math.abs(x - player.x) * 0.2;
    if (cost >= least) continue;
    least = cost;
    best = { x, y: want.y };
  }
  const inLine = storm?.bales.some(
    (bale) => bale.y > player.y && Math.abs(bale.x - player.x) < baleBody(bale.size).wide / 2,
  );
  return inLine === true ? { ...best, fire: true } : best;
}
