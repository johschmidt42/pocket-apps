import { ROACH_KING } from "../content/roachking.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { headOf, hopHeight } from "../sim/roachkinghead.ts";
import { roachKingOf, windSeconds } from "../sim/roachking.ts";
import { feelerCurve, feelerRoot, whipCurve } from "../sim/roachking-ways.ts";
import type { GameState, RoachKing, RoachKingHead } from "../sim/state.ts";

/**
 * The long antennas of the Cockroach King: their curves in each of his states. They are on his head: in phase 2 the head
 * stands on them as on stilts. All curves come from the state of the game. `roachking-feelers-view.ts` paints them.
 */

/** One antenna now: its curve, and how much it is a danger (0 to 1). */
export type Feeler = {
  side: 1 | -1;
  points: Point[];
  danger: number;
  /** True if it lies over his face. Else it comes out from under his head. */
  over: boolean;
  /** True if the view must show exactly this curve: then it does not smooth the change. */
  exact: boolean;
};

const SIDES = [1, -1] as const;
/** The length of an antenna at rest, and the one of a stilt under the head. */
const REST = 360;
const STILT = 190;
/** The antennas come out from under his head: their roots are this far behind its front. */
const BEHIND = 36;
const DOWN = -Math.PI / 2;

/** Turns a curve around its root: 0 for a body that looks down the screen. */
function turned(points: Point[], root: Point, angle: number): Point[] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return points.map(({ x, y }) => ({
    x: root.x + (x - root.x) * cos - (y - root.y) * sin,
    y: root.y + (x - root.x) * sin + (y - root.y) * cos,
  }));
}

/** A tangled antenna: loops in front of his face. */
function knot(root: Point, side: number, time: number): Point[] {
  const pull = 1 + 0.12 * Math.sin(time * 16);
  return Array.from({ length: 22 }, (_, joint) => {
    const part = joint / 21;
    const angle = side * (part * Math.PI * 4.6 + 0.9);
    const wide = (26 + 30 * Math.sin(part * Math.PI)) * pull;
    return {
      x: root.x + Math.sin(angle) * wide + side * 14 * Math.sin(part * 9),
      y: root.y - 46 * smooth(Math.min(part * 4, 1)) + Math.cos(angle * 0.9) * wide * 0.62,
    };
  });
}

/** An antenna of the king while his head is on. */
function kingFeeler(boss: RoachKing, side: 1 | -1, time: number): Feeler {
  const front = feelerRoot(boss);
  const root = { x: front.x - boss.aimX * BEHIND, y: front.y - boss.aimY * BEHIND };
  const seconds = boss.stateTicks * TICK_SECONDS;
  const wave = Math.sin(time * 2.1 + side) * 0.14;
  const calm = (points: Point[], over = false): Feeler => ({
    ...{ side, points, over },
    danger: 0,
    exact: false,
  });
  /** A curve in the direction of his body. */
  const own = (angle: number, bend: number, length: number) =>
    turned(
      feelerCurve(root, angle, bend, length, side),
      root,
      Math.atan2(boss.aimY, boss.aimX) - DOWN,
    );
  switch (boss.state) {
    case "winding": {
      if (side !== boss.side) return calm(own(-0.9 + wave, 1.2, REST));
      // It goes up and back, longer and longer, then it stands at the start of its sweep.
      const part = clamp(seconds / windSeconds(boss), 0, 1);
      const grown = smooth(Math.min(part * 1.6, 1));
      const inwards = boss.phase < 3 ? 1 : -1;
      const back = inwards * (0.34 * Math.sin(Math.PI * Math.min(part * 1.15, 1)));
      const tremble = 0.02 * Math.sin(time * 55) * part;
      const start = boss.phase < 3 ? 0.1 : DOWN - ROACH_KING.whip.over;
      const length = REST + (ROACH_KING.whip.length - REST) * grown;
      const points = feelerCurve(
        front,
        start + back * 0.5 + tremble,
        inwards * 0.12 + back * 1.6,
        length,
        side,
      );
      return { side, points, danger: 0.35 + 0.65 * part, over: true, exact: false };
    }
    case "whipping":
      if (side !== boss.side) return calm(own(-0.7, 1, REST));
      return { side, points: whipCurve(boss), danger: 1, over: true, exact: true };
    case "tangled":
      return calm(knot(front, side, time), true);
    case "cowering":
      // They lie around his body.
      return calm(own(0.5, 1.9 + 0.1 * Math.sin(time * 30), REST * 0.75), true);
    case "waiting":
    case "entering":
      return calm(own(-0.55 + wave * 0.4, 0.8, REST * 0.6));
    case "roaring":
    case "raging":
      return calm(own(-0.2 + 0.3 * Math.sin(time * 19 + side), 1 + wave * 3, REST));
    case "fluttering":
    case "upended":
      return calm(
        own(-0.8 + 0.5 * Math.sin(time * 9 + side), 1.5 * Math.sin(time * 7), REST * 0.9),
      );
    case "commanding":
      return calm(own(-1 + 0.25 * Math.sin(time * 14), 0.9, REST));
    case "charging":
    case "dizzy":
    case "idling":
    case "noticing":
    case "pawing":
    case "returning":
    case "rising":
    case "rummaging":
    case "spreading":
    case "stamping":
    case "strutting":
    case "throwing":
      return calm(own(-0.9 + wave, 1.2 + wave * 2, REST));
  }
}

/** The place on the head where the antenna of a side starts. */
function headRoot(head: RoachKingHead, side: number): Point {
  const size = 1 + 0.4 * hopHeight(head);
  return { x: head.x + side * 13 * size, y: head.y + 20 * size };
}

/** An antenna of the head without a body: a stilt, an arm that points, or a hand before the eyes. */
function headFeeler(head: RoachKingHead, side: 1 | -1, time: number): Feeler {
  const root = headRoot(head, side);
  const calm = (points: Point[], over = false): Feeler => ({
    ...{ side, points, over },
    danger: 0,
    exact: false,
  });
  const high = hopHeight(head);
  const step = Math.sin(time * 5 + side * 1.4);
  // First up and out to a knee, then down to the floor, as the leg of a spider. In a hop the legs hang down.
  const stilt = () => {
    const at = (x: number, y: number) => ({ x: head.x + side * x, y: head.y + y });
    const wide = 1 - 0.3 * high;
    return calm([
      root,
      at(62 * wide, 74 + 8 * step + 20 * high),
      at(112 * wide, 46 + 6 * step + 6 * high),
      at(128 * wide + 4 * step, -30 - 26 * high),
      at(134 * wide + 6 * step, -92 - 40 * high),
    ]);
  };
  switch (head.state) {
    case "pointing": {
      const dx = head.markX - root.x;
      if ((dx >= 0 ? 1 : -1) !== side) return stilt();
      // It shows the place to the body.
      const far = Math.min(Math.hypot(dx, head.markY - root.y) * 0.55, 330);
      const angle = Math.atan2(head.markY - root.y, Math.abs(dx));
      const jab = 1 + 0.07 * Math.sin(time * 24);
      return {
        side,
        points: feelerCurve(root, angle + 0.35, -0.5, far * jab, side),
        danger: 0.75,
        over: true,
        exact: false,
      };
    }
    case "blinded":
      // Both lie over its eyes.
      return calm(
        feelerCurve({ x: root.x + side * 14, y: root.y }, -0.7, -3.4 + 0.03 * step, 150, side),
        true,
      );
    case "confused":
      return calm(
        feelerCurve(
          root,
          0.9 + 0.6 * Math.sin(time * 8 + side),
          3 * Math.sin(time * 5),
          STILT,
          side,
        ),
      );
    case "popping":
    case "returning":
      return calm(feelerCurve(root, 0.9 + 0.5 * Math.sin(time * 16), 1.4, STILT * 1.2, side));
    case "cursing":
    case "hopping":
    case "standing":
    case "waiting":
      return stilt();
  }
}

/** Both antennas now: the one of the right side first. None when he is not in the field. */
export function feelersOf(state: GameState): Feeler[] {
  const boss = roachKingOf(state);
  if (boss === undefined || boss.state === "waiting") return [];
  const time = state.tick * TICK_SECONDS;
  const head = headOf(state);
  if (!boss.beheaded) return SIDES.map((side) => kingFeeler(boss, side, time));
  if (head === undefined || head.state === "waiting") return [];
  return SIDES.map((side) => headFeeler(head, side, time));
}

/** The curves of the last `count` moments of a sweep: the view paints them as its trail. */
export function whipTrail(boss: RoachKing, count: number): Point[][] {
  if (boss.state !== "whipping") return [];
  return Array.from({ length: count }, (_, index) => boss.stateTicks - (index + 1) * 2.5)
    .filter((stateTicks) => stateTicks > 0)
    .map((stateTicks) => whipCurve({ ...boss, stateTicks }));
}
