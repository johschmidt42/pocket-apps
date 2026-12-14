import { Group } from "three";
import { SILVERFISH_COLORS, SILVERFISH_DEATH_SECONDS } from "../models/silverfish.ts";
import { clamp } from "../models/pose.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { headOf } from "../sim/shoals.ts";
import { laneEnds, pointOfWay } from "../sim/joints.ts";
import { lightAt } from "../sim/lamps.ts";
import type { GameState, Shoal, Silverfish } from "../sim/state.ts";
import { between } from "./between.ts";
import { BODY_POINTS, createSilverfishBodies, type BodyPoint } from "./silverfish-body.ts";
import { GLINT_FRAMES, GLINT_FRAME_COUNT, paintGlints, SKIN } from "./silverfish-painter.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type Tint } from "./water-lines.ts";

/**
 * The picture of the silverfish: each one is a band of liquid silver that bends on its way and wriggles as a fish, with two
 * long feelers, six short legs and three threads at its tail. In the joints of the floor behind it, the silver shimmers for a
 * moment. Before a rush, scales glitter in the whole lane.
 */
export type SilverfishView = {
  /** The shimmer in the joints: on the floor, over the dark. */
  floor: Group;
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = 60;
/** Its head is this far in front of its place. */
const HEAD = 24;
/** Its body ends here, behind its place. */
const TAIL = SKIN.long - HEAD;
const FLASH_SECONDS = 0.16;
const DARKEST = 0.85;
/** The distance of two glints in a joint. */
const GLINT_STEP = 15;
/** The same in the lane of a rush: there, the scales lie close together. */
const LANE_STEP = 10;
/** The distance of two soft spots of a wake. */
const WAKE_STEP = 10;

type Frame = { x: number; y: number; dirX: number; dirY: number };
/** A silverfish that died: the last shape of its body, as places around its middle. */
type Dying = { x: number; y: number; frames: Frame[]; seconds: number; phase: number };

/** The same number from 0 to 1 for the same place. */
const hash = (value: number) => {
  const wild = Math.sin(value * 127.1 + 11.7) * 43758.5453;
  return wild - Math.floor(wild);
};

/** A color of a line: `#rrggbb` in the light of the cellar, from 0 (dark) to 1. */
function tintOf(color: string, light: number, alpha: number): Tint {
  const channel = (from: number) =>
    (parseInt(color.slice(from, from + 2), 16) / 255) ** 2.2 * light;
  return [channel(1), channel(3), channel(5), alpha];
}

export function createSilverfishView(): SilverfishView {
  const floor = new Group();
  floor.name = "silverfish-floor";
  floor.position.z = LAYER.mark + 6;
  const object = new Group();
  object.name = "silverfish";
  object.position.z = 4;
  const sheet = paintGlints();
  const grooves = createWaterLines("silverfish-grooves", 900);
  const glints = createSpriteBatch({
    name: "silverfish-glints",
    sheet,
    frames: GLINT_FRAME_COUNT,
    most: 1600,
  });
  const limbs = createWaterLines("silverfish-limbs", MOST * 80);
  const bodies = createSilverfishBodies(MOST);
  floor.add(grooves.object, glints.object);
  limbs.object.renderOrder = 1;
  bodies.object.renderOrder = 2;
  object.add(limbs.object, bodies.object);

  let time = 0;
  const flashes = new Map<number, number>();
  let dying: Dying[] = [];
  const shapes = new Map<number, Dying>();

  /** A limb: a light line on a wider dark one. */
  const limb = (points: { x: number; y: number }[], half: number, color: Tint, dark: Tint) => {
    for (const [wider, tint] of [
      [1.5, dark],
      [0, color],
    ] as const) {
      limbs.line(
        points.map((point, index) => ({
          ...point,
          half: (half + wider) * (1 - 0.55 * (index / (points.length - 1))),
          color: tint,
        })),
      );
    }
  };

  /** Draws a fish on these frames, from its head to the tip of its tail. `hurry`: the speed of its wriggle. */
  const drawFish = (
    frames: Frame[],
    look: {
      dull: boolean;
      flash: number;
      danger: number;
      dark: number;
      alpha: number;
      hurry: number;
      phase: number;
      /** 1 in its life. In its death, it gets wide and melts. */
      wide: number;
      /** The length of its feelers, threads and legs: 1 in its life. In its death, they curl up. */
      reach: number;
    },
  ) => {
    const { hurry, phase, wide, alpha, dark, reach } = look;
    // A wave runs from the head to the tail, and it gets larger on its way.
    const swing = (part: number) =>
      (1.2 + 6.2 * part ** 1.3) *
      Math.min(hurry, 1.15) *
      Math.sin(2 * Math.PI * (time * 2.1 * Math.max(hurry, 0.35) - part * 0.95 + phase));
    const points: BodyPoint[] = frames.map((frame, index) => {
      const part = index / (frames.length - 1);
      const aside = swing(part);
      const half = (SKIN.wide / 2) * wide;
      return {
        x: frame.x - frame.dirY * aside,
        y: frame.y + frame.dirX * aside,
        sideX: frame.dirY * half,
        sideY: -frame.dirX * half,
      };
    });
    const head = frames[0];
    const neck = points[1];
    const tail = frames.at(-1);
    const end = points.at(-1);
    if (head === undefined || neck === undefined || tail === undefined || end === undefined) return;
    const light = 1 - dark;
    const { flash } = look;
    const color = tintOf(
      look.dull ? SILVERFISH_COLORS.dull : SILVERFISH_COLORS.feeler,
      light + flash,
      alpha,
    );
    const edge = tintOf(SILVERFISH_COLORS.outline, light, alpha);
    const at = (from: { x: number; y: number }, dir: Frame, ahead: number, aside: number) => ({
      x: from.x + (dir.dirX * ahead - dir.dirY * aside) * reach,
      y: from.y + (dir.dirY * ahead + dir.dirX * aside) * reach,
    });
    for (const side of [-1, 1]) {
      // The feelers: they feel ahead in the joint.
      const feel = Math.sin(time * 6 + side * 1.3 + phase * 6) * 3;
      limb(
        [0, 0.25, 0.5, 0.75, 1].map((part) =>
          at(
            neck,
            head,
            2 + 32 * part - 8 * part ** 2,
            side * (3.6 + 15 * part ** 0.8) + feel * part ** 2,
          ),
        ),
        1.15,
        color,
        edge,
      );
    }
    // The threads swing after the tail.
    const before = points.at(-3) ?? end;
    const aft = Math.max(Math.hypot(end.x - before.x, end.y - before.y), 0.01);
    const back: Frame = { ...tail, dirX: (end.x - before.x) / aft, dirY: (end.y - before.y) / aft };
    for (const side of [-1, 0, 1]) {
      limb(
        [0, 0.25, 0.5, 0.75, 1].map((part) =>
          at(
            end,
            back,
            -5 + (side === 0 ? 33 : 26) * part,
            side * (1 + 13 * part) + swing(1 + part * 0.4) * 0.55 * part - swing(1) * 0.3 * part,
          ),
        ),
        1.15,
        color,
        edge,
      );
    }
    // The short legs run fast under the body.
    [0.24, 0.38, 0.52].forEach((part, index) => {
      const number = Math.round(part * (frames.length - 1));
      const point = points[number];
      const frame = frames[number];
      if (point === undefined || frame === undefined) return;
      for (const side of [-1, 1]) {
        const step =
          Math.sin(time * 34 * Math.max(hurry, 0.25) + index * 2.1 + (side === 1 ? Math.PI : 0)) *
          3.4;
        limb(
          [
            at(point, frame, 0, side * 8),
            at(point, frame, step * 0.5 - index, side * 14.5),
            at(point, frame, step - 2 - index * 2, side * 18.5),
          ],
          1.4,
          color,
          edge,
        );
      }
    });
    bodies.add(points, {
      dull: look.dull,
      flash,
      danger: look.danger,
      dark,
      alpha,
      gleam: ((time * 0.9 + phase * 3) % 2.2) - 0.2,
    });
  };

  const framesOf = (
    shoal: Shoal,
    fish: Silverfish,
    drift: number,
    shift: { x: number; y: number },
  ) =>
    Array.from({ length: BODY_POINTS }, (_, index): Frame => {
      const behind = -HEAD + (index / (BODY_POINTS - 1)) * (HEAD + TAIL);
      const point = pointOfWay(shoal, fish.at - behind);
      return {
        x: point.x + shift.x,
        y: point.y - drift + shift.y,
        dirX: point.dirX,
        dirY: point.dirY,
      };
    });

  /** The wake: the silver shimmers in the joint where the shoal runs, and it fades behind it. */
  const drawWake = (state: GameState, shoal: Shoal, last: number) => {
    const { drift } = state.attacks.silverfish;
    const from = last - 85;
    const length = Math.max(shoal.crawled + 12 - from, 1);
    const count = Math.ceil(length / WAKE_STEP);
    for (let index = 0; index <= count; index++) {
      const at = from + (index / count) * length;
      const point = pointOfWay(shoal, at);
      const clear = clamp((index / count) * 2.2, 0, 1) * clamp((count - index) / 2, 0, 1);
      glints.add({
        x: point.x,
        y: point.y - drift,
        wide: 17 * clear,
        high: 17 * clear,
        frame: GLINT_FRAMES.light,
        alpha: 0.4 * clear,
      });
    }
    // The glints stay at their places in the joint: the shoal runs over them.
    const first = Math.ceil(from / GLINT_STEP);
    for (let number = first; number * GLINT_STEP < shoal.crawled; number++) {
      const at = number * GLINT_STEP;
      const dice = hash(number + shoal.number * 57);
      const twinkle = Math.sin(time * 7 + dice * 40);
      const clear = clamp((at - from) / 70, 0, 1);
      if (twinkle < -0.2) continue;
      const point = pointOfWay(shoal, at);
      const aside = (hash(number * 3.3) - 0.5) * 17;
      const size = (4 + 7 * dice) * (0.55 + 0.45 * twinkle) * clear;
      glints.add({
        x: point.x - point.dirY * aside,
        y: point.y - drift + point.dirX * aside,
        wide: size,
        high: size,
        turn: dice * 0.6,
        frame: GLINT_FRAMES.star,
        alpha: 0.75 * clear,
      });
    }
  };

  /** The lane of a rush: scales glitter in the whole joint, and the glitter runs the way of the shoal. */
  const drawLane = (state: GameState, shoal: Shoal) => {
    const { lane } = shoal;
    if (lane === null || (shoal.state !== "warning" && shoal.state !== "rushing")) return;
    const { drift } = state.attacks.silverfish;
    const warns = shoal.state === "warning";
    const near = warns ? clamp(shoal.ticks / Math.max(shoal.lastTicks, 1), 0, 1) : 1;
    const gone = warns ? 1 : clamp(1 - (shoal.ticks * TICK_SECONDS) / 0.75, 0, 1);
    if (gone <= 0) return;
    const { from, to } = laneEnds(lane, headOf(shoal), drift);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const dirX = (to.x - from.x) / length;
    const dirY = (to.y - from.y) / length;
    const strength = Math.min(near * 4, 1) * gone;
    // A soft pink light fills the joint: many soft spots over each other, thus it has no hard edge.
    const spots = Math.ceil(length / 17);
    for (let index = 0; index <= spots; index++) {
      const part = index / spots;
      const ends = 0.35 + 0.65 * Math.min(part * 8, (1 - part) * 8, 1);
      const size = (35 + 5 * Math.sin(index * 0.9 + time * 4)) * (0.6 + 0.4 * near) * ends;
      glints.add({
        x: from.x + dirX * length * part,
        y: from.y + dirY * length * part,
        wide: size,
        high: size,
        frame: GLINT_FRAMES.light,
        alpha: strength * (0.24 + 0.24 * near),
        danger: 1,
      });
    }
    // In the middle runs the silver: a thin thread with waves.
    const parts = 40;
    grooves.line(
      Array.from({ length: parts + 1 }, (_, index) => {
        const part = index / parts;
        const ends = Math.min(part * 9, (1 - part) * 9, 1);
        const wavy = Math.sin(index * 1.3 + time * 9) * 3.2 * ends;
        return {
          x: from.x + dirX * length * part - dirY * wavy,
          y: from.y + dirY * length * part + dirX * wavy,
          half: (2.1 + 1.5 * Math.sin(index * 2.7 - time * 12)) * ends * (0.4 + 0.6 * near),
          color: tintOf("#fff0f5", 1, 0.75 * strength * ends),
        };
      }),
    );
    // The scales lie at fixed places of the ground.
    const start = lane.axis === "x" ? Math.min(from.y, to.y) + drift : Math.min(from.x, to.x);
    const first = Math.ceil(start / LANE_STEP);
    for (let number = first; number * LANE_STEP < start + length; number++) {
      const place = number * LANE_STEP;
      const dice = hash(number + shoal.number * 31 + shoal.rushes * 7);
      const aside = (hash(number * 5.7 + shoal.rushes) - 0.5) * 38;
      const x = lane.axis === "x" ? lane.at + aside : place;
      const y = lane.axis === "x" ? place - drift : lane.at - drift + aside;
      const along = ((x - from.x) * dirX + (y - from.y) * dirY) / length;
      // Waves of glitter run from the shoal to the end of the lane.
      const wave = Math.max(Math.sin(2 * Math.PI * (along * 2.6 - time * 2.4)), 0) ** 2;
      const bright = strength * (0.35 + 0.65 * wave);
      const jump = wave * 5 * near;
      const size = (5.4 + 5 * dice) * (0.75 + 0.5 * wave) * Math.min(strength * 1.5, 1);
      const isScale = dice > 0.38;
      glints.add({
        x: x + jump * (dice - 0.5),
        y: y + jump,
        wide: isScale
          ? size * (0.35 + 0.65 * Math.abs(Math.sin(time * 5 + dice * 30)))
          : size * 1.7,
        high: isScale ? size : size * 1.7,
        turn: dice * 12,
        frame: isScale ? GLINT_FRAMES.pinkScale : GLINT_FRAMES.star,
        alpha: isScale ? Math.min(bright * 1.5, 1) : bright,
        flash: 0.5 * wave,
      });
    }
  };

  const drawDying = (seconds: number) => {
    dying = dying.filter((fish) => fish.seconds < SILVERFISH_DEATH_SECONDS);
    for (const fish of dying) {
      fish.seconds += seconds;
      const part = Math.min(fish.seconds / SILVERFISH_DEATH_SECONDS, 1);
      // It melts as a drop of silver: it gets short and wide, then thin, and it runs into the joint.
      const short = 1 - 0.75 * Math.min(part * 1.6, 1) ** 1.5;
      const wide = (1 + 0.75 * Math.sin(Math.PI * Math.min(part * 1.9, 1))) * (1 - part ** 2.2);
      drawFish(
        fish.frames.map((frame) => ({
          ...frame,
          x: fish.x + frame.x * short,
          y: fish.y + frame.y * short,
        })),
        {
          dull: false,
          flash: 1 - 0.6 * Math.min(part * 3, 1),
          danger: 0,
          dark: 0,
          alpha: 1 - part ** 3,
          hurry: 0.4 * (1 - part),
          phase: fish.phase,
          wide: Math.max(wide, 0.05),
          reach: (1 - part) ** 1.5,
        },
      );
      const puddle = 26 + 34 * Math.sqrt(part);
      glints.add({
        x: fish.x,
        y: fish.y,
        wide: puddle,
        high: puddle,
        frame: GLINT_FRAMES.light,
        alpha: 0.7 * (1 - part),
      });
    }
  };

  const drawLiving = (state: GameState, fish: Silverfish, alpha: number) => {
    const shoal = state.attacks.silverfish.shoals.find(({ number }) => number === fish.shoal);
    if (shoal === undefined || fish.at < 0) return;
    const at = between(fish, alpha);
    const shift = { x: at.x - fish.x, y: at.y - fish.y };
    const frames = framesOf(shoal, fish, state.attacks.silverfish.drift, shift);
    const { lamps } = state.wave;
    const warns = shoal.state === "warning";
    const rushes = shoal.state === "rushing";
    const near = warns ? clamp(shoal.ticks / Math.max(shoal.lastTicks, 1), 0, 1) : Number(rushes);
    const dark =
      lamps === undefined ? 0 : lamps.dark * (1 - lightAt(state, fish.x, fish.y)) * DARKEST;
    const flash = Math.max(flashes.get(fish.id) ?? 0, 0) / FLASH_SECONDS;
    const blink = warns ? Math.max(Math.sin(time * 26), 0) * 0.45 * near : 0;
    const hurry = { hidden: 0, warning: 0.3, roaming: 1, fleeing: 1.9, rushing: 2.2 }[shoal.state];
    drawFish(frames, {
      dull: fish.dull,
      flash: Math.max(flash, blink),
      danger: near * 0.4,
      // Without its silver, it is dark enough: it stays easy to see.
      dark: dark * (1 - near * 0.7) * (fish.dull ? 0.55 : 1),
      alpha: 1,
      hurry: fish.dull ? hurry * 0.7 : hurry,
      phase: fish.phase,
      wide: 1 + 0.14 * flash,
      reach: 1,
    });
    const middle = { x: at.x, y: at.y };
    shapes.set(fish.id, {
      ...middle,
      frames: frames.map((frame) => ({ ...frame, x: frame.x - middle.x, y: frame.y - middle.y })),
      seconds: 0,
      phase: fish.phase,
    });
  };

  return {
    floor,
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const [id, left] of flashes) {
        if (left <= 0) flashes.delete(id);
        else flashes.set(id, left - seconds);
      }
      for (const event of events) {
        if (event.type === "enemy-hit" && event.kind === "silverfish")
          flashes.set(event.id, FLASH_SECONDS);
        if (event.type === "enemy-died" && event.kind === "silverfish") {
          const shape = shapes.get(event.id);
          if (shape !== undefined) dying.push(shape);
        }
      }
      grooves.begin();
      glints.begin();
      limbs.begin();
      bodies.begin();
      shapes.clear();
      const fishes = state.enemies.filter((enemy) => enemy.kind === "silverfish");
      for (const shoal of state.attacks.silverfish.shoals) {
        const places = fishes.filter((fish) => fish.shoal === shoal.number && fish.at >= 0);
        if (shoal.state === "hidden" || places.length === 0) continue;
        drawWake(state, shoal, Math.min(...places.map(({ at }) => at)));
        drawLane(state, shoal);
      }
      for (const fish of fishes) drawLiving(state, fish, alpha);
      drawDying(seconds);
      grooves.end();
      glints.end();
      limbs.end();
      bodies.end();
    },
    reset() {
      flashes.clear();
      shapes.clear();
      dying = [];
    },
    dispose() {
      grooves.dispose();
      glints.dispose();
      limbs.dispose();
      bodies.dispose();
      sheet.dispose();
    },
  };
}
