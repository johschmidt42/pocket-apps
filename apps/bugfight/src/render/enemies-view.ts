import { darkOf, lightAt } from "../sim/lamps.ts";
import { Group } from "three";
import { BOSS_DEATH_MOTION_SECONDS } from "../models/boss-death.ts";
import { clamp } from "../models/pose.ts";
import { isBossKind } from "../sim/boss.ts";
import { isWrapped } from "../sim/cocoons.ts";
import { speedShare } from "../sim/core-effects.ts";
import { underOf } from "../sim/enemy-kinds.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { Enemy, GameState } from "../sim/state.ts";
import { segmentBursts } from "./centipede-effects.ts";
import { lookOf, type Facing } from "./enemy-looks.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { between } from "./between.ts";

/** The pictures of all enemies. */
export type EnemiesView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  /** Removes all pictures. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/**
 * An enemy that the player sees from above turns to its direction with this speed, in radians per second.
 * In an attack, it turns at once.
 */
const TURN_SPEED = 9;
/** The motion "spit" can start in this number of ticks after the sim began the spit. */
const SPIT_START_TICKS = 30;
/**
 * A dead enemy stays this long: the length of the motion "death" of the ant. The motion "death" of each kind lasts at
 * least this long: else the figure goes back to its base motion and shows again for a moment.
 */
export const DEATH_SECONDS = 0.5;
/** How fast an enemy that a blow threw away gets slower. */
const PUSH_DRAG = 2.2;
/** A wrapped enemy moves this much slower in its silk: it struggles a little. A hit still shows at full speed. */
const WRAPPED_SPEED = 0.08;
/** At this speed to the side (field units per second), an ant leans fully. */
const FULL_LEAN_SPEED = 500;
/** An ant looks straight at a player that is this far away, and to the side at a nearer one. */
const LOOK_DISTANCE = 350;

export function createEnemiesView(): EnemiesView {
  const object = new Group();
  const alive = new Map<number, FigureView>();
  /** The figures of dead enemies. They play their death and go away. */
  let dying: {
    figure: FigureView;
    seconds: number;
    heading: number;
    boss: boolean;
    /** The length of its death, and the speed of the blow that threw it away. */
    length: number;
    push: Point;
    /** Only a segment of the giant centipede: the time that it lies stiff before it bursts. */
    stiff: number;
  }[] = [];
  /** The direction of each enemy that the player sees from above: the angle of its front, 0 is up. */
  const headings = new Map<number, number>();
  const turnTo = (id: number, facing: Facing, seconds: number): number => {
    const target = Math.atan2(facing.front.aimY, facing.front.aimX) - Math.PI / 2;
    const now = headings.get(id) ?? target;
    // The shortest way to the target angle, from -PI to PI.
    const gap = Math.atan2(Math.sin(target - now), Math.cos(target - now));
    const most = TURN_SPEED * seconds;
    const next = facing.atOnce ? target : now + Math.min(Math.max(gap, -most), most);
    headings.set(id, next);
    return next;
  };

  const remove = (figure: FigureView) => {
    object.remove(figure.object);
    figure.dispose();
  };
  const figureOf = (enemy: Enemy): FigureView => {
    let figure = alive.get(enemy.id);
    if (figure === undefined) {
      // Each enemy starts at another moment of its motion. Thus the wings do not all beat together.
      figure = createFigureView(lookOf(enemy.kind).figure, enemy.id * 0.37);
      alive.set(enemy.id, figure);
      object.add(figure.object);
    }
    return figure;
  };
  const place = (figure: FigureView, x: number, y: number, id: number, depth: number) => {
    // The pose can move the figure a little. The place of the sim comes on top of it.
    figure.object.position.x += x;
    figure.object.position.y += y;
    // Two ants never have the same distance to the camera. Thus they cover each other in a clear order.
    figure.object.position.z = id * 0.5 + depth;
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      const hit = new Set<number>();
      const later = segmentBursts(events);
      for (const event of events) {
        if (event.type === "enemy-hit") hit.add(event.id);
        if (event.type !== "enemy-died") continue;
        const figure = alive.get(event.id);
        if (figure === undefined) continue;
        alive.delete(event.id);
        const stiff = later.get(event.id) ?? 0;
        if (stiff === 0) figure.play("death");
        dying.push({
          figure,
          seconds: 0,
          heading: headings.get(event.id) ?? 0,
          boss: isBossKind(event.kind),
          length:
            lookOf(event.kind).deathSeconds ??
            (isBossKind(event.kind) ? BOSS_DEATH_MOTION_SECONDS : DEATH_SECONDS),
          push: event.push ?? { x: 0, y: 0 },
          stiff,
        });
        headings.delete(event.id);
      }

      for (const enemy of state.enemies) {
        const shown = alive.get(enemy.id);
        // A segment of the giant centipede can wait again: under the leaves.
        if (shown !== undefined) shown.object.visible = enemy.state !== "waiting";
        if (enemy.state === "waiting") continue;
        const look = lookOf(enemy.kind);
        // The fruit flies and the bottles have their own views.
        if (look.ownView === true) continue;
        const figure = figureOf(enemy);
        const wanted = look.motion(enemy);
        const now = figure.motion();
        if (wanted === "spit") {
          // Only at the start of the spit. Else a late picture starts the motion a second time.
          if (now !== "spit" && enemy.stateTicks < SPIT_START_TICKS) figure.play("spit");
        } else if (look.attackMotions.includes(wanted)) {
          if (now !== wanted) figure.play(wanted);
        } else if (hit.has(enemy.id)) {
          if (now !== "hit") figure.play("hit");
        } else if (now !== wanted && now !== "hit") {
          figure.play(wanted);
        }
        const speedX = (enemy.x - enemy.prevX) * TICKS_PER_SECOND;
        const slow = isWrapped(state, enemy) && figure.motion() !== "hit";
        // A sticky enemy moves slower: its legs and wings too.
        const share = speedShare(state, enemy);
        figure.update((slow ? seconds * WRAPPED_SPEED : seconds) * share, {
          lean: [clamp(speedX / FULL_LEAN_SPEED, -1, 1), 0],
          look: [
            clamp((state.player.x - enemy.x) / LOOK_DISTANCE, -1, 1),
            clamp((state.player.y - enemy.y) / LOOK_DISTANCE, -1, 1),
          ],
          spots: 0,
          ...look.input?.(enemy),
        });
        const at = between(enemy, alpha);
        place(figure, at.x, at.y, enemy.id, look.depth?.(enemy) ?? 0);
        // The size on top of the size of the pose (a boss grows in its pose): the update set the pose just now.
        const size = look.size?.(enemy);
        if (size !== undefined) figure.object.scale.multiplyScalar(size);
        const opacity = look.opacity?.(enemy);
        if (opacity !== undefined) figure.fade(opacity);
        // Under water, it is a dark shade: smaller, and half as clear.
        const under = underOf(enemy);
        figure.sink(under);
        const { lamps } = state.wave;
        if (lamps !== undefined)
          figure.shade(darkOf(state) * (1 - lightAt(state, enemy.x, enemy.y)));
        if (under > 0) {
          figure.object.scale.multiplyScalar(1 - 0.14 * under);
          figure.fade((opacity ?? 1) * (1 - 0.5 * under));
        } else if (opacity === undefined) figure.fade(1);
        // A kind with no size has a view of its own (the feet of the harvestman).
        if (size === 0) figure.object.visible = false;
        const facing = look.seenFromAbove?.(enemy);
        if (facing !== undefined) figure.object.rotation.z = turnTo(enemy.id, facing, seconds);
      }
      // An enemy that left the field without a death, for example a ball that rolled out: its figure goes at once.
      const present = new Set(state.enemies.map((enemy) => enemy.id));
      for (const [id, figure] of alive) {
        if (present.has(id)) continue;
        remove(figure);
        alive.delete(id);
        headings.delete(id);
      }

      dying = dying.filter((entry) => {
        if (entry.stiff > 0) {
          entry.stiff -= seconds;
          if (entry.stiff <= 0) entry.figure.play("death");
          return true;
        }
        entry.seconds += seconds;
        if (entry.seconds >= entry.length) {
          remove(entry.figure);
          return false;
        }
        // The figure stays where it died, in its direction. A blow throws it away: it slides on, slower and slower.
        const { z } = entry.figure.object.position;
        const x = entry.figure.object.position.x + entry.push.x * seconds;
        const y = entry.figure.object.position.y + entry.push.y * seconds;
        const slower = Math.exp(-PUSH_DRAG * seconds);
        entry.push = { x: entry.push.x * slower, y: entry.push.y * slower };
        // A beetle dies only without its armor: its plates do not come back. A nest dies with all its cracks. A boss
        // dies in its full rage: angry, with its mad face.
        entry.figure.update(seconds, {
          lean: [0, 0],
          look: [0, 0],
          spots: 0,
          plates: 0,
          wear: 1,
          ...(entry.boss ? { angry: true, mad: 1, follower: false } : {}),
        });
        entry.figure.object.position.set(x, y, z);
        entry.figure.object.rotation.z = entry.heading;
        return true;
      });
    },
    reset() {
      for (const figure of alive.values()) remove(figure);
      alive.clear();
      headings.clear();
      for (const entry of dying) remove(entry.figure);
      dying = [];
    },
    dispose() {
      for (const figure of alive.values()) figure.dispose();
      for (const entry of dying) entry.figure.dispose();
    },
  };
}
