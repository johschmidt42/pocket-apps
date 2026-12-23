import type { FieldView } from "../content/field-view.ts";
import { Group } from "three";
import { DAMSELFLY } from "../content/dancers.ts";
import { DAMSELFLY_COLORS } from "../models/damselfly.ts";
import { clamp } from "../models/pose.ts";
import { dartPart, dartPoint, isWheeling } from "../sim/damselflies.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Damselfly, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type LinePoint, type Tint } from "./water-lines.ts";

/**
 * The marks around the damselflies, under their figures: the afterimages of a step aside, the light blue ring of their
 * weak moment, the wheel that two of them draw in the air, and the two pink lines of their dart.
 */
export type DamselflyMarksView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The afterimages of one step: this many, and the last one goes out after this time. */
const GHOSTS = { count: 5, seconds: 0.34, most: 60 };
/** Half the side of the square of an afterimage, in field units. */
const GHOST_SIZE = 62;
/** The trail of the wheel: a point each time after `every` seconds, this many points. */
const TRAIL = { every: 0.016, points: 46, half: 7 };
/** The line of a dart has this many parts, and a dash and its gap are this many of them. */
const LINE = { parts: 64, dash: 4 };
const RING_PARTS = 40;
const MOST_PARTS = 2600;

const TURQUOISE: Tint = [0.42, 1, 0.9, 1];
const LIGHT_BLUE: Tint = [0.56, 0.9, 1, 1];
const PINK: Tint = [1, 0.18, 0.5, 1];
const WHITE: Tint = [1, 0.95, 0.97, 1];

const clear = ([red, green, blue, alpha]: Tint, part: number): Tint => [
  red,
  green,
  blue,
  alpha * part,
];

/** Paints the afterimage: the shape of a damselfly with open wings in one light color, its head up. */
function paintGhost() {
  return textureOf(
    canvasOf(128, 128, 1.5, (context) => {
      const shapes = () => {
        context.beginPath();
        context.ellipse(0, -15, 8, 13, 0, 0, 2 * Math.PI);
        context.moveTo(16, -32);
        context.ellipse(0, -32, 16, 6, 0, 0, 2 * Math.PI);
        context.roundRect(-3.5, -8, 7, 60, 3.5);
        for (const side of [-1, 1]) {
          context.moveTo(side * 4, -16);
          context.bezierCurveTo(side * 18, -42, side * 54, -44, side * 58, -30);
          context.bezierCurveTo(side * 60, -16, side * 28, -8, side * 4, -13);
          context.moveTo(side * 4, -10);
          context.bezierCurveTo(side * 26, -10, side * 52, -2, side * 50, 10);
          context.bezierCurveTo(side * 44, 20, side * 18, 10, side * 4, -7);
        }
      };
      shapes();
      context.fillStyle = DAMSELFLY_COLORS.chest;
      context.fill("nonzero");
      context.strokeStyle = "#c8fff4";
      context.lineWidth = 2.6;
      context.stroke();
    }),
  );
}

type Ghost = { from: Point; to: Point; seconds: number };
type Trail = { points: Point[]; seconds: number; seen: boolean };

export function createDamselflyMarksView(): DamselflyMarksView {
  const object = new Group();
  object.name = "damselfly-marks";
  object.position.z = LAYER.mark + 6;
  const sheet = paintGhost();
  const lines = createWaterLines("damselfly-lines", MOST_PARTS);
  const ghosts = createSpriteBatch({ name: "damselfly-ghosts", sheet, most: GHOSTS.most });
  ghosts.object.position.z = 1;
  object.add(lines.object, ghosts.object);
  let time = 0;
  let steps: Ghost[] = [];
  const trails = new Map<number, Trail>();

  /** The line of a dart: it draws itself in a moment, its dashes run along it, and it ends where the dart is. */
  const drawDart = (fly: Damselfly, from: number, shown: number, view: FieldView) => {
    const points: LinePoint[] = [];
    const soft: LinePoint[] = [];
    for (let part = 0; part <= LINE.parts; part++) {
      const at = part / LINE.parts;
      if (at < from) continue;
      if (at > shown) break;
      const point = dartPoint(fly, at, view);
      // It fades at its end: there it leaves the field of Seven.
      const fade = Math.min((1 - at) * 5, 1);
      const run = (((part / LINE.dash - time * 5) % 1) + 1) % 1;
      const beat = 0.75 + 0.25 * Math.sin(time * 24);
      soft.push({ ...point, half: DAMSELFLY.radius * 0.9, color: clear(PINK, 0.26 * fade * beat) });
      points.push({
        ...point,
        half: 1.2 + 4.2 * run,
        color: clear(run > 0.5 ? WHITE : PINK, fade * 0.95),
      });
    }
    lines.line(soft);
    lines.line(points);
  };

  /** The trail of a dancer: the line of the wheel, as a brush of light. */
  const drawTrail = ({ points }: Trail, head: Point) => {
    const all = [head, ...points];
    if (all.length < 3) return;
    for (const [half, strength, tint] of [
      [TRAIL.half, 0.3, TURQUOISE],
      [TRAIL.half * 0.32, 0.95, WHITE],
    ] as const) {
      lines.line(
        all.map((point, index) => {
          const part = index / TRAIL.points;
          return {
            ...point,
            half: half * (1 - 0.8 * part),
            color: clear(tint, strength * (1 - part) ** 1.2),
          };
        }),
      );
    }
  };

  /** The ring of the weak moment: it closes while its time runs out. */
  const drawWeak = (fly: Damselfly, at: Point) => {
    const part = clamp((fly.stateTicks * TICK_SECONDS) / DAMSELFLY.winded.seconds, 0, 1);
    const radius = DAMSELFLY.radius * (3.3 - 1.6 * part);
    const strength = Math.min(part * 12, 1);
    lines.line(
      Array.from({ length: RING_PARTS + 1 }, (_, index): LinePoint => {
        const angle = (index / RING_PARTS) * 2 * Math.PI;
        const far =
          radius + 2 * Math.sin(angle * 5 + fly.id) + 1.4 * Math.sin(angle * 3 + time * 4);
        return {
          x: at.x + Math.cos(angle) * far,
          y: at.y + Math.sin(angle) * far,
          half: 3.4 * (0.7 + 0.3 * Math.sin(angle * 2 + time * 3)),
          color: clear(LIGHT_BLUE, 0.9 * strength),
        };
      }),
    );
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const event of events) {
        if (event.type !== "damselfly-dodge") continue;
        steps.push({ from: event, to: { x: event.toX, y: event.toY }, seconds: 0 });
      }
      lines.begin();
      ghosts.begin();
      for (const trail of trails.values()) trail.seen = false;
      for (const enemy of state.enemies) {
        if (enemy.kind !== "damselfly" || enemy.state === "waiting") continue;
        const at = between(enemy, alpha);
        if (enemy.state === "winded") drawWeak(enemy, at);
        const part = dartPart(enemy, state.field.view);
        if (part !== null) {
          const warned =
            (enemy.stateTicks * TICK_SECONDS -
              DAMSELFLY.wheel.seconds +
              DAMSELFLY.wheel.lockSeconds) /
            0.28;
          drawDart(
            enemy,
            part,
            enemy.state === "darting" ? 1 : clamp(warned, 0, 1),
            state.field.view,
          );
        }
        const trail = trails.get(enemy.id) ?? { points: [], seconds: 0, seen: true };
        trails.set(enemy.id, trail);
        trail.seen = true;
        trail.seconds += seconds;
        const dances = isWheeling(enemy) && enemy.state !== "joining";
        while (trail.seconds >= TRAIL.every) {
          trail.seconds -= TRAIL.every;
          if (dances) trail.points.unshift({ ...at });
          if (!dances || trail.points.length > TRAIL.points) trail.points.pop();
        }
        drawTrail(trail, dances ? at : (trail.points[0] ?? at));
      }
      for (const [id, trail] of trails) if (!trail.seen) trails.delete(id);
      steps = steps.filter((step) => step.seconds < GHOSTS.seconds);
      for (const step of steps) {
        step.seconds += seconds;
        for (let index = 0; index < GHOSTS.count; index++) {
          const part = index / GHOSTS.count;
          // The first afterimage, at the old place, goes out first.
          const left = 1 - step.seconds / (GHOSTS.seconds * (0.45 + 0.55 * part));
          if (left <= 0) continue;
          ghosts.add({
            x: step.from.x + (step.to.x - step.from.x) * part,
            y: step.from.y + (step.to.y - step.from.y) * part,
            wide: GHOST_SIZE,
            high: GHOST_SIZE,
            // It looks down at Seven when it steps aside.
            turn: Math.PI,
            alpha: left * (0.3 + 0.35 * part),
          });
        }
      }
      lines.end();
      ghosts.end();
    },
    reset() {
      steps = [];
      trails.clear();
    },
    dispose() {
      lines.dispose();
      ghosts.dispose();
      sheet.dispose();
    },
  };
}
