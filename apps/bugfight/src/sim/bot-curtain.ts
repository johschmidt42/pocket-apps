import { GLOW_CURTAIN } from "../content/glow-curtain.ts";
import { isDropAt, safestPlace } from "./bot-paths.ts";
import type { Point } from "./enemy-helpers.ts";
import { curtainsOf, gapsOf, larvaAt, motherAt, preyAt } from "./glow-curtain.ts";
import { PLAYER_HIT_RADIUS, type GameState, type GlowCurtain } from "./state.ts";

// What the bot does at the glowing curtains: it shoots the larva that is nearest, best one with a midge or a firefly, and it
// flies through the gaps, off the drops of glue.

const HEIGHT = -230;
/** A gap must be this much wider than Seven at each side. */
const ROOM = 16;
/** The bot looks so many seconds ahead. */
const AHEAD = 2.4;

type Goal = { x: number; bonus: number };

/** What the bot wants to shoot at in this curtain. */
function goalsIn(curtain: GlowCurtain, { y }: Point): Goal[] {
  // The big larva first, while there is time. Later, any larva will do.
  if (curtain.mother !== null && curtain.y > y + 330)
    return [{ x: motherAt(curtain, curtain.mother).x, bonus: 200 }];
  return curtain.spans.flatMap((span) => {
    if (span.fallTicks !== null) return [];
    const larva = { x: larvaAt(curtain, span).x, bonus: 0 };
    if (span.prey === null) return larva;
    return [larva, { x: preyAt(curtain, span).x, bonus: span.prey === "firefly" ? 400 : 200 }];
  });
}

/** Where the bot wants to be, and if it fires. Undefined in other levels. */
export function fightCurtain(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire?: boolean }) | undefined {
  const level = curtainsOf(state);
  if (level === null) return undefined;
  const { player, drops } = state;
  const keep = PLAYER_HIT_RADIUS * 0.5 + ROOM;
  const coming = level.curtains
    .filter(({ y }) => y + GLOW_CURTAIN.deep + 60 > player.y)
    .toSorted((one, other) => one.y - other.y)
    .map((curtain) => ({ curtain, gaps: gapsOf(curtain) }));
  // The nearest curtain with no gap first. When each one has a gap: the next one over Seven, for its midges.
  const closed = coming.find(({ gaps }) => gaps.length === 0);
  const over = coming.filter(({ curtain }) => curtain.y > player.y + 120);
  const next = closed ?? over.find(({ curtain }) => goalsIn(curtain, player).length > 0);
  const goals = next === undefined ? [{ x: want.x, bonus: 0 }] : goalsIn(next.curtain, player);
  const place = safestPlace(state, {
    ...{ y: HEIGHT, speed, ahead: AHEAD },
    danger: (at, seconds) => {
      let hurts = isDropAt(drops, at, seconds) ? 1.5 : 0;
      for (const { curtain, gaps } of coming) {
        const y = curtain.y - curtain.speed * seconds;
        if (at.y + keep < y || at.y - keep > y + GLOW_CURTAIN.deep) continue;
        if (!gaps.some(({ from, to }) => at.x - keep > from && at.x + keep < to)) hurts += 1;
      }
      return hurts;
    },
    cost: (x) =>
      Math.min(...goals.map((goal) => Math.abs(goal.x - x) - goal.bonus)) +
      Math.abs(x - player.x) * 0.15,
  });
  return { ...place, fire: true };
}
