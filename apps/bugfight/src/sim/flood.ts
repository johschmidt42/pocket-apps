import { FLOOD, RAFT, type FloodGroup, type FloodJet } from "../content/flood.ts";
import { clamp } from "./curves.ts";
import { ABOVE_FIELD, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Raft } from "./state.ts";

// The flood ("Wassereinbruch"): a hazard level of the ant nest. Living rafts of fire ants drift down through the field,
// and jets of water shoot out of the walls. The jets are a plain function of the time: the sim, the picture and the bot
// ask for them (`floodJets()`). The level is won when the last raft and the last jet are gone. See `FLOOD` in
// `content/flood.ts`.

/** The seconds since the flood started. */
function floodSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

const JET_SECONDS = FLOOD.jet.warnSeconds + FLOOD.jet.shootSeconds;

/** The time that a raft needs through the whole field. */
const DRIFT_SECONDS = (ABOVE_FIELD + FIELD.height / 2 + RAFT.radius) / FLOOD.raft.drift;

/** The time of the whole flood: until the last raft drifted out of the field and the last jet is over. */
export function floodLength({ rafts, jets }: FloodGroup): number {
  return Math.max(
    0,
    ...rafts.map(({ at }) => at + DRIFT_SECONDS),
    ...jets.map(({ at }) => at + JET_SECONDS),
  );
}

/** A wave of the flood has no enemies at its start: the rafts come on time. */
export function addRafts(): void {
  // Nothing to add.
}

/** The first state of the flood: the first raft is next. */
export function firstFloodAttack(): GameState["attacks"]["raft"] {
  return { next: 0 };
}

/** True while rafts or jets are still to come: the level is not won before. */
export function isFloodRunning(state: GameState): boolean {
  const { flood } = state.wave;
  if (flood === undefined) return false;
  const last = Math.max(0, ...flood.jets.map(({ at }) => at + JET_SECONDS));
  return state.attacks.raft.next < flood.rafts.length || floodSeconds(state) < last;
}

/** The part of the flood that is over, from 0 to 1, by its time. 0 without a flood. */
export function floodPart(state: GameState): number {
  const { flood } = state.wave;
  return flood === undefined ? 0 : Math.min(floodSeconds(state) / floodLength(flood), 1);
}

/** True in the first seconds of the flood: its hint shows. */
export function showsFloodHint(state: GameState): boolean {
  return state.wave.flood !== undefined && floodSeconds(state) < FLOOD.hintSeconds;
}

/** A jet of water now. */
export type JetNow = {
  side: FloodJet["side"];
  y: number;
  /** The number of the jet in the list of the flood. */
  index: number;
  /** How far its warning is, from 0 to 1. 1 when it shoots. */
  warning: number;
  /** The length of the jet from its wall. 0 while it warns. */
  reach: number;
  /** Its force: 1 while it shoots, then less until it is gone. It hurts only with its full force. */
  power: number;
};

/** The jets that warn or shoot now. */
export function floodJets(state: GameState): JetNow[] {
  const { flood } = state.wave;
  if (flood === undefined) return [];
  const { warnSeconds, shootSeconds, speed, reach, fadeSeconds } = FLOOD.jet;
  const now = floodSeconds(state);
  return flood.jets.flatMap(({ at, side, y }, index) => {
    const since = now - at;
    if (since < 0 || since >= JET_SECONDS) return [];
    const shot = since - warnSeconds;
    return [
      {
        side,
        y,
        index,
        warning: Math.min(since / warnSeconds, 1),
        reach: Math.min(Math.max(shot, 0) * speed, reach),
        power: shot <= 0 ? 0 : Math.min((shootSeconds - shot) / fadeSeconds, 1),
      },
    ];
  });
}

/** True if a circle at this place touches the water of a jet with its full force. */
export function inJet(jet: JetNow, x: number, y: number, radius: number): boolean {
  if (jet.power < 1) return false;
  const fromWall = jet.side * x + FIELD.width / 2;
  return fromWall < jet.reach + radius && Math.abs(y - jet.y) < FLOOD.jet.half + radius;
}

/** True if a jet of water hits Seven now. */
export function floodHurts(state: GameState): boolean {
  const { player } = state;
  return floodJets(state).some((jet) => inJet(jet, player.x, player.y, PLAYER_HIT_RADIUS));
}

/** A new raft over the top edge. */
function newRaft(state: GameState, x: number): Raft {
  return {
    id: state.nextId,
    kind: "raft",
    x,
    y: ABOVE_FIELD,
    prevX: x,
    prevY: ABOVE_FIELD,
    hitPoints: RAFT.hitPoints,
    state: "drifting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    homeX: x,
    spitTicks: ticksOf(
      FLOOD.raft.spit.firstSeconds + (ABOVE_FIELD - FIELD.height / 2) / FLOOD.raft.drift,
    ),
  };
}

/**
 * The flood for one tick (`startAttacks` of the kind "raft"): a raft under the bottom edge is gone, with its pollen. Each
 * raft comes on time, and each jet tells when it cracks the wall and when it shoots.
 */
export function floodFlows(
  state: GameState,
  _free: Raft[],
  group: FloodGroup,
  events: SimEvent[],
): void {
  const gone = -FIELD.height / 2 - RAFT.radius;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "raft" || enemy.y > gone);
  if (state.over !== null) return;
  const now = floodSeconds(state);
  const starts = (at: number) => at > now - TICK_SECONDS && at <= now;
  for (const { at, side, y } of group.jets) {
    const x = (-side * FIELD.width) / 2;
    if (starts(at)) events.push({ type: "jet-crack", x, y });
    if (starts(at + FLOOD.jet.warnSeconds)) events.push({ type: "jet-burst", x, y });
  }
  const director = state.attacks.raft;
  for (;;) {
    const raft = group.rafts[director.next];
    if (raft === undefined || raft.at > now) return;
    state.enemies.push(newRaft(state, raft.x));
    state.nextId += 1;
    director.next += 1;
  }
}

/** The ants on the raft rear up before they spit: from 0 to 1. */
export function raftWarning(raft: Raft): number {
  return clamp(1 - raft.spitTicks / ticksOf(FLOOD.raft.spit.warnSeconds), 0, 1);
}

/** The ants on a raft spit a drop at Seven, later a fan of three, if the raft is well over him. */
function spitFromRaft(state: GameState, raft: Raft, events: SimEvent[]): void {
  const { everySeconds, speed, radius, above, warnSeconds, fanFrom, spread } = FLOOD.raft.spit;
  // Near Seven, they do not even rear up.
  if (raft.y - state.player.y < above) {
    raft.spitTicks = Math.max(raft.spitTicks, ticksOf(warnSeconds));
    return;
  }
  raft.spitTicks -= 1;
  if (raft.spitTicks > 0) return;
  raft.spitTicks = ticksOf(everySeconds);
  const at = Math.atan2(state.player.y - raft.y, state.player.x - raft.x);
  for (const turn of floodSeconds(state) < fanFrom ? [0] : [-spread, 0, spread]) {
    state.drops.push({
      x: raft.x,
      y: raft.y,
      prevX: raft.x,
      prevY: raft.y,
      speedX: Math.cos(at + turn) * speed,
      speedY: Math.sin(at + turn) * speed,
      radius,
    });
  }
  events.push({ type: "enemy-spit", x: raft.x, y: raft.y });
}

/** Moves a raft for one tick: it drifts down and sways, a jet takes it along, and its ants spit. */
export function moveRaft(
  state: GameState,
  raft: Raft,
  _group: FloodGroup,
  events: SimEvent[],
): void {
  const { drift, sway, edge } = FLOOD.raft;
  raft.y -= drift * TICK_SECONDS;
  const most = FIELD.width / 2 - edge;
  for (const jet of floodJets(state)) {
    if (!inJet(jet, raft.x, raft.y, RAFT.radius)) continue;
    raft.homeX = clamp(raft.homeX + jet.side * FLOOD.jet.push * TICK_SECONDS, -most, most);
  }
  const turn = (raft.stateTicks * TICK_SECONDS * 2 * Math.PI) / sway.seconds;
  raft.x = raft.homeX + Math.sin(turn) * sway.width;
  spitFromRaft(state, raft, events);
}

/** A dead raft falls apart, and its pollen falls. */
export function raftDied(state: GameState, raft: Raft): void {
  dropPollen(state, raft.x, raft.y, FLOOD.raft.pollen);
}
