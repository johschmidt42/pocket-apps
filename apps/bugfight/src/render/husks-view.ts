import { Group } from "three";
import { CHESTNUT, HUSK } from "../content/husks.ts";
import { smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { isAwakeNut } from "../sim/husks.ts";
import type { Chestnut, GameState, Husk } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { HUSK_FRAME_COUNT, HUSK_FRAMES, paintHusks } from "./husk-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The chestnut husks of the autumn garden and their chestnuts (`sim/husks.ts`): the green spiny husks on their twigs, their
 * cracks and their last swell, the shiny chestnuts with their pale spot that rolls around them, their squash at each knock,
 * and the chestnut man. Two batches of sprites draw all of it: the husks lie under the enemies, the chestnuts fly over them.
 */
export type HusksView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

type Batches = { low: SpriteBatch; high: SpriteBatch; dispose: () => void };

const MOST = { floor: 70, over: 260 };
/** The shadow falls to the bottom right, away from the light. */
const SHADE = { x: 15, y: -19 };
/** Half the side of the picture of a husk. Its ball then has nearly the size that a stone hits. */
const HUSK_HALF = 78;
const NUT = CHESTNUT.radius / 0.88;
const BIT_SECONDS = 0.7;
const BONK_SECONDS = 0.26;

/** A piece of a husk, or the ring of a knock. */
type Bit = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  spin: number;
  size: number;
  age: number;
};
type Bonk = { x: number; y: number; turn: number; size: number; age: number };

/** How much a husk swells: a short dent at each stone, a strong swell before it opens, and a pop when it is open. */
export function huskSwell({
  phase,
  ticks,
  pushTicks,
}: Pick<Husk, "phase" | "ticks" | "pushTicks">) {
  const seconds = ticks * TICK_SECONDS;
  switch (phase) {
    case "closed": {
      const since = pushTicks * TICK_SECONDS;
      return -0.09 * Math.exp(-since * 12) * Math.cos(since * 30);
    }
    case "opening":
      return 0.24 * smooth(seconds / HUSK.openSeconds);
    case "open":
      return 0.3 * Math.exp(-seconds * 9) * Math.cos(seconds * 24);
  }
}

/** How flat a chestnut is along the direction of its last knock, from -1 to 1: it squashes, and it springs back. */
export function nutSquash({ knockTicks, ticks }: Pick<Chestnut, "knockTicks" | "ticks">): number {
  const seconds = knockTicks * TICK_SECONDS;
  // Just out of its husk, it is long, not flat.
  const sign = knockTicks === ticks ? -1 : 1;
  return sign * 0.34 * Math.exp(-seconds * 11) * Math.cos(seconds * 26);
}

/** The turn of the chestnut man: a somersault after each knock, then he wobbles. */
export function manTurn({ knockTicks, knockX }: Pick<Chestnut, "knockTicks" | "knockX">): number {
  const seconds = knockTicks * TICK_SECONDS;
  const way = knockX > 0 ? 1 : -1;
  const left = 1 - smooth(seconds / 0.55);
  return way * Math.PI * 2 * left + Math.sin(seconds * 7) * 0.24;
}

export function createHusksView(): HusksView {
  const floor = new Group();
  floor.name = "husks";
  const over = new Group();
  over.name = "husksOver";
  /** Painted when the first husk shows: most places have none. */
  let batches: Batches | null = null;
  let bits: Bit[] = [];
  let bonks: Bonk[] = [];
  const random = cosmeticRandom(312);

  const build = (): Batches => {
    const sheet = textureOf(paintHusks());
    const looks = { sheet, frames: HUSK_FRAME_COUNT };
    const low = createSpriteBatch({ name: "husks", most: MOST.floor, ...looks });
    low.object.position.z = LAYER.mark + 15;
    const high = createSpriteBatch({ name: "chestnuts", most: MOST.over, ...looks });
    high.object.position.z = LAYER.shots - 38;
    floor.add(low.object);
    over.add(high.object);
    return {
      low,
      high,
      dispose: () => {
        low.dispose();
        high.dispose();
        sheet.dispose();
      },
    };
  };

  /** Spiny pieces fly from a place: into one direction, or to all sides. */
  const scatter = (x: number, y: number, count: number, speed: number, aim?: number) => {
    for (let index = 0; index < count; index++) {
      const angle = aim === undefined ? random() * Math.PI * 2 : aim + (random() - 0.5) * 2.4;
      const own = speed * (0.4 + random() * 0.8);
      bits.push({
        ...{ x: x + Math.cos(angle) * 30, y: y + Math.sin(angle) * 30, age: 0 },
        ...{ speedX: Math.cos(angle) * own, speedY: Math.sin(angle) * own },
        ...{ turn: random() * 6, spin: (random() - 0.5) * 16, size: 6 + random() * 7 },
      });
    }
  };

  const watch = (event: SimEvent) => {
    if (event.type === "husk-hit") scatter(event.x, event.y, 2, 190);
    if (event.type === "husk-crack") scatter(event.x, event.y, 6 + event.step * 2, 330);
    if (event.type === "husk-open") {
      scatter(event.x, event.y, 12, 480, event.aim);
      bonks.push({ x: event.x, y: event.y, turn: 0, size: 96, age: 0 });
    }
    if (event.type === "chestnut-knock") {
      bonks.push({
        ...{ x: event.x, y: event.y, turn: random() * 3, age: 0 },
        // Each knock in a row is a little larger.
        size: 44 + 3 * Math.min(event.hits, 10) + (event.man ? 10 : 0),
      });
    }
  };

  const drawHusk = (low: SpriteBatch, husk: Husk, alpha: number, time: number) => {
    const at = between(husk, alpha);
    const { side, slant, phase } = husk;
    const since = (husk.pushTicks + alpha) * TICK_SECONDS;
    // It swings on its twig after a stone, and a little in the air all the time.
    const swing = Math.exp(-since * 5) * Math.sin(since * 22) * 9;
    const air = Math.sin(time * 1.1 + husk.id * 1.9) * 2.4;
    // Before it opens, it trembles.
    const shake = phase === "opening" ? Math.sin(husk.ticks * 2.1) * 3 : 0;
    const x = at.x + husk.pushX * swing + shake;
    const y = at.y + husk.pushY * swing + air;
    const outside = HUSK.inset + 120;
    const foot = { x: at.x + side * outside, y: at.y - Math.tan(slant) * outside };
    const turn = Math.atan2(y - foot.y, x - foot.x);
    const long = Math.hypot(x - foot.x, y - foot.y);
    const twig = { x: (x + foot.x) / 2, y: (y + foot.y) / 2, wide: long / 2, turn };
    const shadow = HUSK_FRAMES.shadow;
    low.add({
      ...{ ...twig, x: twig.x + SHADE.x, y: twig.y + SHADE.y },
      ...{ high: 24, frame: shadow, alpha: 0.5 },
    });
    low.add({
      ...{ x: x + SHADE.x, y: y + SHADE.y, wide: HUSK_HALF, high: HUSK_HALF },
      ...{ frame: shadow, alpha: 0.95 },
    });
    // Two leaves hang from the twig, one to each side.
    for (const [part, bend, size] of [
      [0.56, 1, 78],
      [0.74, -1, 66],
    ] as const) {
      const way = turn + bend * (1.05 + 0.05 * Math.sin(time * 1.4 + husk.id + bend));
      const from = { x: foot.x + (x - foot.x) * part, y: foot.y + (y - foot.y) * part };
      low.add({
        x: from.x + Math.cos(way) * size * 0.58,
        y: from.y + Math.sin(way) * size * 0.58,
        ...{ wide: size, high: size, turn: way, frame: HUSK_FRAMES.leaf },
      });
    }
    low.add({ ...twig, high: 62, frame: HUSK_FRAMES.twig });
    const wide = HUSK_HALF * (1 + huskSwell(husk));
    // Each husk hangs in its own turn. The light stays about at the top left.
    const own = Math.sin(husk.id * 2.4) * 0.32;
    if (phase === "open") {
      low.add({ ...{ x, y, wide, high: wide, turn: own * 3 }, frame: HUSK_FRAMES.open });
      return;
    }
    const frame = HUSK_FRAMES.closed + Math.min(husk.cracks, 2);
    low.add({ x, y, wide, high: wide, turn: own, frame, flash: 0.3 * Math.exp(-since * 16) });
  };

  /** The arms, the legs and the hat of the chestnut man, and his face. */
  const drawMan = (
    high: SpriteBatch,
    nut: Chestnut,
    at: { x: number; y: number },
    time: number,
    size: number,
  ) => {
    const tired = !isAwakeNut(nut);
    const turn = manTurn(nut);
    const wild = Math.exp(-nut.knockTicks * TICK_SECONDS * 2.5);
    const place = (angle: number, far: number) => ({
      x: at.x + Math.cos(turn + angle) * far,
      y: at.y + Math.sin(turn + angle) * far,
    });
    // Arms up: he flails with them. When he rolls out, he waves. The legs kick.
    for (const [index, angle] of [0.42, Math.PI - 0.42, -1.1, Math.PI + 1.1].entries()) {
      const arm = index < 2;
      const fast = tired ? 11 : 24;
      const swing = Math.sin(time * fast + index * 1.9) * (arm ? 0.3 + 0.35 * wild : 0.24);
      const way = angle + swing + (tired && arm ? (index === 0 ? 0.5 : -0.5) : 0);
      high.add({
        ...place(way, size + 8),
        ...{ wide: 19, high: 19, turn: turn + way, frame: HUSK_FRAMES.match },
      });
    }
    return {
      face: () => {
        const bob = place(Math.PI / 2, -2);
        const wide = size * (1 + 0.08 * Math.sin(time * 13));
        high.add({ ...bob, wide, high: wide, turn, frame: HUSK_FRAMES.face });
        // The hat jumps up at each knock.
        const hop = 20 * wild * Math.abs(Math.sin(nut.knockTicks * TICK_SECONDS * 9));
        const tilt = 0.26 * Math.sin(time * 5) + wild * 0.5;
        high.add({
          ...place(Math.PI / 2, size * 0.86 + hop),
          ...{ wide: size * 0.72, high: size * 0.5, turn: turn + tilt, frame: HUSK_FRAMES.hat },
        });
      },
    };
  };

  const drawNut = (high: SpriteBatch, nut: Chestnut, alpha: number, time: number) => {
    const at = between(nut, alpha);
    const awake = isAwakeNut(nut);
    const born = smooth(nut.ticks / 8);
    const size = NUT * (nut.man ? 1.24 : 1) * (0.7 + 0.3 * born);
    const speed = Math.hypot(nut.speedX, nut.speedY) || 1;
    const way = { x: nut.speedX / speed, y: nut.speedY / speed };
    if (awake) {
      // The soft green light of a friend, and its trail.
      for (const [back, wide, clear] of [
        [62, 0.7, 0.16],
        [42, 0.95, 0.24],
        [21, 1.2, 0.34],
        [0, 1.72, 0.85],
      ] as const) {
        const far = back * born * Math.min(speed / 700, 1.3);
        high.add({
          ...{ x: at.x - way.x * far, y: at.y - way.y * far, wide: size * wide, high: size * wide },
          ...{ frame: HUSK_FRAMES.halo, alpha: clear },
        });
      }
    }
    high.add({
      ...{ x: at.x + 11, y: at.y - 15, wide: size * 1.05, high: size * 1.05 },
      ...{ frame: HUSK_FRAMES.shadow, alpha: 0.8 },
    });
    const man = nut.man ? drawMan(high, nut, at, time, size) : null;
    const flat = nutSquash(nut);
    const across = nut.knockX ** 2;
    const wide = size * (1 - flat * across + flat * 0.6 * (1 - across));
    const tall = size * (1 - flat * (1 - across) + flat * 0.6 * across);
    // Tired, it is dull.
    const dark = awake ? 0 : 0.22;
    const body = { ...at, wide, high: tall };
    high.add({ ...body, dark, frame: HUSK_FRAMES.nut });
    if (man !== null) {
      man.face();
      return;
    }
    const { spotX, spotY, spotZ } = nut;
    if (spotZ > 0.04) {
      high.add({
        ...{ x: at.x + spotX * wide * 0.74, y: at.y + spotY * tall * 0.74 },
        ...{ wide: size * 0.5 * spotZ, high: size * 0.5, turn: Math.atan2(spotY, spotX) },
        ...{ frame: HUSK_FRAMES.spot, dark },
      });
    }
    high.add({ ...body, frame: HUSK_FRAMES.gleam, alpha: awake ? 1 : 0.3 });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const { husks, huskNuts } = state;
      for (const event of events) watch(event);
      const isEmpty = husks.length + huskNuts.length + bits.length + bonks.length === 0;
      if (isEmpty && batches === null) return;
      batches ??= build();
      const { low, high } = batches;
      low.begin();
      high.begin();
      const time = (state.tick + alpha) / TICKS_PER_SECOND;
      for (const husk of husks) drawHusk(low, husk, alpha, time);
      bonks = bonks.filter(({ age }) => age < BONK_SECONDS);
      for (const bonk of bonks) {
        bonk.age += seconds;
        const part = Math.min(bonk.age / BONK_SECONDS, 1);
        const wide = bonk.size * (0.55 + 0.6 * smooth(part));
        const { x, y, turn } = bonk;
        high.add({
          ...{ x, y, turn, wide, high: wide },
          ...{ frame: HUSK_FRAMES.bonk, alpha: 0.9 * (1 - part * part) },
        });
      }
      for (const nut of huskNuts) drawNut(high, nut, alpha, time);
      bits = bits.filter(({ age }) => age < BIT_SECONDS);
      for (const bit of bits) {
        bit.age += seconds;
        bit.x += bit.speedX * seconds;
        bit.y += bit.speedY * seconds;
        bit.speedX *= Math.exp(-seconds * 5);
        bit.speedY *= Math.exp(-seconds * 5);
        bit.turn += bit.spin * seconds;
        const left = 1 - bit.age / BIT_SECONDS;
        const { x, y, turn, size } = bit;
        high.add({
          ...{ x, y, turn, wide: size, high: size },
          ...{ frame: HUSK_FRAMES.bit, alpha: Math.min(Math.max(left, 0) * 1.6, 1) },
        });
      }
      low.end();
      high.end();
    },
    reset() {
      bits = [];
      bonks = [];
    },
    dispose() {
      batches?.dispose();
      batches = null;
    },
  };
}
