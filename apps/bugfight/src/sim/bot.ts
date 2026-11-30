import { BEETLE, CATERPILLAR, STINK } from "../content/enemies.ts";
import { CHESTNUT_ROCKET, type WeaponName } from "../content/weapons.ts";
import { hasPlates } from "./beetles.ts";
import { isFusing } from "./caterpillars.ts";
import { isArmored, isOpenEarwig } from "./earwigs.ts";
import { attacksInLine } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Input } from "./input.ts";
import { dodgeWasps, leaveSwarm } from "./bot-wasps.ts";
import type { Enemy, GameState } from "./state.ts";
import { harmDistanceOf } from "./stink.ts";
import { isBiting } from "./weavers.ts";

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
/** The bot keeps this distance to the area of a stink cloud, and to the place where a stink bomb bursts. */
const STINK_MARGIN = 45;
/** In the stink, the bot looks for a way out in this many directions. */
const DIRECTIONS = 16;
/** The bot keeps this far to the side of the place where a weaver bites. */
const BITE_KEEP = 110;
/** In the stink, the bot keeps this far from the edges of the field, and this far from the body of an enemy. */
const EDGE_KEEP = 70;
const BODY_KEEP = 100;
/** The bot fires a chestnut rocket at a group of at least this many enemies, and then waits this time. */
const ROCKET_GROUP = 5;
const ROCKET_PAUSE_SECONDS = 6;

/**
 * The weapon for a target. The armor of an earwig takes most of the force of a stone or the heat of the lens: for it,
 * the bot takes the gas. For a beetle, a bombardier, a stink bug, a nest and an orb weaver, it takes its primary weapon.
 * Else it keeps its own weapon (the weapon at the start).
 */
function weaponFor(target: Enemy | undefined, own: WeaponName, primary: WeaponName): WeaponName {
  if (target?.kind === "earwig" && isArmored(target)) return "spray";
  // A beetle: with armor, the gas cannot crack it. Without armor, the bot keeps away from its thrusts, out of
  // the reach of the gas. Both times, the bot takes its primary weapon.
  if (target?.kind === "beetle") return primary;
  // A bombardier floats high and shoots far: the short gas does not reach it. A stink bug flies high too, and
  // under it, its puffs of stink come down.
  if (target?.kind === "bombardier" || target?.kind === "stinkbug") return primary;
  // A nest has many hit points: the gas is weak against one hard enemy.
  if (target?.kind === "nest") return primary;
  // A weaver sits behind its web: the stones and the beam open a hole in the web. The gas reaches it only from near,
  // where it bites.
  if (target?.kind === "weaver") return primary;
  return own;
}

/**
 * A simple written player. The tests use it to check that a wave is possible,
 * and the address `?bot` lets it play in the browser.
 * It flies under the nearest enemy, sprays in bursts, and moves away from drops, from the path of a mosquito or
 * a beetle, from a caterpillar that swells, from the line of an earwig and from the stink clouds. It gets away from the
 * wasps (see `bot-wasps.ts`) and from the bite of an orb weaver. It changes the weapon for some kinds of enemies (see
 * `weaponFor()`). While an orb weaver lives, it is the target: the bot shoots a hole into the web under it.
 * With `rockets`, it fires a chestnut rocket at a close group of enemies. Without it, it never uses the special
 * weapon: the play tests of each wave stay the same.
 */
export function createBot({ rockets = false }: { rockets?: boolean } = {}): (
  state: GameState,
) => Input {
  /** True while the bot waits for the tank. */
  let resting = false;
  /** The weapon at the start. The bot changes it only for some kinds of enemies (see `weaponFor()`). */
  let own: WeaponName | null = null;
  /** The ticks until the bot can fire the next rocket. */
  let rocketTicks = 0;
  return (state) => {
    const { player } = state;
    own ??= player.weapon;
    rocketTicks = Math.max(rocketTicks - 1, 0);
    const rocket =
      rockets &&
      rocketTicks === 0 &&
      player.special === "rocket" &&
      player.charges > 0 &&
      groupAhead(state) >= ROCKET_GROUP;
    if (rocket) rocketTicks = Math.round(ROCKET_PAUSE_SECONDS / TICK_SECONDS);
    if (player.pressure < 0.12) resting = true;
    if (player.pressure > 0.7) resting = false;

    // The bot does not follow an earwig that sweeps across the field: it only gets out of its line.
    const all = state.enemies.filter((enemy) => enemy.state !== "waiting" && !isOpenEarwig(enemy));
    // The weavers first: their webs protect the others. The bot does not follow a weaver that bites.
    const weavers = all.filter((enemy) => enemy.kind === "weaver" && !isBiting(enemy));
    const targets = weavers.length > 0 ? weavers : all;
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
    const weapon = weaponFor(target, own, player.primary);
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

    // An orb weaver that raises its front legs, drops or bites: keep to the side of its target.
    for (const enemy of state.enemies) {
      if (!isBiting(enemy)) continue;
      const bottom = enemy.state === "biting" ? enemy : { x: enemy.targetX, y: enemy.targetY };
      if (Math.abs(player.x - bottom.x) >= BITE_KEEP || Math.abs(player.y - bottom.y) > 150)
        continue;
      // To the side that has more room.
      const side = bottom.x > 0 ? -1 : 1;
      wantX = bottom.x + side * (BITE_KEEP + 40);
      wantY = player.y;
    }

    const away = awayFromStink(state, wantX, wantY);
    wantX = away.x;
    wantY = away.y;

    const most = SPEED * TICK_SECONDS;
    const dx = wantX - player.x;
    const dy = wantY - player.y;
    const distance = Math.hypot(dx, dy);
    const part = distance > most ? most / distance : 1;
    return {
      moveX: dx * part,
      moveY: dy * part,
      fire: aimed && !resting,
      weapon: weapon === player.weapon ? null : weapon === "spray" ? "spray" : "primary",
      special: rocket,
    };
  };
}

/**
 * The number of enemies that a chestnut rocket would hit now: the rocket bursts at the first enemy over Seven in its
 * reach, and its burst hits the enemies near that one.
 */
function groupAhead(state: GameState): number {
  const { player } = state;
  // An enemy on its way in flies too fast: when the rocket arrives, the group is gone.
  const settled = (enemy: Enemy) => enemy.state !== "waiting" && enemy.state !== "entering";
  let first: Enemy | undefined;
  for (const enemy of state.enemies) {
    if (!settled(enemy) || enemy.y < player.y) continue;
    const inLine = Math.abs(enemy.x - player.x) < CHESTNUT_ROCKET.radius + 20;
    const inReach = enemy.y - player.y < CHESTNUT_ROCKET.reach;
    if (inLine && inReach && (first === undefined || enemy.y < first.y)) first = enemy;
  }
  if (first === undefined) return 0;
  const { x, y } = first;
  return state.enemies.filter(
    (enemy) => settled(enemy) && Math.hypot(enemy.x - x, enemy.y - y) < CHESTNUT_ROCKET.blastRadius,
  ).length;
}

/** An area that the bot keeps out of: a stink cloud, or the place where a stink bomb bursts. */
type Zone = { x: number; y: number; keep: number };

/** The stink clouds and the places of the bursts of the stink bombs, each with the distance that the bot keeps. */
function stinkZones(state: GameState): Zone[] {
  const growing = (age: number) => age * TICK_SECONDS < STINK.growSeconds;
  return [
    // A young cloud still grows: the bot keeps away from its full size.
    ...state.clouds.map((cloud) => ({
      x: cloud.x,
      y: cloud.y,
      keep: harmDistanceOf(growing(cloud.age) ? cloud.size : cloud.radius, STINK_MARGIN),
    })),
    ...state.stinkBombs.map((bomb) => ({
      x: bomb.targetX,
      y: bomb.targetY,
      keep: harmDistanceOf(STINK.bomb.radius, STINK_MARGIN),
    })),
  ];
}

/** A place in a zone moves to the edge of the zone. Two rounds: a place that leaves one zone can land in the next. */
function outOfZones(zones: Zone[], x: number, y: number): { x: number; y: number } {
  let pointX = x;
  let pointY = y;
  for (let round = 0; round < 2; round++) {
    for (const zone of zones) {
      const distance = Math.hypot(pointX - zone.x, pointY - zone.y);
      if (distance >= zone.keep || distance < 1) continue;
      pointX = zone.x + ((pointX - zone.x) / distance) * zone.keep;
      pointY = zone.y + ((pointY - zone.y) / distance) * zone.keep;
    }
  }
  return { x: pointX, y: pointY };
}

/**
 * The point that the bot wants, out of the stink. If the bot or the wanted point is in the stink, or the way
 * between them passes through it, the bot looks at the points around itself. It takes the point with the least
 * danger (stink, the edges of the field, the bodies of the enemies) that is nearest to the wanted point.
 */
function awayFromStink(state: GameState, wantX: number, wantY: number): { x: number; y: number } {
  const zones = stinkZones(state);
  if (zones.length === 0) return { x: wantX, y: wantY };
  const { player } = state;
  const danger = (x: number, y: number): number => {
    let sum = 0;
    for (const zone of zones) sum += Math.max(zone.keep - Math.hypot(x - zone.x, y - zone.y), 0);
    sum += Math.max(Math.abs(x) - (FIELD.width / 2 - EDGE_KEEP), 0);
    sum += Math.max(Math.abs(y) - (FIELD.height / 2 - EDGE_KEEP), 0);
    for (const enemy of state.enemies) {
      if (enemy.state === "waiting") continue;
      sum += Math.max(BODY_KEEP - Math.hypot(x - enemy.x, y - enemy.y), 0);
    }
    return sum;
  };
  /** The danger at a point and on the way to it. */
  const dangerOfWay = (x: number, y: number): number =>
    danger(x, y) +
    danger((x + player.x) / 2, (y + player.y) / 2) +
    danger(x * 0.25 + player.x * 0.75, y * 0.25 + player.y * 0.75);
  if (dangerOfWay(wantX, wantY) === 0) return { x: wantX, y: wantY };

  const candidates = [outOfZones(zones, wantX, wantY)];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const reach of [0.5, 1, 2]) {
      candidates.push({
        x: player.x + Math.cos(angle) * DODGE_STEP * reach,
        y: player.y + Math.sin(angle) * DODGE_STEP * reach,
      });
    }
  }
  let best = candidates[0] ?? { x: wantX, y: wantY };
  let bestScore = Infinity;
  for (const candidate of candidates) {
    const score =
      dangerOfWay(candidate.x, candidate.y) * 1000 +
      Math.hypot(candidate.x - wantX, candidate.y - wantY);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}
