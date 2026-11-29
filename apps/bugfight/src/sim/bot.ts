import { CATERPILLAR } from "../content/enemies.ts";
import { isFusing } from "./caterpillars.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Input } from "./input.ts";
import type { GameState } from "./state.ts";

/** The speed of the bot in field units per second. A person with a mouse is much faster. */
const SPEED = 700;
/** The bot flies at this height with the "Kernspucker". Its stones reach each row from here. */
const HEIGHT = -140;
/** With the gas, the bot flies this far under the lowest enemy of its column: the gas has a short reach. */
const GAS_DISTANCE = 230;
/** Two enemies are in the same column if their x places differ by less than this. */
const COLUMN_WIDTH = 60;
/** The bot gets out of the way of a mosquito whose path passes nearer than this. */
const DODGE_DISTANCE = 90;
/** The bot moves this far to the side of the path of a mosquito, or away from a caterpillar that swells. */
const DODGE_STEP = 150;
/** The bot keeps this distance to the circle of a burst. */
const BLAST_MARGIN = 40;

/**
 * A simple written player. The tests use it to check that a wave is possible,
 * and the address `?bot` lets it play in the browser.
 * It flies under the nearest enemy, sprays in bursts, and moves away from drops, from the path of a mosquito
 * and from a caterpillar that swells.
 */
export function createBot(): (state: GameState) => Input {
  /** True while the bot waits for the tank. */
  let resting = false;
  return (state) => {
    const { player } = state;
    if (player.pressure < 0.12) resting = true;
    if (player.pressure > 0.7) resting = false;

    const targets = state.enemies.filter((enemy) => enemy.state !== "waiting");
    let wantX = player.x;
    let wantY = HEIGHT;
    let nearest = Infinity;
    for (const enemy of targets) {
      const distance = Math.abs(enemy.x - player.x);
      if (distance < nearest) {
        nearest = distance;
        wantX = enemy.x;
      }
      // An enemy on its way in comes near: go down, out of its way.
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < 110) wantY = HEIGHT - 200;
    }
    const aimed = nearest < 50;
    if (player.weapon === "spray" && wantY === HEIGHT) {
      const column = targets.filter((enemy) => Math.abs(enemy.x - wantX) < COLUMN_WIDTH);
      const lowest = Math.min(...column.map((enemy) => enemy.y));
      if (Number.isFinite(lowest)) wantY = lowest - GAS_DISTANCE;
    }

    // A drop over the bot: go to the side.
    for (const drop of state.drops) {
      const above = drop.y - player.y;
      if (above > -20 && above < 240 && Math.abs(drop.x - player.x) < 50) {
        wantX = drop.x + (player.x >= drop.x ? 95 : -95);
      }
    }

    // A mosquito that blinks or stings: go to the side of its path. The nearest mosquito on its path comes first.
    let nearestAhead = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.kind !== "mosquito") continue;
      if (enemy.state !== "warning" && enemy.state !== "diving") continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const ahead = dx * enemy.aimX + dy * enemy.aimY;
      const across = dy * enemy.aimX - dx * enemy.aimY;
      if (ahead > 0 && ahead < nearestAhead && Math.abs(across) < DODGE_DISTANCE) {
        nearestAhead = ahead;
        const away = across >= 0 ? 1 : -1;
        wantX = player.x - enemy.aimY * away * DODGE_STEP;
        wantY = player.y + enemy.aimX * away * DODGE_STEP;
      }
    }

    // A caterpillar that swells: get out of the circle of its burst, straight away from it.
    for (const enemy of state.enemies) {
      if (!isFusing(enemy)) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      if (distance < CATERPILLAR.blastRadius + BLAST_MARGIN) {
        const away = distance < 1 ? { x: 1, y: 0 } : { x: dx / distance, y: dy / distance };
        wantX = player.x + away.x * DODGE_STEP;
        wantY = player.y + away.y * DODGE_STEP;
      }
    }

    const most = SPEED * TICK_SECONDS;
    const dx = wantX - player.x;
    const dy = wantY - player.y;
    const distance = Math.hypot(dx, dy);
    const part = distance > most ? most / distance : 1;
    return {
      moveX: dx * part,
      moveY: dy * part,
      fire: aimed && !resting,
      weapon: null,
    };
  };
}
