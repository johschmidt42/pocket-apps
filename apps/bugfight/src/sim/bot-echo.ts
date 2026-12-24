import { ECHO_LAKE } from "../content/echo-lake.ts";
import { isDropAt, safestPlace } from "./bot-paths.ts";
import { crystalLight, echoLakeOf } from "./echo-lake.ts";
import type { Point } from "./enemy-helpers.ts";
import { FRONT_FIELD } from "./field.ts";
import { PLAYER_HIT_RADIUS, type EchoOlm, type GameState } from "./state.ts";

// What the bot does on the dark lake: it flies around the rocks, shoots at the dark crystals and at the enemies, and gets
// over or under the line of the olm.

const HEIGHT = -230;
const ROOM = 34;
const AHEAD = 2.6;

/** The height at which the bot is out of the way of the olm: its usual one, or a place over it or under it. */
function heightFor(olms: readonly EchoOlm[], now: number): number {
  const free = (y: number) =>
    olms.every((olm) => Math.abs(olm.y - y) > ECHO_LAKE.olm.wide + PLAYER_HIT_RADIUS + 45);
  const heights = [HEIGHT, HEIGHT + 170, HEIGHT - 150, HEIGHT + 260].filter(free);
  return (
    heights.toSorted(
      (one, other) =>
        Math.abs(one - HEIGHT) +
        Math.abs(one - now) * 0.5 -
        (Math.abs(other - HEIGHT) + Math.abs(other - now) * 0.5),
    )[0] ?? HEIGHT
  );
}

/** Where the bot wants to be, and if it fires. Undefined in other levels. */
export function fightEchoLake(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire?: boolean }) | undefined {
  const lake = echoLakeOf(state);
  if (lake === null) return undefined;
  const { player, drops } = state;
  const rocks = lake.things.filter(({ what }) => what === "rock");
  const goals = [
    ...lake.things
      .filter(
        (thing) =>
          thing.what === "crystal" &&
          crystalLight(thing) < 0.5 &&
          !thing.paid &&
          thing.y > player.y + 90 &&
          thing.y < FRONT_FIELD.top,
      )
      .map(({ x, y }) => ({ x, bonus: 420 - (y - player.y) * 0.3 })),
    ...state.enemies
      .filter(({ y }) => y > player.y && y < FRONT_FIELD.top)
      .map(({ x }) => ({ x, bonus: 120 })),
  ];
  if (goals.length === 0) goals.push({ x: want.x, bonus: 0 });
  const place = safestPlace(state, {
    ...{ y: heightFor(lake.olms, player.y), speed, ahead: AHEAD },
    danger: (at, seconds) => {
      let hurts = isDropAt(drops, at, seconds) ? 1.2 : 0;
      for (const { x, y, radius } of rocks) {
        const far = Math.hypot(at.x - x, at.y - (y - lake.speed * seconds));
        const near = radius * ECHO_LAKE.solid + PLAYER_HIT_RADIUS + ROOM;
        if (far < near) hurts += 1 + (near - far) / near;
      }
      for (const { x, y, prevX, prevY } of state.enemies) {
        const ahead = Math.min(seconds, 0.6) / 0.00833;
        const far = Math.hypot(at.x - x - (x - prevX) * ahead, at.y - y - (y - prevY) * ahead);
        if (far < 75) hurts += 0.8;
      }
      return hurts;
    },
    cost: (x) =>
      Math.min(...goals.map((goal) => Math.abs(goal.x - x) - goal.bonus)) +
      Math.abs(x - player.x) * 0.15,
  });
  return { ...place, fire: true };
}
