import {
  CHANCE_DROPS,
  DROPS,
  type BoostKind,
  type ChanceDrop,
  type DropKind,
} from "../content/drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { LEAST_SPOTS } from "../content/upgrades.ts";
import type { MagazineSpec } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import type { GameState, Player } from "./state.ts";
import { fullCharges, magazineOfPlayer } from "./upgrades.ts";

/**
 * The drops in the sim (`content/drops.ts`): which one comes, what it gives, and the shield and the rush while they
 * last. `loot.ts` drops them and moves them; `hits.ts` asks for the shield; the primary weapons ask for the rush.
 */

/** A drop in its bubble at this place: it sinks and sways. The heart of a boss comes down in the middle part of the field. */
export function pushDrop(state: GameState, kind: DropKind, atX: number, y: number): void {
  const { heart } = DROPS;
  const ofBoss = kind === "heart" || kind === "little-heart";
  const x = ofBoss ? Math.min(Math.max(atX, -heart.mostX), heart.mostX) : atX;
  state.loot.push({
    kind: "drop",
    drop: kind,
    homeX: x,
    age: 0,
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: -DROPS.speed,
    radius: kind === "heart" ? heart.radius : DROPS.radius,
  });
}

/** True while the heart of a dead end boss waits for Seven: the level ends only after he took it. */
export function heartWaits(state: GameState): boolean {
  return state.loot.some((piece) => piece.kind === "drop" && piece.drop === "heart");
}

/** True while the little heart of a dead mini boss sinks: the level does not end before it is taken or gone. */
export function littleHeartSinks(state: GameState): boolean {
  return state.loot.some((piece) => piece.kind === "drop" && piece.drop === "little-heart");
}

/** True while Seven has few spots in the campaign (`rareSpots`): more drops come, and more of them are spots. */
export function hasFewSpots(player: Player, rareSpots: boolean): boolean {
  return rareSpots && player.spots <= LEAST_SPOTS;
}

/**
 * The weight of each kind that Seven needs now. A kind that he does not need has the weight 0. With `rareSpots` (the
 * campaign: the workshop sells spots), a spot is very rare while Seven has more than `LEAST_SPOTS`, and more likely with
 * that many or fewer (`DROPS.fewSpots`).
 */
export function dropWeights(player: Player, rareSpots = false): Record<ChanceDrop, number> {
  const lost = PLAYER.spots - player.spots;
  const few = hasFewSpots(player, rareSpots);
  const factor = few ? DROPS.fewSpots.weight : rareSpots ? DROPS.rareSpot : 1;
  return {
    // A spot only after a lost one, more likely with each lost spot.
    spot: lost > 0 ? DROPS.weights.spot * lost * factor : 0,
    charge: needsCharge(player) ? DROPS.weights.charge : 0,
    shield: DROPS.weights.shield,
    rush: DROPS.weights.rush,
  };
}

/** True if Seven can use a charge: one of his special weapons is not full. Never with only the primary weapon. */
export function needsCharge(player: Player): boolean {
  if (player.onlyPrimary) return false;
  const full = fullCharges(player);
  return player.charges < full || player.spareSpecials.some(({ charges }) => charges < full);
}

/** One more charge: for the special weapon that Seven uses, or for another one if it is full. */
function addCharge(player: Player): void {
  const full = fullCharges(player);
  if (player.charges < full) {
    player.charges += 1;
    return;
  }
  const spare = player.spareSpecials.find(({ charges }) => charges < full);
  if (spare !== undefined) spare.charges += 1;
}

/**
 * The kind of a new drop, by `pick` (0 to 1) and the weights of what Seven needs. Never a charge: it has its own chance
 * (`DROPS.charge`).
 */
export function pickDrop(player: Player, pick: number, rareSpots = false): ChanceDrop {
  return pickOf({ ...dropWeights(player, rareSpots), charge: 0 }, pick);
}

/** The kind of a sure drop that helps Seven: also a charge. */
export function pickHelp(player: Player, pick: number, rareSpots: boolean): ChanceDrop {
  return pickOf(dropWeights(player, rareSpots), pick);
}

function pickOf(weights: Record<ChanceDrop, number>, pick: number): ChanceDrop {
  const total = CHANCE_DROPS.reduce((sum, kind) => sum + weights[kind], 0);
  let rest = pick * total;
  for (const kind of CHANCE_DROPS) {
    if (rest < weights[kind]) return kind;
    rest -= weights[kind];
  }
  return "rush";
}

/** The seconds of the shield of dew or of the rush of sugar: more with royal jelly (a talisman). */
export function boostSeconds(player: Pick<Player, "talismans">, kind: BoostKind): number {
  const seconds = kind === "shield" ? DROPS.shieldSeconds : DROPS.rushSeconds;
  return seconds * (player.talismans.includes("jelly") ? 1 + TALISMAN.jelly.extra : 1);
}

/**
 * How many times a charge or a spot counts: with the twin cherries (a talisman), two times with a chance. Then they
 * worked: an event.
 */
function timesOf(state: GameState, x: number, y: number, events: SimEvent[]): number {
  const twice =
    state.player.talismans.includes("cherries") &&
    random(state.lootDice) < TALISMAN.cherries.chance;
  if (!twice) return 1;
  events.push({ type: "talisman-worked", talisman: "cherries", x, y });
  return 2;
}

/** Seven catches a drop: it gives what it holds. */
export function catchDrop(
  state: GameState,
  kind: DropKind,
  x: number,
  y: number,
  events: SimEvent[],
): void {
  const { player } = state;
  const before = player.spots + chargesOf(player);
  switch (kind) {
    case "spot":
      player.spots = Math.min(player.spots + timesOf(state, x, y, events), PLAYER.spots);
      break;
    case "little-heart":
      player.spots = Math.min(player.spots + 1, PLAYER.spots);
      break;
    case "heart":
      player.spots = PLAYER.spots;
      break;
    case "charge":
      for (let time = timesOf(state, x, y, events); time > 0; time--) addCharge(player);
      break;
    case "shield":
      player.shieldTicks = Math.round(boostSeconds(player, "shield") * TICKS_PER_SECOND);
      break;
    case "rush":
      player.rushTicks = Math.round(boostSeconds(player, "rush") * TICKS_PER_SECOND);
      refillPrimary(player);
      // The rush is for the primary weapon: Seven takes it, also when he carries the gas (the user's wish).
      player.weapon = player.primary;
      break;
  }
  // The royal jelly makes each boost longer.
  if ((kind === "shield" || kind === "rush") && player.talismans.includes("jelly")) {
    events.push({ type: "talisman-worked", talisman: "jelly", x, y });
  }
  state.caughtDrops += 1;
  const boost = kind === "shield" || kind === "rush";
  const gained = boost ? 1 : player.spots + chargesOf(player) - before;
  events.push({ type: "drop-caught", kind, x, y, gained });
}

/** All charges of Seven: of the special weapon in his hand and of the spare ones. */
function chargesOf({ charges, spareSpecials }: Player): number {
  return spareSpecials.reduce((sum, spare) => sum + spare.charges, charges);
}

/** The shield and the rush for one tick: they get shorter, and an end is an event. */
export function moveBoosts(player: Player, events: SimEvent[]): void {
  if (player.shieldTicks > 0) {
    player.shieldTicks -= 1;
    if (player.shieldTicks === 0) events.push({ type: "boost-ended", kind: "shield" });
  }
  if (player.rushTicks > 0) {
    player.rushTicks -= 1;
    if (player.rushTicks === 0) events.push({ type: "boost-ended", kind: "rush" });
  }
}

/**
 * The rush starts with a ready primary weapon: an empty magazine is full again, and a hot burning glass is cool. Else a
 * rush that comes just after the drum emptied loses its first seconds.
 */
function refillPrimary(player: Player): void {
  const { primary, gauges } = player;
  if (primary === "lens") {
    gauges.lens.heat = 0;
    gauges.lens.locked = false;
    return;
  }
  const magazine = gauges[primary];
  magazine.rounds = magazineOfPlayer(primary, player).rounds;
  magazine.locked = false;
}

/** True while the shield of dew or the rush of sugar lasts. */
export function boostLasts(player: Player, kind: BoostKind): boolean {
  return (kind === "shield" ? player.shieldTicks : player.rushTicks) > 0;
}

/** True while the rush of sugar lasts. */
export function isRushing(player: Player): boolean {
  return boostLasts(player, "rush");
}

/** True while the shield of dew lasts. */
export function isShielded(player: Player): boolean {
  return boostLasts(player, "shield");
}

/** The rounds that a shot takes from a magazine: none in the rush (it does not empty), else `rounds`. */
export function roundsUsed(player: Player, rounds: number): number {
  return isRushing(player) ? 0 : rounds;
}

/** The magazine of a primary weapon in the rush: it fires `rushFactor` times as fast. Else as it is. */
export function rushed(spec: MagazineSpec, player: Player): MagazineSpec {
  return isRushing(player)
    ? { ...spec, usesPerSecond: spec.usesPerSecond * DROPS.rushFactor }
    : spec;
}
