import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { CANDLES } from "../content/candles.ts";
import {
  chandelierOf,
  crackOf,
  darkPart,
  draftHalf,
  draftPhase,
  dropHeight,
  isShielded,
} from "../sim/candles.ts";
import type { Candle, Chandelier, Draft, VaultDrop } from "../sim/cellar-hazards-state.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { lightAt } from "../sim/lamps.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import {
  CANDLE_FRAME_COUNT,
  CANDLE_FRAMES,
  CANDLE_HALF,
  paintCandles,
  paintWheel,
  WHEEL_PICTURE,
} from "./candle-painter.ts";
import { shadowOf, textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The candlelight (`sim/candles.ts`): the iron wheel with its candles and their flames, the drafts with their leaves, the
 * drops that fall from the vault, the stones that burn, and the eyes and the jaws of the dark. `dark-view.ts` draws the
 * light of the candles on the floor.
 */
export type CandlesView = {
  floor: Group;
  /** Over the enemies: the flames, the wind, the drops and the jaws of the dark. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { floor: 120, over: 420 };
/** The streaks and the leaves of one draft, and the ones of the great gust. */
const STREAKS = { draft: 17, great: 46 };
const LEAVES = { draft: 7, great: 16 };
const WIND_SPEED = 1050;
/** The places of the eyes in the dark: at the edges, where no candle shines. */
const EYE_PLACES = [
  [-690, 300],
  [655, 330],
  [-610, -70],
  [700, 20],
  [-700, -330],
  [610, -260],
  [-420, 395],
  [430, 400],
  [-430, -390],
  [420, -400],
] as const;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** A number from 0 to 1 that belongs to this thing: the same in each picture. */
function lot(one: number, other: number): number {
  const value = Math.sin(one * 127.1 + other * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createCandlesView(): CandlesView {
  const floor = new Group();
  floor.name = "candles";
  const over = new Group();
  over.name = "candlesOver";
  /** Painted when the level first shows: most games have no candles. */
  let pictures: ReturnType<typeof build> | null = null;
  let time = 0;
  /** The flames jump at the end of a wave: the seconds since then. */
  let chimed = 9;
  /** The smoke over a wick that just went out. */
  let smokes: { x: number; y: number; age: number }[] = [];
  const random = cosmeticRandom(5);

  const build = () => {
    const sheet = textureOf(paintCandles());
    const looks = { sheet, frames: CANDLE_FRAME_COUNT };
    const low = createSpriteBatch({ name: "candles", most: MOST.floor, ...looks });
    low.object.position.z = LAYER.mark + 14;
    const high = createSpriteBatch({ name: "flames", most: MOST.over, ...looks });
    high.object.position.z = LAYER.shots + 10;
    const canvas = paintWheel();
    const maps = { wheel: textureOf(canvas), shade: textureOf(shadowOf(canvas, "#04030f", 96)) };
    const plane = new PlaneGeometry(WHEEL_PICTURE, WHEEL_PICTURE);
    const meshOf = (map: typeof maps.wheel, opacity: number) =>
      new Mesh(
        plane,
        new MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity }),
      );
    const shade = meshOf(maps.shade, 0.5);
    shade.position.set(CANDLES.wheel.x + 26, CANDLES.wheel.y - 36, LAYER.mark + 11);
    const wheel = meshOf(maps.wheel, 1);
    wheel.position.set(CANDLES.wheel.x, CANDLES.wheel.y, LAYER.mark + 12);
    floor.add(shade, wheel, low.object);
    over.add(high.object);
    return {
      ...{ low, high, wheel, shade },
      dispose: () => {
        low.dispose();
        high.dispose();
        sheet.dispose();
        maps.wheel.dispose();
        maps.shade.dispose();
        plane.dispose();
        wheel.material.dispose();
        shade.material.dispose();
      },
    };
  };

  const drawCandle = (
    { low, high }: { low: SpriteBatch; high: SpriteBatch },
    wheel: Chandelier,
    candle: Candle,
    alpha: number,
  ) => {
    const { x, y } = between(candle, alpha);
    const lit = candle.flame > 0;
    const blaze =
      wheel.finale?.phase === "blaze" ? clamp((wheel.finale.ticks * TICK_SECONDS) / 0.5) : 0;
    low.add({
      ...{ x, y, wide: CANDLE_HALF, high: CANDLE_HALF },
      ...{ frame: lit ? CANDLE_FRAMES.lit : CANDLE_FRAMES.out, dark: lit ? 0 : 0.15 },
    });
    if (lit) {
      const jump = 0.5 * Math.exp(-chimed * 3.2);
      const size = (0.42 + 0.62 * candle.flame) * (1 + jump + 0.65 * blaze);
      const lean = Math.hypot(candle.leanX, candle.leanY);
      const beat =
        1 + 0.07 * Math.sin(time * 17 + candle.id * 2.4) + 0.05 * Math.sin(time * 29 + candle.id);
      const frame = CANDLE_FRAMES.flame[Math.floor(time * 9 + candle.id * 1.7) % 3] ?? 2;
      const wide = 41 * size * (1 - 0.22 * lean);
      const tall = 46 * size * beat * (1 + 0.5 * lean);
      const turn = -candle.leanX * 1.25 + 0.06 * Math.sin(time * 6 + candle.id);
      // The foot of the flame stays on the wick: its middle moves with the lean.
      high.add({
        ...{ x: x - Math.sin(turn) * tall * 0.5, y: y + 4 + Math.cos(turn) * tall * 0.5 },
        ...{ wide, high: tall, turn, frame },
      });
      return;
    }
    // A flame under a dead wick, on the line of a stone: a light blue star shows the chance.
    const under = wheel.candles.some(
      (other) =>
        other.flame > 0 &&
        other.y < candle.y - 40 &&
        Math.abs(other.x - candle.x) < CANDLES.lightRadius,
    );
    if (!under) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 11);
    const size = 30 + 12 * pulse;
    high.add({
      ...{ x, y: y + 8, wide: size, high: size, turn: time * 1.6 },
      ...{ frame: CANDLE_FRAMES.twinkle, alpha: 0.65 + 0.35 * pulse },
    });
  };

  /** The air of a draft: streaks and leaves that fly from the crack. Behind Seven, it is calm. */
  const drawDraft = (high: SpriteBatch, low: SpriteBatch, state: GameState, draft: Draft) => {
    const crack = crackOf(draft);
    const seconds = draft.ticks * TICK_SECONDS;
    const { warn, blow } = CANDLES.draft;
    const blows = draftPhase(draft) === "blow";
    const left = warn + blow - seconds;
    const strength = blows
      ? clamp((seconds - warn) / 0.2) * clamp(left / 0.35)
      : clamp(seconds / 0.4) * 0.5;
    low.add({
      ...{ x: crack.x - draft.side * 26, y: crack.y, wide: draft.side * -72, high: 62 },
      ...{ frame: CANDLE_FRAMES.crack, alpha: clamp(seconds / 0.25) * clamp(left / 0.3) },
      danger: blows ? 0 : 0.25 + 0.25 * Math.sin(time * 16),
    });
    const place = (index: number, speed: number) => {
      const start = lot(index, draft.id);
      const far = ((start * FIELD.width + time * speed) % (FIELD.width + 120)) - 40;
      const side = (lot(index, draft.id + 7) - 0.5) * 1.7;
      return {
        far,
        x: crack.x - draft.side * far,
        y: crack.y + side * draftHalf(Math.max(far, 0)) + Math.sin(time * 5 + index) * 5,
      };
    };
    const reach = blows ? Infinity : 330;
    for (let index = 0; index < STREAKS.draft; index++) {
      const { far, x, y } = place(index, blows ? WIND_SPEED : 420);
      if (far > reach || isShielded(draft, state.player, { x, y })) continue;
      high.add({
        ...{ x, y, wide: -draft.side * (blows ? 84 : 50), high: 46 },
        ...{ frame: CANDLE_FRAMES.wind, alpha: strength * 0.62 * clamp((reach - far) / 120) },
      });
    }
    for (let index = 0; index < LEAVES.draft; index++) {
      const { far, x, y } = place(index + 40, blows ? WIND_SPEED * 0.72 : 360);
      if (far > reach || isShielded(draft, state.player, { x, y })) continue;
      high.add({
        ...{ x, y, wide: 17, high: 17, turn: time * (6 + index) * (index % 2 === 0 ? 1 : -1) },
        ...{ frame: CANDLE_FRAMES.leaf[index % 2] ?? 10, alpha: clamp(strength * 1.8) },
      });
    }
  };

  /** The great gust: first some leaves, then the whole air of the vault moves to the right. */
  const drawGust = (high: SpriteBatch, ticks: number) => {
    const { warn, blow } = CANDLES.great;
    const seconds = ticks * TICK_SECONDS;
    const force = clamp((seconds - warn + 0.5) / 0.5) * clamp((warn + blow + 0.3 - seconds) / 0.3);
    const soft = clamp(seconds / 0.5) * 0.4;
    const flies = (index: number, speed: number) => ({
      x:
        ((lot(index, 3) * (FIELD.width + 300) + time * speed) % (FIELD.width + 300)) -
        FIELD.width / 2 -
        150,
      y: (lot(index, 9) - 0.5) * FIELD.height + Math.sin(time * 4 + index) * 14,
    });
    for (let index = 0; index < STREAKS.great; index++)
      high.add({
        ...flies(index, 1300 + 500 * lot(index, 5)),
        ...{
          wide: 135,
          high: 64,
          frame: CANDLE_FRAMES.wind,
          alpha: Math.max(force * 0.75, soft * 0.4),
        },
      });
    for (let index = 0; index < LEAVES.great; index++)
      high.add({
        ...flies(index + 90, 900 + 400 * lot(index, 2)),
        ...{ wide: 20, high: 20, turn: time * (7 + index * 0.5) },
        ...{ frame: CANDLE_FRAMES.leaf[index % 2] ?? 10, alpha: Math.max(force, soft * 1.6) },
      });
  };

  const drawDrop = (low: SpriteBatch, high: SpriteBatch, drop: VaultDrop) => {
    const height = dropHeight(drop);
    const near = 1 - height;
    const { x, y } = drop;
    const come = clamp((drop.ticks * TICK_SECONDS) / 0.3);
    low.add({
      ...{ x, y, wide: 30 + 34 * near, high: 30 + 34 * near },
      ...{ frame: CANDLE_FRAMES.shadow, alpha: 0.35 + 0.6 * near },
    });
    const ring = CANDLES.drop.splash * (1 + 0.75 * height) * 1.24;
    low.add({
      ...{ x, y, wide: ring, high: ring, turn: time * 1.5, frame: CANDLE_FRAMES.ring },
      ...{ alpha: come * (0.6 + 0.4 * near), danger: 1, glow: 0.25 + 0.35 * near },
    });
    const size = 33 * (1 + 1.15 * height);
    const wobble = 0.07 * Math.sin(time * 21 + drop.id);
    high.add({
      ...{ x, y: y + 150 * height + 8, wide: size * (1 + wobble), high: size * (1.1 - wobble) },
      ...{ frame: CANDLE_FRAMES.drop, alpha: come, glow: 0.35 },
      flash: drop.hitPoints < CANDLES.drop.hitPoints ? 0.35 : 0,
    });
  };

  /** The eyes in the dark parts, and the jaws that close around Seven when no candle burns. */
  const drawDark = (low: SpriteBatch, high: SpriteBatch, state: GameState) => {
    const part = darkPart(state);
    const { player } = state;
    EYE_PLACES.forEach(([homeX, homeY], index) => {
      // They come nearer to Seven while it is all dark.
      const come = part * part * 0.55;
      const x = homeX + (player.x - homeX) * come + Math.sin(time * 0.6 + index) * 9;
      const y = homeY + (player.y - homeY) * come + Math.cos(time * 0.5 + index * 2) * 7;
      const hidden = clamp(1 - lightAt(state, x, y) * 2.4);
      const dead = state.attacks.hawkmoth.candles.filter(({ flame }) => flame === 0).length;
      const here = clamp(dead * 1.9 - index * 0.75 + 0.4);
      // They blink now and then.
      const beat = (time * 0.35 + lot(index, 1)) % 1;
      const open = beat < 0.05 ? 0.1 : 1;
      const size = 30 + (index % 3) * 4;
      low.add({
        ...{ x, y, wide: size, high: size * open, frame: CANDLE_FRAMES.eyes },
        alpha: hidden * here * 0.95,
      });
    });
    if (part <= 0.12) return;
    const gap = 46 + 210 * (1 - part) ** 1.5;
    const size = 92;
    for (const side of [1, -1])
      high.add({
        ...{ x: player.x, y: player.y + side * gap, wide: size, high: size * side },
        ...{ frame: CANDLE_FRAMES.jaw, alpha: clamp((part - 0.12) * 2.4), glow: 0.4 * part },
      });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const wheel = chandelierOf(state);
      floor.visible = wheel !== null;
      over.visible = wheel !== null;
      if (wheel === null) return;
      time += seconds;
      chimed += seconds;
      pictures ??= build();
      const { low, high } = pictures;
      for (const event of events) {
        if (event.type === "candle-chime" || event.type === "candle-blaze") chimed = 0;
        if (event.type === "candle-out") smokes.push({ x: event.x, y: event.y, age: 0 });
      }
      pictures.wheel.rotation.z = -wheel.angle;
      pictures.shade.rotation.z = -wheel.angle;
      low.begin();
      high.begin();
      drawDark(low, high, state);
      for (const drop of wheel.drops) drawDrop(low, high, drop);
      for (const draft of wheel.drafts) drawDraft(high, low, state, draft);
      if (wheel.finale?.phase === "gust") drawGust(high, wheel.finale.ticks);
      smokes = smokes.filter((smoke) => {
        smoke.age += seconds;
        const part = smoke.age / 1.3;
        high.add({
          ...{ x: smoke.x + Math.sin(time * 4 + smoke.x) * 5, y: smoke.y + 24 + 60 * part },
          ...{ wide: 22 + 22 * part, high: 30 + 34 * part, frame: CANDLE_FRAMES.smoke },
          alpha: clamp(1 - part) * 0.8,
        });
        return part < 1;
      });
      for (const candle of wheel.candles) drawCandle(pictures, wheel, candle, alpha);
      for (const seed of state.seeds) {
        if (seed.burning !== true) continue;
        const { x, y } = between(seed, alpha);
        const size = 0.9 + random() * 0.3;
        high.add({
          ...{ x, y: y - 14, wide: 17 * size, high: -34 * size },
          frame: CANDLE_FRAMES.flame[Math.floor(random() * 3)] ?? 2,
        });
      }
      low.end();
      high.end();
    },
    reset() {
      smokes = [];
      chimed = 9;
    },
    dispose() {
      pictures?.dispose();
    },
  };
}
