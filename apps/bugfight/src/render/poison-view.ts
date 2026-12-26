import { Group } from "three";
import { POISON } from "../content/poison.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GasCan, PestControl, PoisonCloud } from "../sim/greenhouse-hazards-state.ts";
import { pestControlOf } from "../sim/poison.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { paintPoison, POISON_FRAME_COUNT, POISON_FRAMES } from "./poison-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The pest control (`sim/poison.ts`): the green bubbles around the sick pests, the clouds of the ones that burst, the cans
 * of gas that float down, and the counter of the chain. The gas of Seven himself is in the view of his gas.
 */
export type PoisonView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { floor: 24, mist: 900, tools: 60 };
/** The counter shows from this number of pests on. */
const LEAST_CHAIN = 3;
/** The counter fades out in this time after the last pest of the chain. */
const COUNTER_SECONDS = 1.1;
/** The space between two digits, as a part of their size. */
const DIGIT_SPACE = 1.08;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

export function createPoisonView(): PoisonView {
  const floor = new Group();
  floor.name = "poison";
  const over = new Group();
  over.name = "poisonOver";
  /** Painted when the level first shows: most games have no pest control. */
  let pictures: ReturnType<typeof build> | null = null;
  let time = 0;
  /** The counter: its number, its place (it follows the last bursts), its age, and the jump of a new number. */
  const counter = { number: 0, x: 0, y: 0, age: Infinity, jump: 0 };

  const build = () => {
    const sheet = textureOf(paintPoison());
    const looks = { sheet, frames: POISON_FRAME_COUNT };
    const marks = createSpriteBatch({ name: "poison-marks", most: MOST.floor, ...looks });
    marks.object.position.z = LAYER.mark + 15;
    const mist = createSpriteBatch({ name: "poison-mist", most: MOST.mist, ...looks });
    // Under the shots: the gas hides no danger.
    mist.object.position.z = LAYER.shots - 30;
    const tools = createSpriteBatch({ name: "poison-tools", most: MOST.tools, ...looks });
    tools.object.position.z = LAYER.shots - 20;
    floor.add(marks.object);
    over.add(mist.object, tools.object);
    return {
      marks,
      mist,
      tools,
      dispose: () => {
        marks.dispose();
        mist.dispose();
        tools.dispose();
        sheet.dispose();
      },
    };
  };

  /** A sick pest: a green breath around it that swells until the burst, and bubbles that rise out of it. */
  const drawSick = (mist: SpriteBatch, at: { x: number; y: number }, id: number, part: number) => {
    const swell = 20 + 22 * part ** 2;
    mist.add({
      ...{ x: at.x, y: at.y, wide: swell, high: swell },
      ...{ frame: POISON_FRAMES.cloud[id % 3] ?? 0, turn: id + time * 2, alpha: 0.35 + 0.4 * part },
    });
    for (let index = 0; index < 2; index++) {
      const rise = (time * 1.9 + index / 2 + id * 0.37) % 1;
      const side = Math.sin(id * 2.3 + index * 3.1) * 13;
      mist.add({
        ...{ x: at.x + side, y: at.y + 6 + rise * 24, wide: 5 + 2 * rise, high: 5 + 2 * rise },
        ...{ frame: POISON_FRAMES.bubble, alpha: 0.95 * (1 - rise ** 3) },
      });
    }
  };

  /** A cloud: it jumps out to its reach, turns, and fades. */
  const drawCloud = (mist: SpriteBatch, { id, x, y, ticks, large }: PoisonCloud) => {
    const seconds = POISON.sick.cloudSeconds * (large ? 1.6 : 1);
    const part = clamp(ticks / TICKS_PER_SECOND / seconds);
    const out = 1 - (1 - part) ** 4;
    const reach = large ? POISON.can.reach : POISON.sick.reach * 0.72;
    const radius = reach * (0.3 + 0.7 * out);
    const thick = clamp(1 - part) ** 1.4;
    POISON_FRAMES.cloud.slice(0, large ? 3 : 2).forEach((frame, index) => {
      const turn = id * 1.7 + index * 2.1 + part * (index % 2 === 0 ? 0.7 : -0.7);
      const size = radius * (1.12 - index * 0.2);
      mist.add({ x, y, wide: size, high: size, turn, frame, alpha: thick * (0.62 - index * 0.12) });
    });
    // The ring of bubbles that flies out of a can.
    if (!large) return;
    for (let index = 0; index < 14; index++) {
      const angle = (index / 14) * 2 * Math.PI + id;
      const far = radius * (0.75 + 0.25 * Math.sin(index * 2.7));
      mist.add({
        ...{ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far },
        ...{ wide: 11, high: 11, frame: POISON_FRAMES.bubble, alpha: thick },
      });
    }
  };

  /** A can floats down: it turns slowly, and a green shine under it says "shoot me". With a fuse, it swells. */
  const drawCan = (marks: SpriteBatch, tools: SpriteBatch, can: GasCan, alpha: number) => {
    const { x, y } = between(can, alpha);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + can.id);
    marks.add({
      ...{ x, y, wide: 62 + 10 * pulse, high: 62 + 10 * pulse, turn: time * 0.5 },
      ...{ frame: POISON_FRAMES.cloud[0], alpha: 0.5 + 0.35 * pulse },
    });
    const size = 42 * (can.fuse === null ? 1 + 0.03 * pulse : 1.25);
    tools.add({
      ...{ x, y, wide: size, high: size, frame: POISON_FRAMES.can },
      turn: Math.sin(can.ticks / 95 + can.id) * 0.45,
    });
  };

  /** The counter "×12": it follows the chain, jumps with each pest, and grows with the chain. */
  const drawCounter = (tools: SpriteBatch) => {
    if (counter.number < LEAST_CHAIN || counter.age > COUNTER_SECONDS) return;
    const signs = [
      POISON_FRAMES.times,
      ...Array.from(String(counter.number)).map((digit) => POISON_FRAMES.digits + Number(digit)),
    ];
    const size = (24 + Math.min(counter.number, 50) * 0.5) * (1 + 0.22 * counter.jump);
    const alpha = clamp((COUNTER_SECONDS - counter.age) * 3);
    const wide = size * DIGIT_SPACE;
    signs.forEach((frame, index) => {
      tools.add({
        ...{ x: counter.x + (index - (signs.length - 1) / 2) * wide, y: counter.y + 50 },
        ...{ wide: size, high: size, frame, alpha },
      });
    });
  };

  /** The counter takes the last pest of the chain. */
  const count = (events: readonly SimEvent[], seconds: number) => {
    counter.age += seconds;
    counter.jump = Math.max(counter.jump - seconds * 7, 0);
    for (const event of events) {
      if (event.type !== "pest-poisoned") continue;
      // A new chain starts at its own place. In a chain, the counter follows softly.
      const part = event.number === 1 || counter.age > COUNTER_SECONDS ? 1 : 0.12;
      counter.x += (Math.min(Math.max(event.x, -520), 600) - counter.x) * part;
      counter.y += (Math.min(event.y, 250) - counter.y) * part;
      Object.assign(counter, { number: event.number, age: 0, jump: 1 });
    }
  };

  const drawPests = (mist: SpriteBatch, state: GameState, control: PestControl, alpha: number) => {
    const sick = new Map(control.sick.map((one) => [one.id, one.ticks / one.burstTicks]));
    if (sick.size === 0) return;
    for (const enemy of state.enemies) {
      const part = sick.get(enemy.id);
      if (part !== undefined) drawSick(mist, between(enemy, alpha), enemy.id, part);
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const control = pestControlOf(state);
      floor.visible = control !== null;
      over.visible = control !== null;
      if (control === null) return;
      time += seconds;
      pictures ??= build();
      const { marks, mist, tools } = pictures;
      count(events, seconds);
      marks.begin();
      mist.begin();
      tools.begin();
      for (const cloud of control.clouds) drawCloud(mist, cloud);
      drawPests(mist, state, control, alpha);
      for (const can of control.cans) drawCan(marks, tools, can, alpha);
      drawCounter(tools);
      marks.end();
      mist.end();
      tools.end();
    },
    reset() {
      Object.assign(counter, { number: 0, age: Infinity, jump: 0 });
    },
    dispose() {
      pictures?.dispose();
    },
  };
}
