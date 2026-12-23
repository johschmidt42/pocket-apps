import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { PINWHEEL } from "../content/pinwheel.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { gustRadius, pinwheelForce } from "../sim/pinwheel.ts";
import type { GameState, Pinwheel } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  paintSails,
  paintWheelSign,
  paintWheelThings,
  SAIL_FRAME_COUNT,
  SAIL_FRAMES,
  SAIL_HALF,
  SAIL_MIDDLE,
  WHEEL_FRAME_COUNT,
  WHEEL_FRAMES,
  WHEEL_SIGN,
} from "./pinwheel-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The toy pinwheel (`sim/pinwheel.ts`): the four sails with their shadows, pale copies behind a fast sail, the light rim of
 * a sail that hurts, the hub, the rings of air, the streaks and the leaves of the wind, the arrows that show how a coming
 * wind turns the wheel, scraps of card at a hit, and the sign with the count. At the end, the wheel comes up off its stick
 * and flies away.
 */
export type PinwheelView = {
  /** Under the enemies: the wheel. */
  floor: Group;
  /** Over the enemies: the air, the scraps and the sign. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { sails: 48, low: 12, air: 220 };
const QUARTER = (2 * Math.PI) / PINWHEEL.sails;
/** The shadow falls to the bottom right. A wheel that flies away leaves it farther behind. */
const SHADE = { x: 20, y: -26 };
const SCRAP_SECONDS = 0.55;
const SIGN = { x: 662, y: 392 };

/** A streak or a leaf in the wind. */
type Gusty = { x: number; y: number; speed: number; size: number; turn: number; leaf: boolean };
type Scrap = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  size: number;
  age: number;
};

type Batches = { sails: SpriteBatch; low: SpriteBatch; air: SpriteBatch; dispose: () => void };

/** How the wheel flies away: `size` grows (it comes near to the camera), then it drifts off and fades. */
export function flightOf(endTicks: number | null): { size: number; y: number; alpha: number } {
  if (endTicks === null) return { size: 1, y: 0, alpha: 1 };
  const part = clamp((endTicks * TICK_SECONDS) / PINWHEEL.endSeconds, 0, 1);
  // It crouches on its stick first, and then it comes off.
  const crouch = Math.sin(clamp(part / 0.22, 0, 1) * Math.PI) * -0.05;
  const up = smooth((part - 0.18) / 0.82);
  return {
    size: 1 + crouch + up * 0.75,
    y: up * up * 620,
    alpha: 1 - smooth((part - 0.72) / 0.28),
  };
}

export function createPinwheelView(): PinwheelView {
  const floor = new Group();
  floor.name = "pinwheel";
  const over = new Group();
  over.name = "pinwheelOver";
  let batches: Batches | null = null;
  let wind: Gusty[] = [];
  let scraps: Scrap[] = [];
  const random = cosmeticRandom(411);
  let sign: {
    mesh: Mesh;
    material: MeshBasicMaterial;
    texture: CanvasTexture;
    shown: number;
  } | null = null;
  /** The sign pops when the count grows. */
  let pop = 0;

  const build = (): Batches => {
    const sailSheet = textureOf(paintSails());
    const things = textureOf(paintWheelThings());
    const small = { sheet: things, frames: WHEEL_FRAME_COUNT };
    const low = createSpriteBatch({ name: "pinwheelStick", most: MOST.low, ...small });
    low.object.position.z = LAYER.mark + 13;
    const sails = createSpriteBatch({
      ...{ name: "pinwheelSails", most: MOST.sails, sheet: sailSheet, frames: SAIL_FRAME_COUNT },
    });
    sails.object.position.z = LAYER.mark + 14;
    const air = createSpriteBatch({ name: "pinwheelAir", most: MOST.air, ...small });
    air.object.position.z = LAYER.mark + 15;
    floor.add(low.object, sails.object, air.object);
    return {
      ...{ sails, low, air },
      dispose: () => {
        for (const batch of [sails, low, air]) batch.dispose();
        sailSheet.dispose();
        things.dispose();
      },
    };
  };

  const showSign = (mown: number, goal: number, seconds: number) => {
    const shown = Math.min(mown, goal);
    pop = Math.max(pop - seconds * 4, 0);
    if (sign?.shown !== shown) {
      const texture = textureOf(paintWheelSign(shown, goal));
      if (sign === null) {
        const material = new MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
        });
        const mesh = new Mesh(new PlaneGeometry(WHEEL_SIGN.wide, WHEEL_SIGN.high), material);
        mesh.name = "pinwheelSign";
        mesh.position.set(SIGN.x, SIGN.y, LAYER.shots - 30);
        over.add(mesh);
        sign = { mesh, material, texture, shown };
      } else {
        sign.texture.dispose();
        sign.material.map = texture;
        sign.material.needsUpdate = true;
        Object.assign(sign, { texture, shown });
        pop = 1;
      }
    }
    sign.mesh.scale.setScalar(1 + 0.12 * smooth(pop));
  };

  const hideSign = () => {
    if (sign === null) return;
    over.remove(sign.mesh);
    sign.mesh.geometry.dispose();
    sign.material.dispose();
    sign.texture.dispose();
    sign = null;
  };

  const drawSails = ({ sails, low, air }: Batches, wheel: Pinwheel, alpha: number) => {
    const { hub } = PINWHEEL;
    const turn = wheel.prevTurn + (wheel.turn - wheel.prevTurn) * alpha;
    const flight = flightOf(wheel.endTicks);
    const force = wheel.endTicks === null ? pinwheelForce(wheel) : 1;
    const { size } = flight;
    const middle = { x: hub.x, y: hub.y + flight.y };
    const drop = 1 + (size - 1) * 5;
    const sail = (at: { x: number; y: number }, angle: number, grow: number) => {
      const cos = Math.cos(angle) * size * grow;
      const sin = Math.sin(angle) * size * grow;
      return {
        x: at.x + SAIL_MIDDLE.x * cos - SAIL_MIDDLE.y * sin,
        y: at.y + SAIL_MIDDLE.x * sin + SAIL_MIDDLE.y * cos,
        ...{ wide: SAIL_HALF * size * grow, high: SAIL_HALF * size * grow, turn: angle },
      };
    };
    low.add({ ...hub, wide: 46, high: 46, frame: WHEEL_FRAMES.stick });
    const under = { x: middle.x + SHADE.x * drop, y: middle.y + SHADE.y * drop };
    for (let index = 0; index < PINWHEEL.sails; index++) {
      const clear = (0.9 * flight.alpha) / Math.sqrt(drop);
      sails.add({
        ...sail(under, turn + index * QUARTER, 1),
        ...{ frame: SAIL_FRAMES.shadow, alpha: clear },
      });
    }
    for (let index = 0; index < PINWHEEL.sails; index++) {
      const angle = turn + index * QUARTER;
      const frame = index % 2 === 0 ? SAIL_FRAMES.red : SAIL_FRAMES.cream;
      // Pale copies behind a fast sail.
      for (const back of [3, 2, 1]) {
        const clear = (0.3 - back * 0.075) * smooth(force * 1.6);
        if (clear < 0.02) continue;
        const behind = angle - wheel.speed * 0.022 * back;
        sails.add({ ...sail(middle, behind, 1), frame, alpha: clear * flight.alpha });
      }
      // A stone presses the sail down for a moment: it gets a little smaller, and it swings back.
      const bent = wheel.bent?.sail === index ? wheel.bent.ticks * TICK_SECONDS : null;
      const dent = bent === null ? 0 : 0.035 * Math.exp(-bent * 9) * Math.cos(bent * 34);
      // The sun is at the top left: a sail that points to the bottom right is darker.
      const lit = Math.cos(angle + PINWHEEL.bend / 2 - (3 * Math.PI) / 4);
      sails.add({
        ...sail(middle, angle, 1 - dent),
        ...{ frame, alpha: flight.alpha, dark: 0.13 - lit * 0.13 },
      });
      if (force > 0) {
        sails.add({
          ...sail(middle, angle, 1),
          ...{
            frame: SAIL_FRAMES.rim,
            alpha: (0.45 + 0.4 * force) * smooth(force * 8) * flight.alpha,
          },
        });
      }
    }
    const bead = 74 * size;
    air.add({
      ...{ ...middle, wide: bead, high: bead, turn },
      ...{ frame: WHEEL_FRAMES.hub, alpha: flight.alpha },
    });
  };

  const drawAir = (air: SpriteBatch, wheel: Pinwheel, seconds: number) => {
    const { hub } = PINWHEEL;
    for (const ticks of wheel.gusts) {
      const size = gustRadius(ticks);
      const part = (ticks * TICK_SECONDS) / PINWHEEL.gust.seconds;
      air.add({
        ...{ ...hub, wide: size, high: size, frame: WHEEL_FRAMES.ring },
        alpha: 0.55 * (1 - part) * smooth(part * 8),
      });
    }
    const { gale } = wheel;
    if (gale === null) return;
    const warn = gale.storm ? PINWHEEL.storm.warn : PINWHEEL.wind.warn;
    const waited = warn + gale.ticks * TICK_SECONDS;
    const blows = gale.ticks >= 0;
    // The streaks: a few while it warns, many while it blows. They come from the side that pushes the lower sails.
    const wanted = (blows ? 90 : 26) * seconds * (gale.storm ? 1.4 : 1);
    for (let count = Math.floor(wanted + random()); count > 0; count--) {
      wind.push({
        x: -gale.side * (FIELD.width / 2 + 120),
        y: (random() - 0.5) * FIELD.height * 1.1,
        speed: gale.side * (blows ? 1500 + random() * 900 : 700 + random() * 400),
        size: 60 + random() * 90,
        turn: random() * 6,
        leaf: random() < 0.2,
      });
    }
    // The arrows around the hub: they blink until it blows.
    if (blows) return;
    const clear = smooth(waited / 0.2) * (0.6 + 0.3 * Math.sin(waited * 15));
    for (let index = 0; index < 3; index++) {
      air.add({
        ...{ ...hub, wide: 160 * gale.side, high: 160, frame: WHEEL_FRAMES.arrow },
        turn: (index / 3) * Math.PI * 2 + gale.side * waited * 1.4,
        alpha: clear,
      });
    }
  };

  const drawLoose = (air: SpriteBatch, seconds: number) => {
    wind = wind.filter(({ x }) => Math.abs(x) < FIELD.width / 2 + 200);
    for (const one of wind) {
      one.x += one.speed * seconds * (one.leaf ? 0.6 : 1);
      one.turn += seconds * 7;
      const { x, y, size } = one;
      const flat = one.speed < 0 ? Math.PI : 0;
      air.add(
        one.leaf
          ? { x, y, wide: 13, high: 13, turn: one.turn, frame: WHEEL_FRAMES.leaf }
          : { x, y, wide: size, high: 9, turn: flat, frame: WHEEL_FRAMES.streak, alpha: 0.42 },
      );
    }
    scraps = scraps.filter(({ age }) => age < SCRAP_SECONDS);
    for (const one of scraps) {
      one.age += seconds;
      one.x += one.speedX * seconds;
      one.y += one.speedY * seconds;
      one.speedX *= Math.exp(-seconds * 5);
      one.speedY *= Math.exp(-seconds * 5);
      one.turn += seconds * 9;
      const left = clamp((1 - one.age / SCRAP_SECONDS) * 1.6, 0, 1);
      const { x, y, turn, size } = one;
      air.add({ x, y, turn, wide: size, high: size, frame: WHEEL_FRAMES.scrap, alpha: left });
    }
  };

  const scatter = (x: number, y: number, count: number) => {
    for (let index = 0; index < count && scraps.length < 60; index++) {
      const angle = random() * Math.PI * 2;
      const speed = 90 + random() * 260;
      scraps.push({
        ...{ x, y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
        ...{ turn: random() * 6, size: 3 + random() * 5, age: 0 },
      });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const wheel = state.pinwheel;
      const group = state.wave.pinwheel;
      if (wheel === null || group === undefined) {
        hideSign();
        wind = [];
        scraps = [];
        for (const batch of [batches?.sails, batches?.low, batches?.air]) {
          batch?.begin();
          batch?.end();
        }
        return;
      }
      for (const event of events) {
        if (event.type === "pinwheel-push") scatter(event.x, event.y, 2);
        if (event.type === "pinwheel-mow") scatter(event.x, event.y, event.killed ? 6 : 3);
      }
      showSign(wheel.mown, group.goal, seconds);
      batches ??= build();
      const { sails, low, air } = batches;
      for (const batch of [sails, low, air]) batch.begin();
      drawSails(batches, wheel, alpha);
      drawAir(air, wheel, seconds);
      drawLoose(air, seconds);
      for (const batch of [sails, low, air]) batch.end();
    },
    reset() {
      wind = [];
      scraps = [];
      hideSign();
    },
    dispose() {
      batches?.dispose();
      batches = null;
      hideSign();
    },
  };
}
