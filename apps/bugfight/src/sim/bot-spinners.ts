import { SPITTER, WHIP_SPIDER } from "../content/spinners.ts";
import { cheapest, placesAround } from "./bot-places.ts";
import { shortestTurn } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceToLine, type Line } from "./geometry.ts";
import { isAimFixed, piecesOf, drynessOf } from "./spitters.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";
import { arcOf } from "./whipspiders.ts";

/**
 * How the bot (`bot.ts`) fights the two spiders of the cave (chapter 8): it gets out of the arcs that the whips will sweep, and
 * it keeps off the sticky ribbons and off the lines of the next ones. It looks at places around itself and around the wanted
 * place, and takes the cheapest one.
 */

/** It keeps this far from the line of a ribbon, and from a drop. */
const RIBBON_KEEP = SPITTER.ribbon.half + PLAYER_HIT_RADIUS + 12;
/** A swelling spider will spit a zigzag along its line: as wide as its corners. */
const LANE_KEEP = SPITTER.ribbon.wide + RIBBON_KEEP;
const DROP_KEEP = PLAYER_HIT_RADIUS + 24;
/** The margin around an arc: beyond its reach, and beside it. */
const ARC_FAR = WHIP_SPIDER.crack.long + PLAYER_HIT_RADIUS + 26;
const ARC_SIDE = 34;
/** The costs: a touch now, a line that comes, and a place out of the field. A unit of way costs 1. */
const TOUCH = 5000;
const SOON = 1800;
const EDGE = { x: FIELD.width / 2 - 50, low: -FIELD.height / 2 + 45, high: 60 };

type Dangers = {
  arcs: { x: number; y: number; turn: number }[];
  glue: Line[];
  lanes: Line[];
  drops: Point[];
};

function dangersOf(state: GameState): Dangers {
  const dangers: Dangers = { arcs: [], glue: [], lanes: [], drops: [] };
  for (const enemy of state.enemies) {
    if (enemy.kind === "whipspider") {
      const arc = arcOf(enemy);
      if (arc !== null) dangers.arcs.push(arc);
    }
    if (enemy.kind === "spitter" && isAimFixed(enemy))
      dangers.lanes.push({ from: enemy, to: { x: enemy.goalX, y: enemy.goalY } });
  }
  for (const ribbon of state.attacks.spitter.ribbons) {
    if (drynessOf(ribbon) > 0) continue;
    dangers.glue.push(...piecesOf(ribbon).map(({ line }) => line));
    // The part that did not fly yet.
    if (ribbon.flown < ribbon.long) {
      const to = {
        x: ribbon.x + Math.cos(ribbon.turn) * ribbon.long,
        y: ribbon.y + Math.sin(ribbon.turn) * ribbon.long,
      };
      dangers.lanes.push({ from: ribbon, to });
    }
  }
  // The drops of the whips, where they are soon.
  if (state.enemies.some(({ kind }) => kind === "whipspider"))
    dangers.drops = state.drops.flatMap(({ x, y, speedX, speedY }) =>
      [0.1, 0.25, 0.4].map((later) => ({ x: x + speedX * later, y: y + speedY * later })),
    );
  return dangers;
}

function inArc({ x, y, turn }: Point & { turn: number }, place: Point): boolean {
  const far = Math.hypot(place.x - x, place.y - y);
  if (far > ARC_FAR) return false;
  const off = Math.abs(shortestTurn(turn, Math.atan2(place.y - y, place.x - x)));
  return (off - WHIP_SPIDER.crack.spread) * far < ARC_SIDE;
}

function dangerAt({ arcs, glue, lanes, drops }: Dangers, place: Point): number {
  let cost = 0;
  if (glue.some((line) => distanceToLine(line, place) < RIBBON_KEEP)) cost += TOUCH;
  if (arcs.some((arc) => inArc(arc, place))) cost += SOON;
  if (lanes.some((line) => distanceToLine(line, place) < LANE_KEEP)) cost += SOON;
  if (drops.some((drop) => Math.hypot(drop.x - place.x, drop.y - place.y) < DROP_KEEP))
    cost += SOON;
  return cost;
}

/** The place that the bot wants because of the spiders, or `undefined` if no whip and no ribbon is near the wanted way. */
export function dodgeSpinners(state: GameState, want: Point): Point | undefined {
  const dangers = dangersOf(state);
  const { arcs, glue, lanes, drops } = dangers;
  if (arcs.length + glue.length + lanes.length + drops.length === 0) return undefined;
  const { player } = state;
  const costOf = (place: Point) => {
    if (Math.abs(place.x) > EDGE.x || place.y < EDGE.low || place.y > EDGE.high) return Infinity;
    const long = Math.hypot(place.x - player.x, place.y - player.y);
    // A ribbon on the way costs too: a look at each 24 units.
    const steps = Math.ceil(long / 24);
    let way = 0;
    for (let step = 1; step < steps; step++) {
      const at = {
        x: player.x + ((place.x - player.x) * step) / steps,
        y: player.y + ((place.y - player.y) * step) / steps,
      };
      if (glue.some((line) => distanceToLine(line, at) < RIBBON_KEEP - 6)) way += TOUCH;
    }
    return (
      dangerAt(dangers, place) + way + long * 0.5 + Math.hypot(place.x - want.x, place.y - want.y)
    );
  };
  const far = Math.hypot(want.x - player.x, want.y - player.y);
  if (costOf(want) < SOON + far) return undefined;
  const places = [
    ...placesAround(player, 16, [40, 90, 160, 250, 360, 480]),
    ...placesAround(want, 8, [60, 130]),
  ];
  return cheapest({ x: player.x, y: player.y }, places, costOf);
}
