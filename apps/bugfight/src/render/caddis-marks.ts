import { isOneOf } from "@pocket-apps/core/one-of";
import { CADDIS, CADDIS_THING } from "../content/caddis.ts";
import { houseOf } from "../sim/caddis-house.ts";
import { loopPlace } from "../sim/caddis-things.ts";
import { handOf, loopAt, loopEnd, skipWay } from "../sim/caddis-ways.ts";
import { isLastHang, onThread } from "../sim/caddis-wreck.ts";
import { windPart } from "../sim/caddis.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { Caddis, CaddisThing, GameState } from "../sim/state.ts";
import { FILLS, frameOf } from "./caddis-painter.ts";
import type { Sprite } from "./sprite-batch.ts";

/**
 * The marks of the attacks of the Master Builder on the water, in the pink of all enemy danger: the rings where a stone
 * lands, the dots along the loop of a button, the way of the marble, the arc of the lead and the wave of a dart, the lane of the roll, and the
 * rays of the gravel. Each one shows before something can hurt Seven.
 */

const DOT = frameOf("dot");
const RING = frameOf("ring");
const LANE = frameOf("lane");
/** One dot in each `GAP` units of a way. */
const GAP = 44;

/** Dots along a way. They run along it: `run` units so far. The last dots are smaller. */
function dotsAlong(points: readonly Point[], alpha: number, run = 0, size = 8): Sprite[] {
  const dots: Sprite[] = [];
  let next = run % GAP;
  let before = 0;
  points.slice(1).forEach((to, index) => {
    const from = points[index] ?? to;
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    while (next < before + long) {
      const part = (next - before) / Math.max(long, 1);
      const big = dots.length % 3 === 0 ? 1.3 : 1;
      dots.push({
        x: from.x + (to.x - from.x) * part,
        y: from.y + (to.y - from.y) * part,
        wide: (size * big) / FILLS,
        high: (size * big) / FILLS,
        frame: DOT,
        alpha,
        glow: 0.5,
      });
      next += GAP;
    }
    before += long;
  });
  return dots;
}

/** A ring on the water. `near`: from 0 (it only shows) to 1 (it lands now): the ring closes. */
function ring(at: Point, radius: number, near: number, turn: number): Sprite {
  const size = (radius * (1.45 - 0.45 * near)) / FILLS;
  return {
    ...at,
    wide: size,
    high: size * 0.92,
    frame: RING,
    alpha: 0.35 + 0.65 * near,
    glow: 0.5 * near,
    turn,
  };
}

/** The ring of a landing is as wide as the place that hurts: the stone and the body of Seven. */
const LANDING = CADDIS_THING.stone.radius * 0.8 + 18;

/** The throw that it winds up for: its ways, as Seven will see them. */
function windMarks(state: GameState, boss: Caddis, time: number): Sprite[] {
  const part = windPart(boss);
  const hand = handOf(boss);
  const mark = { x: boss.markX, y: boss.markY };
  const alpha = 0.35 + 0.6 * part;
  switch (boss.attack) {
    case "skip":
      return skipWay(hand, mark).map((at, index) => ring(at, LANDING, part * 0.7, index + time));
    case "button":
    case "cap": {
      const end = loopEnd(hand, mark);
      const side = state.player.x > boss.x ? 1 : -1;
      const { buttons } = CADDIS.phases[boss.phase];
      return Array.from({ length: buttons }, (_, index) =>
        dotsAlong(
          Array.from({ length: 33 }, (__, step) =>
            loopAt(hand, end, index % 2 === 0 ? side : -side, step / 32),
          ),
          alpha,
          time * 260,
        ),
      ).flat();
    }
    case "marble":
      return dotsAlong([hand, ...boss.path], alpha, time * 300);
    case "wreck":
    case "net":
    case "gravel":
    case "dart":
    case "top":
    case "log":
    case null:
      return [];
  }
}

/** The states of its roll. */
const LOG_STATES = ["tucking", "rolling", "knocking"] as const;

/** The lane of its roll, and the next ways of it. */
function laneMarks(boss: Caddis, time: number): Sprite[] {
  const { columns, apart } = CADDIS.house;
  const warns = boss.state === "tucking";
  const part = warns ? Math.min((boss.stateTicks * TICK_SECONDS) / CADDIS.log.tuckSeconds, 1) : 1;
  const points = [houseOf(boss), ...boss.path.slice(boss.leg)];
  return points.slice(1).flatMap((to, index): Sprite[] => {
    const from = points[index] ?? to;
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const blink = index === 0 ? 0.5 + 0.12 * Math.sin(time * 14) : 0.11;
    return [
      {
        x: (from.x + to.x) / 2,
        y: (from.y + to.y) / 2,
        wide: long / 2 + 40,
        high: ((columns * apart) / 2 + 12) * Math.min(0.5 + part, 1),
        turn,
        frame: LANE,
        alpha: blink * (0.4 + 0.6 * part),
      },
      ...dotsAlong([from, to], index === 0 ? 0.9 * part : 0.35, time * 380, index === 0 ? 11 : 7),
    ];
  });
}

/** The rays of the gravel before its first fan. */
function gravelMarks(state: GameState, boss: Caddis, time: number): Sprite[] {
  const part = Math.min((boss.stateTicks * TICK_SECONDS) / CADDIS.gravel.turnSeconds, 1);
  const tail = state.enemies.findLast((enemy) => enemy.kind === "caddispart") ?? boss;
  const { arc } = CADDIS.gravel;
  const middle = Math.atan2(state.player.y - tail.y, state.player.x - tail.x);
  return [-0.5, -0.25, 0, 0.25, 0.5].flatMap((side) => {
    const angle = middle + side * arc;
    const end = { x: tail.x + Math.cos(angle) * 300, y: tail.y + Math.sin(angle) * 300 };
    return dotsAlong([tail, end], 0.3 + 0.5 * part, time * 420, 7);
  });
}

/** The arc of the next sweep of the lead: dots along its middle, and fine ones at its two edges. Or its flight at Seven. */
function leadMarks(thing: CaddisThing, boss: Caddis, time: number): Sprite[] {
  const { swing } = thing;
  if (swing === null) return [];
  const { hangSeconds, lock } = CADDIS.wreck;
  const hangs = thing.state === "hanging";
  const part = hangs ? (thing.stateTicks * TICK_SECONDS) / hangSeconds : 1;
  const alpha = part < lock ? 0.35 + 0.5 * part : 0.95;
  if (isLastHang(thing)) return dotsAlong([thing, ...thing.path], alpha, time * 420, 10);
  const hand = handOf(boss);
  // In the sweep, the arc behind the lead is over.
  const from = hangs ? swing.from : thing.spin;
  const arc = (long: number) =>
    Array.from({ length: 25 }, (_, step) =>
      onThread(hand, from + ((swing.to - from) * step) / 24, long),
    );
  const { radius } = CADDIS_THING.lead;
  return [
    ...dotsAlong(arc(swing.goal), alpha, hangs ? time * 420 : 0, 11),
    ...[-radius, radius].flatMap((aside) => dotsAlong(arc(swing.goal + aside), alpha * 0.4, 0, 5)),
  ];
}

/** The marks of a thing on its way. */
function thingMarks(thing: CaddisThing, boss: Caddis, time: number): Sprite[] {
  switch (thing.state) {
    case "hopping": {
      const hop = CADDIS.skip.hopSeconds * TICKS_PER_SECOND;
      return thing.path.slice(thing.leg).map((at, index) => {
        const left = (thing.leg + index + 1) * hop - thing.stateTicks;
        return ring(at, LANDING, Math.max(1 - left / (hop * 1.6), 0), index + time);
      });
    }
    case "looping": {
      const ways = Array.from({ length: 16 }, (_, step) => loopPlace(thing, boss, step * 9));
      return dotsAlong(ways, 0.5, GAP * 0.8, 6);
    }
    case "bouncing":
      return dotsAlong([thing, ...thing.path.slice(thing.leg)], 0.6, GAP * 0.9, 7);
    case "hanging":
    case "sweeping":
      return leadMarks(thing, boss, time);
    case "flung":
      return dotsAlong([thing, ...thing.path.slice(thing.leg)], 0.6, GAP * 0.9, 8);
    case "flying":
    case "drifting":
    case "reeling":
      return [];
  }
}

/** All marks of its fight now. */
export function caddisMarks(state: GameState, boss: Caddis): Sprite[] {
  const time = state.tick * TICK_SECONDS;
  const marks = state.enemies.flatMap((enemy) =>
    enemy.kind === "caddisthing" ? thingMarks(enemy, boss, time) : [],
  );
  return [...attackMarks(state, boss, time), ...marks];
}

/** The marks of the attack that it starts or does now. */
function attackMarks(state: GameState, boss: Caddis, time: number): Sprite[] {
  if (boss.state === "winding") return windMarks(state, boss, time);
  if (isOneOf(LOG_STATES, boss.state)) return laneMarks(boss, time);
  if (boss.state === "coiling" || boss.state === "darting") {
    const run = boss.state === "coiling" ? time * 340 : 0;
    return dotsAlong([boss, ...boss.path.slice(boss.leg)], 0.9, run, 9);
  }
  if (boss.state === "backing") return gravelMarks(state, boss, time);
  if (boss.state === "shelling")
    return [ring(boss, 130, Math.min(boss.stateTicks / 90, 1), time * 2)];
  return [];
}
