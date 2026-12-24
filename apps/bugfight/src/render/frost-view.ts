import { Group } from "three";
import { bodyOf } from "../content/enemies.ts";
import { FROST } from "../content/frost.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { bandOf } from "../sim/frost-ice.ts";
import { PLATES } from "../sim/frost-plates.ts";
import { mouthOf } from "../sim/frost.ts";
import type { Frost, GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createIceMesh, type IceMesh } from "./frost-ice-mesh.ts";
import {
  FROST_FRAME_COUNT,
  FROST_FRAMES,
  FROST_LUMPS,
  FROST_PIECES,
  paintFrost,
} from "./frost-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * "The First Frost" (`sim/frost.ts`): the ice on the ground (`frost-ice-mesh.ts`), its pieces when it breaks, the ice around
 * the frozen pests, the shards, the lanterns and embers with their light, the streaks and flakes of a cold breath, the
 * needles of frost around a cold Seven, and the light of the sun at the end.
 */
export type FrostView = {
  /** Under the enemies: the ice and the light of the warm things. */
  floor: Group;
  /** Over the enemies: all that flies. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { air: 420, light: 24 };
const MOST_PIECES = 220;
const PIECE_SECONDS = 0.95;
/** The last part of the time in the ice: then the pest shakes. */
const SHAKES = 1.4;
const { sun: SUN, breath: BREATH, freeze: FREEZE } = FROST;

type Batches = { ice: IceMesh; air: SpriteBatch; light: SpriteBatch; dispose: () => void };
type Piece = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  spin: number;
  size: number;
  frame: number;
  age: number;
};
type Flake = { x: number; y: number; speedX: number; speedY: number; size: number; age: number };

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** How bright the sun is, from 0 to 1: it rises, is brightest when the ice breaks, and stays as a soft light. */
export function sunLight(sunTicks: number | null): number {
  if (sunTicks === null) return 0;
  const seconds = sunTicks * TICK_SECONDS;
  const rises = smooth(seconds / SUN.rises);
  const after = Math.max(seconds - SUN.rises, 0);
  return rises * (0.62 + 0.38 * Math.exp(-after * 1.4));
}

export function createFrostView(): FrostView {
  const floor = new Group();
  floor.name = "frost";
  const over = new Group();
  over.name = "frostOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const random = cosmeticRandom(2024);
  let batches: Batches | null = null;
  let grown: number[] = [];
  let pieces: Piece[] = [];
  let flakes: Flake[] = [];
  let time = 0;

  const build = (): Batches => {
    const sheet = textureOf(paintFrost());
    const parts = { sheet, frames: FROST_FRAME_COUNT };
    const ice = createIceMesh();
    ice.mesh.position.z = LAYER.mark + 12;
    const air = createSpriteBatch({ name: "frostAir", most: MOST.air, ...parts });
    air.object.position.z = LAYER.shots - 60;
    const light = createSpriteBatch({
      name: "frostLight",
      most: MOST.light,
      light: true,
      ...parts,
    });
    light.object.position.z = LAYER.mark + 14;
    floor.add(ice.mesh, light.object);
    over.add(air.object);
    return {
      ...{ ice, air, light },
      dispose: () => {
        for (const part of [ice, air, light]) part.dispose();
        sheet.dispose();
      },
    };
  };

  /** A plate that had ice in the last picture and has none now: its pieces fly. */
  const breakPieces = (frost: Frost) => {
    const all = frost.broken ? 3 : 5;
    frost.plates.forEach(({ growth }, index) => {
      const place = PLATES[index];
      const before = grown[index] ?? 0;
      grown[index] = growth;
      if (place === undefined || before - growth < 0.25) return;
      for (let count = 0; count < all && pieces.length < MOST_PIECES; count++) {
        const angle = random() * Math.PI * 2;
        const far = random() * 44;
        const speed = 40 + random() * 150;
        pieces.push({
          ...{ x: place.x + Math.cos(angle) * far, y: place.y + Math.sin(angle) * far },
          ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
          ...{ turn: random() * 6, spin: (random() - 0.5) * 7, size: 17 + random() * 25 },
          ...{ frame: Math.floor(random() * FROST_PIECES), age: 0 },
        });
      }
    });
  };

  const drawPieces = ({ air }: Batches, seconds: number) => {
    pieces = pieces.filter(({ age }) => age < PIECE_SECONDS);
    for (const one of pieces) {
      one.age += seconds;
      one.x += one.speedX * seconds;
      one.y += one.speedY * seconds;
      one.speedX *= Math.exp(-seconds * 3);
      one.speedY *= Math.exp(-seconds * 3);
      one.turn += one.spin * seconds;
      const part = one.age / PIECE_SECONDS;
      const size = one.size * (1 - part * 0.55);
      const { x, y, turn, frame } = one;
      const alpha = smooth((1 - part) * 1.8) * 0.9;
      air.add({ x, y, turn, wide: size, high: size, frame: FROST_FRAMES.piece + frame, alpha });
    }
  };

  const drawPests = ({ air }: Batches, state: GameState, frost: Frost) => {
    const enemies = new Map(state.enemies.map((enemy) => [enemy.id, enemy]));
    for (const { id, ticks, frozen } of frost.pests) {
      const enemy = enemies.get(id);
      const cold = frozen === null ? (ticks * TICK_SECONDS) / FREEZE.after : 1;
      if (enemy === undefined || cold < 0.15) continue;
      const since = (frozen ?? 0) * TICK_SECONDS;
      const shakes = smooth((since - FREEZE.frozen + SHAKES) / SHAKES);
      // The ice closes with a small jump.
      const jump = frozen === null ? 0 : Math.exp(-since * 9) * 0.25;
      const size = bodyOf(enemy.kind).radius * (1.9 + 0.35 * cold + jump);
      air.add({
        ...{ x: enemy.x + Math.sin(time * 63 + id) * shakes * 4, y: enemy.y },
        ...{ wide: size, high: size, turn: id * 1.7 + Math.sin(time * 51) * shakes * 0.1 },
        ...{ frame: FROST_FRAMES.lump + (id % FROST_LUMPS), alpha: 0.95 * cold ** 1.6 },
        flash: jump * 1.6,
      });
    }
  };

  const drawWarm = ({ air, light }: Batches, frost: Frost, alpha: number) => {
    for (const warm of frost.warm) {
      const x = mix(warm.prevX, warm.x, alpha);
      const y = mix(warm.prevY, warm.y, alpha);
      const { radius, melts } = FROST[warm.kind];
      const seconds = warm.age * TICK_SECONDS;
      const flicker = 1 + Math.sin(time * 11 + warm.id) * 0.04 + Math.sin(time * 27) * 0.025;
      const comes = smooth(seconds * 2);
      // The wide light shows how far it melts.
      const wide = melts * 1.12 * flicker;
      light.add({ x, y, wide, high: wide, frame: FROST_FRAMES.light, alpha: 0.42 * comes });
      const near = radius * 2.6 * flicker;
      light.add({ x, y, wide: near, high: near, frame: FROST_FRAMES.light, alpha: 0.8 * comes });
      const half = radius * 1.28;
      air.add({
        ...{ x, y, wide: half, high: half, frame: FROST_FRAMES[warm.kind], alpha: comes },
        turn: warm.kind === "lantern" ? Math.sin(seconds * 1.4) * 0.22 : seconds * 0.5,
        flash: clamp(1 - warm.hitTicks / 9, 0, 1) * 0.5,
      });
    }
  };

  const drawBreath = ({ air }: Batches, frost: Frost, seconds: number) => {
    const { breath } = frost;
    if (breath !== null) {
      const blows = breath.ticks >= 0;
      const mouth = mouthOf(breath);
      const way = { left: 0, right: Math.PI, top: -Math.PI / 2 }[breath.side];
      const wanted = (blows ? 100 : 30) * seconds;
      for (let count = Math.floor(wanted + random()); count > 0 && flakes.length < 110; count--) {
        const aside = (random() - 0.5) * BREATH.half * 2;
        const speed = blows ? 900 + random() * 700 : 220 + random() * 200;
        flakes.push({
          x: mouth.x - Math.cos(way) * 60 + Math.sin(way) * aside,
          y: mouth.y - Math.sin(way) * 60 + Math.cos(way) * aside,
          ...{ speedX: Math.cos(way) * speed, speedY: Math.sin(way) * speed },
          ...{ size: 8 + random() * 11, age: 0 },
        });
      }
    }
    flakes = flakes.filter(({ age }) => age < 1);
    for (const flake of flakes) {
      flake.age += seconds;
      flake.x += flake.speedX * seconds;
      flake.y += flake.speedY * seconds;
      const { x, y, size, speedX, speedY, age } = flake;
      const alpha = smooth(age * 6) * smooth((1 - age) * 2.4) * 0.7;
      const fast = Math.hypot(speedX, speedY) > 600;
      air.add(
        fast && size < 15
          ? {
              ...{ x, y, wide: size * 7, high: 9, turn: Math.atan2(speedY, speedX) },
              ...{ frame: FROST_FRAMES.streak, alpha: alpha * 0.7 },
            }
          : { x, y, wide: size, high: size, turn: age * 3, frame: FROST_FRAMES.flake, alpha },
      );
    }
  };

  const drawSeven = ({ air }: Batches, { player }: GameState, { chill }: Frost) => {
    if (chill < 0.05) return;
    // The needles come nearer and nearer. Just before the bite, they tremble.
    const size = 78 - 22 * chill;
    const shake = smooth((chill - 0.6) / 0.4) * 2.5;
    air.add({
      ...{ x: player.x + Math.sin(time * 70) * shake, y: player.y + Math.cos(time * 61) * shake },
      ...{ wide: size, high: size, frame: FROST_FRAMES.rim, alpha: smooth(chill * 1.6) },
    });
  };

  const drawSun = ({ light }: Batches, frost: Frost) => {
    const bright = sunLight(frost.sunTicks);
    if (bright <= 0) return;
    // It comes from the top left. It is wide and soft: it blinds nobody.
    const x = -FIELD.width / 2;
    const y = FIELD.height / 2;
    const grow = 700 + 1000 * bright;
    light.add({ x, y, wide: grow, high: grow, frame: FROST_FRAMES.light, alpha: 0.6 * bright });
    for (let ray = 0; ray < 6; ray++) {
      const turn = -0.12 - ray * 0.27 + Math.sin(time * 0.4 + ray) * 0.03;
      const long = 900 * bright;
      light.add({
        ...{ x: x + Math.cos(turn) * long, y: y + Math.sin(turn) * long },
        ...{ wide: long, high: 46 + (ray % 3) * 26, turn, frame: FROST_FRAMES.light },
        alpha: 0.3 * bright,
      });
    }
  };

  const clear = () => {
    grown = [];
    pieces = [];
    flakes = [];
    numbers.reset();
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const { frost } = state;
      floor.visible = frost !== null;
      if (frost === null) {
        clear();
        batches?.air.begin();
        batches?.air.end();
        return;
      }
      time += seconds;
      for (const event of events)
        if (event.type === "frost-shatter" && event.count > 1)
          numbers.show(event.key, event.count, event.x, event.y + 30);
      numbers.update(seconds);
      batches ??= build();
      const { ice, air, light } = batches;
      const warned = new Map<number, number>();
      if (frost.breath !== null && frost.breath.ticks < 0) {
        const waited = frost.breath.ticks * TICK_SECONDS + BREATH.warn;
        const blink = smooth(waited * 3) * (0.72 + 0.28 * Math.sin(waited * 13));
        for (const { index } of bandOf(frost.breath)) warned.set(index, blink);
      }
      ice.update(frost, warned, sunLight(frost.sunTicks));
      air.begin();
      light.begin();
      breakPieces(frost);
      drawPieces(batches, seconds);
      drawPests(batches, state, frost);
      for (const shard of frost.shards) {
        const x = mix(shard.prevX, shard.x, alpha);
        const y = mix(shard.prevY, shard.y, alpha);
        const turn = Math.atan2(shard.speedY, shard.speedX);
        const left = clamp((1.3 - (shard.ticks * TICK_SECONDS) / FROST.shards.seconds) * 2, 0, 1);
        air.add({ x, y, wide: 21, high: 17, turn, frame: FROST_FRAMES.shard, alpha: left });
      }
      drawWarm(batches, frost, alpha);
      drawBreath(batches, frost, seconds);
      drawSeven(batches, state, frost);
      drawSun(batches, frost);
      air.end();
      light.end();
    },
    reset: clear,
    dispose() {
      batches?.dispose();
      batches = null;
      numbers.dispose();
    },
  };
}
