import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { FLYTRAP } from "../content/flytraps.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { bodyOfTrap } from "../sim/flytraps.ts";
import type { Flytrap, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  FLYTRAP_FRAME_COUNT,
  FLYTRAP_FRAMES,
  FLYTRAP_HALF,
  HEAD_OPENNESS,
  paintFlytraps,
} from "./flytrap-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The Venus flytraps (`sim/flytraps.ts`): the pots, the stalks and the heads with their shadows, the snaps with squash and
 * stretch and green and red flecks, the lump of a caught enemy, the nectar of a ready trap, and in "Feeding Time" the mark of
 * a hungry bite and the sign with the count of the fed enemies. Two batches of sprites draw all traps, and one more picture
 * is the sign.
 */
export type FlytrapsView = {
  /** Under the enemies: the traps. */
  floor: Group;
  /** Over the enemies: the sign of "Feeding Time". */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { low: 160, heads: 260 };
/** The length of a head from the joint of its stalk to its middle, in units of its picture. */
const NECK = 64;
/** The shadow falls to the bottom right, away from the light. */
const SHADE = { x: 9, y: -12 };
/** A fleck of a snap flies for this time. */
const FLECK_SECONDS = 0.55;
/** The sign: its place at the top right, its size, and its pixels for one unit. */
const SIGN = { x: 668, y: 392, wide: 190, high: 92, scale: 1.6 };

type Fleck = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  age: number;
  size: number;
  turn: number;
  spin: number;
  red: boolean;
};

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const smooth = (value: number) => {
  const part = clamp(value);
  return part * part * (3 - 2 * part);
};

/** How far the head of a trap is open now, from 1 (open) to 0 (shut). */
export function opennessOf(trap: Pick<Flytrap, "phase" | "ticks">, alpha = 0): number {
  const seconds = (trap.ticks + alpha) * TICK_SECONDS;
  switch (trap.phase) {
    case "open":
    case "warning":
      return 1;
    case "snapping":
      return 1 - smooth(seconds / FLYTRAP.snapSeconds);
    case "shut":
      return 0;
    case "opening":
      return smooth(seconds / FLYTRAP.openSeconds);
  }
}

/** The squash and stretch of a head after its snap: longer and thinner first, then it settles. */
export function snapSquash(trap: Pick<Flytrap, "phase" | "ticks">): number {
  if (trap.phase === "snapping")
    return -0.08 * smooth((trap.ticks * TICK_SECONDS) / FLYTRAP.snapSeconds);
  if (trap.phase !== "shut") return 0;
  const seconds = trap.ticks * TICK_SECONDS;
  return 0.16 * Math.exp(-seconds * 7) * Math.cos(seconds * 26);
}

/** The painted sign with the count of the fed enemies: a pale plant label with a small trap on it. */
function paintSign(fed: number, goal: number): HTMLCanvasElement {
  return canvasOf(SIGN.wide, SIGN.high, SIGN.scale, (context) => {
    const done = fed >= goal;
    context.save();
    context.translate(3, 5);
    context.fillStyle = "rgba(10, 20, 10, 0.35)";
    context.beginPath();
    context.roundRect(-88, -40, 176, 80, 14);
    context.fill();
    context.restore();
    const card = context.createLinearGradient(-60, -40, 60, 40);
    card.addColorStop(0, done ? "#fff3c2" : "#f4f0dc");
    card.addColorStop(1, done ? "#e9c96a" : "#cfc9ac");
    context.fillStyle = card;
    context.beginPath();
    context.roundRect(-88, -40, 176, 80, 14);
    context.fill();
    // A small open trap at the left of the count.
    context.save();
    context.translate(-56, 0);
    context.rotate(-0.5);
    context.fillStyle = "#6f9a3c";
    context.beginPath();
    context.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#9e2a2b";
    context.beginPath();
    context.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#cfd28a";
    context.lineWidth = 2;
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 21, Math.sin(angle) * 17);
      context.lineTo(Math.cos(angle) * 29, Math.sin(angle) * 24);
      context.stroke();
    }
    context.restore();
    context.font = "italic 44px Impact, Haettenschweiler, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = done ? "#6a4a08" : "#2e3a22";
    context.fillText(`${String(Math.min(fed, goal))}/${String(goal)}`, 22, 3);
  });
}

export function createFlytrapsView(): FlytrapsView {
  const floor = new Group();
  floor.name = "flytraps";
  const over = new Group();
  over.name = "flytrapsOver";
  /** Painted when the traps first show: most games have none. */
  let batches: { low: SpriteBatch; heads: SpriteBatch; dispose: () => void } | null = null;
  let flecks: Fleck[] = [];
  const random = cosmeticRandom(77);
  let sign: {
    mesh: Mesh;
    material: MeshBasicMaterial;
    texture: CanvasTexture;
    shown: string;
  } | null = null;

  const build = () => {
    const sheet = textureOf(paintFlytraps());
    const looks = { sheet, frames: FLYTRAP_FRAME_COUNT };
    const low = createSpriteBatch({ name: "flytrapPots", most: MOST.low, ...looks });
    low.object.position.z = LAYER.mark + 14;
    const heads = createSpriteBatch({
      name: "flytrapHeads",
      most: MOST.heads,
      gloss: 0.14,
      ...looks,
    });
    heads.object.position.z = LAYER.mark + 16;
    floor.add(low.object, heads.object);
    return {
      low,
      heads,
      dispose: () => {
        low.dispose();
        heads.dispose();
        sheet.dispose();
      },
    };
  };

  const showSign = (fed: number, goal: number) => {
    const shown = `${String(fed)}/${String(goal)}`;
    if (sign?.shown === shown) return;
    const texture = textureOf(paintSign(fed, goal));
    if (sign === null) {
      const material = new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new Mesh(new PlaneGeometry(SIGN.wide, SIGN.high), material);
      mesh.name = "feedingSign";
      mesh.position.set(SIGN.x, SIGN.y, LAYER.shots - 30);
      over.add(mesh);
      sign = { mesh, material, texture, shown };
      return;
    }
    sign.texture.dispose();
    sign.material.map = texture;
    sign.material.needsUpdate = true;
    sign.texture = texture;
    sign.shown = shown;
  };

  const hideSign = () => {
    if (sign === null) return;
    over.remove(sign.mesh);
    sign.mesh.geometry.dispose();
    sign.material.dispose();
    sign.texture.dispose();
    sign = null;
  };

  const burst = (x: number, y: number, caught: number, big: boolean) => {
    const count = caught > 0 ? 10 + Math.min(caught, 6) * 2 : 5;
    for (let index = 0; index < count; index++) {
      const angle = random() * Math.PI * 2;
      const speed = (140 + random() * 260) * (big ? 1.3 : 1);
      flecks.push({
        x,
        y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        age: 0,
        size: (5 + random() * 6) * (big ? 1.3 : 1),
        turn: random() * Math.PI * 2,
        spin: (random() - 0.5) * 14,
        red: caught > 0 && index % 3 !== 0,
      });
    }
  };

  const drawTrap = (
    low: SpriteBatch,
    heads: SpriteBatch,
    state: GameState,
    trap: Flytrap,
    alpha: number,
  ) => {
    const pot = between(trap, alpha);
    const head = {
      x: trap.prevHeadX + (trap.headX - trap.prevHeadX) * alpha,
      y: trap.prevHeadY + (trap.headY - trap.prevHeadY) * alpha,
    };
    const { scale, jawRadius } = bodyOfTrap(trap);
    const half = FLYTRAP_HALF * scale;
    const turn = Math.atan2(head.y - pot.y, head.x - pot.x);
    const along = { x: Math.cos(turn), y: Math.sin(turn) };
    const base = { x: head.x - along.x * NECK * scale, y: head.y - along.y * NECK * scale };
    const stalk = Math.max(Math.hypot(base.x - pot.x, base.y - pot.y), 1);
    const open = opennessOf(trap, alpha);
    const squash = snapSquash(trap);
    const seconds = trap.ticks * TICK_SECONDS;
    // A hungry trap that waited long trembles a little, and it trembles hard before its bite.
    const hunger = trap.patience > 0 ? clamp((trap.hunger / trap.patience - 0.65) / 0.35) : 0;
    const shake = trap.phase === "open" ? hunger * 0.06 * Math.sin(seconds * 31) : 0;
    const warning = trap.phase === "warning";
    const danger = warning ? 0.45 + 0.25 * Math.sin(seconds * 24) : 0;
    // A shut trap with prey breathes slowly while it digests.
    const digest = trap.phase === "shut" && trap.caught > 0 ? 0.035 * Math.sin(seconds * 4.2) : 0;

    low.add({
      x: pot.x + SHADE.x * scale,
      y: pot.y + SHADE.y * scale,
      wide: half * 0.8,
      high: half * 0.8,
      frame: FLYTRAP_FRAMES.shadow,
      alpha: 0.8,
    });
    low.add({
      x: head.x + SHADE.x * scale,
      y: head.y + SHADE.y * scale,
      wide: half * 0.95,
      high: half * (0.45 + 0.4 * open),
      turn,
      frame: FLYTRAP_FRAMES.shadow,
      alpha: 0.75,
    });
    if (warning && trap.aim !== null) {
      const grow = smooth(seconds / 0.2);
      const size = ((jawRadius * 0.62 + 15) / 66) * FLYTRAP_HALF * (0.8 + 0.2 * grow);
      low.add({
        ...trap.aim,
        wide: size,
        high: size,
        turn: seconds * 1.5,
        frame: FLYTRAP_FRAMES.mark,
        alpha: 0.75 * grow,
        danger: 1,
        glow: 0.35,
      });
    }
    low.add({ ...pot, wide: half, high: half, frame: FLYTRAP_FRAMES.pot });
    low.add({
      x: (pot.x + base.x) / 2,
      y: (pot.y + base.y) / 2,
      wide: stalk / 2,
      high: half * 0.85,
      turn,
      frame: FLYTRAP_FRAMES.stalk,
    });

    const step = (1 - open) * (HEAD_OPENNESS.length - 1);
    const first = Math.min(Math.floor(step), HEAD_OPENNESS.length - 2);
    const mix = step - first;
    const look = {
      ...head,
      wide: half * (1 - squash + digest),
      high: half * (1 + squash + digest),
      turn: turn + shake,
      danger,
    };
    // The heads are the first pictures of the sheet: the number of a head is its picture.
    heads.add({ ...look, frame: first, alpha: clamp(2 * (1 - mix)) });
    if (mix > 0.01) heads.add({ ...look, frame: first + 1, alpha: clamp(2 * mix) });
    // A caught enemy wriggles in the shut lobes.
    if (trap.phase === "shut" && trap.caught > 0 && seconds < FLYTRAP.wriggleSeconds) {
      const fade = 1 - smooth((seconds - FLYTRAP.wriggleSeconds + 0.4) / 0.4);
      const lumps = Math.min(trap.caught, 3);
      for (let index = 0; index < lumps; index++) {
        const along2 =
          (index - (lumps - 1) / 2) * 30 * scale + 6 * Math.sin(seconds * 17 + index * 2);
        const across = 7 * scale * Math.sin(seconds * 23 + index * 3.1);
        heads.add({
          x: head.x + along.x * along2 - along.y * across,
          y: head.y + along.y * along2 + along.x * across,
          wide: 13 * scale,
          high: 11 * scale,
          turn,
          frame: FLYTRAP_FRAMES.lump,
          alpha: 0.85 * fade,
        });
      }
    }
    // The nectar shines on a ready trap: it comes slowly after the trap opened.
    if (trap.phase === "open" || warning) {
      const shine =
        smooth(seconds / 0.6) *
        (0.55 + 0.25 * Math.sin((state.tick / TICKS_PER_SECOND) * 3 + trap.id));
      heads.add({ ...look, frame: FLYTRAP_FRAMES.nectar, alpha: shine });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      for (const event of events) {
        if (event.type === "flytrap-snap") burst(event.x, event.y, event.caught, event.big);
      }
      const group = state.wave.feeding;
      if (group !== undefined && state.feeding !== null) showSign(state.feeding.fed, group.goal);
      else if (group === undefined) hideSign();
      if (state.flytraps.length === 0 && flecks.length === 0) {
        if (batches !== null) {
          batches.low.begin();
          batches.low.end();
          batches.heads.begin();
          batches.heads.end();
        }
        return;
      }
      batches ??= build();
      const { low, heads } = batches;
      low.begin();
      heads.begin();
      for (const trap of state.flytraps) drawTrap(low, heads, state, trap, alpha);
      flecks = flecks.filter((fleck) => fleck.age < FLECK_SECONDS);
      for (const fleck of flecks) {
        fleck.age += seconds;
        fleck.x += fleck.speedX * seconds;
        fleck.y += fleck.speedY * seconds;
        fleck.speedX *= Math.exp(-seconds * 5);
        fleck.speedY *= Math.exp(-seconds * 5);
        fleck.turn += fleck.spin * seconds;
        const left = 1 - fleck.age / FLECK_SECONDS;
        heads.add({
          x: fleck.x,
          y: fleck.y,
          wide: fleck.size,
          high: fleck.size * 0.8,
          turn: fleck.turn,
          frame: fleck.red ? FLYTRAP_FRAMES.fleckRed : FLYTRAP_FRAMES.fleckGreen,
          alpha: clamp(left * 1.6),
        });
      }
      low.end();
      heads.end();
    },
    reset() {
      flecks = [];
      hideSign();
    },
    dispose() {
      batches?.dispose();
      batches = null;
      hideSign();
    },
  };
}
