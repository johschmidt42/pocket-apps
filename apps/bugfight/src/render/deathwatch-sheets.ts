import type { Group, Texture } from "three";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { lightAt } from "../sim/lamps.ts";
import type { GameState } from "../sim/state.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { BIG, paintDeathwatchSheet, SMALL } from "./deathwatch-painter.ts";
import {
  BARREL_HIGH,
  BARREL_WIDE,
  CLOCK_REACH,
  HAND_HIGH,
  handReach,
  paintBarrel,
  paintClock,
  paintHand,
} from "./deathwatch-wood.ts";
import { context2d } from "./paint-canvas.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The draw calls of the fight with the Deathwatch (`deathwatch-view.ts`). The sheets are painted at the start of the fight, not
 * in each game. `floor` and `cuts` lie under the dark of the cellar: the lamps light them. `low` and `lowBig` lie under the
 * figures, the others over them.
 */
export type DeathwatchSheets = {
  floor: SpriteBatch;
  cuts: SpriteBatch;
  low: SpriteBatch;
  lowBig: SpriteBatch;
  hot: SpriteBatch;
  hands: SpriteBatch;
  barrel: SpriteBatch;
  holes: SpriteBatch;
  top: SpriteBatch;
  topBig: SpriteBatch;
};

const SMALL_PIXELS = 160;
const BIG_PIXELS = 320;
const BARREL_SCALE = 2.2;
const CLOCK_SCALE = 1.7;
const HAND_SCALE = 1.8;
/** Under the figures, and over them. */
const UNDER = -40;
const OVER = 130;

/** The two hands side by side: the long one, then the short one. */
export const HANDS = ["long", "short"] as const;
/** Half the width of the picture of a hand: both have the same. */
export const HAND_WIDE = handReach(BOSS.clock.long);

function paintHands(hot: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const wide = Math.round(HAND_WIDE * 2 * HAND_SCALE);
  canvas.width = wide * HANDS.length;
  canvas.height = Math.round(HAND_HIGH * HAND_SCALE);
  const context = context2d(canvas);
  context.lineJoin = "round";
  context.lineCap = "round";
  for (const [index, name] of HANDS.entries()) {
    context.setTransform(HAND_SCALE, 0, 0, HAND_SCALE, wide * (index + 0.5), canvas.height / 2);
    paintHand(context, BOSS.clock[name], hot);
  }
  return canvas;
}

/** Paints the sheets and puts the draw calls into the two groups. */
export function createDeathwatchSheets(
  under: Group,
  over: Group,
): { sheets: DeathwatchSheets; dispose: () => void } {
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T): T => {
    trash.push(thing);
    return thing;
  };
  const small = keep(textureOf(paintDeathwatchSheet(SMALL, SMALL_PIXELS)));
  const big = keep(textureOf(paintDeathwatchSheet(BIG, BIG_PIXELS)));
  const clock = keep(
    textureOf(canvasOf(CLOCK_REACH * 2, CLOCK_REACH * 2, CLOCK_SCALE, paintClock)),
  );
  const barrel = keep(textureOf(canvasOf(BARREL_WIDE, BARREL_HIGH, BARREL_SCALE, paintBarrel)));
  const hands = keep(textureOf(paintHands(false)));
  const hot = keep(textureOf(paintHands(true)));
  const batch = (
    name: string,
    group: Group,
    sheet: Texture,
    frames: number,
    most: number,
    z: number,
  ) => {
    const made = keep(createSpriteBatch({ name: `deathwatch-${name}`, sheet, frames, most }));
    made.object.position.z = z;
    group.add(made.object);
    return made;
  };
  return {
    sheets: {
      floor: batch("floor", under, clock, 1, 1, LAYER.fliers),
      cuts: batch("cuts", under, small, SMALL.length, 80, LAYER.fliers + 1),
      low: batch("low", over, small, SMALL.length, 420, UNDER - 4),
      hot: batch("hot", over, hot, HANDS.length, 2, UNDER - 3),
      hands: batch("hands", over, hands, HANDS.length, 2, UNDER - 2),
      lowBig: batch("low-big", over, big, BIG.length, 6, UNDER - 1),
      barrel: batch("barrel", over, barrel, 1, 1, OVER),
      holes: batch("holes", over, big, BIG.length, 60, OVER + 1),
      top: batch("top", over, small, SMALL.length, 120, OVER + 2),
      topBig: batch("top-big", over, big, BIG.length, 12, OVER + 3),
    },
    dispose: () => {
      for (const one of trash) one.dispose();
    },
  };
}

/** In the dark of the cellar, a picture is at most this dark. */
const DARKEST = 0.8;

/** How dark a thing of this fight is at a place, from 0 to 1. */
export function darkAt(state: GameState, x: number, y: number): number {
  const { lamps } = state.wave;
  return lamps === undefined ? 0 : lamps.dark * (1 - lightAt(state, x, y)) * DARKEST;
}
