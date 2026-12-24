import { Group, type CanvasTexture } from "three";
import { GLOW_CURTAIN } from "../content/glow-curtain.ts";
import { clamp, smooth } from "../sim/curves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { curtainsOf, larvaAt, motherAt, preyAt, swayOf } from "../sim/glow-curtain.ts";
import type { CurtainSpan, GameState, GlowCurtain } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createCaveSign } from "./cave-sign.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  CURTAIN_FRAME_COUNT,
  CURTAIN_FRAMES,
  CURTAIN_LIGHT_COUNT,
  CURTAIN_LIGHTS,
  paintCurtainLights,
  paintCurtainThings,
  paintMidgeSign,
} from "./curtain-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The glowing curtain (`sim/glow-curtain.ts`): the threads with their beads, the larvae with their light, what sticks in the
 * glue, the threads that fall and lie on the floor, the big larva with the threads that she spins, the midges that fly away,
 * the ring of a firefly that bursts, the lights on the roof at the end, and the sign with the count.
 */
export type CurtainView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

type Batches = {
  smears: SpriteBatch;
  things: SpriteBatch;
  lights: SpriteBatch;
  dispose: () => void;
};
type Flyer = { x: number; y: number; age: number; turn: number; side: number };
type Ring = { x: number; y: number; age: number };
type Star = { x: number; y: number; size: number; from: number; rate: number };

/** A strip of threads is this wide, and the next one starts after `step`. */
const STRIP = { wide: 31, step: 50 };
/** Between two larvae, the cord hangs back by this much: each larva pulls it to the front. */
const BOW = 20;
const FLY_SECONDS = 1.3;
const RING_SECONDS = 0.4;
const THREADS = [CURTAIN_FRAMES.threadA, CURTAIN_FRAMES.threadB, CURTAIN_FRAMES.threadC] as const;

/** A number from 0 to 1 that stays the same for a thing. */
function ownOf(seed: number): number {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

export function createCurtainView(): CurtainView {
  const floor = new Group();
  floor.name = "curtain";
  const over = new Group();
  over.name = "curtainOver";
  const sign = createCaveSign("curtainSign", over, paintMidgeSign);
  let batches: Batches | null = null;
  let flyers: Flyer[] = [];
  let rings: Ring[] = [];
  let time = 0;
  const random = cosmeticRandom(633);
  const stars: Star[] = Array.from({ length: 90 }, () => ({
    ...{ x: (random() - 0.5) * FIELD.width, y: (random() - 0.5) * FIELD.height },
    ...{ size: 7 + random() ** 3 * 22, from: random() * 1.4, rate: 1.5 + random() * 2.5 },
  }));

  const build = (): Batches => {
    const sheet = textureOf(paintCurtainThings());
    const glow = textureOf(paintCurtainLights());
    const thing = { sheet, frames: CURTAIN_FRAME_COUNT };
    const smears = createSpriteBatch({ name: "curtainSmears", most: 160, ...thing });
    smears.object.position.z = LAYER.mark + 11;
    const things = createSpriteBatch({ name: "curtainThings", most: 520, ...thing });
    things.object.position.z = LAYER.bough + 10;
    const lights = createSpriteBatch({
      ...{ name: "curtainLights", most: 260, sheet: glow, frames: CURTAIN_LIGHT_COUNT },
      light: true,
    });
    lights.object.position.z = LAYER.bough + 11;
    floor.add(smears.object);
    over.add(things.object, lights.object);
    return {
      ...{ smears, things, lights },
      dispose: () => {
        for (const batch of [smears, things, lights]) batch.dispose();
        for (const texture of [sheet, glow] satisfies CanvasTexture[]) texture.dispose();
      },
    };
  };

  /** One strip of threads at the place `x` of the cord. `clear`: how much of it is there. */
  const strip = (things: SpriteBatch, x: number, y: number, seed: number, clear: number) => {
    const own = ownOf(seed);
    const { deep } = GLOW_CURTAIN;
    const high = (deep / 2) * (0.92 + own * 0.16);
    things.add({
      ...{ x: x + Math.sin(time * 1.3 + own * 6) * 2.5, y: y + high - 4 },
      ...{ wide: STRIP.wide * (own < 0.5 ? 1 : -1), high, alpha: clear },
      turn: Math.sin(time * 1.1 + seed * 0.7) * 0.035,
      frame: THREADS[Math.floor(own * 3)] ?? CURTAIN_FRAMES.threadA,
    });
  };

  const drawSpan = (
    { smears, things, lights }: Batches,
    curtain: GlowCurtain,
    span: CurtainSpan,
    y: number,
    shown: number,
  ) => {
    const middle = span.x + swayOf(curtain);
    if (Math.abs(middle) - span.half > FIELD.width / 2 + 40) return;
    const { half, fallTicks } = span;
    const count = Math.max(Math.round((half * 2) / STRIP.step), 2);
    const places = Array.from({ length: count }, (_, index) => ({
      part: ((index + 0.5) / count) * 2 - 1,
      seed: span.id * 17 + index,
    }));
    const cord = { x: middle, y: y + 8, wide: half * 1.02, high: 26, frame: CURTAIN_FRAMES.cord };
    const spinning = curtain.mother?.span === span.id ? curtain.mother.spinTicks : 0;
    const spun = spinning / ticksOf(GLOW_CURTAIN.mother.spin);
    const bowAt = (part: number) => y + part * part * BOW;
    if (fallTicks !== null) {
      const fell = clamp((fallTicks * TICK_SECONDS) / GLOW_CURTAIN.fall.seconds, 0, 1);
      // The threads fall to the floor: they get smaller, and they stay there as wet lines.
      things.add({ ...cord, alpha: (1 - fell * 0.82) * shown });
      for (const { part, seed } of places) {
        const own = ownOf(seed + 3);
        const x = middle + part * half;
        if (fell < 1) {
          const size = 1 - 0.45 * fell;
          things.add({
            ...{ x: x + (own - 0.5) * 50 * fell, y: bowAt(part) + 60 - 44 * fell * own },
            ...{ wide: STRIP.wide * size, high: (GLOW_CURTAIN.deep / 2) * size },
            ...{ turn: (own - 0.5) * 2.6 * fell, frame: THREADS[seed % 3] ?? 0 },
            ...{ alpha: (1 - fell) * shown, dark: fell * 0.4 },
          });
        }
        smears.add({
          ...{ x, y: y + 20 + own * 80, wide: 34, high: 34, turn: own * 6 },
          ...{ frame: CURTAIN_FRAMES.smear, alpha: 0.5 * smooth(fell * 1.4 - 0.4) },
        });
        // The gap closes from both sides, or the big larva spins it again from the middle.
        const inside = 1 - Math.abs(part);
        const closes = smooth((span.closed - inside) * 6 + 0.6);
        const comes = smooth(spun * 1.6 - Math.abs(part) * 0.6);
        const clear = Math.max(span.closed > 0 ? closes : 0, spun > 0 ? comes : 0);
        if (clear > 0.02) strip(things, x, bowAt(part), seed, clear);
      }
      return;
    }
    for (const { part, seed } of places)
      strip(things, middle + part * half, bowAt(part), seed, shown);
    things.add({ ...cord, alpha: shown });
    if (span.prey !== null) {
      const at = preyAt(curtain, span);
      const shift = y - curtain.y;
      const tug = Math.sin(time * 9 + span.id) * (span.prey === "midge" ? 0.16 : 0.06);
      const warm = span.prey === "firefly";
      const pulse = 0.65 + 0.35 * Math.sin(time * 4 + span.id);
      if (warm)
        lights.add({
          ...{ x: at.x, y: at.y + shift, wide: 105, high: 105, frame: CURTAIN_LIGHTS.warm },
          alpha: pulse * shown,
        });
      things.add({
        ...{ x: at.x, y: at.y + shift, wide: 43, high: 43, turn: tug, alpha: shown },
        frame: warm ? CURTAIN_FRAMES.firefly : CURTAIN_FRAMES.midge,
      });
    }
    const at = larvaAt(curtain, span);
    const swell =
      span.swellTicks === null ? 0 : smooth(span.swellTicks / ticksOf(GLOW_CURTAIN.drip.warn));
    const size = 54 * (1 + swell * 0.28);
    const hurt = 1 - clamp(span.hitPoints / GLOW_CURTAIN.larva.hitPoints, 0, 1);
    const flash = Math.exp(-span.hitTicks * TICK_SECONDS * 14);
    const place = { x: at.x, y: at.y + y - curtain.y };
    lights.add({
      ...{ ...place, wide: 92, high: 92, frame: CURTAIN_LIGHTS.spot },
      alpha: (0.72 + 0.14 * Math.sin(time * 2.4 + span.id) - hurt * 0.4) * shown,
    });
    things.add({
      ...{ ...place, wide: size, high: size, frame: CURTAIN_FRAMES.larva, alpha: shown },
      turn: Math.sin(time * (2.2 + swell * 14) + span.id) * (0.14 + hurt * 0.2),
      ...{ flash: flash * 0.8, danger: swell, glow: swell * 0.7 },
    });
  };

  const drawMother = ({ things, lights }: Batches, curtain: GlowCurtain, y: number) => {
    const { mother } = curtain;
    if (mother === null) return;
    const at = motherAt(curtain, mother);
    const left = clamp(mother.hitPoints / GLOW_CURTAIN.mother.hitPoints, 0, 1);
    const place = { x: at.x, y: at.y + y - curtain.y };
    const flash = Math.exp(-mother.hitTicks * TICK_SECONDS * 14);
    lights.add({
      ...{ ...place, wide: 170, high: 130, frame: CURTAIN_LIGHTS.spot, alpha: 0.35 + 0.5 * left },
    });
    const pull = mother.spinTicks > 0 ? Math.sin(time * 26) * 0.07 : 0;
    const creep = 1 + 0.05 * Math.sin(time * 7);
    things.add({
      ...{ ...place, wide: 92 * creep * (mother.x < mother.prevX ? -1 : 1), high: 92 / creep },
      ...{ turn: pull, frame: CURTAIN_FRAMES.mother, flash: flash * 0.7 },
    });
  };

  const drawLoose = ({ things, lights }: Batches, seconds: number) => {
    flyers = flyers.filter(({ age }) => age < FLY_SECONDS);
    for (const one of flyers) {
      one.age += seconds;
      const part = one.age / FLY_SECONDS;
      const x = one.x + one.side * (60 * part + Math.sin(one.age * 11) * 24);
      const flap = 0.75 + 0.25 * Math.sin(time * 60);
      things.add({
        ...{ x, y: one.y + part * part * 420, wide: 26 * flap, high: 26 },
        ...{ turn: one.turn * (1 - part), frame: CURTAIN_FRAMES.flyer, alpha: 1 - part ** 4 },
      });
    }
    rings = rings.filter(({ age }) => age < RING_SECONDS);
    for (const one of rings) {
      one.age += seconds;
      const part = one.age / RING_SECONDS;
      const size = GLOW_CURTAIN.burst.reach * (0.2 + 0.9 * smooth(part));
      const at = { x: one.x, y: one.y, wide: size, high: size };
      lights.add({ ...at, frame: CURTAIN_LIGHTS.ring, alpha: 0.9 * (1 - part) });
      lights.add({ ...at, frame: CURTAIN_LIGHTS.warm, alpha: 0.55 * (1 - part) });
    }
  };

  const drawStars = ({ lights }: Batches, endTicks: number) => {
    const since = endTicks * TICK_SECONDS;
    for (const { x, y, size, from, rate } of stars) {
      const clear = smooth((since - from) / 0.6) * (0.55 + 0.35 * Math.sin(time * rate + x));
      if (clear > 0.02)
        lights.add({ x, y, wide: size, high: size, frame: CURTAIN_LIGHTS.star, alpha: clear });
    }
  };

  const forget = () => {
    flyers = [];
    rings = [];
    sign.hide();
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const level = curtainsOf(state);
      if (level === null) {
        if (batches !== null) {
          forget();
          floor.visible = false;
          over.visible = false;
        }
        return;
      }
      batches ??= build();
      floor.visible = true;
      over.visible = true;
      time += seconds;
      for (const event of events) {
        if (event.type === "curtain-burst") rings.push({ x: event.x, y: event.y, age: 0 });
        if (event.type !== "curtain-freed") continue;
        const side = random() < 0.5 ? -1 : 1;
        flyers.push({ x: event.x, y: event.y, age: 0, turn: random() * 3 - 1.5, side });
      }
      const { smears, things, lights } = batches;
      for (const batch of [smears, things, lights]) batch.begin();
      for (const curtain of level.curtains) {
        const y = curtain.prevY + (curtain.y - curtain.prevY) * alpha;
        const shown = smooth(curtain.ticks * TICK_SECONDS * 3);
        for (const span of curtain.spans) drawSpan(batches, curtain, span, y, shown);
        drawMother(batches, curtain, y);
      }
      drawLoose(batches, seconds);
      if (level.endTicks !== null) drawStars(batches, level.endTicks);
      for (const batch of [smears, things, lights]) batch.end();
      sign.show(level.freed, GLOW_CURTAIN.goal, seconds);
    },
    reset: forget,
    dispose() {
      batches?.dispose();
      batches = null;
      sign.hide();
      floor.clear();
      over.clear();
    },
  };
}
