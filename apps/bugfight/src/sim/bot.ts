import { BEETLE, CATERPILLAR } from "../content/enemies.ts";
import type { WeaponName } from "../content/weapons.ts";
import { hasPlates } from "./beetles.ts";
import { isFusing } from "./caterpillars.ts";
import { isArmored, isOpenEarwig } from "./earwigs.ts";
import { attacksInLine } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Input } from "./input.ts";
import { dodgeWasps, leaveSwarm } from "./bot-wasps.ts";
import type { Enemy, GameState } from "./state.ts";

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
/** The bot keeps this distance to a beetle that is stuck or climbs back. */
const BEETLE_DISTANCE = 150;

/**
 * The weapon for a target. The armor of an earwig takes most of the force of a stone: for it, the bot takes the gas. The gas
 * cannot crack the armor of a beetle: for it, the bot takes the stones. Else it keeps its own weapon.
 */
function weaponFor(target: Enemy | undefined, own: WeaponName): WeaponName {
  if (target?.kind === "earwig" && isArmored(target)) return "spray";
  // A beetle: with armor, the gas cannot crack it. Without armor, the bot keeps away from its thrusts, out of
  // the reach of the gas. Both times, the bot takes the stones.
  if (target?.kind === "beetle") return "seeds";
  // A bombardier floats high and shoots far: the short gas does not reach it.
  if (target?.kind === "bombardier") return "seeds";
  // A nest has many hit points: the gas is weak against one hard enemy.
  if (target?.kind === "nest") return "seeds";
  return own;
}

/**
 * A simple written player. The tests use it to check that a wave is possible,
 * and the address `?bot` lets it play in the browser.
 * It flies under the nearest enemy, sprays in bursts, and moves away from drops, from the path of a mosquito or
 * a beetle, from a caterpillar that swells and from the line of an earwig. It gets away from the wasps (see
 * `bot-wasps.ts`). It changes the weapon for an enemy with armor.
 */
export function createBot(): (state: GameState) => Input {
  /** True while the bot waits for the tank. */
  let resting = false;
  /** The weapon at the start. The bot changes it only for an enemy with armor. */
  let own: WeaponName | null = null;
  return (state) => {
    const { player } = state;
    own ??= player.weapon;
    if (player.pressure < 0.12) resting = true;
    if (player.pressure > 0.7) resting = false;

    // The bot does not follow an earwig that sweeps across the field: it only gets out of its line.
    const targets = state.enemies.filter(
      (enemy) => enemy.state !== "waiting" && !isOpenEarwig(enemy),
    );
    let wantX = player.x;
    let wantY = HEIGHT;
    let nearest = Infinity;
    let target: Enemy | undefined;
    for (const enemy of targets) {
      const distance = Math.abs(enemy.x - player.x);
      if (distance < nearest) {
        nearest = distance;
        wantX = enemy.x;
        target = enemy;
      }
      // An enemy on its way in comes near: go down, out of its way.
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < 110) wantY = HEIGHT - 200;
    }
    const weapon = weaponFor(target, own);
    const aimed = nearest < 50;
    if (weapon === "spray" && wantY === HEIGHT) {
      const column = targets.filter((enemy) => Math.abs(enemy.x - wantX) < COLUMN_WIDTH);
      const lowest = Math.min(...column.map((enemy) => enemy.y));
      if (Number.isFinite(lowest)) wantY = lowest - GAS_DISTANCE;
    }

    // A drop that flies at the bot: go to the side of its path. A drop of an ant falls straight down: then the
    // bot only moves to the left or the right.
    for (const drop of state.drops) {
      const speed = Math.hypot(drop.speedX, drop.speedY);
      if (speed === 0) continue;
      const along = { x: drop.speedX / speed, y: drop.speedY / speed };
      const dx = player.x - drop.x;
      const dy = player.y - drop.y;
      const ahead = dx * along.x + dy * along.y;
      const across = dx * along.y - dy * along.x;
      if (ahead > -20 && ahead < 240 && Math.abs(across) < 50) {
        // The bot goes to its own side of the path. Right on the path, it goes to the right.
        const side = across > 0 ? 1 : -1;
        // The point of the path that is nearest to the bot, and from there 95 units to the side.
        const nearX = drop.x + along.x * ahead;
        const nearY = drop.y + along.y * ahead;
        wantX = nearX + along.y * side * 95;
        if (along.x !== 0) wantY = nearY - along.x * side * 95;
      }
    }

    // A mosquito or a beetle that blinks or attacks: go to the side of its path. The nearest one on its path
    // comes first.
    let nearestAhead = Infinity;
    for (const enemy of state.enemies) {
      if (!attacksInLine(enemy)) continue;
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

    // The wasps: the bot keeps away from the swarm and the nest, and gets away from each wasp that hunts it.
    const fromSwarm = leaveSwarm(state, DODGE_STEP);
    if (fromSwarm !== undefined) ({ x: wantX, y: wantY } = fromSwarm);
    const fromWasps = dodgeWasps(state, { x: wantX, y: wantY }, DODGE_STEP);
    if (fromWasps !== undefined) ({ x: wantX, y: wantY } = fromWasps);

    // A caterpillar that swells, or a beetle that is stuck or climbs back near the bot: keep away from it,
    // straight away from it. The bot shoots the beetle from a distance.
    for (const enemy of state.enemies) {
      // An angry beetle thrusts too fast to dodge: while it attacks, the bot keeps out of the reach of its thrusts.
      const angry =
        enemy.kind === "beetle" &&
        (enemy.state === "warning" || enemy.state === "ramming") &&
        !hasPlates(enemy);
      const beetleNear =
        angry ||
        (enemy.kind === "beetle" && (enemy.state === "stuck" || enemy.state === "climbing"));
      if (!isFusing(enemy) && !beetleNear) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const beetleKeep = angry ? BEETLE.thrustReach + 80 : BEETLE_DISTANCE;
      const keep = beetleNear ? beetleKeep : CATERPILLAR.blastRadius + BLAST_MARGIN;
      if (distance < keep) {
        const away = distance < 1 ? { x: 1, y: 0 } : { x: dx / distance, y: dy / distance };
        wantX = player.x + away.x * DODGE_STEP;
        wantY = player.y + away.y * DODGE_STEP;
      }
    }

    // An earwig that crawls along its edge to the bot: go away from the edge, to the field.
    // An earwig that snaps or sweeps: get out of its line, down if there is room. When it passes over the bot,
    // its wings are open, and the stones hit it.
    for (const enemy of state.enemies) {
      if (enemy.kind !== "earwig") continue;
      const onItsStem = Math.abs(player.x - enemy.x) < COLUMN_WIDTH + 20;
      if (enemy.state === "crawling" && onItsStem && Math.abs(player.y - enemy.y) < 250) {
        wantX = enemy.x - enemy.side * DODGE_STEP;
      }
      if (isArmored(enemy)) continue;
      const passed = (player.x - enemy.x) * enemy.aimX < -40;
      // The bot stays out of the line until the earwig passed. Else it flies back into it.
      if (passed || Math.abs(player.y - enemy.y) > DODGE_STEP + 30) continue;
      const roomBelow = enemy.y - DODGE_STEP > -FIELD.height / 2 + 60;
      wantY = enemy.y + (roomBelow ? -DODGE_STEP : DODGE_STEP);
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
      weapon: weapon === player.weapon ? null : weapon,
    };
  };
}
