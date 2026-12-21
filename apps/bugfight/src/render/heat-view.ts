import { Group } from "three";
import { HEAT } from "../content/heat.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { MiddayHeat, RoofDrop } from "../sim/greenhouse-hazards-state.ts";
import { heatPart, middayHeatOf, scorchPart, spotOf } from "../sim/heat.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { HEAT_FRAME_COUNT, HEAT_FRAMES, paintHeat } from "./heat-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The midday heat (`sim/heat.ts`): the spots of light on the floor (soft and pale when warm, a pulsing ring when hot, a
 * bright core with smoke and embers when they burn), the drops on the glass of the roof over them with their wet trails,
 * the splash of a drop that bursts, the smoke of Seven in a burning spot, and the shade of the cloud at the end. Only the
 * light of the spots glows: the floor itself does not.
 */
export type HeatView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { light: 80, floor: 60, roof: 160, air: 260 };
/** A wet trail is at most this long. */
const TRAIL = 190;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const lerp = (from: number, to: number, part: number) => from + (to - from) * part;

/** A thing of the picture that lives for a moment: smoke, an ember or a splash. */
type Bit = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  age: number;
  life: number;
  size: number;
  frame: number;
};

export function createHeatView(): HeatView {
  const floor = new Group();
  floor.name = "heat";
  const over = new Group();
  over.name = "heatOver";
  /** Painted when the level first shows: most games have no heat. */
  let pictures: ReturnType<typeof build> | null = null;
  let time = 0;
  let bits: Bit[] = [];
  /** The height at which each drop formed: its wet trail starts there. */
  const starts = new Map<number, number>();
  /** The seconds since a stone hit a drop: it wobbles. */
  const wobbles = new Map<number, number>();
  /** The seconds since the cloud began to cover the sun. */
  let covered: number | null = null;
  const random = cosmeticRandom(23);

  const build = () => {
    const sheet = textureOf(paintHeat());
    const looks = { sheet, frames: HEAT_FRAME_COUNT };
    const light = createSpriteBatch({
      name: "heat-light",
      most: MOST.light,
      light: true,
      ...looks,
    });
    light.object.position.z = LAYER.mark + 16;
    const marks = createSpriteBatch({ name: "heat-marks", most: MOST.floor, ...looks });
    marks.object.position.z = LAYER.mark + 17;
    const air = createSpriteBatch({ name: "heat-air", most: MOST.air, ...looks });
    air.object.position.z = LAYER.shots - 25;
    const roof = createSpriteBatch({ name: "heat-roof", most: MOST.roof, ...looks });
    roof.object.position.z = LAYER.shots + 20;
    floor.add(light.object, marks.object);
    over.add(air.object, roof.object);
    return {
      ...{ light, marks, air, roof },
      dispose: () => {
        light.dispose();
        marks.dispose();
        air.dispose();
        roof.dispose();
        sheet.dispose();
      },
    };
  };

  const puff = (bit: Omit<Bit, "age">) => {
    bits.push({ ...bit, age: 0 });
  };

  /** The light of a spot: it gets smaller and brighter with each step, and it moves on from one size to the next. */
  const drawSpot = (
    { light, marks }: { light: SpriteBatch; marks: SpriteBatch },
    state: GameState,
    drop: RoofDrop,
    alpha: number,
    seconds: number,
  ) => {
    const { x, y } = spotOf(between(drop, alpha));
    const part = heatPart(state, drop);
    const flicker =
      1 + 0.04 * Math.sin(time * 23 + drop.id) + 0.03 * Math.sin(time * 37 + drop.id * 2);
    switch (drop.heat) {
      case 0: {
        // It forms: a faint light comes.
        const size = HEAT.spot.warm * (0.6 + 0.4 * part);
        light.add({ x, y, wide: size, high: size, frame: HEAT_FRAMES.glow, alpha: part * 0.12 });
        return;
      }
      case 1: {
        const size = lerp(HEAT.spot.warm, HEAT.spot.hot, part * part) * 1.15;
        light.add({
          x,
          y,
          wide: size,
          high: size,
          frame: HEAT_FRAMES.glow,
          alpha: 0.12 + 0.18 * part,
        });
        return;
      }
      case 2: {
        // The warning: smaller, brighter, a ring that pulses faster and faster, and the first smoke.
        const size = lerp(HEAT.spot.hot, HEAT.spot.burning, part) * 1.15;
        light.add({
          x,
          y,
          wide: size,
          high: size,
          frame: HEAT_FRAMES.glow,
          alpha: 0.3 + 0.25 * part,
        });
        const beat = 0.5 + 0.5 * Math.sin(time * (8 + 10 * part));
        const ring = lerp(HEAT.spot.hot, HEAT.spot.burning, part) * (1.02 + 0.06 * beat);
        marks.add({
          ...{ x, y, wide: ring, high: ring, frame: HEAT_FRAMES.ring },
          ...{ alpha: 0.35 + 0.45 * part, danger: 0.4 + 0.5 * beat },
        });
        if (random() < seconds * 3 * part)
          puff({
            x: x + (random() - 0.5) * 30,
            y,
            speedX: 6,
            speedY: 26,
            life: 1.1,
            size: 14,
            frame: HEAT_FRAMES.smoke,
          });
        return;
      }
      case 3: {
        const size = HEAT.spot.burning * flicker;
        light.add({
          x,
          y,
          wide: size * 1.7,
          high: size * 1.7,
          frame: HEAT_FRAMES.glow,
          alpha: 0.38,
        });
        light.add({
          x,
          y,
          wide: size * 1.05,
          high: size * 1.05,
          frame: HEAT_FRAMES.core,
          alpha: 0.72,
        });
        marks.add({
          x,
          y,
          wide: size,
          high: size,
          frame: HEAT_FRAMES.ring,
          alpha: 0.3,
          danger: 0.8,
        });
        if (random() < seconds * 5)
          puff({
            x: x + (random() - 0.5) * 40,
            y: y + (random() - 0.5) * 30,
            speedX: 8,
            speedY: 34,
            life: 1.4,
            size: 18,
            frame: HEAT_FRAMES.smoke,
          });
        if (random() < seconds * 6)
          puff({
            ...{ x: x + (random() - 0.5) * size, y: y + (random() - 0.5) * size },
            ...{
              speedX: (random() - 0.5) * 60,
              speedY: 40 + random() * 50,
              life: 0.6,
              size: 5,
              frame: HEAT_FRAMES.ember,
            },
          });
        return;
      }
    }
  };

  /** A drop on the glass, over its spot, with its wet trail above it. It wobbles after a hit. */
  const drawDrop = (roof: SpriteBatch, drop: RoofDrop, alpha: number) => {
    const { x, y } = between(drop, alpha);
    if (!starts.has(drop.id)) starts.set(drop.id, drop.y);
    const start = starts.get(drop.id) ?? y;
    const grow = clamp((drop.ticks * TICK_SECONDS) / HEAT.steps.form);
    const long = Math.min(start - y, TRAIL);
    if (long > 8)
      roof.add({
        ...{ x, y: y + long / 2, wide: HEAT.drop.radius * 2, high: long / 2 + 6 },
        ...{ frame: HEAT_FRAMES.trail, alpha: 0.32 },
      });
    const hit = wobbles.get(drop.id) ?? 9;
    const wobble = 0.14 * Math.exp(-hit * 9) * Math.sin(hit * 50);
    const size = HEAT.drop.radius * 0.84 * (0.4 + 0.6 * grow);
    roof.add({
      ...{ x, y, wide: size * (1 + wobble), high: size * (1 - wobble), frame: HEAT_FRAMES.drop },
      ...{ alpha: 0.35 + 0.65 * grow, flash: hit < 0.08 ? 0.45 : 0 },
    });
  };

  /** Seven smokes while he is in a burning spot. */
  const drawScorch = (state: GameState, heat: MiddayHeat, seconds: number) => {
    const part = scorchPart(heat);
    if (part <= 0) return;
    const { player } = state;
    if (random() < seconds * (6 + 14 * part))
      puff({
        x: player.x + (random() - 0.5) * 30,
        y: player.y + 10,
        speedX: (random() - 0.5) * 30,
        speedY: 50,
        life: 0.9,
        size: 12 + 8 * part,
        frame: HEAT_FRAMES.smoke,
      });
  };

  /** The shade of the cloud at the end: it comes in from the left and covers the field. */
  const drawCover = (air: SpriteBatch) => {
    if (covered === null) return;
    const part = clamp(covered / 1.6);
    for (let index = 0; index < 9; index++) {
      const x = -FIELD.width * 0.9 + part * FIELD.width * 0.95 + (index % 3) * 330;
      const y = (Math.floor(index / 3) - 1) * 300 + Math.sin(index * 2.3) * 60;
      air.add({
        x,
        y,
        wide: 430,
        high: 330,
        frame: HEAT_FRAMES.shade,
        alpha: 0.32 * clamp(covered / 0.6),
      });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const heat = middayHeatOf(state);
      floor.visible = heat !== null;
      over.visible = heat !== null;
      if (heat === null) return;
      time += seconds;
      pictures ??= build();
      const { light, marks, air, roof } = pictures;
      for (const event of events) {
        if (event.type === "roof-drop-hit")
          for (const drop of heat.drops)
            if (Math.hypot(drop.x - event.x, drop.y - event.y) < HEAT.drop.radius * 2)
              wobbles.set(drop.id, 0);
        if (event.type === "roof-drop-burst") {
          puff({
            x: event.x,
            y: event.y,
            speedX: 0,
            speedY: 0,
            life: 0.45,
            size: 40,
            frame: HEAT_FRAMES.splash,
          });
          for (let index = 0; index < 6; index++) {
            const turn = (index / 6) * Math.PI * 2 + random();
            puff({
              ...{
                x: event.x,
                y: event.y,
                speedX: Math.cos(turn) * 160,
                speedY: Math.sin(turn) * 160,
              },
              ...{ life: 0.4, size: 5, frame: HEAT_FRAMES.droplet },
            });
          }
        }
        if (event.type === "sun-covered") covered = 0;
      }
      for (const [id, age] of wobbles) wobbles.set(id, age + seconds);
      if (covered !== null) covered += seconds;
      light.begin();
      marks.begin();
      air.begin();
      roof.begin();
      for (const drop of heat.drops) drawSpot({ light, marks }, state, drop, alpha, seconds);
      drawScorch(state, heat, seconds);
      bits = bits.filter((bit) => {
        bit.age += seconds;
        bit.x += bit.speedX * seconds;
        bit.y += bit.speedY * seconds;
        const part = bit.age / bit.life;
        const grow =
          bit.frame === HEAT_FRAMES.smoke
            ? 1 + part * 1.4
            : bit.frame === HEAT_FRAMES.splash
              ? 0.6 + part
              : 1;
        const batch =
          bit.frame === HEAT_FRAMES.splash || bit.frame === HEAT_FRAMES.droplet ? roof : air;
        batch.add({
          ...{ x: bit.x, y: bit.y, wide: bit.size * grow, high: bit.size * grow, frame: bit.frame },
          ...{
            alpha: clamp(1 - part) * (bit.frame === HEAT_FRAMES.smoke ? 0.55 : 1),
            turn: bit.age * 0.8,
          },
        });
        return part < 1;
      });
      drawCover(air);
      for (const drop of heat.drops) drawDrop(roof, drop, alpha);
      light.end();
      marks.end();
      air.end();
      roof.end();
      for (const id of starts.keys())
        if (!heat.drops.some((drop) => drop.id === id)) starts.delete(id);
      for (const id of wobbles.keys())
        if (!heat.drops.some((drop) => drop.id === id)) wobbles.delete(id);
    },
    reset() {
      bits = [];
      starts.clear();
      wobbles.clear();
      covered = null;
    },
    dispose() {
      pictures?.dispose();
    },
  };
}
