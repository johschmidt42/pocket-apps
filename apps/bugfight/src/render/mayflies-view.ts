import { Group } from "three";
import { MAYFLY } from "../content/dancers.ts";
import { MAYFLY_DEATH_SECONDS } from "../models/mayfly.ts";
import { clamp } from "../models/pose.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { depthOfMayfly, markOfMayfly, MELT_SECONDS, warnOfMayfly } from "../sim/mayflies.ts";
import type { GameState, Mayfly, MayflySkin } from "../sim/state.ts";
import { between } from "./between.ts";
import { MAYFLY_FRAMES, MAYFLY_FRAME_COUNT, paintMayflies } from "./mayfly-painter.ts";
import { createSpriteBatch, type Sprite } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The picture of the mayflies: all of them in one mesh (one draw call), as the whirligig beetles. In its skin, a mayfly is
 * dull and grey. After its moult, it is bright, with a soft light around it. Its empty skin is glass and swings as a falling
 * leaf. On the water lie the marks of the falls. The last ones are one ball of light.
 */
export type MayfliesView = {
  /** The marks on the water: under the enemies. */
  water: Group;
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** Half the side of the square of one mayfly, in field units. */
const SIZE = 50;
/** In front of the figures on the water, behind the shots. */
const DEPTH = 150;
const MOST = 260;

/** The white flash of a moult or of a hit lasts this long. */
const FLASH_SECONDS = 0.2;

type Dying = { x: number; y: number; turn: number; seconds: number };

/** The picture of the wings: fast and folded on the way up, slow and wide on the way down. */
function wingsOf(fly: Mayfly, time: number): number {
  const speedY = (fly.y - fly.prevY) * TICKS_PER_SECOND;
  const beat = (perSecond: number) => Math.floor(time * perSecond + fly.id * 0.7) % 2;
  switch (fly.state) {
    case "hanging":
    case "falling":
      return 0;
    case "resting":
      return 2;
    case "gathering":
    case "moulting":
      return 1 + beat(16);
    default:
      return speedY > 40 ? beat(22) : 1 + beat(5);
  }
}

/** The turn of a mayfly: its head is up. It turns over before it falls. In the ball, its head follows its way. */
function turnOf(fly: Mayfly): number {
  const speedX = (fly.x - fly.prevX) * TICKS_PER_SECOND;
  const speedY = (fly.y - fly.prevY) * TICKS_PER_SECOND;
  switch (fly.state) {
    case "falling":
      return Math.PI;
    case "hanging":
      return Math.PI * clamp((warnOfMayfly(fly) - 0.65) / 0.35, 0, 1) ** 2;
    case "gathering":
      return Math.atan2(speedY, speedX) - Math.PI / 2;
    default:
      return clamp(-speedX / 500, -0.55, 0.55);
  }
}

export function createMayfliesView(): MayfliesView {
  const water = new Group();
  water.name = "mayfly-water";
  water.position.z = LAYER.mark + 5;
  const object = new Group();
  object.name = "mayflies";
  object.position.z = DEPTH;
  const sheet = paintMayflies();
  const frames = MAYFLY_FRAME_COUNT;
  const marks = createSpriteBatch({ name: "mayfly-marks", sheet, frames, most: 20 });
  const flies = createSpriteBatch({ name: "mayfly-swarm", sheet, frames, most: MOST });
  water.add(marks.object);
  object.add(flies.object);

  let time = 0;
  const flashes = new Map<number, number>();
  let dying: Dying[] = [];

  /** An empty skin: it swings as a leaf, trembles, and melts at its end. */
  const drawSkin = (skin: MayflySkin, alpha: number) => {
    const at = between(skin, alpha);
    const age = skin.age * TICK_SECONDS;
    const left = MAYFLY.skin.seconds - age;
    const swing = Math.sin((2 * Math.PI * age) / MAYFLY.skin.swaySeconds + skin.look * 6.28);
    const melt = clamp(left / MELT_SECONDS, 0, 1);
    const pop = 1 + 0.25 * Math.max(1 - age / 0.2, 0);
    flies.add({
      x: at.x,
      y: at.y,
      wide: SIZE * pop * (0.86 + 0.14 * Math.abs(swing)),
      high: SIZE * pop * (0.7 + 0.3 * melt),
      turn: swing * 0.45 + (skin.look - 0.5) * 0.5,
      frame: MAYFLY_FRAMES.skin,
      alpha: 0.86 * melt,
      flash: Math.max(1 - age / 0.18, 0),
    });
  };

  const drawFly = (fly: Mayfly, alpha: number) => {
    const at = between(fly, alpha);
    const under = depthOfMayfly(fly);
    if (fly.state === "rising" && under >= 1 && fly.stateTicks < ticksOf(MAYFLY.ringSeconds * 0.4))
      return;
    const warn = warnOfMayfly(fly);
    const speedY = Math.abs(fly.y - fly.prevY) * TICKS_PER_SECOND;
    const stretch = Math.min(speedY / 1000, 1) * 0.22;
    const tremble = fly.state === "hanging" ? Math.sin(time * 70) * 2 * warn : 0;
    const blink = warn > 0 ? Math.max(Math.sin(fly.stateTicks * TICK_SECONDS * 40), 0) * 0.5 : 0;
    const flash = Math.max(flashes.get(fly.id) ?? 0, 0) / FLASH_SECONDS;
    // Its leap out of its skin: it springs up, long and thin.
    const leap = fly.state === "moulting" ? 0.25 : 0;
    const size = SIZE * (1 - 0.3 * under) * (fly.bright ? 1.06 : 1);
    const look: Sprite = {
      x: at.x + tremble,
      y: at.y,
      wide: size * (1 - stretch * 0.5 - leap * 0.5),
      high: size * (1 + stretch + leap),
      turn: turnOf(fly),
      frame: (fly.bright ? MAYFLY_FRAMES.bright : MAYFLY_FRAMES.dull) + wingsOf(fly, time),
      alpha: fly.state === "resting" ? 0.8 : 1 - 0.55 * under,
      glow: warn * 0.85,
      danger: warn * 0.25,
      flash: Math.min(flash + blink, 1),
      sink: under,
    };
    if (fly.bright && fly.state !== "resting") {
      const shine = size * (0.95 + 0.1 * Math.sin(time * 5 + fly.id));
      flies.add({
        x: at.x,
        y: at.y,
        wide: shine,
        high: shine,
        frame: MAYFLY_FRAMES.light,
        alpha: 0.42,
      });
    }
    flies.add(look);
  };

  const drawMark = (fly: Mayfly) => {
    const mark = markOfMayfly(fly);
    if (mark === null) return;
    const warn = warnOfMayfly(fly);
    // It closes around the place, as the ring of a target.
    const size = MAYFLY.radius * (3.6 - 1.5 * warn) * (1 + 0.05 * Math.sin(time * 26));
    marks.add({
      ...mark,
      wide: size,
      high: size * 0.94,
      turn: time * 1.5,
      frame: MAYFLY_FRAMES.mark,
      alpha: Math.min(warn * 5, 1),
      glow: 0.15 + 0.35 * warn,
    });
  };

  /** The light of the ball: it swells and gets pink before each ring of sparks. */
  const drawBall = (state: GameState) => {
    const { ball, ticks } = state.attacks.mayfly;
    if (ball === null || !state.enemies.some((enemy) => enemy.kind === "mayfly")) return;
    const near = clamp(1 - (ticks * TICK_SECONDS) / 0.55, 0, 1);
    const size = MAYFLY.ball.radius * (2.3 + 0.5 * near + 0.1 * Math.sin(time * 7));
    flies.add({
      ...ball,
      wide: size,
      high: size,
      frame: MAYFLY_FRAMES.light,
      alpha: 0.85,
      glow: near,
      danger: near * 0.5,
    });
  };

  return {
    water,
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const [id, left] of flashes) {
        if (left <= 0) flashes.delete(id);
        else flashes.set(id, left - seconds);
      }
      for (const event of events) {
        if (event.type === "enemy-hit" && event.kind === "mayfly")
          flashes.set(event.id, FLASH_SECONDS);
        if (event.type === "enemy-died" && event.kind === "mayfly")
          dying.push({ x: event.x, y: event.y, turn: event.id * 2.1, seconds: 0 });
      }
      marks.begin();
      flies.begin();
      for (const skin of state.attacks.mayfly.skins) drawSkin(skin, alpha);
      drawBall(state);
      for (const enemy of state.enemies) {
        if (enemy.kind !== "mayfly" || enemy.state === "waiting") continue;
        if (enemy.state === "moulting" && enemy.stateTicks <= 2)
          flashes.set(enemy.id, FLASH_SECONDS);
        drawFly(enemy, alpha);
        drawMark(enemy);
      }
      dying = dying.filter((fly) => fly.seconds < MAYFLY_DEATH_SECONDS);
      for (const fly of dying) {
        fly.seconds += seconds;
        const part = Math.min(fly.seconds / MAYFLY_DEATH_SECONDS, 1);
        // Its wings spin it down as the seed of a maple, and it goes out.
        const size = SIZE * (1 + 0.45 * Math.sin(Math.PI * Math.min(part * 4, 1)));
        flies.add({
          x: fly.x + Math.sin(fly.turn + part * 7) * 14 * part,
          y: fly.y - 60 * part ** 2,
          wide: size * (1 - 0.5 * part),
          high: size * (1 - 0.5 * part),
          turn: fly.turn + part * 11,
          frame: MAYFLY_FRAMES.bright + 1,
          alpha: 1 - part ** 2,
          flash: 1 - Math.min(part * 4, 1),
        });
      }
      marks.end();
      flies.end();
    },
    reset() {
      flashes.clear();
      dying = [];
    },
    dispose() {
      marks.dispose();
      flies.dispose();
      sheet.dispose();
    },
  };
}
