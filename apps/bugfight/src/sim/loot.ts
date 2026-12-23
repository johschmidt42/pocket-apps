import { TALISMAN } from "../content/talismans.ts";
import { clamp } from "./curves.ts";
import { DROPS } from "../content/drops.ts";
import { isLessonRunning } from "./lesson.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { LOOT } from "../content/tuning.ts";
import { catchDrop, hasFewSpots, needsCharge, pickDrop, pickHelp, pushDrop } from "./drops.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND, type Field } from "./field.ts";
import { bossKeepsPollen, lootersLeft, openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import {
  PLAYER_HIT_RADIUS,
  type DropLoot,
  type GameState,
  type Loot,
  type Player,
  type Pollen,
} from "./state.ts";

/** The number of grains of a new clump. Most clumps are one grain. A big clump is rare. */
function grainsOf(pick: number): number {
  let rest = pick;
  for (const [grains, share] of LOOT.clumps) {
    if (rest < share) return grains;
    rest -= share;
  }
  return 1;
}

/**
 * A clump of `grains` grains of pollen at this place, with this speed. In a level with a fixed sum of pollen, a clump
 * never has more grains than the level has left (`openGrains()`).
 */
function pushPollen(
  state: GameState,
  x: number,
  y: number,
  wanted: number,
  speed: { x: number; y: number },
): void {
  const grains = Math.min(wanted, openGrains(state));
  if (grains <= 0) return;
  state.dropped += grains;
  state.loot.push({
    kind: "pollen",
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: speed.x,
    speedY: speed.y,
    radius: LOOT.radius + (grains - 1) * LOOT.radiusPerGrain,
    grains,
    bounces: 0,
    restTicks: 0,
  });
}

/**
 * A dead enemy drops something at its place, but not each enemy: a drop (rare, `content/drops.ts`), or pollen (about
 * each fourth enemy). The settings "drops" and "pollen" of the round make them more or less often. While the steps of
 * a lesson run, no drop comes by chance: a lesson brings its own drop (the step "catch").
 *
 * In a level of the campaign, the sum of the pollen is fixed (`round.budget`): the enemies of a wave share its pollen,
 * and the last one drops the rest (`dropShare()`). In a boss fight, only the boss has pollen (`bossKeepsPollen()`).
 *
 * The random numbers: the fights use `random(state)` for the loot just as often as before the livelier pollen
 * (2026-12-10): the chance, the grains and the side of a clump. All other chance of the pollen comes from its own
 * generator (`lootDice`). Thus a change of the jumps of the pollen does not change the fights.
 */
export function dropLoot(state: GameState, x: number, y: number, events: SimEvent[]): void {
  const { rareSpots } = state.round;
  const clover = cloverOf(state.player);
  // In the campaign, more drops come while Seven has few spots.
  const drops =
    dropFactorOf(state) * (hasFewSpots(state.player, rareSpots) ? DROPS.fewSpots.chance : 1);
  // A drop comes by chance, and for sure after some enemies without one (bad luck protection).
  if (drops > 0 && !isLessonRunning(state)) {
    state.sinceDrop += 1;
    const roll = random(state);
    const comes =
      roll < DROPS.chance * drops || state.sinceDrop >= Math.round(DROPS.atLeastEvery / drops);
    if (comes) {
      state.sinceDrop = 0;
      pushDrop(state, pickDrop(state.player, random(state), state.round.rareSpots), x, y);
      // Without the clover, the chance would not have given this drop.
      if (clover > 1 && roll >= (DROPS.chance * drops) / clover && roll < DROPS.chance * drops) {
        events.push({ type: "talisman-worked", talisman: "clover", x, y });
      }
    }
    const charge = dropsCharge(state);
    if (charge) pushDrop(state, "charge", x, y);
    // An enemy with a drop has no pollen, but the last enemy of a wave still drops the rest of it.
    if ((comes || charge) && (state.round.budget === null || lootersLeft(state) > 0)) return;
  }
  dropPollenOf(state, x, y);
}

/** True if a dead enemy drops a charge of the special weapon: its own chance, only while Seven lacks one. */
function dropsCharge(state: GameState): boolean {
  if (!needsCharge(state.player)) return false;
  const { chance, atLeastEvery } = DROPS.charge;
  const drops = dropFactorOf(state);
  state.sinceCharge += 1;
  if (
    random(state.lootDice) >= chance * drops &&
    state.sinceCharge < Math.round(atLeastEvery / drops)
  ) {
    return false;
  }
  state.sinceCharge = 0;
  return true;
}

/** The pollen of a dead enemy: its share of a fixed sum, or a clump by chance. */
function dropPollenOf(state: GameState, x: number, y: number): void {
  if (state.round.budget !== null && !bossKeepsPollen(state)) {
    dropShare(state, x, y);
    return;
  }
  if (random(state) >= LOOT.chance * state.round.pollen) return;
  const grains = grainsOf(random(state));
  pushPollen(state, x, y, grains, popOf(random(state), random(state.lootDice)));
}

/** A sure drop, of a kind that Seven needs: help in a long boss fight. None in a game without drops. */
export function dropHelp(state: GameState, x: number, y: number): void {
  const { drops, rareSpots } = state.round;
  if (drops > 0) pushDrop(state, pickHelp(state.player, random(state.lootDice), rareSpots), x, y);
}

/** The grains of an average clump. */
const MEAN_GRAINS = LOOT.clumps.reduce((sum, [grains, share]) => sum + grains * share, 0);

/**
 * The share of a dead enemy of the pollen of its wave, in a level with a fixed sum: the open grains, divided by the
 * enemies that still can drop some. Most enemies drop nothing and some drop a clump, as in the free play, but on the
 * average just the share. Thus the pollen comes evenly, and the last enemy drops what is left: after the wave, all its
 * grains fell.
 */
function dropShare(state: GameState, x: number, y: number): void {
  const open = openGrains(state);
  const others = lootersLeft(state);
  if (others === 0) {
    dropClumps(state, x, y, open);
    return;
  }
  const share = open / (others + 1);
  const dice = random(state.lootDice);
  if (share >= MEAN_GRAINS) dropClumps(state, x, y, Math.floor(share + dice));
  else if (dice < share / MEAN_GRAINS) {
    dropPollen(state, x, y, grainsOf(random(state.lootDice)));
  }
}

/** Drops this many grains in clumps. */
export function dropClumps(state: GameState, x: number, y: number, grains: number): void {
  for (let rest = grains; rest > 0;) {
    const clump = Math.min(grainsOf(random(state.lootDice)), rest);
    dropPollen(state, x, y, clump);
    rest -= clump;
  }
}

/**
 * The speed of a new clump from two random numbers from 0 to 1: `side` for its way to a side, `up` for its jump up. Each
 * clump jumps at its own speed.
 */
function popOf(side: number, up: number): { x: number; y: number } {
  const [low, high] = LOOT.popRange;
  return {
    x: (side * 2 - 1) * LOOT.sideSpeed,
    y: LOOT.popSpeed * (low + (high - low) * up),
  };
}

/**
 * A dead enemy drops a clump of pollen for sure: an aphid of a lesson, a big raindrop. The clump pops up and flies to
 * a side, as the pollen of other enemies. `jump`: the part of this jump, for pollen that is easier to catch.
 */
export function dropPollen(state: GameState, x: number, y: number, grains: number, jump = 1): void {
  const pop = popOf(random(state.lootDice), random(state.lootDice));
  pushPollen(state, x, y, grains, { x: pop.x * jump, y: pop.y * jump });
}

/** Pollen that lies on the ground in the bottle run: it moves with the ground until Seven takes it. */
export function layPollen(state: GameState, x: number, y: number, grains: number): void {
  const before = state.loot.length;
  pushPollen(state, x, y, grains, { x: 0, y: 0 });
  const clump = state.loot[before];
  if (clump?.kind === "pollen") clump.lies = true;
}

/**
 * Pollen that Seven earned already (a saved egg of the ladybugs): the clump pops up and flies to him from any distance.
 */
export function sendPollen(state: GameState, x: number, y: number, grains: number): void {
  const before = state.loot.length;
  dropPollen(state, x, y, grains);
  const clump = state.loot[before];
  if (clump?.kind === "pollen") clump.homing = true;
}

/**
 * A dead boss drops a shower of `clumps` clumps of pollen. It falls only when the boss bursts (`BOSS_DEATH`): until
 * then, its body still shakes in the picture (the user's wish, 2026-12-12). No drop by chance: the fight is over.
 */
export function dropShower(state: GameState, x: number, y: number, clumps: number): void {
  state.showers.push({ x, y, clumps, ticks: ticksOf(BOSS_DEATH.blastSeconds) });
}

/** The showers of the dead bosses for one tick: each one falls when its boss bursts, and then its heart (`BOSS_HEARTS`). */
export function moveShowers(state: GameState): void {
  if (state.showers.length === 0) return;
  for (const shower of state.showers) shower.ticks -= 1;
  const due = state.showers.filter(({ ticks }) => ticks <= 0);
  // First out of the list: the boss keeps its pollen only until its shower falls (`bossKeepsPollen()`).
  state.showers = state.showers.filter(({ ticks }) => ticks > 0);
  for (const { x, y, clumps } of due) {
    if (typeof clumps === "string") {
      pushDrop(state, clumps, x, y);
      continue;
    }
    fallShower(state, x, y, clumps);
    const { heart } = state.round;
    if (heart !== null)
      state.showers.push({ x, y, clumps: heart, ticks: ticksOf(BOSS_DEATH.heartSeconds) });
  }
}

/**
 * The clumps of a shower pop up and fly to the sides. The setting "pollen" of the round makes the shower bigger or
 * smaller. In a level with a fixed sum of pollen, the shower is all pollen of the level. None of it goes away (`stays`).
 */
function fallShower(state: GameState, x: number, y: number, clumps: number): void {
  const before = state.loot.length;
  pushShower(state, x, y, clumps);
  for (const piece of state.loot.slice(before)) if (piece.kind === "pollen") piece.stays = true;
}

function pushShower(state: GameState, x: number, y: number, clumps: number): void {
  if (state.round.budget !== null) {
    for (let rest = openGrains(state); rest > 0; rest = openGrains(state)) {
      const pop = popOf(random(state.lootDice), random(state.lootDice));
      pushPollen(state, x, y, grainsOf(random(state.lootDice)), { x: pop.x * 1.6, y: pop.y });
    }
    return;
  }
  const count = Math.max(Math.round(clumps * state.round.pollen), 1);
  for (let clump = 0; clump < count; clump++) {
    const grains = grainsOf(random(state));
    const pop = popOf(random(state), random(state));
    pushPollen(state, x, y, grains, { x: pop.x * 1.6, y: pop.y });
  }
}

/** Seven takes a piece of loot. Pollen is the score. A drop gives what it holds. */
function collect(state: GameState, piece: Loot, events: SimEvent[]): void {
  if (piece.kind === "drop") {
    catchDrop(state, piece.drop, piece.x, piece.y, events);
    return;
  }
  state.score += piece.grains;
  events.push({ type: "loot-collected", x: piece.x, y: piece.y, grains: piece.grains });
}

/** True for pollen that flies to Seven from any distance. First it pops up. */
export function isHoming(piece: Loot): boolean {
  return piece.kind === "pollen" && piece.homing === true && piece.speedY < 0;
}

/** Moves a clump of pollen that falls: it hops at the bottom edge, each time less high, then it lies still. */
function fall(clump: Pollen, field: Field): void {
  const { bottom: floor, right: wall } = field;
  clump.speedY -= LOOT.gravity * TICK_SECONDS;
  clump.x += clump.speedX * TICK_SECONDS;
  clump.y += clump.speedY * TICK_SECONDS;
  // The side edges and the top edge of the field send the clump back.
  if (Math.abs(clump.x) > wall - clump.radius) {
    clump.x = Math.sign(clump.x) * (wall - clump.radius);
    clump.speedX = -clump.speedX;
  }
  const ceiling = field.top - clump.radius;
  if (clump.y > ceiling && clump.speedY > 0) {
    clump.y = ceiling;
    clump.speedY = -clump.speedY * LOOT.bounce;
  }
  if (clump.y > floor + clump.radius || clump.speedY >= 0) return;
  clump.y = floor + clump.radius;
  clump.bounces += 1;
  if (clump.bounces >= LOOT.bounces) {
    clump.speedX = 0;
    clump.speedY = 0;
    clump.restTicks = 1;
  } else {
    clump.speedY = -clump.speedY * LOOT.bounce;
    clump.speedX *= LOOT.bounce;
  }
}

/**
 * Moves a drop for one tick: it sinks in its bubble and sways around its home. Returns false when it left the field. The
 * heart of an end boss does not leave: it goes to its height and waits there (a boss can die near the bottom too).
 */
function sink(drop: DropLoot, bottom: number): boolean {
  drop.age += 1;
  const way = Math.abs(drop.speedY) * TICK_SECONDS;
  drop.y -= drop.drop === "heart" ? clamp(drop.y - DROPS.heart.y, -way, way) : way;
  const { width, perSecond } = DROPS.sway;
  drop.x = drop.homeX + Math.sin(drop.age * TICK_SECONDS * perSecond * 2 * Math.PI) * width;
  return drop.drop === "heart" || drop.y >= bottom - DROPS.radius * 2;
}

/**
 * Moves each piece of loot for one tick. Pollen falls, hops at the bottom edge some times, lies still
 * for a moment and goes away (in a lesson, it stays until Seven collects it; the pollen of a boss flies to him). A drop sinks slowly in its bubble,
 * sways to the sides, and leaves the field at the bottom.
 * Near Seven, each piece flies to him, and he collects a piece that he touches.
 */
export function moveLoot(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  // A dead Seven collects nothing.
  const alive = state.over !== "lost";
  const restTicks = Math.round(LOOT.restSeconds * TICKS_PER_SECOND);
  const bossRestTicks = ticksOf(LOOT.bossRestSeconds);

  let kept = 0;
  for (const piece of state.loot) {
    piece.prevX = piece.x;
    piece.prevY = piece.y;
    const dx = player.x - piece.x;
    const dy = player.y - piece.y;
    const distance = Math.hypot(dx, dy);

    if (alive && distance < piece.radius + PLAYER_HIT_RADIUS + LOOT.catchDistance) {
      collect(state, piece, events);
      continue;
    }
    if (alive && (distance < magnetOf(player, piece) || isHoming(piece))) {
      // The magnet: the piece flies straight to Seven. A drop takes its home with it.
      const part = Math.min((LOOT.magnetSpeed * TICK_SECONDS) / distance, 1);
      piece.x += dx * part;
      piece.y += dy * part;
      if (piece.kind === "drop") piece.homeX += dx * part;
    } else if (piece.kind === "pollen" && piece.lies === true) {
      piece.y += piece.speedY * TICK_SECONDS;
      if (piece.y < state.field.bottom - 2 * piece.radius) continue;
    } else if (piece.kind === "drop") {
      if (!sink(piece, state.field.bottom)) continue;
    } else if (piece.restTicks > 0) {
      // In a lesson, pollen lies until Seven collects it: the step "collect" needs it.
      if (!isLessonRunning(state)) {
        piece.restTicks += 1;
        if (piece.stays === true) {
          // It waited long enough: now it comes to him (`isHoming()` wants a clump that sinks).
          if (piece.restTicks > bossRestTicks) Object.assign(piece, { homing: true, speedY: -1 });
        } else if (piece.restTicks > restTicks) continue;
      }
    } else {
      fall(piece, state.field);
    }
    state.loot[kept] = piece;
    kept += 1;
  }
  state.loot.length = kept;
}

/** True while pollen still flies to Seven at the end of a level. */
export function isPollenFlying(state: GameState): boolean {
  return state.loot.some((piece) => piece.kind === "pollen" && piece.homing === true);
}

/** The factor of the chance of a drop from the lucky clover (a talisman): 1 without it. */
function cloverOf(player: Pick<Player, "talismans">): number {
  return player.talismans.includes("clover") ? TALISMAN.clover.drops : 1;
}

/** The factor of the drops: the one of the round (its setting, or the level of the campaign), and the lucky clover. */
export function dropFactorOf(state: GameState): number {
  return state.round.drops * cloverOf(state.player);
}

/**
 * How far the magnet of Seven pulls this piece of loot. Rubbed amber (a talisman) pulls the pollen from farther away,
 * but not the bubbles (the user, 2026-12-21).
 */
function magnetOf(player: Pick<Player, "talismans">, piece: Pick<Loot, "kind">): number {
  const amber = piece.kind === "pollen" && player.talismans.includes("amber");
  return LOOT.magnetDistance * (amber ? TALISMAN.amber.reach : 1);
}

/** True while the rubbed amber pulls a piece that the plain magnet would not reach yet. */
export function isAmberPulling(state: GameState): boolean {
  const { player } = state;
  if (state.over === "lost") return false;
  return state.loot.some((piece) => {
    const distance = Math.hypot(player.x - piece.x, player.y - piece.y);
    const magnet = magnetOf(player, piece);
    return distance >= LOOT.magnetDistance && distance < magnet && !isHoming(piece);
  });
}
