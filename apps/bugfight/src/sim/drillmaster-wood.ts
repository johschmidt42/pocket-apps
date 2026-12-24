import { DRILLMASTER as BOSS } from "../content/drillmaster.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { pushDrop, pushFan } from "./dragonfly-body.ts";
import {
  canJam,
  drillAfter,
  drillmasterOf,
  drillPhase,
  holeNear,
  openHoles,
} from "./drillmaster-body.ts";
import { grubsOf } from "./drillmaster-things.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Drillmaster, DrillSeam, GameState, Side } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The Drillmaster in the wood (`drillmaster.ts`): his holes, the way of his drill under the bark, the hunt of its tip, the
 * seams, how he comes out, and the stone in a hole that jams his drill.
 */

/** The cracks on his way show for this time. */
export const TRACK_SECONDS = 2.6;
/** The cracks lie this far apart. */
const TRACK_GAP = 30;

/** The holes and the cracks get older. A hole that is full of resin is gone. */
export function ageWood(boss: Drillmaster): void {
  for (const hole of boss.holes) {
    hole.ticks += 1;
    if (hole.closing > 0) hole.closing += 1;
  }
  const closed = ticksOf(BOSS.holes.closeSeconds);
  boss.holes = boss.holes.filter((hole) => hole.closing <= closed);
  for (const track of boss.tracks) track.ticks += 1;
  boss.tracks = boss.tracks.filter((track) => track.ticks < ticksOf(TRACK_SECONDS));
}

/** A new hole at this place. If there are too many, resin closes the oldest one. */
export function openHole(boss: Drillmaster, at: Point): void {
  const same = holeNear(boss, at, BOSS.holes.radius);
  if (same !== undefined) {
    same.ticks = 0;
    same.closing = 0;
    return;
  }
  boss.holes.push({ x: at.x, y: at.y, ticks: 0, closing: 0 });
  const open = openHoles(boss);
  if (open.length <= drillPhase(boss).holes) return;
  const age = Math.max(...open.map((hole) => hole.ticks));
  const oldest = open.find((hole) => hole.ticks === age);
  if (oldest !== undefined) oldest.closing = 1;
}

/** A place for his next hole: free, and not near this place. */
export function freePlace(state: GameState, boss: Drillmaster, from: Point): Point {
  const far = BOSS.holes.places.filter(
    (place) => Math.hypot(place.x - from.x, place.y - from.y) > 230,
  );
  const free = far.filter((place) => holeNear(boss, place) === undefined);
  const list = free.length > 0 ? free : far;
  return list[Math.floor(random(state) * list.length)] ?? { x: 0, y: 88 };
}

/** A crack in the bark at his place, if the last one is far enough. */
function leaveTrack(boss: Drillmaster): void {
  const last = boss.tracks.at(-1);
  if (last !== undefined && Math.hypot(last.x - boss.x, last.y - boss.y) < TRACK_GAP) return;
  boss.tracks.push({ x: boss.x, y: boss.y, angle: Math.atan2(boss.aimY, boss.aimX), ticks: 0 });
}

/** The tip of his drill goes on along its way. */
function advance(boss: Drillmaster, speed: number): void {
  boss.x += boss.aimX * speed * TICK_SECONDS;
  boss.y += boss.aimY * speed * TICK_SECONDS;
  leaveTrack(boss);
}

/** He is under the bark now: his drill hunts Seven for `seconds`, then it comes to the exit. */
export function goUnder(
  state: GameState,
  boss: Drillmaster,
  exit: Point,
  seconds: number,
  events: SimEvent[],
): void {
  setState(boss, "tunneling");
  boss.huntTicks = ticksOf(seconds);
  boss.exitX = exit.x;
  boss.exitY = exit.y;
  // At first, his way goes down the screen, a little to the side of Seven.
  const angle = -Math.PI / 2 + clamp((state.player.x - boss.x) / 900, -0.9, 0.9);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  events.push({ type: "drillmaster-under", x: boss.x, y: boss.y });
}

/** An old hole squirts three drops of resin at Seven. A hole with a grub does not. */
function squirt(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const grubs = grubsOf(state);
  const holes = openHoles(boss).filter(
    (hole) =>
      Math.hypot(hole.x - boss.x, hole.y - boss.y) > 150 &&
      !grubs.some((grub) => Math.hypot(grub.x - hole.x, grub.y - hole.y) < 30),
  );
  const hole = holes[Math.floor(random(state) * holes.length)];
  if (hole === undefined) return;
  const target = aimPointOf(state, boss);
  const angle = Math.atan2(target.y - hole.y, target.x - hole.x);
  const { sapApart, sapSpeed, splinter } = BOSS.bore;
  pushFan(state, hole, angle, 3, sapApart, sapSpeed, splinter + 1, "sap");
  events.push({ type: "drillmaster-sap", x: hole.x, y: hole.y });
}

/** The tip hunts Seven: it turns to him, splinters fly to both sides, and the resin of his old holes squirts. */
function hunt(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const { huntSpeed, huntTurn } = drillPhase(boss);
  const { spurtSeconds, spurtSpeed, sapSeconds, splinter } = BOSS.bore;
  const target = aimPointOf(state, boss);
  const now = Math.atan2(boss.aimY, boss.aimX);
  const step = huntTurn * TICK_SECONDS;
  const turn = shortestTurn(now, Math.atan2(target.y - boss.y, target.x - boss.x));
  const angle = now + clamp(turn, -step, step);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  advance(boss, huntSpeed);
  boss.huntTicks -= 1;
  if (boss.stateTicks % ticksOf(spurtSeconds) === 0) {
    for (const side of [-1, 1])
      pushDrop(state, boss, angle + (side * Math.PI) / 2, spurtSpeed, splinter, "splinter");
    events.push({ type: "drillmaster-spurt", x: boss.x, y: boss.y });
  }
  if (boss.stateTicks % ticksOf(sapSeconds) === 0) squirt(state, boss, events);
}

/** He comes straight to his next hole. Returns true when he is there. */
function comeBack(boss: Drillmaster, speed: number): boolean {
  const dx = boss.exitX - boss.x;
  const dy = boss.exitY - boss.y;
  const far = Math.hypot(dx, dy);
  if (far <= speed * TICK_SECONDS) {
    boss.x = boss.exitX;
    boss.y = boss.exitY;
    return true;
  }
  boss.aimX = dx / far;
  boss.aimY = dy / far;
  advance(boss, speed);
  return false;
}

/** One tick under the bark. */
export function tunnel(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  if (boss.huntTicks > 0) {
    hunt(state, boss, events);
    return;
  }
  if (!comeBack(boss, boss.attack === "hops" ? BOSS.hops.speed : BOSS.bore.backSpeed)) return;
  setState(boss, "bulging");
  events.push({ type: "drillmaster-bulge", x: boss.x, y: boss.y });
}

/** The bark bulges, then he bursts out with a ring of splinters. */
export function bulge(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const hops = boss.attack === "hops";
  if (!drillAfter(boss, hops ? BOSS.hops.bulgeSeconds : BOSS.bore.bulgeSeconds)) return;
  setState(boss, "bursting");
  openHole(boss, boss);
  boss.aimX = 0;
  boss.aimY = -1;
  const { burst } = drillPhase(boss);
  splinterRing(state, boss, burst, BOSS.bore.burstSpeed);
  events.push({ type: "drillmaster-burst", x: boss.x, y: boss.y });
}

/** A ring of splinters: each second one is slower, so that the ring has two rows. */
export function splinterRing(state: GameState, at: Point, count: number, speed: number): void {
  const from = random(state) * Math.PI * 2;
  for (let number = 0; number < count; number++) {
    const angle = from + (number / count) * Math.PI * 2;
    const slow = number % 2 === 0 ? 1 : 0.72;
    pushDrop(state, at, angle, speed * slow, BOSS.bore.splinter, "splinter");
  }
}

// ---- The jam ----

/** The deck shakes, then the jammed drill holds him in the hole that the stone hit. */
export function jamShakes(boss: Drillmaster, events: SimEvent[]): void {
  if (!drillAfter(boss, BOSS.jam.shakeSeconds)) return;
  boss.x = boss.exitX;
  boss.y = boss.exitY;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
  stick(boss, BOSS.jam.stuckSeconds, false, events);
}

/** His drill sticks in the wood: his weak moment. */
export function stick(boss: Drillmaster, seconds: number, deep: boolean, events: SimEvent[]): void {
  setState(boss, "stuck");
  boss.aimX = 0;
  boss.aimY = -1;
  boss.air = 0;
  boss.stuckSeconds = seconds;
  boss.deep = deep;
  events.push({ type: "drillmaster-stuck", x: boss.x, y: boss.y });
}

/**
 * A stone or a seed that flies into an open hole while his drill turns rolls down the passage, and is gone. Enough of them
 * jam the drill. Returns true if a hole took it.
 */
export function catchInDrillHole(
  state: GameState,
  shot: Point & { damage: number },
  events: SimEvent[],
): boolean {
  if (state.wave.drillmaster === undefined) return false;
  const boss = drillmasterOf(state);
  if (boss === undefined || !canJam(boss)) return false;
  const hole = holeNear(boss, shot);
  if (hole === undefined) return false;
  boss.jam += shot.damage / state.round.toughness;
  events.push({ type: "drillmaster-clonk", x: hole.x, y: hole.y });
  if (boss.jam < BOSS.jam.need) return true;
  setState(boss, "jamming");
  boss.jam = 0;
  boss.huntTicks = 0;
  boss.seams = [];
  boss.exitX = hole.x;
  boss.exitY = hole.y;
  events.push({ type: "drillmaster-jam", x: boss.x, y: boss.y });
  return true;
}

// ---- The seam ----

/** A new seam: from the side `side` to the other one, through about the height of Seven, on a slant. */
export function newSeam(state: GameState, side: Side): DrillSeam {
  const { lowest, highest, slope, side: wide, apart, burl } = BOSS.seam;
  const middle = clamp(state.player.y, lowest, highest);
  const tilt = random(state) < 0.5 ? -slope : slope;
  const [fromX, toX] = [side * wide, -side * wide];
  const [fromY, toY] = [middle - tilt, middle + tilt];
  const long = Math.hypot(toX - fromX, toY - fromY);
  const count = Math.floor(long / apart);
  // The burls lie at other places in each seam.
  const first = Math.floor(random(state) * burl);
  const knots = Array.from({ length: count + 1 }, (_, number) => {
    const part = (number * apart) / long;
    const off = (number + first) % burl;
    return {
      x: fromX + (toX - fromX) * part,
      y: fromY + (toY - fromY) * part,
      ticks: -1,
      burl: off <= 1,
    };
  });
  return { fromX, fromY, toX, toY, cut: 0, knots };
}

/** The splinters of the seams: each knot throws one to both sides a moment after he passed. */
export function moveSeams(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const { apart, opensSeconds, splinterSpeed } = BOSS.seam;
  for (const seam of boss.seams) {
    const along = Math.atan2(seam.toY - seam.fromY, seam.toX - seam.fromX);
    seam.knots.forEach((knot, number) => {
      if (knot.ticks < 0 && seam.cut >= number * apart && seam.cut > 0)
        knot.ticks = ticksOf(opensSeconds);
      else if (knot.ticks > 0) {
        knot.ticks -= 1;
        if (knot.ticks > 0 || knot.burl) return;
        for (const side of [-1, 1])
          pushDrop(
            state,
            knot,
            along + (side * Math.PI) / 2,
            splinterSpeed,
            BOSS.bore.splinter,
            "splinter",
          );
        if (number % 4 === 0) events.push({ type: "drillmaster-split", x: knot.x, y: knot.y });
      }
    });
  }
  if (boss.attack !== "seam") boss.seams = boss.seams.filter((seam) => !isSeamOver(seam));
}

function isSeamOver(seam: DrillSeam): boolean {
  return seam.knots.every((knot) => knot.ticks === 0);
}

/** Starts the next seam: its line shows, he waits at its start under the bark, out of the field. */
export function startSeam(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  setState(boss, "seaming");
  const seam = newSeam(state, boss.side);
  boss.seams.push(seam);
  boss.fired += 1;
  boss.x = seam.fromX;
  boss.y = seam.fromY;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
  boss.side = boss.side === 1 ? -1 : 1;
  events.push({ type: "drillmaster-seam", x: boss.x, y: boss.y });
}

/** One tick of a seam: the warning, then the race along the line. At its end he comes out, or he cuts the next seam. */
export function cutSeam(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const { warnSeconds, speed } = BOSS.seam;
  const seam = boss.seams.at(-1);
  if (seam === undefined || !drillAfter(boss, warnSeconds)) return;
  const long = Math.hypot(seam.toX - seam.fromX, seam.toY - seam.fromY);
  if (seam.cut === 0) events.push({ type: "drillmaster-cut", x: boss.x, y: boss.y });
  seam.cut = Math.min(seam.cut + speed * TICK_SECONDS, long);
  boss.aimX = (seam.toX - seam.fromX) / long;
  boss.aimY = (seam.toY - seam.fromY) / long;
  boss.x = seam.fromX + boss.aimX * seam.cut;
  boss.y = seam.fromY + boss.aimY * seam.cut;
  if (seam.cut < long) return;
  if (boss.fired < drillPhase(boss).seams) {
    startSeam(state, boss, events);
    return;
  }
  // He comes back from the edge to a hole of that side.
  boss.x = clamp(boss.x, -FIELD.width / 2, FIELD.width / 2);
  goUnder(state, boss, nearestPlace(boss, boss.x), 0, events);
}

/** The free place for a hole that is nearest to this side of the field. */
function nearestPlace(boss: Drillmaster, x: number): Point {
  const free = BOSS.holes.places.filter((place) => holeNear(boss, place) === undefined);
  const list = free.length > 0 ? free : BOSS.holes.places;
  return list.reduce<Point>(
    (best, place) => (Math.abs(place.x - x) < Math.abs(best.x - x) ? place : best),
    list[0] ?? { x: 0, y: 88 },
  );
}
