import { HARVESTMAN as BOSS } from "../content/harvestman.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { random } from "./random.ts";
import type {
  GameState,
  Harvestman,
  HarvestmanLeg,
  HarvestmanLostLeg,
  HarvestmanStep,
  HarvestmanSweep,
} from "./state.ts";

/**
 * The legs of the harvestman (`harvestman.ts`): their places at rest, their steps and stamps, the sweep of a leg that
 * lies low, and the legs that broke off. `harvestman-feet.ts` makes a target of each foot. The view draws the legs from
 * its body over the knees to the feet (`render/harvestman-legs-view.ts`).
 */

/** The pairs of legs. */
const ROWS = BOSS.legs.rest.length;
/** The number of its legs at the start. */
export const LEG_COUNT = ROWS * 2;

/** The legs at the start of its entrance: grass stems at the sides of the field. */
export function newLegs(): HarvestmanLeg[] {
  const { left, right } = BOSS.entrance.stems;
  return right.flatMap((place, row) => {
    const other = left[row] ?? { x: -place.x, y: place.y };
    const leg = (side: 1 | -1, { x, y }: Point): HarvestmanLeg => ({
      row,
      side,
      x,
      y,
      lift: 0,
      step: null,
      landedTicks: ticksOf(10),
      reach: 0,
      hurt: 0,
      lost: null,
    });
    return [leg(1, place), leg(-1, other)];
  });
}

/** The legs that it still has. */
export function livingLegs(boss: Harvestman): HarvestmanLeg[] {
  return boss.legs.filter(({ lost }) => lost === null);
}

/** A place in the field for a foot: not at the very edge. */
function inField({ x, y }: Point): Point {
  const edge = 26;
  return {
    x: clamp(x, edge - FIELD.width / 2, FIELD.width / 2 - edge),
    y: clamp(y, edge - FIELD.height / 2, FIELD.height / 2 - edge),
  };
}

/**
 * The place of its foot at rest, when its body is at `body`. The legs that a side still has share the whole side: with
 * two legs left, one stands in front and one at the back.
 */
export function restPlace(boss: Harvestman, leg: HarvestmanLeg, body: Point): Point {
  const mates = livingLegs(boss).filter(({ side }) => side === leg.side);
  const rank = Math.max(mates.indexOf(leg), 0);
  const margin = mates.length > 2 ? 0 : 0.35;
  const last = ROWS - 1;
  const at =
    mates.length < 2 ? last / 2 : margin + (rank * (last - 2 * margin)) / (mates.length - 1);
  const index = Math.min(Math.floor(at), last - 1);
  const from = BOSS.legs.rest[index] ?? { x: 0, y: 0 };
  const to = BOSS.legs.rest[index + 1] ?? from;
  const part = at - index;
  return {
    x: body.x + leg.side * (from.x + (to.x - from.x) * part),
    y: body.y + from.y + (to.y - from.y) * part,
  };
}

/** True if the leg can start a step now: it stands, and it does not sweep. */
export function isFree(boss: Harvestman, leg: HarvestmanLeg): boolean {
  return leg.lost === null && leg.step === null && sweepOf(boss, leg) === undefined;
}

/** The sweep of a leg now, or `undefined`. */
export function sweepOf(boss: Harvestman, leg: HarvestmanLeg): HarvestmanSweep | undefined {
  return boss.sweeps.find((sweep) => boss.legs[sweep.leg] === leg);
}

/** Its foot starts a step to a place. `waitSeconds`: it lifts a little later. */
export function startStep(
  leg: HarvestmanLeg,
  to: Point,
  options: {
    warnSeconds: number;
    reach: number;
    followSeconds?: number;
    aside?: number;
    waitSeconds?: number;
  },
): void {
  const place = inField(to);
  leg.step = {
    fromX: leg.x,
    fromY: leg.y,
    toX: place.x,
    toY: place.y,
    ticks: -ticksOf(options.waitSeconds ?? 0),
    warnTicks: ticksOf(options.warnSeconds),
    followTicks: ticksOf(options.followSeconds ?? 0),
    aside: options.aside ?? 0,
    reach: options.reach,
  };
}

/** The feet that are away from their places at rest step back, one a little after the other. */
export function stepHome(boss: Harvestman, body: Point): void {
  const { slack, warnSeconds, reach, apartSeconds } = BOSS.step;
  let waiting = 0;
  // First the legs of the one set, then the legs of the other one: no two neighbors lift at the same time.
  const order = livingLegs(boss).sort((a, b) => setOf(a) - setOf(b));
  for (const leg of order) {
    const home = restPlace(boss, leg, body);
    if (!isFree(boss, leg) || Math.hypot(home.x - leg.x, home.y - leg.y) < slack) continue;
    startStep(leg, home, { warnSeconds, reach, waitSeconds: waiting * apartSeconds });
    waiting += 1;
  }
}

/** The legs walk in two sets that take turns: each leg is in the other set than its neighbors. */
export function setOf(leg: HarvestmanLeg): 0 | 1 {
  return (leg.row + (leg.side === 1 ? 0 : 1)) % 2 === 0 ? 0 : 1;
}

/** A foot goes up in this time. */
const LIFT_SECONDS = 0.22;

/** The step of a leg for one tick. */
function moveStep(
  state: GameState,
  leg: HarvestmanLeg,
  step: HarvestmanStep,
  events: SimEvent[],
): void {
  step.ticks += 1;
  if (step.ticks < 0) return;
  if (step.followTicks > 0 && step.ticks <= step.followTicks) {
    const to = inField({ x: state.player.x + step.aside, y: state.player.y });
    step.toX = to.x;
    step.toY = to.y;
  }
  const way = smooth(step.ticks / (step.warnTicks * 0.75));
  leg.x = step.fromX + (step.toX - step.fromX) * way;
  leg.y = step.fromY + (step.toY - step.fromY) * way;
  const falls = (step.ticks - step.warnTicks) / ticksOf(BOSS.step.dropSeconds);
  leg.lift = falls <= 0 ? smooth(step.ticks / ticksOf(LIFT_SECONDS)) : Math.max(1 - falls ** 2, 0);
  if (falls < 1) return;
  leg.step = null;
  leg.lift = 0;
  leg.landedTicks = 0;
  leg.reach = step.reach;
  const type = step.reach > BOSS.step.reach ? "harvestman-stamp" : "harvestman-step";
  events.push({ type, x: leg.x, y: leg.y });
}

/** All legs for one tick: their steps, their sweeps, and the legs that lie on the ground. */
export function moveLegs(state: GameState, boss: Harvestman, events: SimEvent[]): void {
  for (const leg of boss.legs) {
    leg.landedTicks += 1;
    if (leg.lost !== null) moveLost(state, leg.lost, events);
    else if (leg.step !== null) moveStep(state, leg, leg.step, events);
  }
  for (const sweep of boss.sweeps) moveSweep(boss, sweep, events);
  const most = ticksOf(BOSS.sweep.warnSeconds + BOSS.sweep.seconds);
  boss.sweeps = boss.sweeps.filter(({ ticks }) => ticks < most);
}

/** A mark on the ground: a foot comes down here. `part` of the warning is over, and `fixed`: it does not move any more. */
export type StampMark = Circle & { part: number; fixed: boolean };

/** The marks of all feet that come down now. */
export function stampMarks(boss: Harvestman): StampMark[] {
  return boss.legs.flatMap(({ step }) =>
    step === null || step.ticks < 0
      ? []
      : [
          {
            x: step.toX,
            y: step.toY,
            radius: step.reach,
            part: clamp(step.ticks / step.warnTicks, 0, 1),
            fixed: step.ticks > step.followTicks,
          },
        ],
  );
}

/**
 * It starts a sweep with its longest leg at `side`: the leg swings from this side over the bottom of the field to the
 * other one. The band goes through the place of Seven.
 */
export function startSweep(state: GameState, boss: Harvestman, side: 1 | -1): boolean {
  const { nearest, farthest, half } = BOSS.sweep;
  const free = livingLegs(boss).filter((leg) => isFree(boss, leg));
  // The second pair are its feelers, its longest legs.
  const reaching = (leg: HarvestmanLeg) =>
    (leg.side === side ? 0 : 10) + Math.abs(leg.row - 1) + (leg.row === 0 ? 0.5 : 0);
  const leg = free.sort((a, b) => reaching(a) - reaching(b))[0];
  if (leg === undefined) return false;
  const { player } = state;
  const middle = clamp(Math.hypot(player.x - boss.x, player.y - boss.y), nearest, farthest);
  const slant = 0.12;
  boss.sweeps.push({
    leg: boss.legs.indexOf(leg),
    x: boss.x,
    y: boss.y,
    fromAngle: side === 1 ? slant : -Math.PI - slant,
    toAngle: side === 1 ? -Math.PI - slant : slant,
    inner: middle - half,
    outer: middle + half,
    ticks: 0,
  });
  return true;
}

/** The part of the warning of a sweep that is over, from 0 to 1, and the part of its way. */
export function sweepParts({ ticks }: HarvestmanSweep): { warned: number; swept: number } {
  const { warnSeconds, seconds } = BOSS.sweep;
  return {
    warned: clamp(ticks / ticksOf(warnSeconds), 0, 1),
    swept: clamp((ticks - ticksOf(warnSeconds)) / ticksOf(seconds), 0, 1),
  };
}

/** The angle of the leg in its sweep now: it speeds up, and it brakes at the end. */
export function sweepAngle(sweep: HarvestmanSweep): number {
  const { swept } = sweepParts(sweep);
  return sweep.fromAngle + (sweep.toAngle - sweep.fromAngle) * smooth(swept);
}

/** A point of a sweep: at this distance from its middle, at its angle now. */
export function sweepPoint(sweep: HarvestmanSweep, distance: number): Point {
  const angle = sweepAngle(sweep);
  return { x: sweep.x + Math.cos(angle) * distance, y: sweep.y + Math.sin(angle) * distance };
}

/** A sweep for one tick: first the leg goes to its start, stretches out and lies down, then it runs. */
function moveSweep(boss: Harvestman, sweep: HarvestmanSweep, events: SimEvent[]): void {
  const leg = boss.legs[sweep.leg];
  sweep.ticks += 1;
  if (leg === undefined) return;
  const { warned } = sweepParts(sweep);
  const at = sweepPoint(sweep, sweep.outer);
  const near = warned >= 0.5 ? 1 : 0.07;
  leg.x += (at.x - leg.x) * near;
  leg.y += (at.y - leg.y) * near;
  leg.lift = warned < 0.5 ? smooth(warned / 0.15) : 1 - smooth((warned - 0.5) / 0.4);
  if (sweep.ticks === ticksOf(BOSS.sweep.warnSeconds))
    events.push({ type: "harvestman-sweep", x: at.x, y: at.y });
}

/** The circles of a thing as long as a line: they hurt Seven. */
function circlesOn(from: Point, to: Point, thick: number): Circle[] {
  const count = Math.max(Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (thick * 1.2)), 1);
  return Array.from({ length: count + 1 }, (_, index) => ({
    x: from.x + ((to.x - from.x) * index) / count,
    y: from.y + ((to.y - from.y) * index) / count,
    radius: thick,
  }));
}

/** The circles of the low end of a leg in its sweep. Empty before it runs. */
export function sweepCircles(sweep: HarvestmanSweep): Circle[] {
  if (sweepParts(sweep).warned < 1) return [];
  return circlesOn(
    sweepPoint(sweep, sweep.inner),
    sweepPoint(sweep, sweep.outer),
    BOSS.sweep.thick,
  );
}

/** The legs that it should have with this part of its life. */
export function legsOf(life: number): number {
  return LEG_COUNT - BOSS.legs.breaksAt.filter((at) => life <= at).length;
}

/** Keeps the middle of a lost leg in the part of the field where Seven flies. */
function lostPlace({ x, y }: Point): Point {
  return { x: clamp(x, -640, 640), y: clamp(y, -345, 90) };
}

/** A leg breaks off: the one that took the most damage, but two legs stay on each side. */
export function breakLeg(boss: Harvestman, events: SimEvent[]): void {
  const living = livingLegs(boss);
  const mates = (side: number) => living.filter((leg) => leg.side === side).length;
  const leg = living
    .filter(({ side }) => mates(side) > BOSS.legs.leastPerSide)
    .sort((a, b) => b.hurt - a.hurt || a.row - b.row)[0];
  if (leg === undefined) return;
  boss.sweeps = boss.sweeps.filter((sweep) => boss.legs[sweep.leg] !== leg);
  const angle = Math.atan2(leg.y - boss.y, leg.x - boss.x);
  const back = BOSS.lost.length * 0.4;
  const at = lostPlace({ x: leg.x - Math.cos(angle) * back, y: leg.y - Math.sin(angle) * back });
  leg.step = null;
  leg.lift = 0;
  leg.lost = {
    ...at,
    angle,
    fromX: at.x,
    fromY: at.y,
    fromAngle: angle,
    toX: at.x,
    toY: at.y,
    toAngle: angle,
    ticks: 0,
  };
  events.push({ type: "harvestman-break", x: leg.x, y: leg.y });
}

/** What a lost leg does now: it falls, it trembles before its next jerk, it jerks, or it lies still. */
export type LostMoment =
  { doing: "falling" | "trembling" | "jerking" | "still"; part: number } | { doing: "gone" };

/** What a lost leg does at this moment, and the part of it that is over. */
export function lostMoment({ ticks }: HarvestmanLostLeg): LostMoment {
  const { fallSeconds, twitchSeconds, everySeconds, tellSeconds, jerkSeconds, stillSeconds } =
    BOSS.lost;
  const fall = ticksOf(fallSeconds);
  if (ticks < fall) return { doing: "falling", part: ticks / fall };
  const since = ticks - fall;
  const rounds = Math.floor(ticksOf(twitchSeconds) / ticksOf(everySeconds));
  const twitching = rounds * ticksOf(everySeconds);
  if (since >= twitching) {
    const part = (since - twitching) / ticksOf(stillSeconds);
    return part >= 1 ? { doing: "gone" } : { doing: "still", part };
  }
  const now = since % ticksOf(everySeconds);
  if (now < ticksOf(tellSeconds)) return { doing: "trembling", part: now / ticksOf(tellSeconds) };
  return {
    doing: "jerking",
    part: clamp((now - ticksOf(tellSeconds)) / ticksOf(jerkSeconds), 0, 1),
  };
}

/** A lost leg for one tick. At the start of each tremble, its next place is fixed: the mark shows it. */
function moveLost(state: GameState, lost: HarvestmanLostLeg, events: SimEvent[]): void {
  lost.ticks += 1;
  const moment = lostMoment(lost);
  if (moment.doing === "trembling" && moment.part === 0) {
    const { jump, turn } = BOSS.lost;
    lost.fromX = lost.x;
    lost.fromY = lost.y;
    lost.fromAngle = lost.angle;
    const way = random(state) * 2 * Math.PI;
    const far = jump * (0.4 + 0.6 * random(state));
    const to = lostPlace({ x: lost.x + Math.cos(way) * far, y: lost.y + Math.sin(way) * far });
    lost.toX = to.x;
    lost.toY = to.y;
    const side = random(state) < 0.5 ? -1 : 1;
    lost.toAngle = lost.angle + side * turn * (0.45 + 0.55 * random(state));
  }
  if (moment.doing !== "jerking") return;
  if (moment.part === 0) events.push({ type: "harvestman-twitch", x: lost.x, y: lost.y });
  const part = smooth(moment.part);
  lost.x = lost.fromX + (lost.toX - lost.fromX) * part;
  lost.y = lost.fromY + (lost.toY - lost.fromY) * part;
  lost.angle = lost.fromAngle + (lost.toAngle - lost.fromAngle) * part;
}

/** The two ends of a leg that lies on the ground: its broken end and its foot. */
export function lostEnds({ x, y, angle }: Point & { angle: number }): { root: Point; foot: Point } {
  const dx = (Math.cos(angle) * BOSS.lost.length) / 2;
  const dy = (Math.sin(angle) * BOSS.lost.length) / 2;
  return { root: { x: x - dx, y: y - dy }, foot: { x: x + dx, y: y + dy } };
}

/** The circles of a lost leg that still twitches. Empty while it falls, and when it lies still. */
export function lostCircles(lost: HarvestmanLostLeg): Circle[] {
  const { doing } = lostMoment(lost);
  if (doing !== "trembling" && doing !== "jerking") return [];
  const { root, foot } = lostEnds(lost);
  return circlesOn(root, foot, BOSS.lost.thick);
}
