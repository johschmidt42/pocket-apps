import { MEAL_MOTH } from "../content/lightfolk.ts";
import { clamp } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { PLAYER_HIT_RADIUS, type GameState, type MothDust } from "./state.ts";

// The dust of the meal moths: the scales of their wings come off behind a line of them and hang in the air for a moment.
// The dust hurts only while it has its pink rim (`dustDanger()`): then it is an obstacle across the field.

/** A puff this much younger than the limit still catches the dust of the next moth of the line. */
const FRESH_TICKS = ticksOf(0.5);
/** The dust hurts Seven in this part of the radius of its picture. */
const HARM_PART = 0.8;
/** The pink rim grows and fades in this time. */
const RIM_SECONDS = 0.12;

/** How much a puff hurts now, from 0 to 1: the strength of its pink rim. It hurts over a half. */
export function dustDanger(dust: MothDust): number {
  const seconds = dust.age * TICK_SECONDS;
  const { harmFrom, harmTo } = MEAL_MOTH.dust;
  const come = 0.5 + (seconds - harmFrom) / RIM_SECONDS / 2;
  const go = 0.5 + (harmTo - seconds) / RIM_SECONDS / 2;
  return clamp(Math.min(come, go), 0, 1);
}

/** The puffs get older. The old ones are gone. */
export function ageDust(state: GameState): void {
  const { mealmoth } = state.attacks;
  for (const dust of mealmoth.dust) dust.age += 1;
  mealmoth.dust = mealmoth.dust.filter(({ age }) => age < ticksOf(MEAL_MOTH.dust.seconds));
}

/** A moth of a line leaves dust here, if there is no fresh dust yet. The moths behind it keep the dust alive. */
export function layDust(state: GameState, x: number, y: number): void {
  const { mealmoth } = state.attacks;
  const old = mealmoth.dust.find(
    (dust) =>
      dust.age < FRESH_TICKS + ticksOf(MEAL_MOTH.dust.harmFrom) &&
      Math.hypot(dust.x - x, dust.y - y) < MEAL_MOTH.dust.every,
  );
  if (old === undefined) {
    mealmoth.dust.push({ id: mealmoth.nextDust, x, y, age: 0 });
    mealmoth.nextDust += 1;
  } else old.age = Math.min(old.age, ticksOf(MEAL_MOTH.dust.harmFrom * 1.5));
}

/** True if Seven is in dust that hurts. */
export function dustHurts(state: GameState): boolean {
  const reach = MEAL_MOTH.dust.radius * HARM_PART + PLAYER_HIT_RADIUS;
  return state.attacks.mealmoth.dust.some(
    (dust) =>
      dustDanger(dust) > 0.5 &&
      Math.hypot(dust.x - state.player.x, dust.y - state.player.y) < reach,
  );
}
