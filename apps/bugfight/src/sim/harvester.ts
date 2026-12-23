import { HARVESTER } from "../content/harvester.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  bringRunners,
  chaseReel,
  flyHeads,
  isFleeing,
  moveRunners,
  rollClods,
  takeEnemies,
} from "./harvester-flight.ts";
import { headHurts, reelHurts, shotsOnHarvester } from "./harvester-hits.ts";
import { partHurts, workParts } from "./harvester-parts.ts";
import {
  goTo,
  harvesterOf,
  isReelTurning,
  placeOnMachine,
  stationNow,
} from "./harvester-places.ts";
import { firstBook, payDeadGuests, sendGrains } from "./guests.ts";
import { hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import type { GameState } from "./state.ts";
import type { Harvester } from "./state-harvester.ts";

// "The Harvester" ("Der Mähdrescher"), the first hazard level of chapter 7: a combine harvester drives through the field.
// First Seven flees from its reel and jams it with stones (`harvester-flight.ts`), then he flies over the machine and
// shoots its fuses (`harvester-parts.ts`). See `HARVESTER` in `content/harvester.ts`.

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };
/** More than any enemy has: the steam at the end chases them all away. */
const DEADLY = 1e6;

/** The first state of the level: the machine is not in the field yet. */
export function firstHarvester(): Harvester {
  const { start, clod, wiper } = HARVESTER;
  return {
    ...{ act: "coming", actTicks: 0, front: start.front, prevFront: start.front },
    ...{ passFrom: start.front, turn: 0, prevTurn: 0, spin: 1, jammed: [], clods: [] },
    ...{ clodTicks: ticksOf(clod.first), clodCount: 0, heads: [], headTicks: ticksOf(1) },
    ...{ headsPaid: 0, runners: [], ahead: [], station: 0 },
    ...{ beat: { phase: "rest", ticks: 0, count: 0 }, dropTicks: 0 },
    ...{ angle: wiper.side, prevAngle: wiper.side, aim: -Math.PI / 2, side: 1 },
    fuses: HARVESTER.fuses.map(({ life }) => life * HARVESTER.fuse.hitPoints),
    bolts: HARVESTER.bolts.map(() => HARVESTER.bolt.hitPoints),
    ...{ flight: firstBook(), aboard: firstBook(), aboardTicks: 0, taken: 0 },
    ...{ travelled: 0, speed: HARVESTER.flight, bitten: false },
  };
}

/** The level for one tick. It comes after all hits, before the game checks the end of the wave. */
export function harvesterPlay(state: GameState, events: SimEvent[]): void {
  const machine = harvesterOf(state);
  const group = state.wave.harvester;
  if (machine === null || group === undefined) return;
  machine.actTicks += 1;
  machine.prevFront = machine.front;
  machine.prevTurn = machine.turn;
  machine.prevAngle = machine.angle;
  shotsOnHarvester(state, machine, events);
  payDeadGuests(state, machine.flight, events);
  payDeadGuests(state, machine.aboard, events);
  bringRunners(state, machine, group);
  drive(state, machine, events);
  turnReel(machine);
  moveRunners(state, machine);
  rollClods(state, machine, events);
  flyHeads(state, machine, events);
  takeEnemies(state, machine, events);
  workParts(state, machine, events);
  machine.travelled += machine.speed * TICK_SECONDS;
  machine.bitten =
    state.over === null &&
    (reelHurts(state, machine) || headHurts(state, machine) || partHurts(state, machine));
}

/** Where the machine drives now, and the next act when its time came. */
function drive(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const over = (seconds: number) => machine.actTicks >= ticksOf(seconds);
  switch (machine.act) {
    case "coming": {
      if (machine.actTicks === 1) events.push({ type: "harvester-rumbles", x: 0, y: -HALF.height });
      if (!over(HARVESTER.start.seconds)) return;
      goTo(machine, "chasing");
      events.push({ type: "harvester-comes", x: 0, y: -HALF.height });
      return;
    }
    case "chasing":
      chaseReel(state, machine, events);
      return;
    case "jammed":
      // It stands on the ground: it goes back with the ground.
      machine.front -= machine.speed * TICK_SECONDS;
      if (!over(HARVESTER.jamSeconds)) return;
      goTo(machine, "chasing");
      events.push({ type: "harvester-comes", x: 0, y: -HALF.height });
      return;
    case "breaking":
      if (!over(HARVESTER.breakSeconds)) return;
      startPass(machine, 0, events);
      return;
    case "passing": {
      const station = stationNow(machine);
      const part = smooth((machine.actTicks * TICK_SECONDS) / HARVESTER.passSeconds);
      machine.front = machine.passFrom + (station.hold - machine.passFrom) * part;
      if (part < 1) return;
      goTo(machine, "holding");
      machine.beat = { phase: "rest", ticks: 0, count: 0 };
      machine.dropTicks = 0;
      return;
    }
    case "holding": {
      const left = HARVESTER.fuses.some(
        ({ station }, index) => station === machine.station && (machine.fuses[index] ?? 0) > 0,
      );
      if (left) return;
      dropAll(state, events);
      if (machine.station + 1 < HARVESTER.stations.length) {
        startPass(machine, machine.station + 1, events);
        return;
      }
      goTo(machine, "coughing");
      events.push({ type: "harvester-coughs", x: 0, y: placeOnMachine(machine, 0, 1560).y });
      return;
    }
    case "coughing": {
      const part = clamp((machine.actTicks * TICK_SECONDS) / HARVESTER.end.cough, 0, 1);
      machine.speed = HARVESTER.flight * (1 - part);
      if (part < 1) return;
      goTo(machine, "standing");
      steamAll(state, events);
      events.push({ type: "harvester-stands", x: 0, y: 0 });
      return;
    }
    case "standing":
      flyBack(machine);
      return;
    case "raining":
      rain(state, machine, events);
      return;
    case "done":
      return;
  }
}

function startPass(machine: Harvester, station: number, events: SimEvent[]): void {
  goTo(machine, "passing");
  machine.passFrom = machine.front;
  machine.station = station;
  if (station === 1) machine.aboardTicks = 1;
  events.push({ type: "harvester-hoots", x: 0, y: -HALF.height * 0.5 });
}

/** The end: the machine stands on the ground, and Seven flies on over the ground until its tank is under him. */
function flyBack(machine: Harvester): void {
  const goal = HARVESTER.end.back;
  const left = machine.front - goal;
  const fast = Math.min((machine.actTicks * TICK_SECONDS) / 0.6, 1) * HARVESTER.lastFlight;
  machine.speed = Math.max(Math.min(fast, left * 3), 12);
  machine.front = Math.max(machine.front - machine.speed * TICK_SECONDS, goal);
  if (machine.front > goal) return;
  machine.speed = 0;
  goTo(machine, "raining");
}

/** The seeds fly out of the tank in showers, and Seven gets the pollen of the end. */
function rain(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const { fountain, showers } = HARVESTER.end;
  const each = ticksOf(fountain / showers);
  const shower = machine.actTicks / each;
  if (Number.isInteger(shower) && shower <= showers) {
    const share = (count: number) => Math.round((HARVESTER.pollen.end * count) / showers);
    const turn = shower * 2.4;
    const at = { x: Math.cos(turn) * 250, y: Math.sin(turn) * 130 };
    sendGrains(state, at, share(shower) - share(shower - 1));
    events.push({ type: "harvester-rains", ...at });
  }
  if (machine.actTicks >= ticksOf(fountain + 0.5)) goTo(machine, "done");
}

/** The part is dead: what it threw falls to dust. */
function dropAll(state: GameState, events: SimEvent[]): void {
  state.drops = state.drops.filter(({ x, y, look }) => {
    if (look === undefined) return true;
    events.push({ type: "harvester-dust", x, y });
    return false;
  });
}

/** The steam of the dead machine chases the last enemies away: Seven gets their share. */
function steamAll(state: GameState, events: SimEvent[]): void {
  const from = events.length;
  for (const enemy of state.enemies) if (enemy.hitPoints > 0) hurt(state, enemy, DEADLY, events);
  state.enemies = [];
  state.drops = [];
  const machine = state.attacks.harvester;
  payDeadGuests(state, machine.flight, events.slice(from));
  payDeadGuests(state, machine.aboard, events.slice(from));
}

/** The reel turns. A stone stops it at once, and it gets fast again when the machine comes back. */
function turnReel(machine: Harvester): void {
  const wanted = isReelTurning(machine) ? 1 : 0;
  const pace = wanted === 0 ? 14 : 1.4;
  machine.spin += clamp(wanted - machine.spin, -pace * TICK_SECONDS, pace * TICK_SECONDS);
  machine.turn += machine.spin * HARVESTER.reel.turns * 2 * Math.PI * TICK_SECONDS;
}

/** True until the machine gave its seeds and Seven has his pollen. */
export function isHarvesterOn(state: GameState): boolean {
  const machine = harvesterOf(state);
  return machine !== null && (machine.act !== "done" || isPollenFlying(state));
}

/** The jammed gears and the blown fuses: the goal of the level. */
export function harvesterGoal(machine: Harvester): { gears: number; fuses: number } {
  return { gears: machine.jammed.length, fuses: machine.fuses.filter((life) => life <= 0).length };
}

/** The part of the level that is over, from 0 to 1: each gear and each fuse is one step. */
export function harvesterPart(state: GameState): number {
  const machine = harvesterOf(state);
  if (machine === null) return 0;
  const { gears, fuses } = harvesterGoal(machine);
  return (gears + fuses) / (HARVESTER.gears.length + HARVESTER.fuses.length);
}

/** The hint of the level now: the stones, then the fuses, then the end. */
export function harvesterHint(state: GameState): LessonHint | null {
  const machine = harvesterOf(state);
  if (machine === null) return null;
  const seconds = machine.actTicks * TICK_SECONDS;
  const lesson = machine.jammed.length === 0 && (machine.act === "coming" || seconds < 5);
  switch (machine.act) {
    case "coming":
    case "chasing":
      return lesson ? "harvester" : null;
    case "breaking":
      return "harvesterOver";
    case "passing":
      return machine.station === 0 ? "harvesterOver" : null;
    case "holding":
      return machine.station === 0 && seconds < 4 ? "harvesterFuses" : null;
    case "standing":
    case "raining":
      return "harvesterStands";
    case "jammed":
    case "coughing":
    case "done":
      return null;
  }
}

/** True for an enemy that flees out of the reel or clings to a head: in its panic, it hurts nobody. */
export function isFleeingReel(state: GameState, enemy: { id: number }): boolean {
  const machine = harvesterOf(state);
  return (
    machine !== null &&
    (isFleeing(machine, enemy) || machine.heads.some(({ riders }) => riders.includes(enemy.id)))
  );
}

/** True if the machine hurts Seven in this tick. */
export function harvesterHurts(state: GameState): boolean {
  return harvesterOf(state)?.bitten === true;
}

/** The ground of the level: the machine drives over it, and the picture moves it just as far. Null in other levels. */
export function harvesterGroundOf(state: GameState): Pick<Harvester, "travelled" | "speed"> | null {
  return harvesterOf(state);
}
