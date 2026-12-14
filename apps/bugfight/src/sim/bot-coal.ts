import { SEED_SHOOTER } from "../content/weapons.ts";
import { isRock, lumpBodyOf, lumpsOf } from "./coal-lumps.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Lump } from "./state.ts";

// What the bot does in the level of the coal chute: it breaks the small lumps first and then the next big one, it looks a
// moment ahead and flies where no lump rolls, and it fetches the fossils.

/** The bot flies at this height, when nothing is in its way. */
const HEIGHT = -270;
/** It looks at these times ahead, in seconds. */
const LOOK = [0.08, 0.2, 0.36, 0.56, 0.8];
/** It wants this much room to each lump. */
const ROOM = 58;
const WAYS = 16;

/** Something that can hit Seven: its place, its speed and its radius. */
type Threat = Point & { speedX: number; speedY: number; radius: number };

/** The places at which a lump is worth a stone: the small ones first, a big one only when the field is nearly clear. */
function worthOf(lump: Lump, few: boolean): number {
  if (isRock(lump) || lump.freshTicks > 20 || lump.y > FIELD.height / 2 - 10) return -1;
  const low = 1 - (lump.y + FIELD.height / 2) / FIELD.height;
  const size = lump.stuff === "coal" ? lump.size : "middle";
  const first = { small: 1.1, middle: 1, big: few ? 0.8 : 0.35, block: 0.5 }[size];
  return first + low * 1.3 + (lump.fossil === null ? 0 : 0.25);
}

/** The x at which a stone from this height meets a lump. */
function meetX(lump: Lump, fromY: number): number {
  const seconds = Math.max(lump.y - fromY, 0) / SEED_SHOOTER.speed;
  return lump.x + lump.speedX * seconds;
}

/** How dangerous the way to a place is: how near the lumps come on it. */
function dangerOf(from: Point, way: Point, speed: number, threats: readonly Threat[]): number {
  let danger = 0;
  for (const seconds of LOOK) {
    const x = clamp(from.x + way.x * speed * seconds, -770, 770);
    const y = clamp(from.y + way.y * speed * seconds, -420, 420);
    for (const threat of threats) {
      const far = Math.hypot(
        threat.x + threat.speedX * seconds - x,
        threat.y + threat.speedY * seconds - y,
      );
      const room = far - threat.radius - PLAYER_HIT_RADIUS;
      if (room < ROOM) danger += ((ROOM - room) / ROOM) ** 2 * (room < 0 ? 8 : 1) * (1.2 - seconds);
    }
  }
  return danger;
}

/**
 * Where the bot flies in the level of the coal chute, and if it fires. Undefined in other levels. `speed`: the speed of
 * the bot.
 */
export function clearCoal(
  state: GameState,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  if (state.wave.coal === undefined) return undefined;
  const { player } = state;
  const lumps = lumpsOf(state);
  const threats: Threat[] = [
    ...lumps.map((lump) => ({ ...lump, radius: lumpBodyOf(lump).radius * 0.8 })),
    ...state.drops,
  ];
  const few = lumps.filter(({ stuff }) => stuff === "coal").length < 5;
  const target = lumps
    .filter(({ y }) => y > player.y + 40)
    .map((lump) => ({
      lump,
      worth: worthOf(lump, few) - Math.abs(meetX(lump, player.y) - player.x) / 620,
    }))
    .filter(({ worth }) => worth > -0.9)
    .toSorted((one, other) => other.worth - one.worth)[0]?.lump;
  const treasure = [
    ...state.attacks.lump.slabs,
    ...state.loot.filter((piece) => distanceOf(piece, player) < 260),
  ].toSorted((one, other) => distanceOf(one, player) - distanceOf(other, player))[0];
  const goal = treasure ?? {
    x: target === undefined ? player.x * 0.6 : meetX(target, player.y),
    y: HEIGHT,
  };
  let best = { x: 0, y: 0 };
  let least = Infinity;
  for (let index = 0; index <= WAYS; index++) {
    const turn = (index / WAYS) * 2 * Math.PI;
    const way = index === WAYS ? { x: 0, y: 0 } : { x: Math.cos(turn), y: Math.sin(turn) };
    const near = { x: player.x + way.x * 60, y: player.y + way.y * 60 };
    const cost = dangerOf(player, way, speed, threats) * 900 + distanceOf(near, goal);
    if (cost >= least) continue;
    least = cost;
    best = way;
  }
  const close = distanceOf(goal, player);
  // Near its goal it makes small steps, but not when a lump comes.
  const calm = dangerOf(player, { x: 0, y: 0 }, speed, threats) === 0;
  const step = best.x === 0 && best.y === 0 ? 0 : calm ? Math.min(60, Math.max(close, 4)) : 60;
  const inLine = lumps.some(
    (lump) =>
      !isRock(lump) &&
      lump.freshTicks < 30 &&
      lump.y > player.y + 20 &&
      lump.y < FIELD.height / 2 &&
      Math.abs(meetX(lump, player.y) - player.x) < lumpBodyOf(lump).radius + 4,
  );
  return { x: player.x + best.x * step, y: player.y + best.y * step, fire: inLine };
}
