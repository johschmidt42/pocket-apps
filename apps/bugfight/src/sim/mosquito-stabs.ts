import { GIANT_MOSQUITO as BOSS, LILY_PAD, WATER_MOON } from "../content/giantmosquito.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import {
  PLAYER_HIT_RADIUS,
  type GameState,
  type GiantMosquito,
  type LilyPad,
  type NeedleMark,
} from "./state.ts";

/**
 * The marks of the needle of the giant mosquito (`giantmosquito.ts`) and the leaves of the water lilies. A mark shows on
 * the water before each stab. Where it strikes, it hurts for a moment. A stab into a leaf sticks in it.
 */

/** A mark stays this long after its strike: the view fades it out. */
const FADE_SECONDS = 0.3;
/** Two leaves keep this distance. */
const PAD_APART = LILY_PAD.radius * 2 + 60;

/** A new mark on the water: her needle strikes there after `seconds`. */
export function pushMark(
  boss: GiantMosquito,
  at: Point,
  seconds: number,
  kind: NeedleMark["kind"],
  slot = 0,
): void {
  boss.marks.push({ x: at.x, y: at.y, ticks: 0, at: ticksOf(seconds), kind, slot });
}

/** The ticks until this mark strikes: 0 and less, when it struck. */
export function ticksLeft(mark: NeedleMark): number {
  return mark.at - mark.ticks;
}

/** True while the needle is in the water at this mark: it hurts. */
export function isStriking(mark: NeedleMark): boolean {
  const left = ticksLeft(mark);
  return left <= 0 && left > -ticksOf(BOSS.stab.strikeSeconds);
}

/** The marks for one tick. A mark that struck makes a splash, or a hole in a leaf, and fades out. */
export function moveMarks(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  for (const mark of boss.marks) {
    mark.ticks += 1;
    if (mark.ticks !== mark.at) continue;
    const pad = padAt(boss, mark);
    if (pad !== undefined && mark.kind !== "stab") sinkPad(pad, mark);
    events.push({ type: "giant-mosquito-stab", x: mark.x, y: mark.y, kind: mark.kind });
    if (pad !== undefined) continue;
    const size = mark.kind === "stitch" ? 0.7 : 1.3;
    events.push({ type: "water-ring", x: mark.x, y: mark.y, size });
    if (mark.kind !== "stitch") spit(state, mark, BOSS.phases[boss.phase].spit);
  }
  boss.marks = boss.marks.filter((mark) => ticksLeft(mark) > -ticksOf(FADE_SECONDS));
}

/** The drops of her spit: a star around a stab. Seven is in the middle between two of them. */
function spit(state: GameState, at: Point, count: number): void {
  const { speed, radius } = BOSS.spit;
  const { player } = state;
  const gap = (2 * Math.PI) / Math.max(count, 1);
  const first = Math.atan2(player.y - at.y, player.x - at.x) + gap / 2;
  for (let index = 0; index < count; index++) {
    const angle = first + index * gap;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    const x = at.x + way.x * BOSS.stab.radius;
    const y = at.y + way.y * BOSS.stab.radius;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: way.x * speed,
      speedY: way.y * speed,
      radius,
    });
  }
}

/** True if her needle strikes Seven at one of its marks now. */
export function marksHurt(boss: GiantMosquito, { x, y }: Point): boolean {
  return boss.marks.some(
    (mark) =>
      isStriking(mark) && Math.hypot(x - mark.x, y - mark.y) < BOSS.stab.radius + PLAYER_HIT_RADIUS,
  );
}

/** The leaf at this place, if there is one that still swims. */
export function padAt(boss: GiantMosquito, { x, y }: Point): LilyPad | undefined {
  return boss.pads.find(
    (pad) =>
      pad.sinkTicks === 0 &&
      pad.hole === null &&
      pad.ticks >= ticksOf(LILY_PAD.growSeconds) &&
      Math.hypot(pad.x - x, pad.y - y) < LILY_PAD.radius,
  );
}

/** Her needle makes a hole in the leaf. The leaf holds still while the needle is in it. */
export function pierce(pad: LilyPad, at: Point): void {
  pad.hole = { x: at.x - pad.x, y: at.y - pad.y };
}

/** Her needle tears the leaf: it sinks. */
export function sinkPad(pad: LilyPad, at: Point): void {
  pierce(pad, at);
  pad.sinkTicks = 1;
}

/** Her needle comes free: the leaf with the hole sinks. */
export function freePads(boss: GiantMosquito): void {
  for (const pad of boss.pads) if (pad.hole !== null && pad.sinkTicks === 0) pad.sinkTicks = 1;
}

/** How far a leaf is up at the surface: it comes up out of the deep and sinks back, from 0 to 1. */
export function padUp(pad: LilyPad): number {
  return (
    smooth((pad.ticks * TICK_SECONDS) / LILY_PAD.growSeconds) *
    (1 - smooth((pad.sinkTicks * TICK_SECONDS) / LILY_PAD.sinkSeconds))
  );
}

/** A place for the next leaf, far from the others and not in the moon. Null: no luck, the next try comes soon. */
function newPlace(state: GameState, boss: GiantMosquito): Point | null {
  const wide = FIELD.width / 2 - LILY_PAD.edge;
  for (let tried = 0; tried < 6; tried++) {
    const x = (random(state) * 2 - 1) * (wide - 60);
    const y = LILY_PAD.low + random(state) * (LILY_PAD.high - LILY_PAD.low);
    const free =
      boss.pads.every((pad) => Math.hypot(pad.x - x, pad.y - y) > PAD_APART) &&
      Math.hypot(x - WATER_MOON.x, y - WATER_MOON.y) > WATER_MOON.radius + 20;
    if (free) return { x, y };
  }
  return null;
}

/**
 * The leaves for one tick: they come up out of the deep, drift to the side and sink at the edge. `count` leaves swim at the
 * same time.
 */
export function movePads(state: GameState, boss: GiantMosquito, count: number): void {
  for (const pad of boss.pads) {
    pad.ticks += 1;
    if (pad.sinkTicks > 0) pad.sinkTicks += 1;
    // A leaf with her needle in it holds still until she is free.
    else if (Math.abs(pad.x + pad.speedX) > FIELD.width / 2 - LILY_PAD.edge) pad.sinkTicks = 1;
    if (pad.hole === null) pad.x += pad.speedX * TICK_SECONDS;
  }
  boss.pads = boss.pads.filter((pad) => pad.sinkTicks * TICK_SECONDS < LILY_PAD.sinkSeconds);
  boss.padTicks = Math.max(boss.padTicks - 1, 0);
  if (boss.padTicks > 0 || boss.pads.filter((pad) => pad.sinkTicks === 0).length >= count) return;
  const place = newPlace(state, boss);
  boss.padTicks = ticksOf(place === null ? 0.25 : LILY_PAD.nextSeconds);
  if (place === null) return;
  boss.padCount += 1;
  boss.pads.push({
    id: boss.padCount,
    ...place,
    speedX: (place.x > 0 ? -1 : 1) * LILY_PAD.speed,
    ticks: 0,
    sinkTicks: 0,
    hole: null,
  });
}

/**
 * The direction in which her needle strikes at a place (a unit vector): down from over it. High in the field there is no
 * room over it: then she strikes from the side.
 */
export function strikeWay(at: Point): Point {
  const turn = smooth((at.y + 80) / 330) * 1.45;
  const side = at.x > 0 ? 1 : -1;
  return { x: side * Math.sin(turn), y: -Math.cos(turn) };
}

/** Her middle at this distance from a place, in the way of her needle. */
export function before(at: Point, way: Point, distance: number): Point {
  return { x: at.x - way.x * distance, y: at.y - way.y * distance };
}

/** The mark follows Seven for one tick, but not out of the field. */
export function followSeven(mark: NeedleMark, player: Point): void {
  const step = BOSS.stab.follow * TICK_SECONDS;
  const dx = player.x - mark.x;
  const dy = player.y - mark.y;
  const far = Math.hypot(dx, dy);
  const part = far > step ? step / far : 1;
  mark.x = clamp(mark.x + dx * part, -FIELD.width / 2 + 30, FIELD.width / 2 - 30);
  mark.y = clamp(mark.y + dy * part, -FIELD.height / 2 + 30, FIELD.height / 2 - 30);
}

/** One stitch of her seams: its place, and the seconds after the first one. */
export type Stitch = Point & { after: number };

/**
 * The stitches of a pattern of her seams, in their order: the needle goes to and fro, from one row to the next one. `across`:
 * the rows run from side to side, else down. One row goes through the place of Seven.
 */
export function seamOf(player: Point, across: boolean): Stitch[] {
  const { apart, stitch, speed, turnSeconds } = BOSS.seams;
  const along = (across ? FIELD.width : FIELD.height) / 2 - 30;
  const side = (across ? FIELD.height : FIELD.width) / 2 - 20;
  const gap = across ? apart.across : apart.down;
  const own = across ? player.y : player.x;
  const first = own - Math.floor((own + side) / gap) * gap;
  const stitches: Stitch[] = [];
  const perRow = Math.floor((2 * along) / stitch);
  for (let row = 0; first + row * gap <= side; row++) {
    const rowAt = first + row * gap;
    for (let index = 0; index <= perRow; index++) {
      const way = row % 2 === 0 ? 1 : -1;
      const at = way * (along - (index * 2 * along) / perRow);
      const after =
        row * ((2 * along) / speed + turnSeconds) + (index * 2 * along) / perRow / speed;
      stitches.push(across ? { x: -at, y: rowAt, after } : { x: rowAt, y: at, after });
    }
  }
  // Across, she starts at the top.
  if (across) {
    const last = Math.max(...stitches.map(({ y }) => y));
    const least = Math.min(...stitches.map(({ y }) => y));
    return stitches.map((each) => ({ ...each, y: last + least - each.y }));
  }
  return stitches;
}
