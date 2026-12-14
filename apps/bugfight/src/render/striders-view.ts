import { Group } from "three";
import { STRIDER } from "../content/swimmers.ts";
import { clamp } from "../models/pose.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState, Spout, StriderRing } from "../sim/state.ts";
import { RING_FADE_SECONDS, ringSize, shownSpouts } from "../sim/strider-rings.ts";
import { landingOf } from "../sim/striders.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type Tint, type WaterLines } from "./water-lines.ts";

/**
 * The water of the water striders (`sim/strider-rings.ts`): their rings, the foam where two rings cross soon, the spouts,
 * the wave of the last strider with its gap, and the mark of its leap. A ring has a wobbly line as a brush paints it, and a
 * second thin one inside: a perfect circle looked foreign to the user. A ring is pale: it does no harm. All that hurts has
 * the pink glow: the foam gets bright, thick and pink before the water shoots up.
 */
export type StridersView = {
  /** The rings, the foam and the mark on the water: under the enemies. */
  water: Group;
  /** The spouts: they are high, over the enemies. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

const TILE = 128;
/** The pictures on the sheet. */
const FOAM = 0;
const CROWNS = [1, 2];
const MARK = 3;
const FRAMES = 4;
const MOST_SPRITES = 120;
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

/** Paints a closed shape with lobes: `lobes` waves on its edge, `deep` of its radius. */
function lobed(
  context: CanvasRenderingContext2D,
  radius: number,
  lobes: number,
  deep: number,
  seed: number,
): void {
  context.beginPath();
  for (let step = 0; step <= 160; step++) {
    const angle = (step / 160) * 2 * Math.PI;
    const own = 0.5 + 0.5 * Math.sin(lobes * angle + seed);
    const other = Math.sin(3 * angle + seed * 2.3) * 0.06;
    const at = radius * (1 - deep + deep * own ** 1.6 + other);
    context.lineTo(Math.cos(angle) * at, Math.sin(angle) * at);
  }
  context.closePath();
}

function dots(
  context: CanvasRenderingContext2D,
  count: number,
  far: [number, number],
  size: [number, number],
  seed: number,
): void {
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * 2 * Math.PI + Math.sin(index * 4.7 + seed) * 0.3;
    const part = 0.5 + 0.5 * Math.sin(index * 7.9 + seed);
    const at = far[0] + (far[1] - far[0]) * part;
    const radius = size[0] + (size[1] - size[0]) * (0.5 + 0.5 * Math.sin(index * 3.3 + seed));
    context.beginPath();
    context.arc(Math.cos(angle) * at, Math.sin(angle) * at, radius, 0, 2 * Math.PI);
    context.stroke();
    context.fill();
  }
}

/** A patch of thick foam: many bubbles in a heap. */
function paintFoam(context: CanvasRenderingContext2D): void {
  context.fillStyle = "rgba(214, 244, 240, 0.5)";
  lobed(context, 45, 9, 0.2, 0.4);
  context.fill();
  context.strokeStyle = "#7fb9bb";
  context.lineWidth = 2.5;
  context.fillStyle = "#f3fffc";
  dots(context, 17, [26, 38], [5, 9.5], 1.3);
  dots(context, 11, [7, 24], [6, 10.5], 4.1);
}

/** The water that shoots up, from above: a crown of tongues, and a bright column in its middle. */
function paintCrown(context: CanvasRenderingContext2D, seed: number): void {
  context.strokeStyle = "#0c3540";
  context.lineWidth = 7;
  lobed(context, 56, 11, 0.42, seed);
  context.stroke();
  context.fillStyle = "#74c9cf";
  context.fill();
  lobed(context, 44, 11, 0.4, seed + 0.25);
  context.fillStyle = "#b9ecea";
  context.fill();
  lobed(context, 27, 7, 0.3, seed + 1);
  context.fillStyle = "#ffffff";
  context.fill();
  context.strokeStyle = "#0c3540";
  context.lineWidth = 3;
  context.fillStyle = "#eafcfa";
  dots(context, 9, [50, 57], [2.5, 4.5], seed);
}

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

function paintSheet() {
  return textureOf(
    canvasOf(TILE * FRAMES, TILE, 1.5, (context) => {
      const pictures = [
        paintFoam,
        (one: CanvasRenderingContext2D) => {
          paintCrown(one, 0.3);
        },
        (one: CanvasRenderingContext2D) => {
          paintCrown(one, 2.2);
        },
        paintMark,
      ];
      pictures.forEach((paint, index) => {
        context.save();
        context.translate(TILE * (index - (FRAMES - 1) / 2), 0);
        paint(context);
        context.restore();
      });
    }),
  );
}

/** One closed wobbly line around a point. `width` and `tint` depend on the angle. Returns no point in a gap. */
function drawRound(
  lines: WaterLines,
  ring: StriderRing,
  radius: number,
  look: (angle: number) => { half: number; color: Tint } | null,
): void {
  let points: Parameters<WaterLines["line"]>[0] = [];
  const seed = ring.owner * 1.9;
  // The wobble grows with the ring, but it stays small: the player reads the crossings from the lines.
  const wobble = Math.min(2 + radius * 0.012, 7);
  for (let step = 0; step <= STEPS; step++) {
    const angle = (step / STEPS) * 2 * Math.PI;
    const own = look(angle);
    if (own === null) {
      lines.line(points);
      points = [];
      continue;
    }
    const at =
      radius + wobble * (Math.sin(angle * 5 + seed) * 0.6 + Math.sin(angle * 8 - seed) * 0.4);
    points.push({ x: ring.x + Math.cos(angle) * at, y: ring.y + Math.sin(angle) * at, ...own });
  }
  lines.line(points);
}

/** How thick the brush is at this angle, from 0.35 to 1. */
const brush = (angle: number, seed: number) =>
  0.68 + 0.32 * Math.sin(angle * 3 + seed) * Math.sin(angle * 2 - seed * 0.7);

function drawRing(lines: WaterLines, ring: StriderRing, radius: number, fade: number): void {
  const seed = ring.owner * 1.3;
  // It fades on its way out: the next concert is near then.
  const shine = fade * (radius < 330 ? 1 : clamp(1 - (radius - 330) / 560, 0.16, 1));
  drawRound(lines, ring, radius, (angle) => ({
    half: 4.2 * brush(angle, seed),
    color: clear(PALE, 0.82 * shine),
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

/** The high wave of the last strider: a thick pink wall with a white comb. It has a gap. */
function drawWave(lines: WaterLines, ring: StriderRing, radius: number, fade: number): void {
  const { half, gap } = STRIDER.wave;
  const middle = ring.gap ?? 0;
  /** How thick the wave is at this angle: 0 in the gap, and it gets thin at the two ends. */
  const thick = (angle: number) => {
    const aside = Math.abs(Math.atan2(Math.sin(angle - middle), Math.cos(angle - middle)));
    return Math.sqrt(clamp((aside - gap / 2) / 0.16, 0, 1));
  };
  for (const [back, wide, tint, alpha] of [
    [0, half * 1.5, PINK, 0.4],
    [0, half * 0.85, PINK, 0.95],
    [-2, half * 0.4, WHITE, 1],
    [22, 2.4, PALE, 0.4],
  ] as const) {
    if (radius <= back + 4) continue;
    drawRound(lines, ring, radius - back, (angle) => {
      const part = thick(angle);
      if (part === 0) return null;
      return {
        half: wide * brush(angle, ring.owner) * (0.3 + 0.7 * part),
        color: clear(tint, alpha * fade),
      };
    });
  }
}

export function createStridersView(): StridersView {
  const water = new Group();
  water.name = "strider-water";
  water.position.z = LAYER.mark + 4;
  const over = new Group();
  over.name = "strider-spouts";
  over.position.z = LAYER.shots - 20;
  const sheet = paintSheet();
  const lines = createWaterLines("strider-rings", MOST_PARTS);
  const foam = createSpriteBatch({
    name: "strider-foam",
    sheet,
    frames: FRAMES,
    most: MOST_SPRITES,
  });
  const crowns = createSpriteBatch({
    name: "strider-crowns",
    sheet,
    frames: FRAMES,
    most: MOST_SPRITES,
  });
  foam.object.position.z = 1;
  water.add(lines.object, foam.object);
  over.add(crowns.object);
  let time = 0;

  /** The foam at a crossing that comes: bigger, thicker, brighter and more pink until the water shoots up. */
  const drawFoam = (batch: SpriteBatch, spout: Spout, ticks: number) => {
    const part = clamp(1 + ticks / ticksOf(STRIDER.spout.markSeconds), 0, 1);
    const radius = STRIDER.spout.radius * spout.size;
    const tremble = 1 + 0.07 * part * Math.sin(time * 34 + spout.x);
    const size = radius * (0.5 + 0.9 * part) * tremble;
    const turn = spout.x * 0.7 + time * 0.5;
    const { x, y } = spout;
    // In the last third of its time, it gets pink: now it is dangerous.
    const danger = clamp((part - 0.5) / 0.4, 0, 1);
    batch.add({
      x,
      y,
      wide: size,
      high: size,
      turn,
      frame: FOAM,
      alpha: 0.35 + 0.65 * part,
      glow: danger,
      danger: danger * 0.85,
    });
  };

  const drawCrown = (spout: Spout, ticks: number) => {
    const part = ticks / ticksOf(STRIDER.spout.seconds);
    const radius = STRIDER.spout.radius * spout.size;
    // It shoots up in a moment, hangs, and falls back.
    const up = part < 0.16 ? 0.5 + 4.2 * part : 1.17 - 0.2 * clamp((part - 0.16) / 0.3, 0, 1);
    const size = radius * 1.3 * up;
    const frame = CROWNS[Math.floor(time * 14) % CROWNS.length] ?? 1;
    crowns.add({
      x: spout.x,
      y: spout.y,
      wide: size,
      high: size,
      turn: spout.y * 0.9 + part * 0.5,
      frame,
      alpha: 1 - clamp((part - 0.72) / 0.28, 0, 1) ** 2,
      glow: 0.8,
      flash: 1 - clamp(part * 7, 0, 1),
    });
  };

  return {
    water,
    over,
    update(state, alpha, seconds) {
      time += seconds;
      lines.begin();
      foam.begin();
      crowns.begin();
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
        if (ticks < 0) drawFoam(foam, spout, ticks);
        else drawCrown(spout, ticks);
      }
      for (const enemy of state.enemies) {
        const mark = enemy.kind === "strider" ? landingOf(enemy) : null;
        if (mark === null) continue;
        const beat = 1 + 0.06 * Math.sin(time * 22);
        const size = (STRIDER.leap.reach / 54) * 64 * beat;
        const turn = time * 1.4;
        foam.add({ ...mark, wide: size, high: size, turn, frame: MARK, glow: 0.7 });
      }
      lines.end();
      foam.end();
      crowns.end();
    },
    dispose() {
      lines.dispose();
      foam.dispose();
      crowns.dispose();
      sheet.dispose();
    },
  };
}
