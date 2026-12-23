import { HARVESTER } from "../content/harvester.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState } from "./state.ts";
import type { Harvester } from "./state-harvester.ts";

// Where the things of the harvester are, for the rules, the bot and the picture. See `harvester.ts`.

/** The machine, or null in other levels. */
export function harvesterOf(state: GameState): Harvester | null {
  return state.wave.harvester === undefined ? null : state.attacks.harvester;
}

/** Starts an act. */
export function goTo(machine: Harvester, act: Harvester["act"]): void {
  machine.act = act;
  machine.actTicks = 0;
}

/** A place on the machine (`back`: behind the axis of its reel) in the field. */
export function placeOnMachine(
  { front }: Pick<Harvester, "front">,
  x: number,
  back: number,
): Point {
  return { x, y: front - back };
}

/** The part of the machine that is under Seven, or that comes to him. */
export function stationNow(machine: Pick<Harvester, "station">) {
  const [first] = HARVESTER.stations;
  return HARVESTER.stations[machine.station] ?? first;
}

/** True while the reel turns and hurts. */
export function isReelTurning({ act }: Pick<Harvester, "act">): boolean {
  return act === "coming" || act === "chasing";
}

/** The round of the flight now: one more with each jammed gear. */
export function roundNow({ jammed }: Pick<Harvester, "jammed">) {
  const [first, second, third] = HARVESTER.rounds;
  return jammed.length === 0 ? first : jammed.length === 1 ? second : third;
}

/** The pauses of a part get shorter while Seven needs long for its fuses. */
export function hasteNow(machine: Pick<Harvester, "actTicks">): number {
  const { from, seconds, least } = HARVESTER.haste;
  const part = Math.min(Math.max((machine.actTicks * TICK_SECONDS - from) / seconds, 0), 1);
  return 1 + (least - 1) * part;
}

/** The hub of the wiper, and its tip at an angle from straight down. */
export function wiperLine(machine: Pick<Harvester, "front">, angle: number) {
  const { back, reach } = HARVESTER.wiper;
  const from = placeOnMachine(machine, 0, back);
  return {
    from,
    to: { x: from.x + Math.sin(angle) * reach, y: from.y - Math.cos(angle) * reach },
  };
}

/** The mouth of the pipe of the tank. */
export function pipeMouth(machine: Pick<Harvester, "front">, angle: number): Point {
  const { x, back, long } = HARVESTER.pipe;
  const hub = placeOnMachine(machine, x, back);
  return { x: hub.x + Math.cos(angle) * long, y: hub.y + Math.sin(angle) * long };
}

/** The pipes of the exhaust that blow now, or next. */
export function exhaustPattern({ beat }: Pick<Harvester, "beat">): readonly number[] {
  const { patterns } = HARVESTER.exhaust;
  return patterns[beat.count % patterns.length] ?? [];
}

/** How high a head of a sunflower flies, from 0 (in the reel) to 1 (at the top of its curve). */
export function headLift({ ticks }: { ticks: number }): number {
  const { warn, seconds } = HARVESTER.head;
  const part = Math.min(Math.max((ticks * TICK_SECONDS - warn) / seconds, 0), 1);
  return 4 * part * (1 - part);
}
