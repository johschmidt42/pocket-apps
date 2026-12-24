import { GREAT_WEAVER as BOSS, WEAVER_FEET, WEAVER_LEGS } from "../content/greatweaver.ts";
import { smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { weaverPoint } from "./greatweaver-body.ts";
import { nearestThread } from "./greatweaver-web.ts";
import type { GreatWeaver, WeaverFoot } from "./state.ts";

// The legs of the Great Weaver (`greatweaver.ts`): each foot stands on a thread of her web. When her body moved away from it,
// the foot steps to the thread that is nearest to its place at rest. The legs walk in two sets that take turns, as the legs of a
// real spider do. The view reads the places of the feet and draws the legs to them.

/** A foot that is farther than this from its place at rest steps. */
const SLACK = 44;
/** A foot goes no farther than this from its way to find a thread. */
const REACH = 62;
/** The time of a step while she walks slowly, and in a rush. */
const STEP_SECONDS = { slow: 0.17, fast: 0.075 };
/** Her feet step this far ahead of her way, in seconds of her way. */
const AHEAD = 0.13;
/** In the air and in a hole, the feet go to their places in about this time. */
const FOLLOW = 9;

/** The place of a foot at rest. `wide`: how far the legs are out, 1 as at rest. */
export function footHome(boss: GreatWeaver, leg: number, wide = 1): Point {
  const right = leg < WEAVER_LEGS / 2;
  const rest = WEAVER_FEET[leg % (WEAVER_LEGS / 2)] ?? WEAVER_FEET[0];
  return weaverPoint(boss, rest.along * wide, (right ? 1 : -1) * rest.across * wide);
}

/** All feet at their places at rest. */
export function newFeet(boss: GreatWeaver): WeaverFoot[] {
  return Array.from({ length: WEAVER_LEGS }, (_, leg) => ({
    ...footHome(boss, leg),
    lift: 0,
    step: null,
  }));
}

/** The set of a leg: neighbors are in different sets, and so are the two legs of a pair. */
export function setOfLeg(leg: number): 0 | 1 {
  const pair = leg % (WEAVER_LEGS / 2);
  return (pair + (leg < WEAVER_LEGS / 2 ? 0 : 1)) % 2 === 0 ? 0 : 1;
}

/** True while her feet hold no thread: she is near the camera, or she hangs in a hole. */
const isLoose = (boss: GreatWeaver) => boss.air > 0.12 || boss.state === "hanging";

/** The feet for one tick. `before`: where she was before this tick. */
export function moveFeet(boss: GreatWeaver, before: Point): void {
  if (isLoose(boss)) {
    // Near the camera, her legs are drawn in. In a hole they hold the edges, wide.
    const wide = boss.state === "hanging" ? 1.12 : 0.86;
    boss.feet.forEach((foot, leg) => {
      const home = footHome(boss, leg, wide);
      const part = Math.min(FOLLOW * TICK_SECONDS, 1);
      foot.step = null;
      foot.x += boss.x - before.x + (home.x - foot.x) * part;
      foot.y += boss.y - before.y + (home.y - foot.y) * part;
      foot.lift = boss.state === "hanging" ? 0 : 1;
    });
    return;
  }
  const speedX = (boss.x - before.x) / TICK_SECONDS;
  const speedY = (boss.y - before.y) / TICK_SECONDS;
  const speed = Math.hypot(speedX, speedY);
  const all = ticksOf(
    speed > BOSS.phases[5].walkSpeed + 60 ? STEP_SECONDS.fast : STEP_SECONDS.slow,
  );
  const lifted = boss.feet.map(({ step }) => step !== null);
  boss.feet.forEach((foot, leg) => {
    if (foot.step !== null) {
      stepOn(foot, foot.step);
      return;
    }
    foot.lift = 0;
    const home = footHome(boss, leg);
    const far = distanceOf(home, foot);
    // A foot that is far behind does not wait for the other set.
    const waits = lifted.some((up, other) => up && setOfLeg(other) !== setOfLeg(leg));
    if (far < SLACK || (waits && far < SLACK * 2.4)) return;
    const goal = { x: home.x + speedX * AHEAD, y: home.y + speedY * AHEAD };
    const thread = nearestThread(boss, goal);
    // Over a hole the next thread can be far away: then the foot hangs in the air.
    const to = distanceOf(thread, goal) > REACH ? goal : thread;
    if (distanceOf(to, foot) < 12) return;
    foot.step = { fromX: foot.x, fromY: foot.y, toX: to.x, toY: to.y, ticks: 0, all };
    lifted[leg] = true;
  });
}

/** One tick of a step: up, over, and down on the next thread. */
function stepOn(foot: WeaverFoot, step: NonNullable<WeaverFoot["step"]>): void {
  step.ticks += 1;
  const part = Math.min(step.ticks / step.all, 1);
  const way = smooth(part);
  foot.x = step.fromX + (step.toX - step.fromX) * way;
  foot.y = step.fromY + (step.toY - step.fromY) * way;
  foot.lift = Math.sin(Math.PI * part);
  if (part < 1) return;
  foot.lift = 0;
  foot.step = null;
}
