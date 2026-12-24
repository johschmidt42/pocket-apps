import { Group, type Texture } from "three";
import { COCOON_LARVA, FREED_FIREFLY, HANGING_COCOON } from "../content/hanging-cocoons.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { FreedFirefly, GameState, HangingCocoon } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  COCOON_FRAME_COUNT,
  COCOON_FRAMES,
  COCOON_HALF,
  paintHangingCocoons,
} from "./hanging-cocoon-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The cocoons that hang in the cave (`sim/hanging-cocoons.ts`), and what comes out of them. Each cocoon shows what is in it
 * by its light and by its way to move: a warm light that breathes (a firefly), dark legs that kick (spiderlings), a fat
 * shape that rolls slowly (a larva). Two batches of sprites draw all of it: the cocoons are under the enemies, the free
 * firefly and its sparks fly over them.
 */
export type HangingCocoonsView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { floor: 150, over: 320 };
const SHADE = { x: 26, y: -36 };
/** The cocoons are this much larger than their pictures. */
const SCALE = 1.06;
/** The silk of a cocoon starts at its neck, this far over its middle. */
const NECK = 72 * SCALE;
const SCRAP_SECONDS = 0.7;
const SPARK_SECONDS = 0.62;
const SPARKS = 28;

type Bit = {
  frame: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  /** How fast it gets slower (1/s). */
  drag: number;
  turn: number;
  spin: number;
  size: number;
  age: number;
  seconds: number;
};
type Ring = { x: number; y: number; age: number };

/** A jerk: calm most of the time, then some fast kicks. From -1 to 1. */
export function kickOf(time: number, id: number): number {
  const round = (time * 0.72 + id * 0.37) % 1;
  if (round > 0.42) return 0;
  return Math.sin((round / 0.42) * Math.PI) * Math.sin(time * 41 + id);
}

/** How a cocoon hangs in this picture: its swing (radians), and its swell. */
export function poseOf(
  cocoon: Pick<HangingCocoon, "id" | "guest" | "phase" | "ticks" | "hitTicks" | "pushX">,
  time: number,
): { swing: number; swell: number } {
  const hit = cocoon.hitTicks * TICK_SECONDS;
  const pushed = cocoon.pushX * 0.2 * Math.exp(-hit * 3.2) * Math.sin(hit * 12);
  const own = Math.sin(time * 0.9 + cocoon.id * 1.7) * 0.045;
  const squeeze = -0.09 * Math.exp(-hit * 9) * Math.cos(hit * 24);
  const seconds = cocoon.ticks * TICK_SECONDS;
  switch (cocoon.phase) {
    case "tearing": {
      const part = clamp(seconds / HANGING_COCOON.tearSeconds, 0, 1);
      return { swing: own + pushed + 0.05 * Math.sin(seconds * 90), swell: 0.2 * smooth(part) };
    }
    case "open":
      return {
        swing: own * 1.6 + 0.16 * Math.exp(-seconds * 2.4) * Math.sin(seconds * 11),
        swell: 0.14 * Math.exp(-seconds * 7) * Math.cos(seconds * 24),
      };
    case "closed":
      switch (cocoon.guest) {
        case "firefly":
          return {
            swing: own + pushed,
            swell: squeeze + 0.022 * Math.sin(time * 3.1 + cocoon.id),
          };
        case "spiderlings": {
          const kick = kickOf(time, cocoon.id);
          return { swing: own + pushed + kick * 0.09, swell: squeeze + Math.abs(kick) * 0.05 };
        }
        case "larva":
          return {
            swing: own + pushed + 0.07 * Math.sin(time * 1.15 + cocoon.id),
            swell: squeeze + 0.03 * Math.sin(time * 1.15 + cocoon.id + 1),
          };
      }
  }
}

/** A place on a cocoon, `x` to its right and `y` over its middle, when it swings around its neck. */
function placeOn(at: { x: number; y: number }, swing: number, x: number, y: number) {
  const down = y - NECK;
  const [cos, sin] = [Math.cos(swing), Math.sin(swing)];
  return { x: at.x + x * cos - down * sin, y: at.y + NECK + x * sin + down * cos };
}

export function createHangingCocoonsView(): HangingCocoonsView {
  const floor = new Group();
  floor.name = "hangingCocoons";
  const over = new Group();
  over.name = "hangingCocoonsOver";
  const random = cosmeticRandom(2207);
  let bits: Bit[] = [];
  let rings: Ring[] = [];

  /** Painted when the first cocoon shows: most places have none. */
  let built: { low: SpriteBatch; high: SpriteBatch; sheet: Texture } | null = null;
  const build = () => {
    const sheet = textureOf(paintHangingCocoons());
    const looks = { sheet, frames: COCOON_FRAME_COUNT };
    const low = createSpriteBatch({ name: "hangingCocoons", most: MOST.floor, ...looks });
    low.object.position.z = LAYER.mark + 15;
    const high = createSpriteBatch({ name: "freedGuests", most: MOST.over, ...looks });
    high.object.position.z = LAYER.shots - 38;
    floor.add(low.object);
    over.add(high.object);
    built = { low, high, sheet };
    return built;
  };

  /** Scraps of silk fly off a cocoon. */
  const scatter = (x: number, y: number, count: number, speed: number) => {
    for (let index = 0; index < count; index++) {
      const angle = random() * Math.PI * 2;
      const own = speed * (0.35 + random() * 0.8);
      bits.push({
        ...{ frame: COCOON_FRAMES.scrap, x: x + Math.cos(angle) * 24, y: y + Math.sin(angle) * 34 },
        ...{ speedX: Math.cos(angle) * own, speedY: Math.sin(angle) * own, drag: 5, age: 0 },
        ...{ turn: random() * 6, spin: (random() - 0.5) * 12, size: 8 + random() * 9 },
        seconds: SCRAP_SECONDS,
      });
    }
  };

  /** The sparks of a firefly go as far as they hurt. */
  const sparkle = (x: number, y: number) => {
    rings.push({ x, y, age: 0 });
    for (let index = 0; index < SPARKS; index++) {
      const angle = ((index + random() * 0.8) / SPARKS) * Math.PI * 2;
      const far = FREED_FIREFLY.reach * (index % 2 === 0 ? 1 : 0.35 + random() * 0.45);
      // With this drag, the whole way of a spark is its speed divided by the drag.
      const drag = 6.5;
      bits.push({
        ...{ frame: COCOON_FRAMES.spark, x, y, drag, age: 0, turn: 0, spin: 0 },
        ...{ speedX: Math.cos(angle) * far * drag, speedY: Math.sin(angle) * far * drag },
        ...{ size: 13 + random() * 10, seconds: SPARK_SECONDS * (0.75 + random() * 0.5) },
      });
    }
  };

  const drawCocoon = (low: SpriteBatch, cocoon: HangingCocoon, alpha: number, time: number) => {
    const at = between(cocoon, alpha);
    const { swing, swell } = poseOf(cocoon, time);
    const half = COCOON_HALF * SCALE;
    const middle = placeOn(at, swing, 0, 0);
    const wide = half * (1 + swell);
    const high = half * (1 - swell * 0.6);
    // Its strand goes up and out over the side edge.
    const neck = { x: at.x, y: at.y + NECK - 4 };
    const hook = { x: cocoon.side * (FIELD.width / 2 + 30), y: at.y + NECK + 128 };
    const strand = {
      x: (neck.x + hook.x) / 2,
      y: (neck.y + hook.y) / 2,
      wide: Math.hypot(hook.x - neck.x, hook.y - neck.y) / 2,
      turn: Math.atan2(hook.y - neck.y, hook.x - neck.x),
    };
    low.add({
      ...{ x: middle.x + SHADE.x, y: middle.y + SHADE.y, wide: half * 0.66, high: half * 0.9 },
      ...{ frame: COCOON_FRAMES.shadow, alpha: 0.85 },
    });
    low.add({ ...strand, high: 11, frame: COCOON_FRAMES.strand, alpha: 0.8 });
    const open = cocoon.phase === "open";
    const silk = { ...middle, wide, high, turn: swing };
    if (open) {
      low.add({ ...silk, frame: COCOON_FRAMES.torn });
      return;
    }
    const kick = kickOf(time, cocoon.id);
    if (cocoon.guest === "spiderlings") {
      // Their legs kick out of the silk at the sides.
      for (let index = 0; index < 5; index++) {
        const side = index % 2 === 0 ? 1 : -1;
        const beat = Math.sin(time * (5 + index * 0.9) + index * 2.3 + cocoon.id);
        const place = placeOn(at, swing, side * (39 + beat * 4 + kick * 5), 30 - index * 17);
        low.add({
          ...{ ...place, wide: 25, high: 20 * side, frame: COCOON_FRAMES.leg },
          turn: swing + (side === 1 ? 0 : Math.PI) + side * (0.35 - index * 0.2 + beat * 0.34),
        });
      }
    }
    low.add({ ...silk, frame: COCOON_FRAMES.silk + (cocoon.id % 2) });
    const hot = cocoon.phase === "tearing" ? 1 : 0;
    switch (cocoon.guest) {
      case "firefly": {
        const breath = 0.72 + 0.2 * Math.sin(time * 3.1 + cocoon.id) + hot * 0.2;
        const flutter = Math.sin(time * 2.3 + cocoon.id * 2);
        const place = placeOn(at, swing, flutter * 7, -6 + 5 * Math.cos(time * 1.7 + cocoon.id));
        const light = { ...place, frame: COCOON_FRAMES.light };
        low.add({ ...light, wide: half * 1.05, high: half * 1.2, alpha: breath * 0.5 });
        low.add({ ...light, wide: 40, high: 48, alpha: breath });
        // Its dark small shape in the light.
        const size = { wide: 22, high: 19 };
        low.add({
          ...{ ...place, ...size, frame: COCOON_FRAMES.fly },
          ...{ turn: Math.PI / 2 + flutter * 0.3, alpha: 0.62, dark: 0.5 },
        });
        return;
      }
      case "spiderlings":
        low.add({
          ...{ ...placeOn(at, swing, kick * 6, -4), wide: wide * 0.86, high: high * 0.9 },
          ...{ turn: swing + kick * 0.16, frame: COCOON_FRAMES.knot, alpha: 0.92 },
        });
        return;
      case "larva":
        low.add({
          ...placeOn(at, swing, 0, -5),
          ...{ wide: half * 0.58, high: half * 0.62, frame: COCOON_FRAMES.shape },
          turn: 0.9 * Math.sin(time * 0.75 + cocoon.id),
        });
    }
  };

  const drawFly = (high: SpriteBatch, fly: FreedFirefly, alpha: number, time: number) => {
    const at = between(fly, alpha);
    const beat = Math.sin(time * 62 + fly.id);
    const glowing = fly.phase === "seeking" ? 1.1 + 0.16 * Math.sin(time * 26) : 0.92;
    const born = fly.phase === "thanks" ? smooth((fly.ticks * TICK_SECONDS) / 0.16) : 1;
    const size = 34 * (0.55 + 0.45 * born);
    const light = { ...at, frame: COCOON_FRAMES.light };
    high.add({ ...light, wide: 62 * glowing, high: 62 * glowing, alpha: 0.55 });
    // A short tail of light shows its way.
    for (let step = 1; step <= 4; step++) {
      const back = step * 13;
      high.add({
        x: at.x - Math.cos(fly.turn) * back,
        y: at.y - Math.sin(fly.turn) * back,
        ...{ wide: 19 - step * 3, high: 19 - step * 3, alpha: 0.5 - step * 0.09 },
        frame: COCOON_FRAMES.light,
      });
    }
    for (const side of [-1, 1] as const) {
      high.add({
        ...{ ...at, wide: size * (0.8 + 0.3 * beat), high: size, frame: COCOON_FRAMES.wing },
        // A wing points up in its picture: a quarter turn from the way of the flight, and a little back.
        ...{ turn: fly.turn + (side === 1 ? 0.35 : Math.PI - 0.35), alpha: 0.85 },
      });
    }
    high.add({ ...at, wide: size, high: size, turn: fly.turn, frame: COCOON_FRAMES.fly });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      for (const event of events) {
        if (event.type === "cocoon-hit") scatter(event.x, event.y, 3, 170);
        if (event.type === "cocoon-open") scatter(event.x, event.y, 13, 420);
        if (event.type === "firefly-burst") sparkle(event.x, event.y);
      }
      const { hangingCocoons, freedFireflies, freedLarvae } = state;
      const busy =
        hangingCocoons.length + freedFireflies.length + freedLarvae.length + bits.length > 0;
      floor.visible = busy;
      over.visible = busy;
      if (!busy) return;
      const { low, high } = built ?? build();
      low.begin();
      high.begin();
      const time = (state.tick + alpha) / TICKS_PER_SECOND;
      for (const cocoon of hangingCocoons) drawCocoon(low, cocoon, alpha, time);
      for (const larva of freedLarvae) {
        const at = between(larva, alpha);
        const age = larva.ticks * TICK_SECONDS;
        // It pulls itself together and stretches again.
        const pull = 0.1 * Math.sin(age * 13);
        const left = smooth((COCOON_LARVA.crawlSeconds - age) / 0.3);
        const size = 34 * smooth(age / 0.15);
        const shade = { x: at.x + 7, y: at.y - 10, wide: size, high: size * 0.6 };
        low.add({ ...shade, frame: COCOON_FRAMES.shadow, alpha: 0.7 * left });
        low.add({
          ...{ ...at, wide: size * (1 + pull), high: size * (1 - pull) },
          ...{ turn: larva.side === 1 ? 0 : Math.PI, frame: COCOON_FRAMES.larva, alpha: left },
        });
      }
      for (const fly of freedFireflies) drawFly(high, fly, alpha, time);
      rings = rings.filter(({ age }) => age < 0.45);
      for (const ring of rings) {
        ring.age += seconds;
        const part = clamp(ring.age / 0.45, 0, 1);
        const wide = FREED_FIREFLY.reach * (0.25 + 0.85 * Math.sqrt(part));
        high.add({
          ...{ x: ring.x, y: ring.y, wide, high: wide, frame: COCOON_FRAMES.ring },
          alpha: (1 - part) * 0.8,
        });
      }
      bits = bits.filter(({ age, seconds: all }) => age < all);
      for (const bit of bits) {
        bit.age += seconds;
        bit.x += bit.speedX * seconds;
        bit.y += bit.speedY * seconds;
        bit.speedX *= Math.exp(-seconds * bit.drag);
        bit.speedY *= Math.exp(-seconds * bit.drag);
        bit.turn += bit.spin * seconds;
        const left = clamp(1 - bit.age / bit.seconds, 0, 1);
        const { x, y, turn, size, frame } = bit;
        high.add({ x, y, turn, frame, wide: size, high: size, alpha: Math.min(left * 1.7, 1) });
      }
      low.end();
      high.end();
    },
    reset() {
      bits = [];
      rings = [];
    },
    dispose() {
      built?.low.dispose();
      built?.high.dispose();
      built?.sheet.dispose();
      built = null;
    },
  };
}
