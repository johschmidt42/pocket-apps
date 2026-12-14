import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Texture,
} from "three";
import { STORM } from "../content/storm.ts";
import { clamp, ease } from "../models/pose.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { boltsOf, litOf, reachedOf, stormWind } from "../sim/storm.ts";
import type { GameState, StormBolt } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { paintStormSheet, STORM_FRAMES } from "./storm-painter.ts";
import { createWaterLines, type LinePoint, type Tint, type WaterLines } from "./water-lines.ts";

/**
 * The thunderstorm (`sim/storm.ts`). Before a lightning, the cattails of its way light up one after the other. Between them,
 * a pink band on the water shows the place that will hurt, and a thin spark runs along it. The band gets brighter until the
 * lightning comes: a white zigzag with a violet edge. The light over the whole picture is soft: it gets only a little
 * brighter and fades slowly, never more than two times in a second, for players who do not tolerate flashes. The fluff of
 * broken cattails and the curtains of rain are only pictures.
 */
export type StormView = {
  /** On the water: the bands and the light around the cattails. */
  floor: Group;
  /** Over the insects: the sparks, the lightning, the fluff and the rain. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The light over the whole picture: at most so strong, it rises and falls in this time, and it rests before the next one. */
const LIGHT = { most: 0.022, riseSeconds: 0.07, fallSeconds: 0.55, restSeconds: 0.5 };
/** A zapped cleg stays for this time. */
const ZAP_SECONDS = 0.42;
/** The arms of the huge lightning of the finale. */
const STRIKE_ARMS = 7;
const MOST_FLUFF = 190;
const MOST_STREAKS = 110;
const RANDOM = cosmeticRandom(77);

const tint = (hex: string, clear = 1): Tint => {
  const { r, g, b } = new Color(hex);
  return [r, g, b, clear];
};
const PINK = tint("#ff3d8a");
const SPARK = tint("#ffc4ea");
const VIOLET = tint("#a56bff");
const WHITE = tint("#ffffff");

const faded = ([red, green, blue, clear]: Tint, part: number): Tint => [
  red,
  green,
  blue,
  clear * clamp(part, 0, 1),
];

type Point = { x: number; y: number };
type Fluff = Point & {
  speedX: number;
  speedY: number;
  age: number;
  life: number;
  size: number;
  frame: number;
  phase: number;
};
type Zap = Point & { age: number; turn: number };

export function createStormView(): StormView {
  const floor = new Group();
  floor.name = "stormFloor";
  const over = new Group();
  over.name = "stormOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  let scene: ReturnType<typeof build> | null = null;
  let time = 0;
  let sinceLight = 9;
  let strong = 1;
  let fluffs: Fluff[] = [];
  let zaps: Zap[] = [];
  /** The streaks of the rain: each one has its own place in the curtain. */
  const streaks = Array.from({ length: MOST_STREAKS }, () => ({
    x: (RANDOM() - 0.5) * FIELD.width * 1.3,
    y: RANDOM(),
    far: 0.5 + RANDOM() * 0.8,
  }));

  const build = () => {
    const sheet: Texture = textureOf(paintStormSheet());
    const { count } = STORM_FRAMES;
    const glows = createSpriteBatch({
      name: "stormGlows",
      sheet,
      frames: count,
      most: 120,
      light: true,
    });
    glows.object.position.z = LAYER.mark + 66;
    const things = createSpriteBatch({
      name: "stormThings",
      sheet,
      frames: count,
      most: MOST_FLUFF + MOST_STREAKS + 80,
    });
    things.object.position.z = LAYER.shots - 40;
    const bands = createWaterLines("stormBands", 900);
    bands.object.position.z = LAYER.mark + 64;
    const flashes = createWaterLines("stormFlashes", 3200);
    flashes.object.position.z = LAYER.shots - 44;
    const plane = new PlaneGeometry(FIELD.width * 1.5, FIELD.height * 1.5);
    const material = new MeshBasicMaterial({
      color: "#cdbcff",
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const light = new Mesh(plane, material);
    light.position.z = LAYER.flash;
    floor.add(bands.object, glows.object);
    over.add(flashes.object, things.object, light);
    return { sheet, glows, things, bands, flashes, plane, material, light };
  };

  /** A crooked line between two places. It moves softly: no wild flicker. */
  const crooked = (
    lines: WaterLines,
    [from, to]: [Point, Point],
    seed: number,
    wild: number,
    layers: [number, Tint][],
    part = 1,
  ) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const far = Math.max(Math.hypot(dx, dy), 1);
    const steps = Math.max(Math.round(far / 22), 3);
    const points = Array.from({ length: Math.max(Math.round(steps * part), 1) + 1 }, (_, step) => {
      const along = Math.min(step / steps, 1);
      const hold = Math.min(along, 1 - along, 0.18) / 0.18;
      const jag = (step % 2 === 0 ? 1 : -1) * (0.55 + 0.45 * Math.sin(seed * 7.3 + step * 2.1));
      const swing = Math.sin(time * 11 + seed * 3 + step * 1.3);
      const aside = (jag * 0.75 + swing * 0.5) * wild * hold;
      return {
        x: from.x + dx * along - (dy / far) * aside,
        y: from.y + dy * along + (dx / far) * aside,
      };
    });
    for (const [half, color] of layers)
      lines.line(points.map(({ x, y }): LinePoint => ({ x, y, half, color })));
    return points;
  };

  const straight = (lines: WaterLines, [from, to]: [Point, Point], half: number, color: Tint) => {
    lines.line([from, to].map(({ x, y }): LinePoint => ({ x, y, half, color })));
  };

  const showBolt = (bolt: StormBolt, alpha: number, parts: NonNullable<typeof scene>) => {
    const { glows, bands, flashes, things } = parts;
    const { phase, places, links, strike } = bolt;
    const huge = strike.way.kind === "tree";
    const lit = litOf(bolt);
    const seconds = (bolt.ticks + alpha) * TICK_SECONDS;
    const left = Math.max(bolt.left - alpha, 0) * TICK_SECONDS;
    /** How near the lightning is, from 0 to 1. */
    const near = phase === "glow" ? 1 - clamp(left / Math.min(strike.charge, 1), 0, 1) : 1;
    const gone = phase === "fade" ? clamp(seconds / STORM.fadeSeconds, 0, 1) : 0;
    const pulse = 0.8 + 0.2 * Math.sin(time * (9 + 12 * near));
    places.forEach((place, index) => {
      if (index >= lit) return;
      const fresh = phase === "glow" ? clamp((seconds - index * strike.step) / 0.16, 0, 1) : 1;
      const pop = 1 + 0.5 * Math.sin(fresh * Math.PI);
      glows.add({
        ...place,
        wide: (70 + 26 * near) * pop,
        high: (70 + 26 * near) * pop,
        frame: STORM_FRAMES.light,
        alpha: (0.6 + 0.4 * near) * pulse * (1 - gone),
        danger: phase === "glow" ? 0.95 : 0.25,
      });
      things.add({
        ...place,
        wide: (40 + 18 * near) * pop,
        high: (40 + 18 * near) * pop,
        turn: Math.round(time * 8) * 0.9 + index,
        frame: STORM_FRAMES.star,
        alpha: (phase === "glow" ? 0.8 + 0.2 * near : 1) * (1 - gone),
        danger: phase === "glow" ? 0.8 : 0,
      });
    });
    const reached = reachedOf(bolt);
    if (huge && phase === "bolt") showStrike(places[0], seconds, parts);
    links.forEach(({ from, to }, index) => {
      const one = places[from];
      const other = places[to];
      if (one === undefined || other === undefined) return;
      const pairOf: [Point, Point] = [one, other];
      const seed = bolt.id * 13 + index;
      if (phase === "glow" || to >= reached) {
        if (to >= lit) {
          // The spark feels its way to the next cattail.
          const part = clamp(seconds / strike.step - from, 0, 1);
          if (from < lit) crooked(flashes, pairOf, seed, 9, [[1.8, faded(SPARK, 0.8)]], part);
          return;
        }
        straight(bands, pairOf, STORM.half + 5, faded(PINK, (0.2 + 0.32 * near) * pulse));
        straight(bands, pairOf, 3 + 2 * near, faded(PINK, 0.35 + 0.5 * near));
        crooked(flashes, pairOf, seed, 8 + 5 * near, [
          [2.6 + 1.6 * near, faded(PINK, 0.55 + 0.4 * near)],
          [1.1 + near, faded(SPARK, 0.9)],
        ]);
        return;
      }
      const thick = (huge ? 1.5 : 1) * (1 - 0.75 * gone);
      const clear = 1 - gone;
      const points = crooked(flashes, pairOf, seed, 21, [
        [21 * thick, faded(PINK, 0.34 * clear)],
        [12.5 * thick, faded(VIOLET, 0.8 * clear)],
        [5.5 * thick, faded(WHITE, clear)],
      ]);
      // A thin side arm from the middle of each long link.
      const middle = points[Math.floor(points.length / 2)];
      if (middle === undefined || gone > 0.5) return;
      const side = seed % 2 === 0 ? 1 : -1;
      const turn = Math.atan2(other.y - one.y, other.x - one.x) + side * 0.9;
      const end = { x: middle.x + Math.cos(turn) * 74, y: middle.y + Math.sin(turn) * 74 };
      crooked(flashes, [middle, end], seed + 5, 12, [
        [3.6, faded(VIOLET, 0.55 * clear)],
        [1.6, faded(WHITE, 0.8 * clear)],
      ]);
    });
  };

  /** The huge lightning of the finale comes down from the sky, at the camera: a wide star that opens on the water. */
  const showStrike = (at: Point | undefined, seconds: number, parts: NonNullable<typeof scene>) => {
    if (at === undefined) return;
    const open = ease(seconds / 0.12);
    const alpha = clamp(1 - seconds / 0.9, 0, 1);
    const size = 160 + 260 * open;
    parts.glows.add({ ...at, wide: size, high: size, frame: STORM_FRAMES.light, alpha });
    for (let arm = 0; arm < STRIKE_ARMS; arm++) {
      const turn = (arm / STRIKE_ARMS) * Math.PI * 2 + 0.3 * Math.sin(arm * 2.3);
      const long = (150 + 70 * Math.sin(arm * 1.7) ** 2) * open;
      const end = { x: at.x + Math.cos(turn) * long, y: at.y + Math.sin(turn) * long };
      crooked(parts.flashes, [at, end], arm + 40, 20, [
        [11 * alpha, faded(VIOLET, 0.7 * alpha)],
        [5 * alpha, faded(WHITE, alpha)],
      ]);
    }
  };

  const hear = (events: readonly SimEvent[]) => {
    for (const event of events) {
      if (event.type === "storm-strike" && sinceLight > LIGHT.restSeconds) {
        sinceLight = 0;
        strong = event.finale ? 1.3 : 1;
      }
      if (event.type === "enemy-died" && event.kind === "cattail") {
        for (let index = 0; index < 8; index++) {
          const turn = RANDOM() * Math.PI * 2;
          const pace = 60 + RANDOM() * 190;
          fluffs.push({
            x: event.x + Math.cos(turn) * 8,
            y: event.y + Math.sin(turn) * 8,
            speedX: Math.cos(turn) * pace,
            speedY: Math.sin(turn) * pace + 30,
            age: 0,
            life: 1.8 + RANDOM() * 1.8,
            size: index < 3 ? 34 + RANDOM() * 14 : 14 + RANDOM() * 12,
            frame: index < 3 ? index % 2 : STORM_FRAMES.seed,
            phase: RANDOM() * 6,
          });
        }
        if (fluffs.length > MOST_FLUFF) fluffs = fluffs.slice(-MOST_FLUFF);
      }
      if (event.type === "cleg-zapped") {
        zaps.push({ x: event.x, y: event.y, age: 0, turn: RANDOM() * 6 });
        if (event.count > 1) numbers.show(event.strike, event.count, event.x, event.y);
      }
    }
  };

  const showFluff = (things: SpriteBatch, seconds: number, wind: number) => {
    const calm = Math.exp(-seconds * 1.9);
    for (const one of fluffs) {
      one.age += seconds;
      one.speedX = one.speedX * calm + wind * 520 * seconds;
      one.speedY *= calm;
      one.x += (one.speedX + Math.sin(time * 2 + one.phase) * 16) * seconds;
      one.y += (one.speedY - 14 + Math.cos(time * 1.6 + one.phase) * 10) * seconds;
      const grown = 0.5 + 0.5 * ease(one.age / 0.25);
      things.add({
        x: one.x,
        y: one.y,
        wide: one.size * grown,
        high: one.size * grown,
        turn: Math.sin(time * 1.3 + one.phase) * 0.7 + one.phase,
        frame: one.frame,
        alpha: clamp((one.life - one.age) / 0.8, 0, 1) * 0.92,
      });
    }
    fluffs = fluffs.filter(({ age, life }) => age < life);
  };

  const showZaps = (things: SpriteBatch, seconds: number) => {
    for (const zap of zaps) {
      zap.age += seconds;
      const part = clamp(zap.age / ZAP_SECONDS, 0, 1);
      const shake = Math.sin(zap.age * 90) * 4 * (1 - part);
      const size = 46 * (1.25 - 0.25 * part) * (part > 0.75 ? (1 - part) * 4 : 1);
      things.add({
        ...zap,
        wide: 60,
        high: 60,
        frame: STORM_FRAMES.light,
        alpha: 0.7 * (1 - part),
      });
      things.add({
        x: zap.x + shake,
        y: zap.y,
        wide: size,
        high: size,
        turn: zap.turn + shake * 0.03,
        frame: STORM_FRAMES.zapped,
      });
    }
    zaps = zaps.filter(({ age }) => age < ZAP_SECONDS);
  };

  /** The curtain of rain of a gust: long slanted streaks that come in with the wind and go with it. */
  const showRain = (things: SpriteBatch, wind: number) => {
    const blow = Math.abs(wind);
    if (blow < 0.02) return;
    const side = Math.sign(wind);
    const { side: across, fall } = STORM.gust.drop;
    const turn = Math.atan2(across * side, fall);
    const high = FIELD.height * 1.3;
    for (const { x, y, far } of streaks) {
      const down = (y * high + time * fall * 2.6 * far) % high;
      const at = high / 2 - down;
      const aside = x + side * ((down * across) / fall - 200);
      const wide = FIELD.width * 1.3;
      const place = ((((aside + wide / 2) % wide) + wide) % wide) - wide / 2;
      things.add({
        x: place,
        y: at,
        wide: 10 * far,
        high: 62 * far,
        // The streak is painted with its thick end down, along its way.
        turn,
        frame: STORM_FRAMES.streak,
        alpha: 0.34 * blow * far,
      });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.storm !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      scene ??= build();
      const { glows, things, bands, flashes, material, light } = scene;
      time += seconds;
      sinceLight += seconds;
      hear(events);
      for (const part of [glows, things, bands, flashes]) part.begin();
      const wind = stormWind(state);
      showRain(things, wind);
      showFluff(things, seconds, wind);
      for (const bolt of boltsOf(state)) showBolt(bolt, alpha, scene);
      showZaps(things, seconds);
      for (const part of [glows, things, bands, flashes]) part.end();
      const { most, riseSeconds, fallSeconds } = LIGHT;
      const up = clamp(sinceLight / riseSeconds, 0, 1);
      const down = clamp(1 - (sinceLight - riseSeconds) / fallSeconds, 0, 1);
      material.opacity = most * strong * up * down * down;
      light.visible = material.opacity > 0.0005;
      numbers.update(seconds);
    },
    reset() {
      fluffs = [];
      zaps = [];
      sinceLight = 9;
      numbers.reset();
    },
    dispose() {
      numbers.dispose();
      if (scene === null) return;
      for (const part of [scene.glows, scene.things, scene.bands, scene.flashes]) part.dispose();
      scene.sheet.dispose();
      scene.plane.dispose();
      scene.material.dispose();
    },
  };
}
