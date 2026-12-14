import { Group } from "three";
import { MEAL_MOTH } from "../content/lightfolk.ts";
import { MEAL_MOTH_DEATH_SECONDS } from "../models/mealmoth.ts";
import { clamp } from "../models/pose.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { lightAt } from "../sim/lamps.ts";
import { dustDanger } from "../sim/moth-dust.ts";
import { isOnLine } from "../sim/mealmoths.ts";
import { flockOf } from "../sim/moth-flocks.ts";
import type { GameState, Mealmoth } from "../sim/state.ts";
import { between } from "./between.ts";
import { MEAL_MOTH_FRAME_COUNT, MEAL_MOTH_FRAMES, paintMealmoths } from "./mealmoth-painter.ts";
import { createSpriteBatch } from "./sprite-batch.ts";

/**
 * The picture of the meal moths: all of them in one mesh, as the mayflies. In the dark of the cellar, a moth is dark, and
 * its eyes shine. Behind a line of moths hangs their dust, with a pink rim as long as it hurts. A hit puffs scales out of
 * its wings.
 */
export type MealmothsView = {
  /** The dust: behind the enemies and the shots. */
  dust: Group;
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** Half the side of the square of one moth, in field units. */
const SIZE = 42;
/** In front of the figures on the ground, behind the shots. */
const DEPTH = 150;
const DUST_DEPTH = -60;
const MOST = 420;
const MOST_DUST = 500;
const FLASH_SECONDS = 0.16;
const PUFF_SECONDS = 0.55;
/** The dust fades in the last part of its life. */
const FADE_SECONDS = 0.6;
/** The cellar leaves this much of the color of a moth in its darkest place. */
const DARKEST = 1.05;

type Dying = { x: number; y: number; turn: number; seconds: number; dark: number };
/** The scales of a hit: a small puff that grows and fades, and flakes that sail away. */
type Puff = { x: number; y: number; turn: number; seconds: number; size: number };

/** The positions of the wings in one beat: down, up, and down again. */
const BEAT = [0, 1, 2, 3, 2, 1] as const;

function wingsOf(moth: Mealmoth, time: number): number {
  const perSecond = moth.state === "circling" ? 34 : 52;
  const step = Math.floor(time * perSecond + moth.phase * 6) % BEAT.length;
  return MEAL_MOTH_FRAMES.wings + (BEAT[step] ?? 0);
}

export function createMealmothsView(): MealmothsView {
  const dust = new Group();
  dust.name = "mealmoth-dust";
  dust.position.z = DUST_DEPTH;
  const object = new Group();
  object.name = "mealmoths";
  object.position.z = DEPTH;
  const sheet = paintMealmoths();
  const frames = MEAL_MOTH_FRAME_COUNT;
  const puffs = createSpriteBatch({ name: "mealmoth-puffs", sheet, frames, most: MOST_DUST });
  const moths = createSpriteBatch({ name: "mealmoth-swarm", sheet, frames, most: MOST });
  const lights = createSpriteBatch({
    name: "mealmoth-lights",
    sheet,
    frames,
    most: 80,
    light: true,
  });
  dust.add(puffs.object);
  // The light is behind the moths: the eyes of the leader stay clear in it.
  lights.object.renderOrder = 1;
  moths.object.renderOrder = 2;
  object.add(lights.object, moths.object);

  let time = 0;
  const flashes = new Map<number, number>();
  let dying: Dying[] = [];
  let hits: Puff[] = [];

  const darkAt = (state: GameState, x: number, y: number) => {
    const { lamps } = state.wave;
    return lamps === undefined ? 0 : lamps.dark * (1 - lightAt(state, x, y)) * DARKEST;
  };

  /** The dust of the lines. First all rims, then all puffs: thus the rim goes around the whole trail. */
  const drawDust = (state: GameState) => {
    const looks = state.attacks.mealmoth.dust.map((puff) => {
      const age = puff.age * TICK_SECONDS;
      const left = MEAL_MOTH.dust.seconds - age;
      const grow = 0.55 + 0.45 * Math.min(age / 0.22, 1) + 0.1 * age;
      const size = MEAL_MOTH.dust.radius * 1.42 * grow;
      return {
        puff,
        variant: puff.id % 3,
        sprite: {
          x: puff.x + Math.sin(time * 1.1 + puff.id) * 2.5,
          y: puff.y + Math.cos(time * 0.9 + puff.id * 1.3) * 2.5,
          wide: size,
          high: size,
          turn: puff.id * 1.9 + age * 0.35,
        },
        clear: clamp(Math.min(age / 0.1, left / FADE_SECONDS), 0, 1),
      };
    });
    for (const { puff, variant, sprite, clear } of looks) {
      const danger = dustDanger(puff);
      if (danger > 0)
        puffs.add({ ...sprite, frame: MEAL_MOTH_FRAMES.rim + variant, alpha: danger * clear });
    }
    for (const { puff, variant, sprite, clear } of looks) {
      // Dust that hurts is thick. Then it is thin: Seven sees that he can fly through it.
      const danger = dustDanger(puff);
      puffs.add({
        ...sprite,
        frame: MEAL_MOTH_FRAMES.dust + variant,
        alpha: clear * (0.34 + 0.56 * danger),
      });
    }
  };

  const drawHits = (seconds: number) => {
    hits = hits.filter((hit) => hit.seconds < PUFF_SECONDS);
    for (const hit of hits) {
      hit.seconds += seconds;
      const part = Math.min(hit.seconds / PUFF_SECONDS, 1);
      const size = hit.size * (0.6 + 0.9 * Math.sqrt(part));
      puffs.add({
        x: hit.x,
        y: hit.y - 14 * part,
        wide: size,
        high: size,
        turn: hit.turn + part,
        frame: MEAL_MOTH_FRAMES.dust + (Math.floor(hit.turn * 10) % 3),
        alpha: 0.7 * (1 - part),
      });
      for (let index = 0; index < 4; index++) {
        const angle = hit.turn * 3 + index * 1.7;
        const far = hit.size * (0.4 + 1.5 * Math.sqrt(part));
        moths.add({
          x: hit.x + Math.cos(angle) * far + Math.sin(part * 9 + index) * 5,
          y: hit.y + Math.sin(angle) * far - 46 * part ** 2,
          wide: 4.4 * Math.abs(Math.cos(part * 10 + index)) + 1,
          high: 5.6,
          turn: angle + part * 4,
          frame: MEAL_MOTH_FRAMES.scale,
          alpha: 1 - part ** 2,
        });
      }
    }
  };

  const drawMoth = (state: GameState, moth: Mealmoth, alpha: number) => {
    const at = between(moth, alpha);
    const dark = darkAt(state, moth.x, moth.y);
    const flock = flockOf(state, moth.flock);
    const flies = isOnLine(moth);
    const windsUp = moth.state === "lining" || (moth.state === "diving" && !flies);
    const warn = windsUp
      ? clamp(((flock?.ticks ?? 0) * TICK_SECONDS) / MEAL_MOTH.gather.seconds, 0, 1)
      : Number(flies);
    const dizzy = moth.dizzyTicks > 0;
    const lured = moth.state === "lured";
    const speed = Math.hypot(moth.x - moth.prevX, moth.y - moth.prevY) * TICKS_PER_SECOND;
    const stretch = flies ? 0.16 : clamp(speed / 900, 0, 1) * 0.1;
    const flash = Math.max(flashes.get(moth.id) ?? 0, 0) / FLASH_SECONDS;
    const blink = windsUp ? Math.max(Math.sin(time * 24), 0) * 0.4 * warn : 0;
    const squash = 1 + 0.16 * flash;
    const bob = 1 + 0.035 * Math.sin(time * 9 + moth.phase * 6.28);
    const size = SIZE * bob * (moth.moon ? 1.2 : 1);
    const turn =
      Math.atan2(moth.aimY, moth.aimX) -
      Math.PI / 2 +
      (dizzy ? Math.sin(time * 14 + moth.phase * 9) * 0.6 : 0);
    const place = {
      x: at.x,
      y: at.y,
      wide: size * (1 - stretch) * squash,
      high: (size * (1 + stretch)) / squash,
      turn,
    };
    moths.add({
      ...place,
      frame: wingsOf(moth, time),
      glow: warn * 0.8,
      danger: warn * 0.22,
      // Dazzled: the light of the flare lies on it.
      flash: clamp(
        flash + blink + (lured ? 0.07 + 0.06 * Math.sin(time * 17 + moth.phase * 9) : 0),
        0,
        1,
      ),
      dark: dark * (1 - warn * 0.6),
    });
    if (dark > 0.04 || moth.moon)
      moths.add({ ...place, frame: MEAL_MOTH_FRAMES.eyes, alpha: 0.92 });
    if (!moth.moon || flock === undefined) return;
    const flare = flock.flareTicks > 0 ? 1 : 0;
    const rests = flock.restTicks > 0;
    const shine = size * (1.35 + 2.4 * flare + 0.08 * Math.sin(time * 6));
    lights.add({
      x: at.x + moth.aimX * 15,
      y: at.y + moth.aimY * 15,
      wide: shine,
      high: shine,
      frame: MEAL_MOTH_FRAMES.light,
      alpha: rests ? 0.15 : 0.75,
    });
  };

  const drawDying = (seconds: number) => {
    dying = dying.filter((moth) => moth.seconds < MEAL_MOTH_DEATH_SECONDS);
    for (const moth of dying) {
      moth.seconds += seconds;
      const part = Math.min(moth.seconds / MEAL_MOTH_DEATH_SECONDS, 1);
      // It folds its wings and lets itself fall, as at the cry of a bat: it spins and gets small.
      const size =
        SIZE * (1 + 0.3 * Math.sin(Math.PI * Math.min(part * 4, 1))) * (1 - 0.72 * part ** 1.5);
      moths.add({
        x: moth.x + Math.sin(moth.turn + part * 8) * 12 * part,
        y: moth.y - 70 * part ** 2,
        wide: size,
        high: size,
        turn: moth.turn + part * part * 13,
        frame: MEAL_MOTH_FRAMES.folded,
        alpha: 1 - part ** 4,
        flash: 1 - Math.min(part * 5, 1),
        dark: Math.max(moth.dark, 0.5 * part),
      });
    }
  };

  return {
    dust,
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const [id, left] of flashes) {
        if (left <= 0) flashes.delete(id);
        else flashes.set(id, left - seconds);
      }
      for (const event of events) {
        if (event.type === "enemy-hit" && event.kind === "mealmoth") {
          flashes.set(event.id, FLASH_SECONDS);
          const moth = state.enemies.find(({ id }) => id === event.id);
          if (moth !== undefined)
            hits.push({ x: moth.x, y: moth.y, turn: time * 7, seconds: 0, size: 20 });
        }
        if (event.type === "enemy-died" && event.kind === "mealmoth") {
          const { x, y, id } = event;
          hits.push({ x, y, turn: id * 1.3, seconds: 0, size: 34 });
          dying.push({ x, y, turn: id * 2.1, seconds: 0, dark: darkAt(state, x, y) });
        }
      }
      puffs.begin();
      moths.begin();
      lights.begin();
      drawDust(state);
      for (const enemy of state.enemies)
        if (enemy.kind === "mealmoth" && enemy.state !== "waiting") drawMoth(state, enemy, alpha);
      drawDying(seconds);
      drawHits(seconds);
      puffs.end();
      moths.end();
      lights.end();
    },
    reset() {
      flashes.clear();
      dying = [];
      hits = [];
    },
    dispose() {
      puffs.dispose();
      moths.dispose();
      lights.dispose();
      sheet.dispose();
    },
  };
}
