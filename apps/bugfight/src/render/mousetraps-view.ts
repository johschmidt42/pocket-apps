import { Group } from "three";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import type { Jar, Trap } from "../sim/cellar-hazards-state.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { hopPart, trapFloorOf } from "../sim/mousetraps.ts";
import type { Drop, GameState } from "../sim/state.ts";
import { turned, wayOf } from "../sim/trap-chains.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";
import { paintTraps, TRAP_FRAME_COUNT, TRAP_FRAMES, TRAP_HALF } from "./trap-painter.ts";

/**
 * The mousetraps (`sim/mousetraps.ts`): the traps on the floor with their shadows, the jam jars, the lids that turn, the
 * baits that fly, and the number of each chain. The crickets are figures (`models/cricket.ts`).
 */
export type MousetrapsView = {
  floor: Group;
  /** Over the enemies: the flying baits and the numbers. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { floor: 240, over: 160 };
/** How much larger a kind is than its picture. */
const SIZE = { single: 1, lid: 1, twin: 1.02, rat: 1.06, giant: 1.16 };
/** A bait leaves so many pale pictures of itself behind. */
const TRAIL = [0.03, 0.06, 0.09];

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** The turn of a picture that points up, so that it points this way. */
const turnTo = ({ x, y }: { x: number; y: number }) => Math.atan2(y, x) - Math.PI / 2;

/** The part of a fall, from 0 (high over the floor) to 1 (it landed). */
function fallPart(ticks: number, delay: number): number {
  return clamp(((ticks - delay) * TICK_SECONDS) / MOUSETRAPS.fall.seconds);
}

/** The small jump of a thing that just landed. */
function settle(seconds: number): number {
  return seconds < 0 ? 0 : 0.16 * Math.exp(-seconds * 9) * Math.cos(seconds * 30);
}

/** The turn of a trap now. A lid turns softly from one direction to the next one. */
function facing(trap: Trap): number {
  const seconds = trap.floorTicks * TICK_SECONDS;
  if (trap.kind !== "lid") return turnTo(wayOf(trap.toward));
  const quarter = Math.floor(seconds / MOUSETRAPS.lidSeconds);
  const part = clamp((seconds / MOUSETRAPS.lidSeconds - quarter) / 0.17);
  const start = turnTo(wayOf(turned(trap.toward, 0)));
  const done = quarter === 0 ? 0 : quarter - 1 + part * part * (3 - 2 * part);
  return start - (done * Math.PI) / 2;
}

export function createMousetrapsView(): MousetrapsView {
  const floor = new Group();
  floor.name = "mousetraps";
  const over = new Group();
  over.name = "mousetrapsOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  /** Painted when the level first shows: most games have no mousetraps. */
  let batches: { low: SpriteBatch; high: SpriteBatch; dispose: () => void } | null = null;
  let time = 0;

  const build = () => {
    const sheet = textureOf(paintTraps());
    const looks = { sheet, frames: TRAP_FRAME_COUNT };
    const low = createSpriteBatch({ name: "traps", most: MOST.floor, ...looks });
    low.object.position.z = LAYER.mark + 12;
    const high = createSpriteBatch({ name: "baits", most: MOST.over, ...looks });
    high.object.position.z = LAYER.shots - 20;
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

  /** The shadow of a thing at this height over the floor: it moves away from it and gets paler. */
  const shade = (batch: SpriteBatch, x: number, y: number, size: number, height: number) => {
    const half = TRAP_HALF * size * (0.82 + 0.25 * height);
    batch.add({
      x: x + 5 + 26 * height,
      y: y - 8 - 40 * height,
      ...{ wide: half, high: half, frame: TRAP_FRAMES.shadow, alpha: 0.9 - 0.5 * height },
    });
  };

  const drawJar = (low: SpriteBatch, { x, y, ticks, delay, leaving }: Jar) => {
    const part = fallPart(ticks, delay);
    if (part === 0) return;
    const gone = leaving === null ? 0 : clamp((leaving * TICK_SECONDS) / 0.5);
    const height = (1 - part * part) * 1.1 + gone * 0.5;
    const landed = (ticks - delay) * TICK_SECONDS - MOUSETRAPS.fall.seconds;
    const half = TRAP_HALF * (1 + 0.9 * height + settle(landed));
    shade(low, x, y, 0.95, height);
    low.add({
      ...{ x, y: y + 26 * height, wide: half, high: half, frame: TRAP_FRAMES.jar },
      alpha: clamp(part * 4) * (1 - gone),
    });
  };

  const drawTrap = (
    { low, high }: { low: SpriteBatch; high: SpriteBatch },
    trap: Trap,
    alpha: number,
  ) => {
    const { x, y } = between(trap, alpha);
    const seconds = trap.ticks * TICK_SECONDS;
    const size = SIZE[trap.kind];
    const face = facing(trap);
    /** Draws the board with all that belongs to it. */
    const draw = (look: {
      batch: SpriteBatch;
      frame: number;
      height?: number;
      spring?: number;
      turn?: number;
      alpha?: number;
      glow?: number;
      flash?: number;
      dark?: number;
    }) => {
      const { batch, frame, height = 0, spring = 0, turn = 0, ...more } = look;
      const half = TRAP_HALF * size * (1 + 0.75 * height);
      shade(low, x, y, size, height);
      const at = { x, y: y + 34 * height };
      const square = { wide: half * (1 + spring), high: half * (1 - spring) };
      if (trap.kind === "lid")
        batch.add({ ...at, ...square, turn: (face + turn) * 1, frame: TRAP_FRAMES.lid, ...more });
      batch.add({ ...at, ...square, turn: face + turn, frame, ...more });
    };
    const open = TRAP_FRAMES.open[trap.kind];
    const awake = TRAP_FRAMES.awake[trap.kind];
    const shut = TRAP_FRAMES.shut[trap.kind];
    switch (trap.phase) {
      case "falling": {
        const part = fallPart(trap.ticks, trap.delay);
        if (part > 0)
          draw({
            ...{ batch: high, frame: open, height: (1 - part * part) * 1.3 },
            ...{ turn: (1 - part) * 0.5, alpha: clamp(part * 4) },
          });
        return;
      }
      case "lying":
        // The bait rocks a little: the trap is ready.
        draw({
          ...{ batch: low, frame: open, spring: settle(seconds) },
          turn: 0.02 * Math.sin(time * 3 + trap.id * 1.9),
        });
        return;
      case "rattling": {
        // It rattles more and more until it hops.
        const near = clamp(1 - (trap.delay * TICK_SECONDS - seconds) / 1.2);
        draw({
          ...{ batch: low, frame: awake, glow: 0.25 + 0.45 * near },
          ...{ turn: Math.sin(time * 46 + trap.id) * (0.04 + 0.1 * near), spring: 0.03 * near },
        });
        return;
      }
      case "hopping": {
        const part = hopPart(trap);
        const height = Math.sin(part * Math.PI) * 0.85;
        const rest = seconds - MOUSETRAPS.hop.seconds;
        if (part < 1)
          // Where it lands, a pink ring shows.
          low.add({
            ...{ x: trap.toX, y: trap.toY, turn: time * 2, frame: TRAP_FRAMES.ring },
            ...{ wide: 64, high: 64, alpha: 0.7, danger: 1, glow: 0.4 },
          });
        draw({ batch: high, frame: awake, height, spring: settle(rest), glow: 0.75 });
        return;
      }
      case "snapped":
        draw({ batch: low, frame: open, spring: -0.1, flash: 0.75 });
        return;
      case "spent": {
        const { jumpSeconds, lieSeconds } = MOUSETRAPS.spent;
        const part = clamp(seconds / jumpSeconds);
        const gone = clamp((seconds - jumpSeconds - lieSeconds + 0.35) / 0.35);
        const height = Math.sin(part * Math.PI) * 0.95;
        // It turns once around in the air. The half turn shows which way: each second trap turns to the left.
        const spin = (1 - (1 - part) ** 2) * 2 * Math.PI * (trap.id % 2 === 0 ? 1 : -1);
        draw({
          ...{ batch: part < 1 ? high : low, frame: shut, height, turn: spin },
          ...{ spring: settle(seconds - jumpSeconds), alpha: 1 - gone },
          ...{ flash: clamp(1 - seconds / 0.1) * 0.8, dark: part < 1 ? 0 : 0.3 },
        });
      }
    }
  };

  /** A flying bait: it turns over and over, with pale pictures of itself behind it. */
  const drawBait = (high: SpriteBatch, drop: Drop, alpha: number) => {
    const { x, y } = between(drop, alpha);
    const frame = drop.look === "nut" ? TRAP_FRAMES.nut : TRAP_FRAMES.cheese;
    const turn = turnTo({ x: drop.speedX, y: drop.speedY });
    for (const back of TRAIL)
      high.add({
        ...{ x: x - drop.speedX * back, y: y - drop.speedY * back, turn, frame },
        ...{ wide: 26, high: 26, alpha: 0.42 - back * 3.6 },
      });
    const spin = turn + Math.sin(time * 22 + drop.speedX) * 0.35;
    high.add({ x, y, turn: spin, frame, wide: 35, high: 35, glow: 0.7 });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      time += seconds;
      const now = trapFloorOf(state);
      floor.visible = now !== null;
      over.visible = now !== null;
      if (now === null) return;
      batches ??= build();
      const { low, high } = batches;
      for (const event of events) {
        if (event.type === "trap-chain" || event.type === "cricket-caught")
          numbers.show(event.chain, event.number, event.x, event.y + 34);
      }
      numbers.update(seconds);
      low.begin();
      high.begin();
      for (const jar of now.jars) drawJar(low, jar);
      for (const trap of now.traps) drawTrap(batches, trap, alpha);
      for (const drop of state.drops) if (drop.thrown !== undefined) drawBait(high, drop, alpha);
      low.end();
      high.end();
    },
    reset() {
      numbers.reset();
    },
    dispose() {
      numbers.dispose();
      batches?.dispose();
    },
  };
}
