import { turned } from "../sim/curves.ts";
import { Group } from "three";
import { POISON, type Rail } from "../content/poison.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Nozzle, PestControl, PoisonCloud } from "../sim/greenhouse-hazards-state.ts";
import {
  aimOf,
  anglesOf,
  cloudRadius,
  cloudThickness,
  pestControlOf,
  sprayOf,
  tipOf,
} from "../sim/poison.ts";
import type { GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { paintPoison, POISON_FRAME_COUNT, POISON_FRAMES, POISON_HALF } from "./poison-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The poison of the gardener (`sim/poison.ts`): the marks of the ways of the next sprays on the floor, the clouds of mist
 * over the enemies, and the rails, the nozzles and the gloves of the gardener at the edges. Each cloud fades in and out:
 * nothing pops up.
 */
export type PoisonView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { floor: 160, mist: 420, tools: 40 };
/** The size of the picture of a nozzle, as a part of the size on the sheet. */
const NOZZLE_SIZE = 1.3;
/** The tip of the nozzle is this far from the middle of its picture. */
const TIP = 46 * NOZZLE_SIZE;
/** The space between two dots of the way of a spray that comes. */
const DOT_GAP = 34;
/** A cloud faster than this shows its jet. */
const JET_SPEED = 200;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const lerp = (from: number, to: number, part: number) => from + (to - from) * part;

/** The turn of a picture that points up, so that it points along `way`. */
const turnOf = (way: { x: number; y: number }) => Math.atan2(way.y, way.x) - Math.PI / 2;

export function createPoisonView(): PoisonView {
  const floor = new Group();
  floor.name = "poison";
  const over = new Group();
  over.name = "poisonOver";
  /** Painted when the level first shows: most games have no poison. */
  let pictures: ReturnType<typeof build> | null = null;
  let time = 0;
  /** The puffs of the pests that the poison killed, and the kick of each nozzle when it sprays. */
  let coughs: { x: number; y: number; age: number }[] = [];
  const kicks = [0, 0];

  const build = () => {
    const sheet = textureOf(paintPoison());
    const looks = { sheet, frames: POISON_FRAME_COUNT };
    const marks = createSpriteBatch({ name: "poison-marks", most: MOST.floor, ...looks });
    marks.object.position.z = LAYER.mark + 15;
    const mist = createSpriteBatch({ name: "poison-mist", most: MOST.mist, ...looks });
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

  /** The rail along the edge of a nozzle. */
  const drawRail = (tools: SpriteBatch, rail: Rail, out: number) => {
    const half = { width: FIELD.width / 2, height: FIELD.height / 2 };
    const alpha = clamp(out * 1.6) * 0.9;
    if (rail === "top")
      tools.add({
        x: 0,
        y: half.height - 6,
        wide: half.width,
        high: 7,
        alpha,
        frame: POISON_FRAMES.rail,
      });
    else
      tools.add({
        ...{ x: (rail === "left" ? -1 : 1) * (half.width - 6), y: 0 },
        ...{ wide: half.height, high: 7, turn: Math.PI / 2, alpha, frame: POISON_FRAMES.rail },
      });
  };

  /** A nozzle with its lance and the glove. While it warns, it shakes and drips. When it sprays, it kicks back. */
  const drawNozzle = (tools: SpriteBatch, nozzle: Nozzle, alpha: number) => {
    const out = lerp(nozzle.prevOut, nozzle.out, alpha);
    if (out <= 0) return;
    const place = lerp(nozzle.prevPlace, nozzle.place, alpha);
    drawRail(tools, nozzle.rail, out);
    const aim = aimOf(nozzle.rail);
    const warning = nozzle.phase === "warning";
    const shake = warning ? Math.sin(time * 61) * 2.4 : 0;
    const kick = kicks[nozzle.hand] ?? 0;
    const tip = tipOf(nozzle.rail, place, out);
    const back = TIP + kick * 14;
    tools.add({
      ...{ x: tip.x - aim.x * back - aim.y * shake, y: tip.y - aim.y * back + aim.x * shake },
      ...{ wide: POISON_HALF * NOZZLE_SIZE, high: POISON_HALF * NOZZLE_SIZE, turn: turnOf(aim) },
      frame: POISON_FRAMES.nozzle,
      alpha: clamp(out * 2),
    });
    if (!warning) return;
    // The drops of poison that drip from the mouth while it warns.
    for (let index = 0; index < 3; index++) {
      const part = (time * 1.6 + index / 3) % 1;
      tools.add({
        ...{ x: tip.x + aim.x * (6 + part * 20), y: tip.y + aim.y * (6 + part * 20) },
        ...{ wide: 5 - part * 2, high: 5 - part * 2, frame: POISON_FRAMES.drip },
        alpha: (1 - part) * 0.9,
      });
    }
  };

  /**
   * The ways of the clouds of a spray that comes: rows of soft dots of mist on the floor. The dots come one after the
   * other from the nozzle while it warns, and they pulse pink.
   */
  const drawMarks = (marks: SpriteBatch, state: GameState, nozzle: Nozzle) => {
    if (nozzle.phase !== "warning") return;
    const group = state.wave.poison;
    const spray = group === undefined ? undefined : sprayOf(group, nozzle);
    if (spray === undefined) return;
    const come = clamp((nozzle.ticks * TICK_SECONDS) / POISON.warn);
    const aim = aimOf(spray.rail);
    const reach = POISON.cloud.speed[spray.pattern] / POISON.cloud.drag;
    const places =
      spray.pattern === "sweep"
        ? [0, 1 / 3, 2 / 3, 1].map((part) => lerp(spray.place, spray.to ?? spray.place, part))
        : [spray.place];
    const dots = Math.floor(reach / DOT_GAP);
    for (const place of places)
      for (const angle of anglesOf(spray.pattern)) {
        const way = turned(aim, angle);
        const tip = tipOf(spray.rail, place, 1);
        for (let dot = 1; dot <= dots; dot++) {
          const far = dot / dots;
          const shown = clamp((come * 1.4 - far * 0.9) * 4);
          if (shown <= 0) break;
          const pulse = 0.5 + 0.5 * Math.sin(time * 12 - dot * 0.8);
          const size = (12 + 8 * far) * (0.7 + 0.3 * shown);
          marks.add({
            ...{
              x: tip.x + way.x * dot * DOT_GAP,
              y: tip.y + way.y * dot * DOT_GAP,
              wide: size,
              high: size,
            },
            ...{ frame: POISON_FRAMES.puff, turn: dot * 1.7, alpha: shown * (0.8 + 0.2 * pulse) },
            danger: 0.45 + 0.45 * pulse * come,
          });
        }
      }
  };

  /** A cloud: three soft pictures that turn slowly against each other, and its jet while it is fast. */
  const drawCloud = (
    mist: SpriteBatch,
    control: PestControl,
    cloud: PoisonCloud,
    alpha: number,
  ) => {
    const thick = cloudThickness(control, cloud);
    if (thick <= 0.01) return;
    const x = lerp(cloud.prevX, cloud.x, alpha);
    const y = lerp(cloud.prevY, cloud.y, alpha);
    const radius = cloudRadius(cloud);
    const speed = Math.hypot(cloud.speedX, cloud.speedY);
    if (speed > JET_SPEED) {
      const way = { x: cloud.speedX / speed, y: cloud.speedY / speed };
      const long = 30 + speed * 0.16;
      mist.add({
        ...{ x: x - (way.x * long) / 2, y: y - (way.y * long) / 2 },
        ...{ wide: radius * 0.8, high: long, turn: turnOf(way), frame: POISON_FRAMES.jet },
        alpha: thick * clamp((speed - JET_SPEED) / 200) * 0.8,
      });
    }
    POISON_FRAMES.cloud.forEach((frame, index) => {
      const spin = (index % 2 === 0 ? 1 : -1) * (0.08 + index * 0.03);
      const turn = cloud.phase * 6.3 + index * 2.1 + time * spin;
      const breathe = 1 + 0.05 * Math.sin(time * 1.4 + cloud.phase * 9 + index * 2);
      const size = radius * (1.05 - index * 0.12) * breathe;
      mist.add({
        ...{ x: x + Math.cos(turn) * radius * 0.12, y: y + Math.sin(turn) * radius * 0.1 },
        ...{ wide: size, high: size, turn, frame, alpha: thick * (0.5 - index * 0.07) },
      });
    });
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
      for (const event of events) {
        if (event.type === "pest-poisoned") coughs.push({ x: event.x, y: event.y, age: 0 });
        if (event.type === "sprayer-puff")
          for (const nozzle of control.nozzles) {
            const tip = tipOf(nozzle.rail, nozzle.place, 1);
            if (Math.hypot(tip.x - event.x, tip.y - event.y) < 1) kicks[nozzle.hand] = 1;
          }
      }
      for (const hand of [0, 1]) kicks[hand] = Math.max((kicks[hand] ?? 0) - seconds * 5, 0);
      marks.begin();
      mist.begin();
      tools.begin();
      for (const nozzle of control.nozzles) drawMarks(marks, state, nozzle);
      for (const cloud of control.clouds) drawCloud(mist, control, cloud, alpha);
      coughs = coughs.filter((cough) => {
        cough.age += seconds;
        const part = cough.age / 0.9;
        mist.add({
          ...{ x: cough.x, y: cough.y + 30 * part, wide: 16 + 20 * part, high: 16 + 20 * part },
          ...{ frame: POISON_FRAMES.puff, alpha: clamp(1 - part) * 0.8, turn: cough.age },
        });
        return part < 1;
      });
      for (const nozzle of control.nozzles) drawNozzle(tools, nozzle, alpha);
      marks.end();
      mist.end();
      tools.end();
    },
    reset() {
      coughs = [];
      kicks.fill(0);
    },
    dispose() {
      pictures?.dispose();
    },
  };
}
