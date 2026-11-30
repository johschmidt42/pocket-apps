import { nextWeapon } from "../content/weapons.ts";
import { moveDrops, moveEnemies } from "./enemies.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { movePuffs, spray } from "./gas.ts";
import { beamHits, blastHits, checkWon, fluffHits, gasHits, playerHits, seedHits } from "./hits.ts";
import { heatLens } from "./lens.ts";
import { blow, moveFluffs } from "./dandelion.ts";
import type { Input } from "./input.ts";
import { moveLoot } from "./loot.ts";
import { moveSeeds, shoot } from "./seeds.ts";
import { moveCocoons } from "./cocoons.ts";
import { fireSpecial, moveSpecials, specialHits } from "./specials.ts";
import { PLAYER_MARGIN, type GameState } from "./state.ts";
import { moveStink } from "./stink.ts";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Calculates one tick. Changes `state` in place. Returns what happened in this tick. */
export function step(state: GameState, input: Input): SimEvent[] {
  const events: SimEvent[] = [];
  const { player } = state;
  // The bursts of the last tick are over.
  state.blasts.length = 0;
  state.specialBursts.length = 0;
  // A dead Seven does not move and does not use his weapon.
  const alive = state.over !== "lost";
  if (alive) {
    const maxX = FIELD.width / 2 - PLAYER_MARGIN;
    const maxY = FIELD.height / 2 - PLAYER_MARGIN;
    player.x = clamp(player.x + input.moveX, -maxX, maxX);
    player.y = clamp(player.y + input.moveY, -maxY, maxY);
    if (input.weapon === "next") player.weapon = nextWeapon(player.weapon, player.primary);
    if (input.weapon === "primary") player.weapon = player.primary;
    if (input.weapon === "spray") player.weapon = "spray";
  }
  movePuffs(state);
  moveSeeds(state);
  moveFluffs(state);
  // The weapon that Seven does not use fills again in this time.
  const fires = alive && input.fire;
  spray(state, fires && player.weapon === "spray", events);
  shoot(state, fires && player.weapon === "seeds", events);
  heatLens(state, fires && player.weapon === "lens", events);
  blow(state, fires && player.weapon === "dandelion", events);
  moveSpecials(state);
  fireSpecial(state, alive && input.special, events);
  moveCocoons(state, events);
  moveEnemies(state, events);
  moveDrops(state);
  moveStink(state, events);
  gasHits(state, events);
  seedHits(state, events);
  fluffHits(state, events);
  beamHits(state, events);
  // A rocket can kill a caterpillar: its burst comes in the same tick.
  specialHits(state, events);
  blastHits(state, events);
  checkWon(state, events);
  moveLoot(state, events);
  playerHits(state, events);
  state.tick += 1;
  return events;
}
