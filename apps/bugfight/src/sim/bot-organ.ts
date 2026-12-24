import { ORGAN, ORGAN_PIPES } from "../content/dripstone-organ.ts";
import type { Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isPipeFull, organFallPart, organOf } from "./organ.ts";
import type { GameState, Organ } from "./state.ts";

// What the bot does at the dripstone organ: it flies under a full pipe and plays it. It wants the pipe with the most enemies
// in its column, and it goes on to the next pipe for a chord. It keeps away from the shade of a thin dripstone.

/** The bot flies this high: under the mouths of the pipes, over their bodies. */
const HEIGHT = -330;
/** It keeps this far from a place where a dripstone falls. */
const KEEP = 60;

/** The pipe that the bot wants to play next. */
function bestPipe(state: GameState, organ: Organ): number | null {
  let best: number | null = null;
  let most = -Infinity;
  organ.pipes.forEach((pipe, index) => {
    const place = ORGAN_PIPES[index];
    if (place === undefined || (!isPipeFull(pipe) && pipe.plug <= 0)) return;
    const wide = place.radius + ORGAN.blow.wider + 20;
    const over = state.enemies.filter(
      ({ x, y }) => Math.abs(x - place.x) < wide && y > place.y - 40 && y < state.field.top,
    ).length;
    const soon = ticksOf(ORGAN.chord.gap * 0.8);
    // A neighbor that sounds now: this pipe makes the chord longer.
    const near = [index - 1, index + 1].filter((other) => {
      const one = organ.pipes[other];
      return one?.inChord === false && one.soundTicks !== null && one.soundTicks < soon;
    }).length;
    // A full neighbor: a chord can start here.
    const ready = [index - 1, index + 1, index + 2, index - 2].filter((other) => {
      const one = organ.pipes[other];
      return one !== undefined && isPipeFull(one);
    }).length;
    const value = over * 30 + near * 260 + ready * 25 - Math.abs(place.x - state.player.x) * 0.28;
    if (value <= most) return;
    most = value;
    best = index;
  });
  return best;
}

/** Where the bot wants to be at the organ, and if it fires. Undefined in other levels. */
export function fightOrgan(
  state: GameState,
  want: Point,
): (Point & { fire?: boolean }) | undefined {
  const organ = organOf(state);
  if (organ === null) return undefined;
  const { player } = state;
  const index = organ.endTicks === null ? bestPipe(state, organ) : null;
  const pipe = index === null ? undefined : ORGAN_PIPES[index];
  // A dodge of the bot (a drop, a dive) comes first: then `want` is not its usual place.
  const dodges = Math.abs(want.y + 140) > 1;
  const at = dodges || pipe === undefined ? want : { x: pipe.x, y: HEIGHT };
  for (const fall of organ.falls) {
    if (fall.what !== "spike" || organFallPart(fall) < 0.15) continue;
    const keep = ORGAN.spike.radius + KEEP;
    if (Math.hypot(player.x - fall.x, player.y - fall.y) >= keep) continue;
    const side = player.x >= fall.x ? 1 : -1;
    return { x: fall.x + side * (keep + 30), y: player.y, fire: true };
  }
  const under = ORGAN_PIPES.some(
    ({ x, y, radius }, number) =>
      Math.abs(x - player.x) < radius * 0.8 && player.y < y && organ.pipes[number]?.air === 1,
  );
  return under ? { ...at, fire: true } : at;
}
