import { Group } from "three";
import { NEST } from "../content/enemies.ts";
import { ENEMY_FIGURES, SEEN_FROM_ABOVE } from "../models/figures.ts";
import { clamp } from "../models/pose.ts";
import { platesOf } from "../sim/beetles.ts";
import { isChained } from "../sim/caterpillars.ts";
import { isWrapped } from "../sim/cocoons.ts";
import { isArmored } from "../sim/earwigs.ts";
import { attacksInLine } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type {
  Ant,
  Beetle,
  Bombardier,
  Earwig,
  Enemy,
  GameState,
  Mosquito,
  Stinkbug,
  Nest,
  Wasp,
  Weaver,
} from "../sim/state.ts";
import { isHunting } from "../sim/wasps.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";

/** The pictures of all enemies. */
export type EnemiesView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  /** Removes all pictures. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The motion of the figure for each state of the sim. A waiting enemy has no picture. */
const ANT_MOTION: Record<Ant["state"], string> = {
  waiting: "hover",
  entering: "enter",
  formation: "hover",
  spitting: "spit",
};
const MOSQUITO_MOTION: Record<Mosquito["state"], string> = {
  waiting: "hover",
  entering: "hover",
  hovering: "hover",
  aiming: "aim",
  warning: "warn",
  diving: "dive",
  returning: "hover",
};
const EARWIG_MOTION: Record<Earwig["state"], string> = {
  waiting: "crawl",
  entering: "crawl",
  clinging: "cling",
  crawling: "crawl",
  snapping: "snap",
  sweeping: "sweep",
  returning: "crawl",
};
const BEETLE_MOTION: Record<Beetle["state"], string> = {
  waiting: "hover",
  entering: "hover",
  hovering: "hover",
  warning: "warn",
  ramming: "ram",
  stuck: "stuck",
  climbing: "hover",
};
const BOMBARDIER_MOTION: Record<Bombardier["state"], string> = {
  waiting: "hover",
  entering: "hover",
  hovering: "hover",
  aiming: "aim",
  recoiling: "recoil",
};
const STINKBUG_MOTION: Record<Stinkbug["state"], string> = {
  waiting: "hover",
  entering: "hover",
  cruising: "hover",
  charging: "charge",
  releasing: "release",
};
const NEST_MOTION: Record<Nest["state"], string> = {
  waiting: "hang",
  lowering: "hang",
  hanging: "hang",
  hatching: "hatch",
};
const WASP_MOTION: Record<Wasp["state"], string> = {
  waiting: "hover",
  emerging: "emerge",
  hovering: "hover",
  buzzing: "buzz",
  hunting: "hunt",
  looping: "hunt",
};
const WEAVER_MOTION: Record<Weaver["state"], string> = {
  waiting: "lower",
  lowering: "lower",
  spinning: "spin",
  sitting: "sit",
  threatening: "threat",
  dropping: "bite",
  biting: "bite",
  climbing: "climb",
  running: "spin",
  mending: "mend",
};
/** These motions show an attack. A hit in the gas must not hide them. */
const ATTACK_MOTIONS = new Set([
  "spit",
  "aim",
  "warn",
  "dive",
  "fuse",
  "chain",
  "snap",
  "sweep",
  "ram",
  "recoil",
  "charge",
  "release",
  "hatch",
  "emerge",
  "buzz",
  "hunt",
  "threat",
  "bite",
]);
/**
 * An enemy that the player sees from above turns to its direction with this speed, in radians per second.
 * In an attack, it turns at once.
 */
const TURN_SPEED = 9;
/** The enemies that the player sees from above. The view turns them to their direction. */
type SeenFromAbove = Mosquito | Earwig | Beetle | Bombardier | Stinkbug | Wasp | Weaver;
const isSeenFromAbove = (enemy: Enemy): enemy is SeenFromAbove =>
  SEEN_FROM_ABOVE.includes(enemy.kind);
/** True if the enemy is in an attack. Then its direction is fixed, and the view shows it at once. */
function attacks(enemy: SeenFromAbove): boolean {
  switch (enemy.kind) {
    case "earwig":
      return !isArmored(enemy);
    case "bombardier":
      // After the bang, it stays turned to its shot. While it aims, it turns to Seven with the normal speed.
      return enemy.state === "recoiling";
    case "mosquito":
    case "beetle":
      return attacksInLine(enemy);
    case "stinkbug":
      // It turns to Seven with the normal speed: a heavy bug.
      return false;
    case "wasp":
      // Its direction is its flight: the figure follows its curve at once.
      return isHunting(enemy);
    case "weaver":
      // On its thread and on its web, it runs fast: the figure follows its way at once. In its hub, it turns slowly to
      // Seven.
      return enemy.state !== "sitting" && enemy.state !== "mending";
  }
}
/** The motion "spit" can start in this number of ticks after the sim began the spit. */
const SPIT_START_TICKS = 30;
/** The length of the motion "death" of the ant. */
const DEATH_SECONDS = 0.5;
/** A wrapped enemy moves this much slower in its silk: it struggles a little. A hit still shows at full speed. */
const WRAPPED_SPEED = 0.08;
/** At this speed to the side (field units per second), an ant leans fully. */
const FULL_LEAN_SPEED = 500;
/** An ant looks straight at a player that is this far away, and to the side at a nearer one. */
const LOOK_DISTANCE = 350;

/** The motion of the figure for the state of an enemy. */
function motionOf(enemy: Enemy): string {
  switch (enemy.kind) {
    case "ant":
      return ANT_MOTION[enemy.state];
    case "mosquito":
      return MOSQUITO_MOTION[enemy.state];
    case "caterpillar":
      if (enemy.state !== "fusing") return "hover";
      // A short fuse is a chain: the caterpillar swells fast.
      return isChained(enemy) ? "chain" : "fuse";
    case "earwig":
      return EARWIG_MOTION[enemy.state];
    case "beetle":
      return BEETLE_MOTION[enemy.state];
    case "bombardier":
      return BOMBARDIER_MOTION[enemy.state];
    case "stinkbug":
      return STINKBUG_MOTION[enemy.state];
    case "nest":
      return NEST_MOTION[enemy.state];
    case "wasp":
      return WASP_MOTION[enemy.state];
    case "weaver":
      return WEAVER_MOTION[enemy.state];
  }
}

export function createEnemiesView(): EnemiesView {
  const object = new Group();
  const alive = new Map<number, FigureView>();
  /** The figures of dead enemies. They play their death and go away. */
  let dying: { figure: FigureView; seconds: number; heading: number }[] = [];
  /** The direction of each enemy that the player sees from above: the angle of its front, 0 is up. */
  const headings = new Map<number, number>();
  const turnTo = (enemy: SeenFromAbove, seconds: number): number => {
    const target = Math.atan2(enemy.aimY, enemy.aimX) - Math.PI / 2;
    const now = headings.get(enemy.id) ?? target;
    // The shortest way to the target angle, from -PI to PI.
    const gap = Math.atan2(Math.sin(target - now), Math.cos(target - now));
    const most = TURN_SPEED * seconds;
    const next = attacks(enemy) ? target : now + Math.min(Math.max(gap, -most), most);
    headings.set(enemy.id, next);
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
      figure = createFigureView(ENEMY_FIGURES[enemy.kind], enemy.id * 0.37);
      alive.set(enemy.id, figure);
      object.add(figure.object);
    }
    return figure;
  };
  const place = (figure: FigureView, x: number, y: number, id: number) => {
    // The pose can move the figure a little. The place of the sim comes on top of it.
    figure.object.position.x += x;
    figure.object.position.y += y;
    // Two ants never have the same distance to the camera. Thus they cover each other in a clear order.
    figure.object.position.z = id * 0.5;
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      const hit = new Set<number>();
      for (const event of events) {
        if (event.type === "enemy-hit") hit.add(event.id);
        if (event.type !== "enemy-died") continue;
        const figure = alive.get(event.id);
        if (figure === undefined) continue;
        alive.delete(event.id);
        figure.play("death");
        dying.push({ figure, seconds: 0, heading: headings.get(event.id) ?? 0 });
        headings.delete(event.id);
      }

      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        const figure = figureOf(enemy);
        const wanted = motionOf(enemy);
        const now = figure.motion();
        if (wanted === "spit") {
          // Only at the start of the spit. Else a late picture starts the motion a second time.
          if (now !== "spit" && enemy.stateTicks < SPIT_START_TICKS) figure.play("spit");
        } else if (ATTACK_MOTIONS.has(wanted)) {
          if (now !== wanted) figure.play(wanted);
        } else if (hit.has(enemy.id)) {
          if (now !== "hit") figure.play("hit");
        } else if (now !== wanted && now !== "hit") {
          figure.play(wanted);
        }
        const speedX = (enemy.x - enemy.prevX) * TICKS_PER_SECOND;
        const slow = isWrapped(state, enemy) && figure.motion() !== "hit";
        figure.update(slow ? seconds * WRAPPED_SPEED : seconds, {
          lean: [clamp(speedX / FULL_LEAN_SPEED, -1, 1), 0],
          look: [
            clamp((state.player.x - enemy.x) / LOOK_DISTANCE, -1, 1),
            clamp((state.player.y - enemy.y) / LOOK_DISTANCE, -1, 1),
          ],
          spots: 0,
          ...(enemy.kind === "beetle" ? { plates: platesOf(enemy) } : {}),
          ...(enemy.kind === "nest" ? { wear: 1 - enemy.hitPoints / NEST.hitPoints } : {}),
          ...(enemy.kind === "wasp" ? { angry: enemy.angry } : {}),
        });
        place(
          figure,
          enemy.prevX + (enemy.x - enemy.prevX) * alpha,
          enemy.prevY + (enemy.y - enemy.prevY) * alpha,
          enemy.id,
        );
        if (isSeenFromAbove(enemy)) figure.object.rotation.z = turnTo(enemy, seconds);
      }

      dying = dying.filter((entry) => {
        entry.seconds += seconds;
        if (entry.seconds >= DEATH_SECONDS) {
          remove(entry.figure);
          return false;
        }
        // The figure stays where it died, in its direction.
        const { x, y, z } = entry.figure.object.position;
        // A beetle dies only without its armor: its plates do not come back. A nest dies with all its cracks.
        entry.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0, plates: 0, wear: 1 });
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
