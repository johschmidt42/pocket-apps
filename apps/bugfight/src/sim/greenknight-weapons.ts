import { GREEN_KNIGHT as BOSS } from "../content/greenknight.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { isInField } from "./greenknight-body.ts";
import { random } from "./random.ts";
import type { Drop, DropLook, GameState, GreenKnight } from "./state.ts";

// The shots of the Green Knight: the rings of seeds of a landing, the seeds that his feet throw up in a ride, and the fences of
// his song. Also the cracks in the disc. See `GREEN_KNIGHT` in `content/greenknight.ts`.

const { leap: LEAP, song: SONG, crack: CRACK, ride: RIDE } = BOSS;

/** A shot starts this far out of the field, at most: farther out, the sim takes it away. */
const OUTSIDE = 34;

function shot(at: Point, way: Point, speed: number, radius: number, look: DropLook): Drop {
  return {
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    ...{ speedX: way.x * speed, speedY: way.y * speed },
    radius,
    look,
  };
}

/** One ring of seeds around the place of his landing. Seven is always in one of its gaps. `turned`: the ring is turned a little. */
export function throwRing(state: GameState, boss: GreenKnight): void {
  const { ringX, ringY } = boss;
  const atSeven = Math.atan2(state.player.y - ringY, state.player.x - ringX);
  const apart = (2 * Math.PI) / LEAP.gaps;
  // Seven is a little off the middle of his gap: he must move.
  const first = atSeven + (random(state) - 0.5) * LEAP.gap * 0.8;
  for (let number = 0; number < LEAP.seeds; number++) {
    const angle = first + ((number + 0.5) / LEAP.seeds) * 2 * Math.PI;
    const turns = (angle - first) / apart;
    if (Math.abs(turns - Math.round(turns)) * apart < LEAP.gap / 2) continue;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    const at = { x: ringX + way.x * 50, y: ringY + way.y * 50 };
    if (isInField(at, -OUTSIDE))
      state.drops.push(shot(at, way, LEAP.seedSpeed, LEAP.seedRadius, "knightseed"));
  }
}

/** The disc cracks where he landed. With too many cracks, the oldest one is gone. */
export function crackDisc(boss: GreenKnight): void {
  boss.cracks.push({ x: boss.x, y: boss.y, ticks: ticksOf(CRACK.seconds) });
  if (boss.cracks.length > CRACK.most) boss.cracks.shift();
}

/** The cracks for one tick: they close again. */
export function healCracks(boss: GreenKnight): void {
  for (const crack of boss.cracks) crack.ticks -= 1;
  boss.cracks = boss.cracks.filter(({ ticks }) => ticks > 0);
}

/** In a ride, his feet throw up a pair of seeds: one to each side of his lane. */
export function throwSpurs(state: GameState, boss: GreenKnight): void {
  if (!isInField(boss)) return;
  for (const side of [-1, 1]) {
    const way = { x: -boss.aimY * side, y: boss.aimX * side };
    const at = { x: boss.x + way.x * 40, y: boss.y + way.y * 40 };
    state.drops.push(shot(at, way, RIDE.spurSpeed, LEAP.seedRadius, "knightseed"));
  }
}

/** The places of the shots of a fence, from one edge to the other, without its gate. */
export function fencePlaces(length: number, gate: number): number[] {
  const count = Math.floor(length / SONG.apart);
  return Array.from(
    { length: count },
    (_, number) => (number + 0.5) * SONG.apart - (count * SONG.apart) / 2,
  ).filter((place) => Math.abs(place - gate) >= SONG.gate / 2);
}

/** The gate of the next fence from the top: a way from the last gate, and in the field. */
function nextGate(state: GameState, boss: GreenKnight): number {
  const edge = FIELD.width / 2 - 150;
  const way = SONG.shift * (0.45 + 0.55 * random(state));
  // It goes back to the middle more often than away from it.
  const side = random(state) < 0.5 - (0.4 * boss.gate) / edge ? 1 : -1;
  return clamp(boss.gate + side * way, -edge, edge);
}

/** He sings the next fence: from the top, or from a side. */
export function singFence(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const { fenceSpeed, crossed } = BOSS.phases[boss.phase];
  const { player } = state;
  if (crossed && boss.fired % 2 === 1) {
    const from = boss.fired % 4 === 1 ? -1 : 1;
    const gate = clamp(player.y + (random(state) - 0.5) * 200, SONG.low, SONG.high);
    const x = from * (FIELD.width / 2 + OUTSIDE);
    for (const y of fencePlaces(FIELD.height, gate))
      state.drops.push(
        shot({ x, y }, { x: -from, y: 0 }, fenceSpeed * 1.15, SONG.radius, "knightsound"),
      );
  } else {
    boss.gate =
      boss.fired === 0
        ? clamp(player.x + (random(state) - 0.5) * 360, -600, 600)
        : nextGate(state, boss);
    const y = FIELD.height / 2 + OUTSIDE;
    for (const x of fencePlaces(FIELD.width, boss.gate))
      state.drops.push(shot({ x, y }, { x: 0, y: -1 }, fenceSpeed, SONG.radius, "knightsound"));
  }
  boss.fired += 1;
  events.push({ type: "greenknight-chirp", x: boss.x, y: boss.y });
}
