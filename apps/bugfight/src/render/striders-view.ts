import { Group } from "three";
import { STRIDER } from "../content/swimmers.ts";
import { clamp } from "../models/pose.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState, StriderRing } from "../sim/state.ts";
import { RING_FADE_SECONDS, ringSize, shownSpouts } from "../sim/strider-rings.ts";
import { landingOf } from "../sim/striders.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { createStriderSpouts } from "./strider-spouts.ts";
import { waveStripe } from "./strider-wave.ts";
import { createWaterLines, type Tint, type WaterLines } from "./water-lines.ts";

/**
 * The water of the water striders (`sim/strider-rings.ts`): their rings, the foam where two rings cross soon, the spouts,
 * the wave of the last strider with its gap, and the mark of its leap. A ring has a wobbly line as a brush paints it, and a
 * second thin one inside: a perfect circle looked foreign to the user. A ring is pale: it does no harm. All that hurts has
 * the pink glow: the water boils and gets a pink edge before it shoots up (`strider-spouts.ts`).
 */
export type StridersView = {
  /** The rings, the foam and the mark on the water: under the enemies. */
  water: Group;
  /** The spouts: they are high, over the enemies. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The picture of the mark has this many units. */
const TILE = 128;
/** No more striders leap at the same time. */
const MOST_MARKS = 4;
/** A ring has this many parts. */
const STEPS = 88;
const MOST_PARTS = STEPS * 26;

const PALE: Tint = [0.78, 0.93, 0.9, 1];
const WHITE: Tint = [1, 1, 1, 1];
const PINK: Tint = [1, 0.2, 0.5, 1];

const clear = ([red, green, blue, alpha]: Tint, part: number): Tint => [
  red,
  green,
  blue,
  alpha * part,
];

/** The mark of the leap: four thick arcs of a brush. */
function paintMark(context: CanvasRenderingContext2D): void {
  for (const [color, width] of [
    ["#ff3d78", 11],
    ["#ffe9ef", 4.5],
  ] as const) {
    for (let index = 0; index < 4; index++) {
      const start = index * (Math.PI / 2) + 0.16;
      context.beginPath();
      context.arc(0, 0, 54 + (index % 2) * 1.5, start, start + 1.2);
      context.strokeStyle = color;
      context.lineWidth = width;
      context.stroke();
    }
  }
}

/**
 * How far a ring is off its circle at each angle. The wobble grows with the ring, but it stays small: the player reads the
 * crossings from the lines.
 */
function wobbleOf(ring: StriderRing, radius: number): (angle: number) => number {
  const seed = ring.owner * 1.9;
  const most = Math.min(2 + radius * 0.012, 7);
  return (angle) => most * (Math.sin(angle * 5 + seed) * 0.6 + Math.sin(angle * 8 - seed) * 0.4);
}

const placeOn = (ring: StriderRing, radius: number, angle: number) => ({
  x: ring.x + Math.cos(angle) * radius,
  y: ring.y + Math.sin(angle) * radius,
});

/** One closed wobbly line around a point. The width depends on the angle. */
function drawRound(
  lines: WaterLines,
  ring: StriderRing,
  radius: number,
  look: (angle: number) => { half: number; color: Tint },
): void {
  const wobble = wobbleOf(ring, radius);
  lines.line(
    Array.from({ length: STEPS + 1 }, (_, step) => {
      const angle = (step / STEPS) * 2 * Math.PI;
      return { ...placeOn(ring, radius + wobble(angle), angle), ...look(angle) };
    }),
  );
}

/** How thick the brush is at this angle, from 0.35 to 1. */
const brush = (angle: number, seed: number) =>
  0.68 + 0.32 * Math.sin(angle * 3 + seed) * Math.sin(angle * 2 - seed * 0.7);

function drawRing(lines: WaterLines, ring: StriderRing, radius: number, fade: number): void {
  const seed = ring.owner * 1.3;
  // It fades on its way out: the next concert is near then.
  const shine = fade * (radius < 330 ? 1 : clamp(1 - (radius - 330) / 560, 0.16, 1));
  drawRound(lines, ring, radius, (angle) => ({
    half: 3.6 * brush(angle, seed),
    color: clear(PALE, 0.62 * shine),
  }));
  for (const [back, part] of [
    [16, 0.42],
    [30, 0.2],
  ] as const) {
    if (radius <= back + 6) continue;
    drawRound(lines, ring, radius - back, (angle) => ({
      half: 2 * brush(angle + 1.5, seed),
      color: clear(PALE, part * shine),
    }));
  }
}

/** The high wave of the last strider: a thick pink wall with a white comb. It has a gap with round ends. */
function drawWave(lines: WaterLines, ring: StriderRing, radius: number, fade: number): void {
  const { half, gap } = STRIDER.wave;
  const middle = ring.gap ?? 0;
  const widest = half * 1.5;
  const thick = (angle: number) => widest * brush(angle, ring.owner);
  const wobble = wobbleOf(ring, radius);
  for (const [back, wide, tint, alpha] of [
    [0, widest, PINK, 0.4],
    [0, half * 0.85, PINK, 0.95],
    [-2, half * 0.4, WHITE, 1],
    [22, 2.4, PALE, 0.4],
  ] as const) {
    if (radius <= back + 4) continue;
    const points = waveStripe({ middle, gap, radius: radius - back }, thick, wide / widest);
    lines.line(
      points.map(({ angle, half: own }) => ({
        ...placeOn(ring, radius - back + wobble(angle), angle),
        half: own,
        color: clear(tint, alpha * fade),
      })),
    );
  }
}

export function createStridersView(): StridersView {
  const water = new Group();
  water.name = "strider-water";
  water.position.z = LAYER.mark + 4;
  const over = new Group();
  over.name = "strider-spouts";
  over.position.z = LAYER.shots - 20;
  const sheet = textureOf(canvasOf(TILE, TILE, 1.5, paintMark));
  const lines = createWaterLines("strider-rings", MOST_PARTS);
  const marks = createSpriteBatch({ name: "strider-marks", sheet, most: MOST_MARKS });
  const spouts = createStriderSpouts();
  spouts.boil.mesh.position.z = 1;
  marks.object.position.z = 2;
  water.add(lines.object, spouts.boil.mesh, marks.object);
  over.add(spouts.splash.mesh);
  let time = 0;

  return {
    water,
    over,
    update(state, alpha, seconds) {
      time += seconds;
      lines.begin();
      marks.begin();
      spouts.boil.clear();
      spouts.splash.clear();
      spouts.time.value = time;
      for (const ring of state.attacks.strider.rings) {
        const ticks = ring.ticks + alpha - 1;
        if (ticks <= 0) continue;
        const fade =
          ring.fadeTicks === null
            ? 1
            : clamp(ring.fadeTicks / TICKS_PER_SECOND / RING_FADE_SECONDS, 0, 1);
        const radius = ringSize(ticks, ring.gap !== null);
        if (ring.gap === null) drawRing(lines, ring, radius, fade);
        else drawWave(lines, ring, radius, fade);
      }
      for (const spout of shownSpouts(state)) {
        const ticks = spout.ticks + alpha - 1;
        const radius = STRIDER.spout.radius * spout.size;
        if (ticks >= 0) {
          spouts.addSplash(spout, radius, clamp(ticks / ticksOf(STRIDER.spout.seconds), 0, 1));
          continue;
        }
        const part = clamp(1 + ticks / ticksOf(STRIDER.spout.markSeconds), 0, 1);
        // In the second half of its time, it gets a pink edge: now it is dangerous.
        spouts.addBoil(spout, radius, part, clamp((part - 0.5) / 0.3, 0, 1));
      }
      for (const enemy of state.enemies) {
        const mark = enemy.kind === "strider" ? landingOf(enemy) : null;
        if (mark === null) continue;
        const beat = 1 + 0.06 * Math.sin(time * 22);
        const size = (STRIDER.leap.reach / 54) * 64 * beat;
        const turn = time * 1.4;
        marks.add({ ...mark, wide: size, high: size, turn, glow: 0.7 });
      }
      lines.end();
      marks.end();
      spouts.boil.done();
      spouts.splash.done();
    },
    dispose() {
      lines.dispose();
      marks.dispose();
      spouts.dispose();
      sheet.dispose();
    },
  };
}
