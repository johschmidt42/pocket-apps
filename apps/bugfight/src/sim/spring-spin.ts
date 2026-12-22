import { seedsOf, WHIRL_SPRING } from "../content/weapons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { takeShots } from "./enemy-shots.ts";
import type { SimEvent } from "./events.ts";
import { touch } from "./hits.ts";
import { hornFactor } from "./seeds.ts";
import type { GameState, SpecialBurst } from "./state.ts";
import { hasFeature, magazineOfPlayer } from "./upgrades.ts";

// PROTOTYPE (2026-12-21): the whirl spring, a special weapon (`WHIRL_SPRING` in `content/weapons.ts`). Seven spins one
// time and fires a full drum of stones all around him, one by one. Then his drum is empty: it fills again as after the
// last stone of a drum.

export const SPIN_TICKS = ticksOf(WHIRL_SPRING.spinSeconds);
/** Each this many stones of the spin make the sound of a shot: not each one, else the sounds pile up. */
const SOUND_EVERY = 3;

/** The spring lets go: Seven starts to spin. His drum is empty at once. A new spin takes the place of the old one. */
export function startSpin(
  state: GameState,
  { size, power }: SpecialBurst,
  events: SimEvent[],
): void {
  const { player } = state;
  const stones = magazineOfPlayer("seeds", player).rounds;
  state.springSpin = { age: 0, stones, fired: 0, size, power };
  const drum = player.gauges.seeds;
  drum.rounds = 0;
  drum.locked = true;
  drum.idleTicks = 0;
  events.push({ type: "drum-empty" });
}

/** The last step of the whirl spring: the spin sweeps the enemy shots and the stink bombs around Seven away. */
function sweepShots(state: GameState, size: number, events: SimEvent[]): void {
  const { x, y } = state.player;
  const radius = WHIRL_SPRING.sweepRadius * size;
  const gone = [
    ...takeShots(state, { x, y, radius }),
    ...state.stinkBombs.filter((bomb) => touch(bomb.x, bomb.y, x, y, radius)),
  ];
  state.stinkBombs = state.stinkBombs.filter((bomb) => !gone.includes(bomb));
  for (const shot of gone) events.push({ type: "shot-swept", x: shot.x, y: shot.y });
}

/** The spin for one tick: the stones that are due in this tick leave the barrel, in the turn of Seven now. */
export function moveSpin(state: GameState, events: SimEvent[]): void {
  const { springSpin: whirl, player } = state;
  if (whirl === null) return;
  whirl.age += 1;
  if (hasFeature(player, "spring")) sweepShots(state, whirl.size, events);
  const due = Math.min(Math.ceil((whirl.stones * whirl.age) / SPIN_TICKS), whirl.stones);
  const plain = seedsOf(player.level);
  for (; whirl.fired < due; whirl.fired += 1) {
    // The first stone flies straight up. The next ones follow to the right, around Seven.
    const turn = (2 * Math.PI * whirl.fired) / whirl.stones;
    state.seeds.push({
      x: player.x,
      y: player.y,
      prevX: player.x,
      prevY: player.y,
      speedX: Math.sin(turn) * WHIRL_SPRING.speed,
      speedY: Math.cos(turn) * WHIRL_SPRING.speed,
      radius: plain.radius * whirl.size,
      damage: plain.damage * hornFactor(player) * whirl.power,
      kind: "stone",
      pierce: 0,
      finale: false,
      spun: true,
      hit: [],
    });
    if (whirl.fired % SOUND_EVERY === 0) events.push({ type: "seed-shot" });
  }
  if (whirl.fired >= whirl.stones) state.springSpin = null;
}

/** The turn of Seven in his spin now, in radians: 0 without a spin. The picture turns him with it. */
export function spinOf(state: Pick<GameState, "springSpin">, alpha: number): number {
  const { springSpin: whirl } = state;
  if (whirl === null) return 0;
  const part = Math.min((whirl.age + alpha) / SPIN_TICKS, 1);
  return -2 * Math.PI * part;
}
