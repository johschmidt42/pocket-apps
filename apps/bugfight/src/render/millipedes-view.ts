import { Group } from "three";
import { MILLIPEDE } from "../content/longlegs.ts";
import {
  LEG_PLACES,
  LEG_ROOT,
  legSwing,
  MILLIPEDE_DEATH_SECONDS,
  MILLIPEDE_LEG,
  SEGMENT_BEAD,
  SEGMENT_PORES,
  millipede as figure,
  WAVES_PER_SECOND,
} from "../models/millipede.ts";
import { clamp, ease } from "../models/pose.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { lightAt } from "../sim/lamps.ts";
import { middleOf, spiralRadius } from "../sim/millipede-way.ts";
import { bodyOfSegment } from "../sim/millipedes.ts";
import type { GameState, Millipede, MillipedeBody } from "../sim/state.ts";
import { between } from "./between.ts";
import { createFigureView, type FigureView, type LiveInput } from "./figure-view.ts";
import { createPartBatch } from "./part-batch.ts";
import { createWaterLines, type LinePoint } from "./water-lines.ts";

/**
 * The picture of the millipedes: a string of shiny beads on hundreds of small legs that move in waves. The beads, the legs
 * and the pores are one batch each (`part-batch.ts`), so a wall of 60 segments costs a few draw calls. Each head is a figure
 * of its own (`models/millipede.ts`). When a millipede dies, its string of beads breaks: they roll away.
 */
export type MillipedesView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The most segments that live or roll away at the same time. */
const MOST = 110;
/** Among the figures: a millipede lies on the floor, so most of the others are in front of it. */
const DEPTH = -40;
/** A bead that rolls away: for this long, and this fast at its start. */
const ROLL_SECONDS = 0.75;
const ROLL_SPEED = 260;
const FLASH_SECONDS = 0.14;

/** The figure of a head shows no segments behind it: they are in the batches. */
const HEAD_ALONE: LiveInput & { follower: boolean } = {
  lean: [0, 0],
  look: [0, 0],
  spots: 0,
  follower: false,
};

/** A bead out of the broken string. */
type Bead = { x: number; y: number; turn: number; wayX: number; wayY: number; seconds: number };

/** A head that died: its figure plays its last motion. */
type Fallen = { view: FigureView; seconds: number };

export function createMillipedesView(): MillipedesView {
  const object = new Group();
  object.name = "millipedes";
  object.position.z = DEPTH;
  const beads = createPartBatch({
    name: "millipede-beads",
    part: SEGMENT_BEAD,
    most: MOST,
    shine: 0.8,
    detail: 2,
  });
  const legs = createPartBatch({ name: "millipede-legs", part: MILLIPEDE_LEG, most: MOST * 4 });
  const pores = createPartBatch({
    name: "millipede-pores",
    part: SEGMENT_PORES,
    most: MOST,
    flat: true,
  });
  const marks = createWaterLines("millipede-marks", 220);
  marks.object.position.z = 60;
  object.add(legs.object, beads.object, pores.object, marks.object);

  let time = 0;
  const heads = new Map<number, FigureView>();
  let fallen: Fallen[] = [];
  let rolling: Bead[] = [];
  const flashes = new Map<number, number>();
  /** The waves of the legs that passed, for each body: they run faster while it winds itself up. */
  const steps = new Map<number, number>();
  /** The last place of each segment, for the beads of the dead ones. */
  const seen = new Map<number, { x: number; y: number; turn: number }>();

  /** How near the spray is, from 0 to 1: the pores glow, then they stay bright while it sprays. */
  const strain = (body: MillipedeBody | undefined): number => {
    if (body === undefined) return 0;
    if (body.mode === "rolling")
      return 0.35 * clamp(body.modeTicks / ticksOf(MILLIPEDE.spiral.rollSeconds), 0, 1) ** 2;
    if (body.mode !== "spraying") return 0;
    return 0.35 + 0.65 * ease(body.modeTicks / ticksOf(MILLIPEDE.spiral.swellSeconds));
  };

  const drawSegment = (
    state: GameState,
    segment: Millipede,
    body: MillipedeBody | undefined,
    alpha: number,
  ) => {
    const at = between(segment, alpha);
    const turn = Math.atan2(segment.aimY, segment.aimX) - Math.PI / 2;
    const place = segment.behind / MILLIPEDE.spacing;
    seen.set(segment.id, { ...at, turn });
    const dark =
      state.wave.lamps === undefined
        ? 0
        : state.wave.lamps.dark * (1 - lightAt(state, at.x, at.y)) * 0.8;
    const flash = clamp((flashes.get(segment.id) ?? 0) / FLASH_SECONDS, 0, 1);
    const bursts = segment.state === "bursting";
    const full = strain(body);
    const swell = 1 + 0.1 * full + 0.04 * full * Math.sin(time * 20 - place * 0.7);
    // A bead in the crawl breathes a little, one after the other.
    const breath = bursts ? 1 : swell + 0.02 * Math.sin(time * 4 - place * 0.9);
    // The front ones lie over the ones behind them.
    const z = -place * 0.9;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    beads.add({ ...at, z, turn, size: breath, dark, flash });
    if (full > 0.05)
      pores.add({ ...at, z: z + 1, turn, size: [1, 1, 1], flash: Math.max(full - 0.5, 0) * 0.35 });
    const waves = steps.get(segment.body) ?? 0;
    // Rolled up, only the legs at the rim of the disc look out: the player sees the turns of the spiral.
    const curled = segment.state === "curled" && body !== undefined;
    const rim = curled && segment.behind > body.wound - 2 * Math.PI * spiralRadius(body.wound);
    for (const along of LEG_PLACES) {
      for (const side of [1, -1] as const) {
        if (curled && !(rim && side === body.curl)) continue;
        const { turn: swing, long } = legSwing(segment.behind - along, waves, side);
        const outX = side * LEG_ROOT.side;
        legs.add({
          x: at.x + outX * cos - along * sin,
          y: at.y + outX * sin + along * cos,
          z: z + LEG_ROOT.under,
          turn: turn + side * swing,
          over: side === -1,
          size: [long * (bursts ? 0.7 : 1), 1, 1],
          dark,
          flash: flash * 0.3,
        });
      }
    }
  };

  const drawHead = (
    state: GameState,
    head: Millipede,
    body: MillipedeBody | undefined,
    alpha: number,
    seconds: number,
  ) => {
    let view = heads.get(head.id);
    if (view === undefined) {
      view = createFigureView(figure, head.id * 0.37);
      heads.set(head.id, view);
      object.add(view.object);
    }
    const wanted = body?.mode === "spraying" ? "spray" : head.state === "curled" ? "roll" : "hover";
    const now = view.motion();
    if (flashes.get(head.id) === FLASH_SECONDS && wanted === "hover" && now !== "hit")
      view.play("hit");
    else if (now !== wanted && now !== "hit") view.play(wanted);
    view.update(seconds, HEAD_ALONE);
    const at = between(head, alpha);
    view.object.position.set(at.x, at.y, 6);
    view.object.rotation.z = Math.atan2(head.aimY, head.aimX) - Math.PI / 2;
    if (state.wave.lamps !== undefined)
      view.shade(state.wave.lamps.dark * (1 - lightAt(state, at.x, at.y)));
  };

  /** The open middle of a spiral: a light blue ring that closes on the head again and again. Blue is good for Seven. */
  const drawMiddle = (body: MillipedeBody) => {
    if (body.mode !== "spraying") return;
    const middle = middleOf(body);
    const shown = ease(body.modeTicks / ticksOf(0.4));
    const beat = (body.modeTicks * TICK_SECONDS * 1.25) % 1;
    const radius = 62 - 30 * ease(beat);
    const clear = shown * 0.85 * Math.sin(Math.PI * Math.min(beat * 1.15, 1));
    for (let part = 0; part < 4; part++) {
      const points: LinePoint[] = [];
      for (let step = 0; step <= 8; step++) {
        const angle = ((part + 0.14 + (step / 8) * 0.72) / 4) * 2 * Math.PI + time * 0.7;
        const wide = Math.sin((Math.PI * step) / 8);
        points.push({
          x: middle.x + Math.cos(angle) * radius,
          y: middle.y + Math.sin(angle) * radius,
          half: 0.8 + 3.4 * wide,
          color: [0.35, 0.8, 1.2, clear],
        });
      }
      marks.line(points);
    }
  };

  const fall = (event: Extract<SimEvent, { type: "enemy-died" }>) => {
    const last = seen.get(event.id) ?? { x: event.x, y: event.y, turn: 0 };
    seen.delete(event.id);
    const head = heads.get(event.id);
    if (head !== undefined) {
      heads.delete(event.id);
      head.play("death");
      fallen.push({ view: head, seconds: 0 });
      return;
    }
    // It rolls to one side of the string, the next one to the other side.
    const side = event.id % 2 === 0 ? 1 : -1;
    const spread = last.turn + side * (0.35 + 0.5 * Math.sin(event.id * 2.7));
    rolling.push({
      x: last.x,
      y: last.y,
      turn: last.turn,
      wayX: Math.cos(spread) * side * ROLL_SPEED,
      wayY: Math.sin(spread) * side * ROLL_SPEED,
      seconds: 0,
    });
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      for (const [id, left] of flashes) {
        if (left <= 0) flashes.delete(id);
        else flashes.set(id, left - seconds);
      }
      for (const event of events) {
        if (event.type === "enemy-hit" && event.kind === "millipede")
          flashes.set(event.id, FLASH_SECONDS);
        if (event.type === "enemy-died" && event.kind === "millipede") fall(event);
      }
      const { bodies } = state.attacks.millipede;
      for (const body of bodies) {
        const pace = body.mode === "rolling" || body.mode === "unrolling" ? 1.9 : 1;
        const still = body.mode === "spraying" ? 0 : pace;
        steps.set(body.id, (steps.get(body.id) ?? 0) + seconds * WAVES_PER_SECOND * still);
      }

      beads.begin();
      legs.begin();
      pores.begin();
      marks.begin();
      for (const enemy of state.enemies) {
        if (enemy.kind !== "millipede" || enemy.state === "waiting") continue;
        const body = bodyOfSegment(state, enemy);
        if (enemy.head) drawHead(state, enemy, body, alpha, seconds);
        else drawSegment(state, enemy, body, alpha);
      }
      for (const body of bodies) drawMiddle(body);

      rolling = rolling.filter((bead) => bead.seconds < ROLL_SECONDS);
      for (const bead of rolling) {
        bead.seconds += seconds;
        const part = bead.seconds / ROLL_SECONDS;
        // It hops two times, slower and slower, and gets small.
        const hop = Math.abs(Math.sin(part * Math.PI * 2)) * (1 - part);
        bead.x += bead.wayX * seconds * (1 - part);
        bead.y += bead.wayY * seconds * (1 - part);
        const pop = 1 + 0.3 * Math.max(1 - bead.seconds / 0.1, 0);
        beads.add({
          x: bead.x,
          y: bead.y + hop * 22,
          z: 20,
          turn: bead.turn + part * 5,
          size: pop * (1 + 0.16 * hop) * (1 - ease((part - 0.55) / 0.45)),
          flash: Math.max(1 - bead.seconds / 0.12, 0),
        });
      }
      beads.end();
      legs.end();
      pores.end();
      marks.end();

      fallen = fallen.filter((head) => {
        head.seconds += seconds;
        if (head.seconds >= MILLIPEDE_DEATH_SECONDS) {
          object.remove(head.view.object);
          head.view.dispose();
          return false;
        }
        const { x, y, z } = head.view.object.position;
        const turn = head.view.object.rotation.z;
        head.view.update(seconds, HEAD_ALONE);
        head.view.object.position.set(x, y, z);
        head.view.object.rotation.z = turn;
        return true;
      });
    },
    reset() {
      for (const view of [...heads.values(), ...fallen.map((head) => head.view)]) {
        object.remove(view.object);
        view.dispose();
      }
      heads.clear();
      fallen = [];
      rolling = [];
      flashes.clear();
      steps.clear();
      seen.clear();
    },
    dispose() {
      for (const view of [...heads.values(), ...fallen.map((head) => head.view)]) view.dispose();
      for (const part of [beads, legs, pores, marks]) part.dispose();
    },
  };
}
