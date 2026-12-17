import { bodyOf, MOSQUITO, type MosquitoGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  aimAt,
  OUT_OF_FIELD,
  restartOverPlace,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Point,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Anopheles, Attacks, Enemy, GameState, Mosquito } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * A mosquito in a squad: the tiger mosquito or its variant, the malaria mosquito. Both fly in, float, aim and blink in
 * the same way. Only their sting differs: see `moveMosquito()` and `moveAnopheles()` in `anopheles.ts`.
 */
export type SquadMosquito = Mosquito | Anopheles;

/** The countdown of the attacks of a kind of squad mosquito. */
export type SquadAttack = Attacks["mosquito"];

/** Adds the squads of mosquitoes of a wave to the list. All wait over the field. */
export function addMosquitoes(group: MosquitoGroup, enemies: Enemy[]): void {
  addSquads(group, enemies, "mosquito");
}

/** Adds the squads of a kind of squad mosquito to the list. All wait over the field. */
export function addSquads(
  group: MosquitoGroup,
  enemies: Enemy[],
  kind: SquadMosquito["kind"],
): void {
  for (let squad = 0; squad < group.squads; squad++) {
    for (let slot = 0; slot < MOSQUITO.slots.length; slot++) {
      enemies.push({
        kind,
        id: enemies.length + 1,
        x: 0,
        y: ABOVE_FIELD,
        prevX: 0,
        prevY: ABOVE_FIELD,
        hitPoints: bodyOf(kind).hitPoints,
        state: "waiting",
        stateTicks: 0,
        squad,
        slot,
        // At the start, the sting points down.
        aimX: 0,
        aimY: -1,
        delayTicks: ticksOf(squad * MOSQUITO.entryGapSeconds),
        gasTicks: 0,
      });
    }
  }
}

/**
 * The place of a mosquito at a tick. The squads share the width of the field.
 * Each mosquito floats a little around its place, each one in its own rhythm.
 */
export function squadPlaceOf(group: MosquitoGroup, mosquito: SquadMosquito, tick: number): Point {
  const width = FIELD.width * 0.8;
  const center = ((mosquito.squad + 0.5) / group.squads - 0.5) * width;
  const slot = MOSQUITO.slots[mosquito.slot] ?? { x: 0, y: 0 };
  const time = tick * TICK_SECONDS;
  return {
    x: center + slot.x * MOSQUITO.spacingX + Math.sin(time * 0.9 + mosquito.id) * MOSQUITO.floatX,
    y:
      group.top +
      slot.y * MOSQUITO.spacingY +
      Math.sin(time * 1.7 + mosquito.id * 1.3) * MOSQUITO.floatY,
  };
}

/** The way from the top edge down to the place: fast at first, slow at the end. */
function flyToPlace(mosquito: SquadMosquito, place: Point): void {
  const entryTicks = ticksOf(MOSQUITO.entrySeconds);
  const rest = 1 - Math.min(mosquito.stateTicks / entryTicks, 1);
  const part = 1 - rest * rest;
  mosquito.x = place.x;
  mosquito.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * part;
  // It flies in with the sting down.
  mosquito.aimX = 0;
  mosquito.aimY = -1;
  if (mosquito.stateTicks >= entryTicks) setState(mosquito, "hovering");
}

/** Moves one mosquito for one tick. Its sting is one dive in a straight line. */
export function moveMosquito(state: GameState, mosquito: Mosquito, group: MosquitoGroup): void {
  moveInSquad(state, mosquito, group, (place) => {
    diveOn(mosquito, place);
  });
}

/**
 * Moves a squad mosquito for one tick: the entry, the float, the aim and the blink. In its attack (from the dive on),
 * `attack` moves it.
 */
export function moveInSquad(
  state: GameState,
  mosquito: SquadMosquito,
  group: MosquitoGroup,
  attack: (place: Point) => void,
): void {
  const place = squadPlaceOf(group, mosquito, state.tick);
  switch (mosquito.state) {
    case "waiting":
      if (mosquito.stateTicks < mosquito.delayTicks) return;
      setState(mosquito, "entering");
      flyToPlace(mosquito, place);
      return;
    case "entering":
    case "returning":
      flyToPlace(mosquito, place);
      return;
    case "hovering": {
      mosquito.x = place.x;
      mosquito.y = place.y;
      // The sting points down and swings a little. When the mosquito aims, the player sees it turn to Seven.
      const sway = Math.sin(state.tick * TICK_SECONDS * 0.8 + mosquito.id) * MOSQUITO.swayAngle;
      mosquito.aimX = Math.sin(sway);
      mosquito.aimY = -Math.cos(sway);
      return;
    }
    case "aiming":
      mosquito.x = place.x;
      mosquito.y = place.y;
      // It turns its sting to Seven.
      aimAt(mosquito, aimPointOf(state, mosquito));
      if (mosquito.stateTicks >= ticksOf(MOSQUITO.aimSeconds)) setState(mosquito, "warning");
      return;
    case "warning":
      // The mosquito holds still and blinks. Its direction is fixed.
      if (mosquito.stateTicks >= ticksOf(MOSQUITO.warnSeconds)) setState(mosquito, "diving");
      return;
    case "diving":
    case "kinking":
    case "plunging":
      attack(place);
      return;
  }
}

/**
 * The mosquito flies on in its direction. Out of the field, it comes back from the top edge, over its place. Returns
 * true while it is in the field.
 */
export function diveOn(mosquito: SquadMosquito, place: Point): boolean {
  const way = MOSQUITO.diveSpeed * TICK_SECONDS;
  mosquito.x += mosquito.aimX * way;
  mosquito.y += mosquito.aimY * way;
  const out =
    Math.abs(mosquito.x) > FIELD.width / 2 + OUT_OF_FIELD ||
    Math.abs(mosquito.y) > FIELD.height / 2 + OUT_OF_FIELD;
  if (!out) return true;
  setState(mosquito, "returning");
  restartOverPlace(mosquito, place);
  return false;
}

/** The first attack of the mosquitoes: the first squad attacks after a time. */
export function firstMosquitoAttack(): Attacks["mosquito"] {
  return { ticks: ticksOf(MOSQUITO.firstAttackSeconds), squad: 0 };
}

/** The squads of mosquitoes attack one after the other. `free` are the mosquitoes that are not wrapped. */
export function startMosquitoAttacks(
  state: GameState,
  free: Mosquito[],
  group: MosquitoGroup,
): void {
  startSquadAttacks(state, free, group, state.attacks.mosquito, MOSQUITO.attackEverySeconds);
}

/**
 * The squads of a kind attack one after the other, one squad in each `everySeconds`. When it is time, all mosquitoes
 * of the next squad that are at their place start to aim. A squad with no mosquito at its place lets the next squad
 * go.
 */
export function startSquadAttacks(
  state: GameState,
  free: SquadMosquito[],
  group: MosquitoGroup,
  attack: SquadAttack,
  everySeconds: number,
): void {
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  for (let tried = 0; tried < group.squads; tried++) {
    const squad = (attack.squad + tried) % group.squads;
    const ready = free.filter(
      (mosquito) => mosquito.squad === squad && mosquito.state === "hovering",
    );
    if (ready.length === 0) continue;
    for (const mosquito of ready) setState(mosquito, "aiming");
    attack.squad = (squad + 1) % group.squads;
    attack.ticks = ticksOf(everySeconds);
    return;
  }
  // No squad is ready: try again soon.
  attack.ticks = ticksOf(RETRY_SECONDS);
}
