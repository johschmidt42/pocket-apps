import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { CHESTNUTS, type NutKind } from "../content/chestnuts.ts";
import { nutBody } from "../sim/chestnut-nuts.ts";
import { giantBristles } from "../sim/chestnuts.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Chestnuts, GameState, Nut } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import {
  CHESTNUT_SIGN,
  GIANT_FRAME_COUNT,
  GIANT_FRAMES,
  GIANT_HALF,
  NUT_FRAME_COUNT,
  NUT_FRAMES,
  NUT_HALF,
  NUT_LEAVES,
  NUT_ROLL,
  paintChestnutSign,
  paintGiantHusk,
  paintNuts,
} from "./chestnut-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createSpriteBatch, type Sprite, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * "Chestnut Rain" (`sim/chestnuts.ts`): the shades that grow under the falling things, with a ring that closes around the
 * place, the husks, chestnuts, acorns and twigs over them, the chestnuts that roll on the ground, the empty husks, the
 * food of the pests, the leaves in the gusts, the giant husk, the numbers of the chains and the sign with the count.
 */
export type ChestnutsView = {
  /** Under the enemies: all that lies on the ground. */
  floor: Group;
  /** Over the enemies: all that falls, the leaves, the numbers and the sign. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { low: 220, balls: 24, air: 320, large: 12 };
const SIGN = { x: 662, y: 392 };
const SHELL_SECONDS = 7;
/** From the size of a thing to half the side of its picture. */
const GROW = {
  husk: NUT_HALF / 48,
  chestnut: NUT_HALF / 58,
  acorn: NUT_HALF / 40,
  twig: 1,
} as const satisfies Record<NutKind, number>;
const { giant: GIANT, rise: RISE } = CHESTNUTS;

type Batches = Record<"low" | "balls" | "air" | "large", SpriteBatch> & { dispose: () => void };
/** A leaf in the wind. `size` also says how high it flies. */
type Leaf = { x: number; y: number; speed: number; size: number; turn: number; frame: number };

const between = (from: number, to: number, part: number) => from + (to - from) * part;

export function createChestnutsView(): ChestnutsView {
  const floor = new Group();
  floor.name = "chestnuts";
  const over = new Group();
  over.name = "chestnutsOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const random = cosmeticRandom(733);
  let batches: Batches | null = null;
  let leaves: Leaf[] = [];
  let time = 0;
  let sign: {
    mesh: Mesh;
    material: MeshBasicMaterial;
    texture: CanvasTexture;
    shown: number;
  } | null = null;
  /** The sign pops when the count grows. */
  let pop = 0;

  const build = (): Batches => {
    const small = textureOf(paintNuts());
    const wide = textureOf(paintGiantHusk());
    const nuts = { sheet: small, frames: NUT_FRAME_COUNT };
    const low = createSpriteBatch({ name: "chestnutsLow", most: MOST.low, ...nuts });
    low.object.position.z = LAYER.mark + 13;
    const balls = createSpriteBatch({
      ...{ name: "chestnutsBalls", most: MOST.balls, gloss: 0.42, ...nuts },
    });
    balls.object.position.z = LAYER.mark + 14;
    const large = createSpriteBatch({
      ...{ name: "chestnutsLarge", most: MOST.large, sheet: wide, frames: GIANT_FRAME_COUNT },
    });
    large.object.position.z = LAYER.shots - 60;
    const air = createSpriteBatch({ name: "chestnutsAir", most: MOST.air, ...nuts });
    air.object.position.z = LAYER.shots - 50;
    floor.add(low.object, balls.object);
    over.add(large.object, air.object);
    return {
      ...{ low, balls, large, air },
      dispose: () => {
        for (const batch of [low, balls, large, air]) batch.dispose();
        small.dispose();
        wide.dispose();
      },
    };
  };

  const showSign = (struck: number, goal: number, seconds: number) => {
    const shown = Math.min(struck, goal);
    pop = Math.max(pop - seconds * 4, 0);
    if (sign?.shown !== shown) {
      const texture = textureOf(paintChestnutSign(shown, goal));
      if (sign === null) {
        const material = new MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
        });
        const mesh = new Mesh(new PlaneGeometry(CHESTNUT_SIGN.wide, CHESTNUT_SIGN.high), material);
        mesh.name = "chestnutsSign";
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

  /** The shade of a thing that falls: small and pale at first, dark and as large as its hit at the end. */
  const drawShade = (at: Sprite, height: number, reach: number) => {
    const near = 1 - height;
    const size = reach * (0.45 + 0.6 * near);
    batches?.low.add({
      ...{ ...at, wide: at.wide * size, high: at.high * size },
      ...{ frame: NUT_FRAMES.shade, alpha: smooth(near * 5) * (0.42 + 0.58 * near) },
    });
  };

  const drawNut = ({ low, large, air }: Batches, nut: Nut, alpha: number) => {
    const at = {
      x: between(nut.prevX, nut.x, alpha),
      y: between(nut.prevY, nut.y, alpha),
      height: between(nut.prevHeight, nut.height, alpha),
    };
    const { radius, splash } = CHESTNUTS.nuts[nut.kind];
    const shown = smooth(nut.age * TICK_SECONDS * 3.2);
    const place = nutBody(at);
    const size = 1 + RISE.size * at.height;
    const flash = clamp(1 - nut.hitTicks / 9, 0, 1) * 0.5;
    if (nut.kind === "twig") {
      const long = CHESTNUTS.twigHalf;
      drawShade({ ...at, wide: long / 62, high: 0.62, turn: nut.turn }, at.height, 60);
      const half = GIANT_HALF * size;
      large.add({
        ...{ ...place, wide: half, high: half, turn: nut.turn, frame: GIANT_FRAMES.twig },
        ...{ alpha: shown, flash },
      });
      return;
    }
    drawShade({ ...at, wide: 1, high: 1 }, at.height, splash * (nut.kind === "acorn" ? 0.8 : 0.95));
    if (nut.kind !== "acorn") {
      // The ring closes around the place: at the ground, it has the size of the hit.
      const wide = splash * (1.05 + at.height * 1.1) * 1.18;
      const clear = smooth((1 - at.height) * 2.6) * 0.75;
      low.add({ ...at, wide, high: wide, frame: NUT_FRAMES.ring, alpha: clear });
    }
    const half = radius * GROW[nut.kind] * size;
    const roll = Math.floor(Math.abs(nut.turn) * 3) % NUT_ROLL;
    // A husk rocks: then its painted light stays at the top left.
    const turn = nut.kind === "husk" ? Math.sin(nut.turn * 1.4) * 0.45 : nut.turn;
    const frame = {
      husk: NUT_FRAMES.husk,
      chestnut: NUT_FRAMES.roll + roll,
      acorn: NUT_FRAMES.acorn,
    }[nut.kind];
    air.add({ ...place, wide: half, high: half, turn, frame, flash, alpha: shown });
  };

  const drawGround = (
    { low, balls }: Batches,
    state: GameState,
    level: Chestnuts,
    alpha: number,
  ) => {
    const feasts = new Map<string, { x: number; y: number; count: number }>();
    for (const { homeX, homeY } of level.feasters) {
      const key = `${String(homeX)} ${String(homeY)}`;
      const count = feasts.get(key)?.count ?? 0;
      feasts.set(key, { x: homeX, y: homeY, count: count + 1 });
    }
    // The crumbs get fewer with the pests at them.
    for (const { x, y, count } of feasts.values()) {
      const size = 40 + Math.min(count, 14) * 2.4;
      low.add({
        x,
        y,
        wide: size,
        high: size,
        frame: NUT_FRAMES.crumbs,
        alpha: count > 2 ? 1 : 0.6,
      });
    }
    for (const { x, y, turn, ticks } of level.shells) {
      const seconds = ticks * TICK_SECONDS;
      const off = smooth(seconds * 7) * 20;
      const at = { x: x + Math.cos(turn) * off, y: y + Math.sin(turn) * off };
      const alpha = clamp((SHELL_SECONDS - seconds) / 1.5, 0, 1);
      low.add({ x: at.x + 6, y: at.y - 8, wide: 58, high: 58, frame: NUT_FRAMES.shade, alpha });
      const shell = {
        ...at,
        turn: turn + Math.PI + Math.sin(seconds * 13) * 0.22 * Math.exp(-seconds * 3),
      };
      low.add({ ...shell, wide: 62, high: 62, frame: NUT_FRAMES.shell, alpha: alpha });
    }
    for (const ball of level.balls) {
      const x = between(ball.prevX, ball.x, alpha);
      const y = between(ball.prevY, ball.y, alpha);
      const speed = Math.hypot(ball.speedX, ball.speedY);
      const old = clamp((CHESTNUTS.ball.rests - ball.restTicks * TICK_SECONDS) / 1.5, 0, 1);
      const half = ball.radius * GROW.chestnut;
      low.add({
        ...{ x: x + 9, y: y - 12, wide: ball.radius * 1.35, high: ball.radius * 1.25 },
        ...{ frame: NUT_FRAMES.shade, alpha: old },
      });
      // It rolls around the axis across its way: the pale spot comes over its front.
      const part = (ball.rolled / (2 * Math.PI * ball.radius)) * NUT_ROLL;
      const roll = (Math.floor(part) + ball.id) % NUT_ROLL;
      const turn = speed > 6 ? Math.atan2(ball.speedY, ball.speedX) : ball.id;
      balls.add({
        ...{ x, y, wide: half, high: half, turn, frame: NUT_FRAMES.roll + roll, alpha: old },
        flash: clamp(1 - ball.hitTicks / 9, 0, 1) * 0.18,
      });
      // A fast one hurts Seven: a thin warm ring shows it. The ones that he sent off a moment ago do not.
      const fast = clamp((speed - CHESTNUTS.ball.hurts * 0.8) / 90, 0, 1);
      const comes = ball.y > state.player.y && ball.speedY < -40;
      if (fast > 0 && comes)
        low.add({
          ...{ x, y, wide: half * 1.22, high: half * 1.22, frame: NUT_FRAMES.ring },
          alpha: fast * 0.8 * old,
        });
    }
    for (const spine of level.spines) {
      const x = between(spine.prevX, spine.x, alpha);
      const y = between(spine.prevY, spine.y, alpha);
      const left = clamp(1.6 - (spine.ticks * TICK_SECONDS) / CHESTNUTS.spines.seconds, 0, 1);
      const turn = Math.atan2(spine.speedY, spine.speedX);
      batches?.air.add({ x, y, wide: 19, high: 13, turn, frame: NUT_FRAMES.spine, alpha: left });
    }
  };

  const drawGiant = ({ low, large }: Batches, { giant }: Chestnuts, alpha: number) => {
    if (giant === null) return;
    const height = between(giant.prevHeight, giant.height, alpha);
    const { x, y } = GIANT;
    const grow = GIANT_HALF / 146;
    if (giant.ticks === null) {
      drawShade({ x, y, wide: 1, high: 1 }, height, GIANT.splash * 1.05);
      const ring = GIANT.splash * (1.05 + height * 0.9) * 1.18;
      const blink = 0.7 + 0.25 * Math.sin(time * (8 + (1 - height) * 14));
      low.add({
        ...{ x, y, wide: ring, high: ring, frame: NUT_FRAMES.ring },
        alpha: smooth((1 - height) * 4) * blink,
      });
      const half = GIANT.radius * grow * (1 + 1.3 * height);
      large.add({
        ...{ x: x + RISE.x * 2.2 * height, y: y + 190 * height, wide: half, high: half },
        ...{ frame: GIANT_FRAMES.whole, alpha: smooth((1 - height) * 5) },
        turn: Math.sin(time * 1.6) * 0.2,
      });
      return;
    }
    const since = giant.ticks * TICK_SECONDS;
    const clear = giant.cracked ? clamp((SHELL_SECONDS - since) / 2, 0, 1) : 1;
    low.add({
      ...{ x: x + 18, y: y - 26, wide: GIANT.radius * 1.35, high: GIANT.radius * 1.3 },
      ...{ frame: NUT_FRAMES.shade, alpha: clear },
    });
    if (giant.cracked) {
      const half = GIANT.radius * 1.5 * (0.8 + 0.35 * smooth(since * 5));
      // The open husk lies flat: the enemies and the shots are over it.
      large.add({ x, y, wide: half, high: half, frame: GIANT_FRAMES.open, alpha: clear });
      return;
    }
    const bristles = giantBristles(giant);
    const hurt = 1 - giant.hitPoints / GIANT.hitPoints;
    // It lands with a squash, trembles before a ring of spines, and shakes more and more as it breaks.
    const squash = Math.exp(-since * 6) * Math.cos(since * 20) * 0.16;
    const shot = Math.exp(-(since % GIANT.each) * 9) * (since > GIANT.each ? 0.07 : 0);
    const shake = bristles * 0.05 + hurt * 0.025;
    const half = GIANT.radius * grow * (1 + bristles * 0.09 - shot);
    const body = {
      ...{ x: x + Math.sin(time * 71) * shake * 60, y: y + Math.sin(time * 83) * shake * 40 },
      ...{ wide: half * (1 + squash), high: half * (1 - squash) },
      turn: Math.sin(time * 47) * shake * 0.7,
      danger: smooth(bristles) * 0.75,
      flash: clamp(1 - giant.hitTicks / 8, 0, 1) * 0.14,
    };
    large.add({ ...body, frame: GIANT_FRAMES.whole });
    // Its three seams open, first thin and then wide.
    const wide = smooth((hurt - 0.45) / 0.3);
    if (wide < 1)
      large.add({ ...body, frame: GIANT_FRAMES.thin, alpha: smooth((hurt - 0.12) * 6) });
    if (wide > 0) {
      const grow = 0.86 + hurt * 0.18;
      const size = { wide: body.wide * grow, high: body.high * grow };
      large.add({ ...body, ...size, frame: GIANT_FRAMES.wide, alpha: wide });
    }
  };

  const drawLeaves = ({ low, air }: Batches, { gust }: Chestnuts, seconds: number) => {
    if (gust !== null) {
      const since = gust.ticks * TICK_SECONDS;
      const force = gust.force * clamp((CHESTNUTS.gustSeconds + 1.5 - since) / 1.5, 0.12, 1);
      for (let count = Math.floor(force * 22 * seconds + random()); count > 0; count--) {
        if (leaves.length >= 90) break;
        leaves.push({
          x: -gust.side * (FIELD.width / 2 + 60 + random() * 120),
          y: (random() - 0.45) * FIELD.height * 1.1,
          speed: gust.side * (620 + random() * 520 + gust.force * 130),
          ...{
            size: 15 + random() * 16,
            turn: random() * 6,
            frame: Math.floor(random() * NUT_LEAVES),
          },
        });
      }
    }
    leaves = leaves.filter(({ x, speed }) => x * Math.sign(speed) < FIELD.width / 2 + 90);
    for (const leaf of leaves) {
      leaf.x += leaf.speed * seconds;
      leaf.turn += seconds * (2 + leaf.size * 0.14) * Math.sign(-leaf.speed);
      const wave = Math.sin(leaf.turn * 1.3);
      leaf.y += (wave * 90 - 26) * seconds;
      const { x, y, size, turn } = leaf;
      // It flips over as it flies: its picture gets flat and wide again.
      const flat = size * (0.35 + 0.65 * Math.abs(Math.cos(turn * 0.8)));
      low.add({
        x: x + 12,
        y: y - 30,
        wide: size,
        high: size * 0.7,
        frame: NUT_FRAMES.shade,
        alpha: 0.3,
      });
      air.add({
        x,
        y,
        wide: size,
        high: flat,
        turn,
        frame: NUT_FRAMES.leaf + leaf.frame,
        alpha: 0.85,
      });
    }
  };

  const clear = () => {
    leaves = [];
    numbers.reset();
    hideSign();
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const level = state.chestnuts;
      const group = state.wave.chestnuts;
      if (level === null || group === undefined) {
        clear();
        for (const batch of [batches?.low, batches?.balls, batches?.large, batches?.air]) {
          batch?.begin();
          batch?.end();
        }
        return;
      }
      time += seconds;
      for (const event of events)
        if (event.type === "chestnuts-struck" && event.count > 1)
          numbers.show(event.key, event.count, event.x, event.y + 30);
      numbers.update(seconds);
      showSign(level.struck, group.goal, seconds);
      batches ??= build();
      const { low, balls, large, air } = batches;
      for (const batch of [low, balls, large, air]) batch.begin();
      drawGiant(batches, level, alpha);
      drawGround(batches, state, level, alpha);
      for (const nut of level.nuts) drawNut(batches, nut, alpha);
      drawLeaves(batches, level, seconds);
      for (const batch of [low, balls, large, air]) batch.end();
    },
    reset: clear,
    dispose() {
      batches?.dispose();
      batches = null;
      hideSign();
      numbers.dispose();
    },
  };
}
