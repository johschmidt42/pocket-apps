import { Group } from "three";
import { KITE } from "../content/kite.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { knotOfBow, knotsOf, speedOfKnot } from "../sim/kite-tail.ts";
import type { GameState, Kite } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  KITE_FRAME_COUNT,
  KITE_FRAMES,
  KITE_HALF,
  paintKite,
  paintTail,
  TAIL_BOWS,
  TAIL_FRAME_COUNT,
  TAIL_FRAMES,
} from "./kite-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * "The Kite" (`sim/kite.ts`): the paper kite with its face and its string, its tail with the bows and the warm rim of the
 * parts that are fast enough to hurt, the moths, the streaks of the wind, the arrows before a gust, and their shades. An
 * eaten bow falls off. At the end, the string breaks and the kite flies away with a wink.
 */
export type KiteView = {
  /** Under the enemies: the shades. */
  floor: Group;
  /** Over the enemies: all that flies. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { shades: 60, tail: 260, kite: 12 };
/** The shade of the kite is far under it: it flies high. */
const SHADE = { x: 58, y: -84 };
const { tail: TAIL, whip: WHIP, moth: MOTH } = KITE;

type Batches = { shades: SpriteBatch; tail: SpriteBatch; kite: SpriteBatch; dispose: () => void };
type Streak = { x: number; y: number; speed: number; size: number };
/** A bow or a piece of the tail that fell off. */
type Loose = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  frame: number;
  age: number;
};

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** How the kite flies away: it comes near to the camera, drifts off to the side, and fades. */
export function kiteFlight(endTicks: number | null): {
  size: number;
  x: number;
  y: number;
  turn: number;
  alpha: number;
} {
  const since = endTicks === null ? 0 : endTicks * TICK_SECONDS - KITE.breaks;
  if (since <= 0) return { size: 1, x: 0, y: 0, turn: 0, alpha: 1 };
  const part = clamp(since / (KITE.endSeconds - KITE.breaks), 0, 1);
  const away = smooth(part);
  return {
    size: 1 + away * 1.3,
    x: Math.sin(part * 5) * 90 + away * away * 420,
    y: away * away * 520 - Math.sin(part * Math.PI) * 60,
    turn: Math.sin(part * 9) * 0.35,
    alpha: 1 - smooth((part - 0.7) / 0.3),
  };
}

export function createKiteView(): KiteView {
  const floor = new Group();
  floor.name = "kite";
  const over = new Group();
  over.name = "kiteOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const random = cosmeticRandom(517);
  let batches: Batches | null = null;
  let streaks: Streak[] = [];
  let loose: Loose[] = [];
  /** The number of bows in the last picture: the lost ones fall off. */
  let bows: number = TAIL.bows;
  let time = 0;

  const build = (): Batches => {
    const large = textureOf(paintKite());
    const small = textureOf(paintTail());
    const parts = { sheet: small, frames: TAIL_FRAME_COUNT };
    const shades = createSpriteBatch({ name: "kiteShades", most: MOST.shades, ...parts });
    shades.object.position.z = LAYER.mark + 13;
    const tail = createSpriteBatch({ name: "kiteTail", most: MOST.tail, ...parts });
    tail.object.position.z = LAYER.shots - 60;
    const kite = createSpriteBatch({
      ...{ name: "kitePaper", most: MOST.kite, sheet: large, frames: KITE_FRAME_COUNT },
    });
    kite.object.position.z = LAYER.shots - 50;
    floor.add(shades.object);
    over.add(tail.object, kite.object);
    return {
      ...{ shades, tail, kite },
      dispose: () => {
        for (const batch of [shades, tail, kite]) batch.dispose();
        large.dispose();
        small.dispose();
      },
    };
  };

  /** The knots of the tail now, on their way from the tick before. */
  const knotsNow = (kite: Kite, alpha: number) =>
    kite.tail.slice(0, knotsOf(kite.bows)).map((knot) => ({
      x: mix(knot.prevX, knot.x, alpha),
      y: mix(knot.prevY, knot.y, alpha),
      speed: speedOfKnot(knot),
    }));

  const drawTail = (own: Batches, kite: Kite, alpha: number) => {
    const { shades, tail } = own;
    const flight = kiteFlight(kite.endTicks);
    const moved = { x: flight.x, y: flight.y };
    const knots = knotsNow(kite, alpha).map(({ x, y, speed }) => ({
      ...{ x: kite.x + (x - kite.x) * flight.size + moved.x, speed },
      y: kite.y + (y - kite.y) * flight.size + moved.y,
    }));
    const high = 10 * flight.size;
    knots.forEach((knot, index) => {
      const next = knots[index + 1];
      if (next === undefined) return;
      const middle = { x: (knot.x + next.x) / 2, y: (knot.y + next.y) / 2 };
      const turn = Math.atan2(next.y - knot.y, next.x - knot.x);
      const long = Math.hypot(next.x - knot.x, next.y - knot.y) / 2 + 3;
      if (index % 2 === 0)
        shades.add({
          ...{ x: middle.x + SHADE.x, y: middle.y + SHADE.y, wide: long * 2.4, high: 13, turn },
          ...{ frame: TAIL_FRAMES.shade, alpha: 0.62 * flight.alpha },
        });
      // The rim of a fast piece: from this speed on, it hurts Seven.
      const hot = smooth((next.speed - WHIP.hurts * 0.82) / (WHIP.hurts * 0.3));
      if (hot > 0 && kite.endTicks === null)
        tail.add({
          ...{ ...middle, wide: long * 2.6, high: 25, turn },
          ...{ frame: TAIL_FRAMES.rim, alpha: hot * 0.6 },
        });
      tail.add({
        ...{ ...middle, wide: long * 1.08, high: high * 2, turn },
        ...{ frame: TAIL_FRAMES.piece, alpha: flight.alpha },
      });
    });
    for (let bow = 0; bow < kite.bows; bow++) {
      const place = knotOfBow(bow);
      const [before, knot] = [knots[place - 1], knots[place]];
      if (before === undefined || knot === undefined) continue;
      const turn = Math.atan2(before.y - knot.y, before.x - knot.x) - Math.PI / 2;
      const eaten = kite.moths.find((moth) => moth.sits && moth.bow === bow);
      const gone = eaten === undefined ? 0 : (eaten.ticks * TICK_SECONDS) / MOTH.eats;
      const fresh = bow === kite.bows - 1 ? smooth(1 - kite.sewTicks / 40) : 0;
      const paid = bow < kite.paid;
      // It trembles while a moth eats it, and gets smaller.
      const shake = gone * Math.sin(time * 55 + bow) * 0.2;
      const size = 33 * flight.size * (1 - gone * 0.4) * (1 + fresh * 0.7) * (paid ? 1.12 : 1);
      tail.add({
        ...{ x: knot.x, y: knot.y, wide: size, high: size, turn: turn + shake },
        ...{ frame: TAIL_FRAMES.bow + (bow % TAIL_BOWS), alpha: flight.alpha },
        flash: fresh * 0.5,
      });
    }
  };

  const drawKite = ({ shades, kite: paper }: Batches, kite: Kite, alpha: number) => {
    const flight = kiteFlight(kite.endTicks);
    const turn = mix(kite.prevTurn, kite.turn, alpha) + flight.turn;
    const x = mix(kite.prevX, kite.x, alpha) + flight.x;
    const y = mix(kite.prevY, kite.y, alpha) + flight.y;
    // A stone presses one half of the paper in: the kite gets narrow for a moment and springs back.
    const since = kite.hitTicks * TICK_SECONDS;
    const dent = Math.exp(-since * 9) * Math.cos(since * 32) * 0.1;
    // It turns its paper a little in the wind: a soft swell.
    const swell = Math.sin(time * 3.1) * 0.018;
    const wide = KITE_HALF * flight.size * (1 - dent + swell);
    const high = KITE_HALF * flight.size * (1 + dent * 0.4 - swell);
    const drop = 1 + (flight.size - 1) * 3;
    paper.add({
      ...{ x: x + SHADE.x * drop, y: y + SHADE.y * drop, wide, high, turn },
      ...{ frame: KITE_FRAMES.shade, alpha: (0.62 * flight.alpha) / drop },
    });
    // The string goes up to the top edge, until it breaks.
    if (kite.endTicks === null || kite.endTicks * TICK_SECONDS < KITE.breaks) {
      const top = { x: x * 0.35, y: FIELD.height / 2 + 160 };
      const long = Math.hypot(top.x - x, top.y - y) / 2;
      const way = Math.atan2(top.y - y, top.x - x);
      shades.add({
        ...{ x: (x + top.x) / 2, y: (y + top.y) / 2, wide: long, high: 5, turn: way },
        ...{ frame: TAIL_FRAMES.streak, alpha: 0.75 },
      });
    }
    const body = { x, y, wide, high, turn };
    const half = kite.hitSide * Math.exp(-since * 8) * 0.2;
    paper.add({
      ...body,
      frame: KITE_FRAMES.paper,
      alpha: flight.alpha,
      flash: Math.abs(half) * 0.5,
    });
    const face =
      kite.loop !== null || kite.loopWait > KITE.loop.pause * 120 * 0.75
        ? KITE_FRAMES.dizzy
        : kite.endTicks !== null
          ? KITE_FRAMES.wink
          : kite.hitTicks < 14 && time % 1.7 < 0.5
            ? KITE_FRAMES.hit
            : KITE_FRAMES.cheeky;
    // The face looks into its way.
    const look = clamp(kite.speedX / KITE.fastest, -1, 1) * 7;
    paper.add({
      ...{ ...body, x: x + Math.cos(turn) * look, y: y + Math.sin(turn) * look },
      ...{ frame: face, alpha: flight.alpha },
    });
  };

  const drawMoths = ({ shades, tail }: Batches, kite: Kite, alpha: number) => {
    for (const moth of kite.moths) {
      const x = mix(moth.prevX, moth.x, alpha);
      const y = mix(moth.prevY, moth.y, alpha);
      const wayX = moth.x - moth.prevX;
      const wayY = moth.y - moth.prevY;
      const flies = !moth.sits;
      const turn = flies
        ? Math.atan2(wayY, wayX) - Math.PI / 2
        : Math.sin(time * 21 + moth.id) * 0.16;
      // It beats its wings in the air. At its food, it chews with closed wings.
      const beat = Math.sin(moth.age * 0.34);
      const frame = flies ? (beat > 0.3 ? 0 : beat > -0.4 ? 1 : 2) : moth.ticks % 60 < 8 ? 1 : 2;
      const bite = flies ? 1 : 1 + Math.max(Math.sin(time * 26), 0) * 0.08;
      const half = MOTH.radius * 1.75 * bite * smooth(moth.age / 30);
      shades.add({
        ...{ x: x + SHADE.x, y: y + SHADE.y, wide: 26, high: 22 },
        ...{ frame: TAIL_FRAMES.shade, alpha: 0.6 },
      });
      tail.add({
        ...{ x, y, wide: half, high: half, turn, frame: TAIL_FRAMES.moth + frame },
        flash: clamp(1 - moth.hitTicks / 9, 0, 1) * 0.6,
      });
    }
  };

  const drawWind = ({ tail }: Batches, kite: Kite, seconds: number) => {
    const { gust } = kite;
    if (gust !== null) {
      const blows = gust.ticks >= 0;
      const wanted = (blows ? 95 : 24) * seconds;
      for (let count = Math.floor(wanted + random()); count > 0 && streaks.length < 70; count--)
        streaks.push({
          x: -gust.side * (FIELD.width / 2 + 90),
          y: (random() - 0.4) * FIELD.height,
          speed: gust.side * (blows ? 1500 + random() * 900 : 620 + random() * 380),
          size: 50 + random() * 70,
        });
      // Three arrows beside the kite blink until it blows.
      if (!blows) {
        const waited = gust.ticks * TICK_SECONDS + KITE.gust.warn;
        for (let index = 0; index < 3; index++) {
          const run = (waited * 2.2 + index / 3) % 1;
          tail.add({
            x: kite.x + gust.side * (118 + run * 120),
            y: kite.y,
            ...{ wide: 30 * gust.side, high: 30, frame: TAIL_FRAMES.arrow },
            alpha: Math.sin(run * Math.PI) * smooth(waited * 5) * 0.9,
          });
        }
      }
    }
    streaks = streaks.filter(({ x, speed }) => x * Math.sign(speed) < FIELD.width / 2 + 120);
    for (const one of streaks) {
      one.x += one.speed * seconds;
      const { x, y, size } = one;
      const wide = one.speed < 0 ? -size : size;
      tail.add({ x, y, wide, high: 9, frame: TAIL_FRAMES.streak, alpha: 0.4 });
    }
  };

  const drawLoose = ({ tail }: Batches, kite: Kite, seconds: number) => {
    for (let bow = kite.bows; bow < bows; bow++) {
      for (let knot = knotOfBow(bow) - 1; knot <= knotOfBow(bow) + 1; knot++) {
        const at = kite.tail[knot];
        if (at === undefined) continue;
        const own = knot === knotOfBow(bow);
        loose.push({
          ...{ x: at.x, y: at.y, speedX: (random() - 0.5) * 160, speedY: -60 - random() * 90 },
          ...{ turn: random() * 6, age: 0 },
          frame: own ? TAIL_FRAMES.bow + (bow % TAIL_BOWS) : TAIL_FRAMES.piece,
        });
      }
    }
    bows = kite.bows;
    loose = loose.filter(({ age }) => age < 1.4);
    for (const one of loose) {
      one.age += seconds;
      one.x += (one.speedX + Math.sin(one.age * 7) * 90) * seconds;
      one.y += one.speedY * seconds;
      one.turn += seconds * 3;
      const { x, y, turn, frame, age } = one;
      const size = (frame === TAIL_FRAMES.piece ? 16 : 25) * (1 - age * 0.25);
      tail.add({ x, y, wide: size, high: size, turn, frame, alpha: smooth((1.4 - age) * 2) });
    }
  };

  const clear = () => {
    streaks = [];
    loose = [];
    bows = TAIL.bows;
    numbers.reset();
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const { kite } = state;
      if (kite === null) {
        clear();
        for (const batch of [batches?.shades, batches?.tail, batches?.kite]) {
          batch?.begin();
          batch?.end();
        }
        return;
      }
      time += seconds;
      for (const event of events)
        if (event.type === "kite-hit" && event.killed && event.count > 1)
          numbers.show(event.key, event.count, event.x, event.y + 30);
      numbers.update(seconds);
      batches ??= build();
      const { shades, tail, kite: paper } = batches;
      for (const batch of [shades, tail, paper]) batch.begin();
      drawTail(batches, kite, alpha);
      drawMoths(batches, kite, alpha);
      drawKite(batches, kite, alpha);
      drawWind(batches, kite, seconds);
      drawLoose(batches, kite, seconds);
      for (const batch of [shades, tail, paper]) batch.end();
    },
    reset: clear,
    dispose() {
      batches?.dispose();
      batches = null;
      numbers.dispose();
    },
  };
}
