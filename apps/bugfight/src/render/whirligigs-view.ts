import { Group } from "three";
import { WHIRLIGIG } from "../content/swimmers.ts";
import { WHIRLIGIG_COLORS, WHIRLIGIG_DEATH_SECONDS } from "../models/whirligig.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState, Whirl, Whirligig } from "../sim/state.ts";
import { depthOfWhirligig, hopOfWhirligig, skipMarks } from "../sim/whirligigs.ts";
import { whirlOf } from "../sim/whirls.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type LinePoint } from "./water-lines.ts";

/**
 * The picture of the whirls of whirligig beetles. All beetles are in one mesh (one draw call), as the fruit flies: small
 * painted pictures in the colors of `models/whirligig.ts`, with the glint of lacquer. Each beetle draws its wake on the
 * water: thus the player sees the whirl, and a whirl that winds up shines as a ring. A beetle that dives is a dark shade
 * with a silver bubble at its tail, and a trail of bubbles shows its way to the place where it comes up.
 */
export type WhirligigsView = {
  /** The wakes, the bubbles and the marks on the water: under the enemies. */
  water: Group;
  /** The beetles. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = 160;
/** Half the side of the square of one beetle, in field units. The beetle fills about two thirds of it. */
const SIZE = 33;
/** Between the enemies on the ground and the ones that fly: the figures stand at `id * 0.5`. */
const DEPTH = -20;
const TILE = 144;
/** The strokes of the paddles: the angle of the middle legs and of the rear legs. */
const STROKES = [
  { mid: 1.15, rear: 2.5 },
  { mid: 1.6, rear: 2.1 },
  { mid: 2.05, rear: 1.8 },
];
/** The paddles make this many pictures per second. */
const BEATS = 20;
const OUTLINE = "#0b0a12";

/** The wake: a point each time after `every` seconds, this many points. */
const WAKE = { every: 0.026, points: 13, wide: 17 };
const MOST_WAKES = 70;
const FOAM = { red: 0.74, green: 0.9, blue: 0.88 };
/** The wake of a whirl that winds up gets the pink of all that hurts. */
const DANGER = { red: 1, green: 0.42, blue: 0.66 };

/** The bubbles of a trail: one each time after this time, and they live this long. */
const BUBBLES = { every: 0.045, seconds: 0.75, most: 320 };

/** Paints one beetle from above, its head up, in a square from -36 to 36. */
function paintBeetle(
  context: CanvasRenderingContext2D,
  { mid, rear }: { mid: number; rear: number },
): void {
  const C = WHIRLIGIG_COLORS;
  const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
    context.beginPath();
    context.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI);
  };
  const inked = (fill: string, width = 3.4) => {
    context.strokeStyle = OUTLINE;
    context.lineWidth = width;
    context.stroke();
    context.fillStyle = fill;
    context.fill();
  };
  for (const side of [-1, 1]) {
    // The paddles.
    for (const [x, y, angle, long] of [
      [9, 2, mid, 13],
      [7, 10, rear, 12],
    ] as const) {
      const tipX = side * (x + Math.sin(angle) * long);
      const tipY = y - Math.cos(angle) * long;
      context.save();
      context.translate((side * x + tipX) / 2, (y + tipY) / 2);
      context.rotate(side * angle);
      oval(0, 0, 3.1, long * 0.62);
      inked(C.leg, 2.8);
      context.restore();
    }
    // The long front legs.
    for (const [color, width] of [
      [OUTLINE, 4.6],
      [C.leg, 2.3],
    ] as const) {
      context.beginPath();
      context.moveTo(side * 6, -11);
      context.lineTo(side * 12, -19);
      context.lineTo(side * 8.5, -28);
      context.strokeStyle = color;
      context.lineWidth = width;
      context.stroke();
    }
  }
  /** The outline of the drop: round in front, a point at the tail. */
  const drop = (grow: number) => {
    context.beginPath();
    context.moveTo(0, -15 - grow);
    context.bezierCurveTo(13 + grow, -15 - grow, 15 + grow, 6, 8 + grow * 0.7, 16);
    context.quadraticCurveTo(4, 25 + grow, 0, 27 + grow * 1.4);
    context.quadraticCurveTo(-4, 25 + grow, -8 - grow * 0.7, 16);
    context.bezierCurveTo(-15 - grow, 6, -13 - grow, -15 - grow, 0, -15 - grow);
    context.closePath();
  };
  drop(1.2);
  inked(C.rim, 3.2);
  drop(-1.4);
  context.fillStyle = C.shell;
  context.fill();
  // The grooves of its shell.
  context.strokeStyle = C.groove;
  context.lineWidth = 1.2;
  for (const x of [-7.5, -3.8, 0, 3.8, 7.5]) {
    context.beginPath();
    context.moveTo(x, -4);
    context.quadraticCurveTo(x * 1.15, 8, x * 0.45, 20 - Math.abs(x) * 0.4);
    context.stroke();
  }
  // The shield behind the head.
  oval(0, -10.5, 11, 5.6);
  inked(C.front, 2.4);
  // The head with the split eyes: the green half looks under the water, the white one over it.
  oval(0, -17, 8, 5.6);
  inked(C.shell, 2.6);
  for (const side of [-1, 1]) {
    oval(side * 7.6, -17.4, 3.4, 4.2, side * 0.2);
    inked(C.eyeUnder, 2.2);
    oval(side * 3.9, -19.4, 3.7, 4.1);
    inked(C.eye, 2);
    oval(side * 3.6, -20.6, 1.6, 2);
    context.fillStyle = C.pupil;
    context.fill();
  }
}

/** The sheet with one picture for each stroke of the paddles. */
function paintBeetles() {
  return textureOf(
    canvasOf(72 * STROKES.length, 72, TILE / 72, (context) => {
      STROKES.forEach((stroke, index) => {
        context.save();
        context.translate(72 * (index - (STROKES.length - 1) / 2), 0);
        paintBeetle(context, stroke);
        context.restore();
      });
    }),
  );
}

/** The sheet with a silver bubble, and a mark of foam on the water. */
function paintBubbles() {
  return textureOf(
    canvasOf(128, 64, 1.5, (context) => {
      const circle = (x: number, y: number, radius: number) => {
        context.beginPath();
        context.arc(x, y, radius, 0, 2 * Math.PI);
      };
      circle(-32, 0, 25);
      context.fillStyle = "rgba(205, 238, 246, 0.5)";
      context.fill();
      context.strokeStyle = "#f2fdff";
      context.lineWidth = 5;
      context.stroke();
      context.beginPath();
      context.ellipse(-40, -9, 8, 5, -0.7, 0, 2 * Math.PI);
      context.fillStyle = "#ffffff";
      context.fill();
      // The mark: a wobbly ring of three strokes.
      context.lineCap = "round";
      for (const [start, length, radius, width] of [
        [0.1, 1.7, 23, 5],
        [2.3, 1.5, 21, 4],
        [4.3, 1.5, 24, 4.5],
      ] as const) {
        context.beginPath();
        context.arc(32, 0, radius, start, start + length);
        context.strokeStyle = "#f4fffd";
        context.lineWidth = width;
        context.stroke();
      }
    }),
  );
}

/** How far a whirl is wound up before its throw, from 0 to 1. */
export function windOf(whirl: Whirl | undefined): number {
  if (whirl === undefined || whirl.phase === "roaming") return 0;
  if (whirl.phase !== "spinning") return 1;
  return Math.min((whirl.ticks * TICK_SECONDS) / WHIRLIGIG.spinSeconds, 1);
}

type Wake = { points: { x: number; y: number }[]; seconds: number; wind: number; seen: boolean };
type Bubble = { x: number; y: number; seconds: number; size: number; driftX: number };
type Dying = { x: number; y: number; turn: number; seconds: number };

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

export function createWhirligigsView(): WhirligigsView {
  const water = new Group();
  water.name = "whirl-water";
  water.position.z = LAYER.mark + 2;
  const object = new Group();
  object.name = "whirligigs";
  object.position.z = DEPTH;
  const beetleSheet = paintBeetles();
  const bubbleSheet = paintBubbles();
  const beetles = createSpriteBatch({
    name: "whirligig-beetles",
    sheet: beetleSheet,
    frames: STROKES.length,
    most: MOST,
    gloss: 1,
  });
  const bubbles = createSpriteBatch({
    name: "whirligig-bubbles",
    sheet: bubbleSheet,
    frames: 2,
    most: BUBBLES.most,
  });
  const wakes = createWaterLines("whirligig-wakes", MOST_WAKES * 2 * WAKE.points);
  water.add(wakes.object);
  object.add(beetles.object);
  bubbles.object.position.z = 2;
  object.add(bubbles.object);

  let time = 0;
  const trails = new Map<number, Wake>();
  const breaths = new Map<number, number>();
  const hits = new Map<number, number>();
  let rising: Bubble[] = [];
  let dying: Dying[] = [];

  /** The two arms of the wake of one beetle: they go apart behind it and fade. */
  const drawWake = ({ points, wind }: Wake, head: { x: number; y: number }) => {
    const all = [head, ...points];
    if (all.length < 3) return;
    const shine = 0.5 + 0.42 * wind;
    for (const side of [-1, 1]) {
      wakes.line(
        all.map((point, index): LinePoint => {
          const part = index / WAKE.points;
          const before = all[index - 1] ?? point;
          const after = all[index + 1] ?? point;
          const dx = before.x - after.x;
          const dy = before.y - after.y;
          const length = Math.max(Math.hypot(dx, dy), 0.001);
          const aside = side * (4 + WAKE.wide * part * (1 - 0.45 * wind));
          return {
            x: point.x - (dy / length) * aside,
            y: point.y + (dx / length) * aside,
            half: mix(1.9 + 1.3 * wind, 0.5, part),
            color: [
              mix(FOAM.red, DANGER.red, wind * 0.8),
              mix(FOAM.green, DANGER.green, wind * 0.8),
              mix(FOAM.blue, DANGER.blue, wind * 0.8),
              shine * (1 - part) * Math.min(part * 8 + 0.2, 1),
            ],
          };
        }),
      );
    }
  };

  /** The trail of the bubbles of a beetle under the water. */
  const breathe = (beetle: Whirligig, at: { x: number; y: number }, seconds: number) => {
    const left = (breaths.get(beetle.id) ?? 0) - seconds;
    breaths.set(beetle.id, left <= 0 ? BUBBLES.every : left);
    if (left > 0 || rising.length >= BUBBLES.most - 60) return;
    const odd = Math.sin(time * 91 + beetle.id * 7.3);
    rising.push({
      x: at.x - beetle.aimX * 14 + odd * 7,
      y: at.y - beetle.aimY * 14 + Math.cos(time * 77 + beetle.id) * 7,
      seconds: 0,
      size: 4.2 + 2.4 * Math.abs(odd),
      driftX: odd * 14,
    });
  };

  const drawBeetle = (state: GameState, beetle: Whirligig, alpha: number, seconds: number) => {
    const at = between(beetle, alpha);
    const under = depthOfWhirligig(beetle);
    const hop = hopOfWhirligig(beetle);
    const wind = windOf(whirlOf(state, beetle.whirl));
    const inThrow = beetle.state === "loosing" || beetle.state === "skipping";
    const speed = Math.hypot(beetle.x - beetle.prevX, beetle.y - beetle.prevY) * TICKS_PER_SECOND;
    // Squash and stretch: fast, it is long and thin. At the water in its skip, it is flat and wide.
    const stretch = Math.min(speed / 900, 1) * 0.2 + (hop > 0 ? (hop - 0.4) * 0.22 : 0);
    const size = SIZE * (1 - 0.16 * under) * (1 + WHIRLIGIG.skip.high * hop);
    const flash = Math.max(hits.get(beetle.id) ?? 0, 0);
    const blink = inThrow
      ? Math.max(Math.sin(beetle.stateTicks * TICK_SECONDS * 2 * Math.PI * 7), 0)
      : 0;
    beetles.add({
      x: at.x,
      y: at.y,
      wide: size * (1 - stretch * 0.6),
      high: size * (1 + stretch),
      turn: Math.atan2(beetle.aimY, beetle.aimX) - Math.PI / 2,
      frame: Math.floor(time * BEATS * (1 + wind) + beetle.phase * 8) % STROKES.length,
      alpha: 1 - 0.4 * under,
      glow: inThrow ? 0.85 : wind * 0.4,
      flash: Math.min(flash / 0.12 + blink * 0.8, 1),
      sink: under,
    });
    if (under > 0.25) {
      breathe(beetle, at, seconds);
      // The silver bubble at its tail: it trembles.
      const round = 8.5 * under * (1 + 0.08 * Math.sin(time * 30 + beetle.id));
      bubbles.add({
        x: at.x - beetle.aimX * 23,
        y: at.y - beetle.aimY * 23,
        wide: round,
        high: round,
        alpha: 0.95,
      });
    }
    return { at, under, wind, hop };
  };

  return {
    water,
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const [id, left] of hits) {
        if (left <= 0) hits.delete(id);
        else hits.set(id, left - seconds);
      }
      for (const event of events) {
        if (event.type === "enemy-hit" && event.kind === "whirligig") hits.set(event.id, 0.14);
        if (event.type === "enemy-died" && event.kind === "whirligig")
          dying.push({ x: event.x, y: event.y, turn: event.id * 2.1, seconds: 0 });
      }
      beetles.begin();
      bubbles.begin();
      wakes.begin();
      for (const wake of trails.values()) wake.seen = false;
      for (const enemy of state.enemies) {
        if (enemy.kind !== "whirligig" || enemy.state === "waiting") continue;
        const { at, under, wind, hop } = drawBeetle(state, enemy, alpha, seconds);
        for (const [index, mark] of skipMarks(enemy).entries()) {
          // The places where it will touch the water: the rings beat.
          const beat = 1 + 0.14 * Math.sin(time * 16 - index);
          bubbles.add({
            ...mark,
            wide: 25 * beat,
            high: 22 * beat,
            turn: time * 1.6 + index,
            frame: 1,
            glow: 0.75,
            alpha: 0.95,
          });
        }
        const wake = trails.get(enemy.id) ?? { points: [], seconds: 0, wind: 0, seen: true };
        trails.set(enemy.id, wake);
        wake.seen = true;
        wake.wind += (wind - wake.wind) * Math.min(seconds * 10, 1);
        // No wake under the water or in the air: the old one runs out.
        const wet = under < 0.3 && hop < 0.5;
        wake.seconds += seconds;
        while (wake.seconds >= WAKE.every) {
          wake.seconds -= WAKE.every;
          if (wet) wake.points.unshift({ ...at });
          if (!wet || wake.points.length > WAKE.points) wake.points.pop();
        }
        drawWake(wake, wet ? at : (wake.points[0] ?? at));
      }
      for (const [id, wake] of trails) {
        if (wake.seen) continue;
        trails.delete(id);
        breaths.delete(id);
      }
      dying = dying.filter((beetle) => beetle.seconds < WHIRLIGIG_DEATH_SECONDS);
      for (const beetle of dying) {
        beetle.seconds += seconds;
        const t = beetle.seconds;
        const part = Math.min(t / WHIRLIGIG_DEATH_SECONDS, 1);
        // It spins as a top, smaller and smaller, and the water swallows it.
        const size = SIZE * (1 + 0.5 * Math.sin(Math.PI * Math.min(part * 4, 1))) * (1 - part ** 2);
        beetles.add({
          x: beetle.x,
          y: beetle.y,
          wide: size,
          high: size,
          turn: beetle.turn + t * 12 + t * t * 40,
          frame: 1,
          alpha: 1 - part ** 3,
          flash: 1 - Math.min(part * 5, 1),
          sink: part * 0.7,
        });
      }
      rising = rising.filter((bubble) => bubble.seconds < BUBBLES.seconds);
      for (const bubble of rising) {
        bubble.seconds += seconds;
        const part = Math.min(bubble.seconds / BUBBLES.seconds, 1);
        const size = bubble.size * (0.6 + 0.8 * part);
        bubbles.add({
          x: bubble.x + bubble.driftX * part,
          y: bubble.y + 10 * part,
          wide: size,
          high: size,
          alpha: 0.9 * (1 - part ** 3),
        });
      }
      beetles.end();
      bubbles.end();
      wakes.end();
    },
    reset() {
      trails.clear();
      breaths.clear();
      hits.clear();
      rising = [];
      dying = [];
    },
    dispose() {
      beetles.dispose();
      bubbles.dispose();
      wakes.dispose();
      beetleSheet.dispose();
      bubbleSheet.dispose();
    },
  };
}
