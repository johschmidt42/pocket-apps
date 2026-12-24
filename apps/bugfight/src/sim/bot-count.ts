import { COUNT_BAT, THE_COUNT as BOSS } from "../content/count.ts";
import { BOT_SPEED, cheapest, placesAround } from "./bot-places.ts";
import { countAimSeconds, countCurve, countLungeEnd } from "./count-attacks.ts";
import {
  countAfter,
  countOf,
  countPart,
  countReach,
  isCountAway,
  isCountWrapped,
} from "./count-body.ts";
import { countBatsOf } from "./count-guests.ts";
import { countMothsOf } from "./count-sound.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import type { Count, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Count: as a player, it leaves the place of each echo, keeps off the curve of his shadow,
 * the lines of his lunges and the lanes of the colony. While he is wrapped or away, it flies under a herald moth and shoots
 * it. Else it flies under his body, as with each enemy.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [70, 150, 250, 370];
const MARGIN = 42;
/** As a player, the bot needs this time to see that an aim is fixed. */
const SEES_SECONDS = 0.1;
/** With this many drops this near, it looks for a way through all of them. */
const MANY_DROPS = 2;
const NEAR_DROPS = 170;
const CURVE_PARTS = 12;

/** The rest of the curve of his swoop, as short lines. */
function curveDangers(boss: Count): Danger[] {
  const from = boss.state === "swooping" ? countPart(boss, BOSS.swoop.swoopSeconds) : 0;
  if (boss.state === "shadowing" && !countAfter(boss, SEES_SECONDS * 2)) return [];
  const keep = BOSS.swoop.radius + MARGIN;
  return Array.from({ length: CURVE_PARTS }, (_, part) => ({
    from: countCurve(boss, from + ((1 - from) * part) / CURVE_PARTS),
    to: countCurve(boss, from + ((1 - from) * (part + 1)) / CURVE_PARTS),
    keep,
  }));
}

/** All areas that the attacks of the Count will hit soon. */
function dangersOf(state: GameState, boss: Count): Danger[] {
  const dangers: Danger[] = [];
  const mark = { x: boss.markX, y: boss.markY };
  switch (boss.state) {
    case "pointing":
      if (countAfter(boss, SEES_SECONDS))
        dangers.push({ from: boss, to: mark, keep: BOSS.strike.radius + MARGIN });
      break;
    case "striking":
    case "lunging":
      dangers.push({
        from: boss,
        to: { x: boss.toX, y: boss.toY },
        keep: (countReach(boss) ?? 0) + MARGIN,
      });
      break;
    case "shadowing":
    case "swooping":
      dangers.push(...curveDangers(boss));
      break;
    case "tracking":
      if (countAfter(boss, countAimSeconds(boss) - BOSS.hunt.lockSeconds + 0.05))
        dangers.push({ from: boss, to: countLungeEnd(boss), keep: BOSS.hunt.radius + MARGIN });
      break;
    case "loosening":
    case "falling":
      dangers.push({ from: mark, to: mark, keep: BOSS.roof.slamRadius + MARGIN });
      break;
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "roaring":
    case "raging":
    case "hovering":
    case "inhaling":
    case "crying":
    case "landing":
    case "puzzled":
    case "wrapping":
    case "closed":
    case "sweeping":
    case "bared":
    case "leaving":
    case "panting":
    case "calling":
    case "climbing":
    case "hanging":
    case "kneeling":
    case "reeling":
    case "stunned":
    case "returning":
      if (boss.y < 120 && !isCountAway(boss))
        dangers.push({ from: boss, to: boss, keep: BOSS.radius + 95 });
  }
  const keep = BOSS.colony.half + 34;
  for (const { axis, at } of boss.lanes) {
    const across = axis === "across";
    const half = across ? FIELD.width / 2 : FIELD.height / 2;
    dangers.push({
      from: across ? { x: -half, y: at } : { x: at, y: -half },
      to: across ? { x: half, y: at } : { x: at, y: half },
      keep,
    });
  }
  for (const bat of countBatsOf(state)) {
    // The bats that come next.
    const to = { x: bat.x + bat.aimX * 230, y: bat.y + bat.aimY * 230 };
    dangers.push({ from: bat, to, keep: COUNT_BAT.radius + 44 });
  }
  return dangers;
}

/** The place under a herald moth, while the Count is wrapped or away and no dust hangs in the air; else null. */
export function underMoth(state: GameState, boss: Count, usual: Point): Point | null {
  if (boss.dust.length > 0 || !(isCountWrapped(boss) || isCountAway(boss))) return null;
  const moth = countMothsOf(state).find((each) => Math.abs(each.x) < FIELD.width / 2 - 120);
  return moth === undefined ? null : { x: moth.x + moth.side * 45, y: usual.y };
}

/** The place that the bot wants in the fight with the Count; `undefined` if the usual place is good. */
export function fightCount(state: GameState, usual: Point): Point | undefined {
  const boss = countOf(state);
  if (boss === undefined) return undefined;
  const { player } = state;
  const moth = underMoth(state, boss, usual);
  const want = moth ?? usual;
  const dangers = dangersOf(state, boss);
  const near = state.drops.filter(
    (drop) => Math.hypot(drop.x - player.x, drop.y - player.y) < NEAR_DROPS,
  );
  if (dangers.length === 0 && near.length < MANY_DROPS) return moth ?? undefined;
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceToLine(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(drop.radius + 40 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  // The danger at a place and on the way to it, where the drops will be then.
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / BOT_SPEED,
      );
    return (
      dangerAt(place, far / BOT_SPEED) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1))
    );
  };
  if (dangerOf(want) === 0) return moth ?? undefined;
  const places = [{ x: player.x, y: player.y }, ...placesAround(player, DIRECTIONS, DISTANCES)];
  return cheapest(
    want,
    places,
    (place) => dangerOf(place) * 100 + Math.hypot(place.x - want.x, place.y - want.y),
  );
}
