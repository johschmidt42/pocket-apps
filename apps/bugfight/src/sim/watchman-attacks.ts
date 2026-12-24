import { WATCH_CRYSTAL, WATCHMAN as BOSS, type SplinterPattern } from "../content/watchman.ts";
import { clamp } from "./curves.ts";
import { pushDrop, pushFan, toEdge } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { GameState, WatchCrystal, Watchman, WatchmanRing } from "./state.ts";
import {
  answerEcho,
  breakCrystal,
  isInShade,
  loudestCrystal,
  ringCrystal,
  standingCrystals,
} from "./watch-crystals.ts";
import {
  onWatchman,
  setWatchmanWay,
  turnWatchman,
  watchmanAfter,
  watchmanHead,
  watchmanPhase,
} from "./watchman-body.ts";
import { hearNoise } from "./watchman-ears.ts";

/**
 * The attacks of the Blind Watchman (`watchman.ts`): he listens and charges at the noise, he stomps stones at it, he
 * searches with his feelers, he sends rings of echo over the floor, and in his rampage he runs from crystal to crystal.
 */

/** The patterns of the splinters in his rampage: the next crystal breaks in the next pattern. */
const PATTERNS = ["ring", "fans", "double"] as const satisfies readonly SplinterPattern[];

/** He listens for this attack: his feelers point at the noise. */
export function startListening(
  boss: Watchman,
  next: Watchman["next"],
  seconds: number,
  events: SimEvent[],
): void {
  setState(boss, "listening");
  boss.next = next;
  boss.listenSeconds = seconds;
  events.push({ type: "watchman-listen", x: boss.x, y: boss.y });
}

/** True for the last moment before his attack: the aim is fixed. */
export function isWatchmanLocked(boss: Watchman): boolean {
  return (
    boss.state === "listening" && watchmanAfter(boss, boss.listenSeconds - BOSS.charge.lockSeconds)
  );
}

/** The end of his run at the noise: a little past it, or at the edge of the field. A crystal is its own end. */
export function chargeEnd(boss: Watchman): Point {
  const goal = boss.heard ?? onWatchman(boss, 300);
  const dx = goal.x - boss.x;
  const dy = goal.y - boss.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const reach = toEdge(boss, dx / far, dy / far, BOSS.charge.edge);
  const way = Math.min(far + BOSS.charge.past, reach);
  return { x: boss.x + (dx / far) * way, y: boss.y + (dy / far) * way };
}

/** One tick of his listening. Returns "silent" if he hears nothing at its end. */
export function listenTick(
  state: GameState,
  boss: Watchman,
  events: SimEvent[],
): "silent" | "charge" | "stomp" | null {
  const lockAt = boss.listenSeconds - BOSS.charge.lockSeconds;
  if (!watchmanAfter(boss, lockAt)) boss.heard = hearNoise(state, boss);
  if (boss.heard !== null) turnWatchman(boss, boss.heard.x - boss.x, boss.heard.y - boss.y, 5);
  if (boss.stateTicks === ticksOf(lockAt)) {
    if (boss.heard === null) return "silent";
    events.push({ type: "watchman-lock", x: boss.x, y: boss.y });
  }
  return watchmanAfter(boss, boss.listenSeconds) ? boss.next : null;
}

/** He runs at the noise. */
export function startCharge(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const end = chargeEnd(boss);
  setState(boss, "charging");
  boss.speed = 260;
  // A feint: only at Seven, only one in an attack. A crystal always gets the real run.
  const maybe = watchmanPhase(boss).feints && !boss.feinted && boss.heard?.crystal === null;
  boss.feinted = true;
  if (maybe && random(state) < BOSS.feint.chance) {
    const far = Math.max(Math.hypot(end.x - boss.x, end.y - boss.y), 1);
    const part = Math.min(BOSS.feint.far / far, 1);
    const x = boss.x + (end.x - boss.x) * part;
    setWatchmanWay(boss, x, boss.y + (end.y - boss.y) * part);
    events.push({ type: "watchman-feint", x: boss.x, y: boss.y });
    return;
  }
  setWatchmanWay(boss, end.x, end.y);
  boss.fired += 1;
  events.push({ type: "watchman-charge", x: boss.x, y: boss.y });
}

/** The crystal that his head hits now: one in front of him, or undefined. */
function crystalAtHead(state: GameState, boss: Watchman): WatchCrystal | undefined {
  const head = watchmanHead(boss);
  return standingCrystals(state).find((crystal) => {
    const dx = crystal.x - head.x;
    const dy = crystal.y - head.y;
    const ahead = (crystal.x - boss.x) * boss.aimX + (crystal.y - boss.y) * boss.aimY > 0;
    return ahead && Math.hypot(dx, dy) < BOSS.body.headRadius + WATCH_CRYSTAL.radius * 0.85;
  });
}

/** He bounces off the crystal: back along his way. */
function bounceBack(boss: Watchman, far: number): void {
  setWatchmanWay(boss, boss.x - boss.aimX * far, boss.y - boss.aimY * far);
}

/** His head hits a crystal: one that rings breaks and throws him on his back, a silent one holds and begins to ring. */
function hitCrystal(
  state: GameState,
  boss: Watchman,
  crystal: WatchCrystal,
  events: SimEvent[],
): void {
  const { openSeconds, bumpSeconds } = BOSS.charge;
  const head = watchmanHead(boss);
  if (crystal.ringTicks === 0) {
    ringCrystal(state, crystal, WATCH_CRYSTAL.ringSeconds, events);
    boss.openSeconds = bumpSeconds;
    bounceBack(boss, 45);
    setState(boss, "bumped");
    events.push({ type: "watchman-bump", ...head });
    return;
  }
  const pattern = boss.rampage ? PATTERNS[boss.broken % PATTERNS.length] : "ring";
  const phase = watchmanPhase(boss);
  breakCrystal(state, crystal, phase.splinters, pattern ?? "ring", phase, events);
  boss.broken += 1;
  boss.heard = null;
  if (boss.rampage && loudestCrystal(state) !== undefined) {
    // In his rage, he runs on to the next one.
    setWatchmanWay(boss, boss.x, boss.y);
    setState(boss, "braking");
    return;
  }
  boss.openSeconds = boss.rampage ? BOSS.rampage.openSeconds : openSeconds;
  boss.rampage = false;
  bounceBack(boss, 80);
  setState(boss, "stunned");
  events.push({ type: "watchman-stunned", x: boss.x, y: boss.y });
}

/** One tick of his run: straight along his way. */
export function chargeTick(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const { gain } = BOSS.charge;
  const { speed } = watchmanPhase(boss);
  boss.speed = Math.min(boss.speed + gain * TICK_SECONDS, speed);
  const dx = boss.toX - boss.fromX;
  const dy = boss.toY - boss.fromY;
  const far = Math.max(Math.hypot(dx, dy), 1);
  turnWatchman(boss, dx, dy, 14);
  const gone = Math.hypot(boss.x - boss.fromX, boss.y - boss.fromY);
  const done = Math.min(gone + boss.speed * TICK_SECONDS, far);
  boss.x = boss.fromX + (dx / far) * done;
  boss.y = boss.fromY + (dy / far) * done;
  const crystal = crystalAtHead(state, boss);
  if (crystal !== undefined) {
    hitCrystal(state, boss, crystal, events);
    return;
  }
  if (done < far) return;
  if (boss.fired === 0) {
    // The end of a feint: he listens again, and this time he comes.
    startListening(boss, "charge", BOSS.feint.listenSeconds, events);
    return;
  }
  setState(boss, "braking");
  events.push({ type: "watchman-brake", x: boss.x, y: boss.y });
  // His six feet slide: from phase 2, small stones fly to all sides.
  throwGravel(state, boss);
}

/** Small stones fly from his feet to all sides, with wide gaps. In phase 1, there are none. */
function throwGravel(state: GameState, boss: Watchman): void {
  const { gravel } = watchmanPhase(boss);
  for (let number = 0; number < gravel; number++) {
    const angle = Math.atan2(boss.aimY, boss.aimX) + ((number + 0.5) / gravel) * 2 * Math.PI;
    pushDrop(state, boss, angle, BOSS.charge.gravelSpeed, BOSS.stomp.stoneRadius, "gravel");
  }
}

/** One tick of his stomps: his front feet rise and slam down, and stones fly at the noise. Returns true at the end. */
export function stompTick(state: GameState, boss: Watchman, events: SimEvent[]): boolean {
  const { upSeconds, apart, stoneSpeed, ringSpeed, stoneRadius, restSeconds } = BOSS.stomp;
  const { stomps, stones, stompRing } = watchmanPhase(boss);
  const goal = boss.heard ?? onWatchman(boss, 300);
  turnWatchman(boss, goal.x - boss.x, goal.y - boss.y, 4);
  if (boss.fired < stomps && watchmanAfter(boss, upSeconds * (boss.fired + 1))) {
    boss.fired += 1;
    const from = watchmanHead(boss);
    const angle = Math.atan2(goal.y - from.y, goal.x - from.x);
    // Each second fan flies into the gaps of the one before.
    const turned = boss.fired % 2 === 0 ? apart / 2 : 0;
    pushFan(state, from, angle + turned, stones, apart, stoneSpeed, stoneRadius, "gravel");
    // A slow ring around the fan: it comes later, and each one flies in the gaps of the one before.
    for (let number = 0; number < stompRing; number++) {
      const around = angle + ((number + 0.5 + turned / apart) / stompRing) * 2 * Math.PI;
      pushDrop(state, from, around, ringSpeed, stoneRadius, "gravel");
    }
    events.push({ type: "watchman-stomp", ...from });
    boss.heard = hearNoise(state, boss) ?? boss.heard;
  }
  return watchmanAfter(boss, upSeconds * stomps + restSeconds);
}

/** He searches: he forgets the noise, and his feelers turn to all sides. */
export function startGrope(boss: Watchman, events: SimEvent[]): void {
  setState(boss, "groping");
  boss.fired = 0;
  boss.noise = 0;
  boss.heard = null;
  boss.attackTicks = 0;
  setWatchmanWay(boss, boss.x, boss.y);
  events.push({ type: "watchman-grope", x: boss.x, y: boss.y });
}

/** One tick of his search. Returns "heard" when a noise calls him, and "done" at the end. */
export function gropeTick(
  state: GameState,
  boss: Watchman,
  events: SimEvent[],
): "heard" | "done" | null {
  const { readySeconds, sweepSeconds, calmSeconds, places } = BOSS.grope;
  turnWatchman(boss, 0, -1, 3);
  const seconds = boss.stateTicks * TICK_SECONDS - readySeconds;
  if (seconds < 0) return null;
  const sweep = Math.floor(seconds / sweepSeconds);
  if (sweep >= watchmanPhase(boss).sweeps) return "done";
  if (sweep >= boss.fired) {
    const place = places[(sweep % 2) + 2 * Math.floor(random(state) * 2)] ?? { x: 0, y: 120 };
    setWatchmanWay(boss, place.x, place.y);
    boss.fired = sweep + 1;
    events.push({ type: "watchman-sweep", x: boss.x, y: boss.y });
  }
  // He walks slowly: faster in the middle of the sweep.
  const part = seconds / sweepSeconds - sweep;
  const way = part * part * (3 - 2 * part);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * way;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * way;
  const heard = hearNoise(state, boss);
  boss.attackTicks = heard === null ? 0 : boss.attackTicks + 1;
  const long = heard !== null && boss.attackTicks >= ticksOf(calmSeconds);
  return long || (heard !== null && heard.crystal !== null) ? "heard" : null;
}

/** One tick of his echo: he rears up, and each stomp sends a ring over the floor. Returns true at the end. */
export function echoTick(boss: Watchman, events: SimEvent[]): boolean {
  const { upSeconds, restSeconds } = BOSS.echo;
  const { rings, ringEverySeconds } = watchmanPhase(boss);
  turnWatchman(boss, 0, -1, 4);
  if (boss.fired < rings && watchmanAfter(boss, upSeconds + ringEverySeconds * boss.fired)) {
    boss.fired += 1;
    const { x, y } = onWatchman(boss, BOSS.body.neck);
    boss.rings.push({ x, y, radius: 40, met: false, answered: [] });
    events.push({ type: "watchman-echo", x, y });
  }
  return watchmanAfter(boss, upSeconds + ringEverySeconds * (rings - 1) + restSeconds);
}

/** Each crystal that a ring hits answers one time: the hall gives his sound back. */
function answerRing(
  state: GameState,
  boss: Watchman,
  ring: WatchmanRing,
  events: SimEvent[],
): void {
  const { answer } = watchmanPhase(boss);
  for (const crystal of standingCrystals(state)) {
    const far = Math.hypot(crystal.x - ring.x, crystal.y - ring.y);
    if (far > ring.radius || ring.answered.includes(crystal.id)) continue;
    ring.answered.push(crystal.id);
    answerEcho(state, crystal, answer, events);
  }
}

/** The rings of his echo run on, and where one meets Seven, crystals burst out of the floor a moment later. */
export function echoGoesOn(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const { speed, reach, burstSeconds, standSeconds, shards, shardSpeed, rowApart } = BOSS.echo;
  const { player } = state;
  for (const ring of boss.rings) {
    ring.radius += speed * TICK_SECONDS;
    answerRing(state, boss, ring, events);
    if (ring.met || Math.hypot(player.x - ring.x, player.y - ring.y) > ring.radius) continue;
    ring.met = true;
    if (isInShade(state, ring, player)) continue;
    // A row across the way of the ring: Seven gets out of it to the front or to the back.
    const { row } = watchmanPhase(boss);
    const far = Math.max(Math.hypot(player.x - ring.x, player.y - ring.y), 1);
    for (let number = 0; number < row; number++) {
      const aside = ((number - (row - 1) / 2) * rowApart) / far;
      boss.bursts.push({
        x: player.x - (player.y - ring.y) * aside,
        y: player.y + (player.x - ring.x) * aside,
        ticks: ticksOf(burstSeconds),
      });
    }
    events.push({ type: "watchman-found", x: player.x, y: player.y });
  }
  if (boss.rings.some((ring) => ring.radius > reach))
    boss.rings = boss.rings.filter((ring) => ring.radius <= reach);
  for (const burst of boss.bursts) {
    burst.ticks -= 1;
    if (burst.ticks !== 0) continue;
    events.push({ type: "watchman-burst", x: burst.x, y: burst.y });
    for (let number = 0; number < shards; number++) {
      const angle = ((number + 0.5) / shards) * 2 * Math.PI;
      pushDrop(state, burst, angle, shardSpeed, BOSS.splinter.radius, "shard");
    }
  }
  if (boss.bursts.some((burst) => burst.ticks <= -ticksOf(standSeconds)))
    boss.bursts = boss.bursts.filter((burst) => burst.ticks > -ticksOf(standSeconds));
}

/** He screams, and all crystals begin to ring, one after the other. */
export function startRampage(boss: Watchman, events: SimEvent[]): void {
  setState(boss, "toppling");
  boss.broken = 0;
  boss.fired = 0;
  events.push({ type: "watchman-rampage", x: boss.x, y: boss.y });
}

/** One tick of his scream. Then he listens for the first crystal. */
export function rampageTick(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const { screamSeconds, ringSeconds, listenSeconds } = BOSS.rampage;
  turnWatchman(boss, 0, -1, 5);
  standingCrystals(state).forEach((crystal, index) => {
    if (boss.stateTicks === ticksOf(0.35 + index * 0.22))
      ringCrystal(state, crystal, ringSeconds, events);
  });
  if (!watchmanAfter(boss, screamSeconds)) return;
  boss.rampage = true;
  startListening(boss, "charge", listenSeconds, events);
}

/** The bounce after a crash: fast at first. */
export function bounceTick(boss: Watchman): void {
  moveOnWay(boss, 0.4);
}

/** On his back, his long legs kick small stones to all sides: slow stars that turn, with wide gaps. */
export function kickTick(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const { fromSeconds, everySeconds, speed, turn } = BOSS.kick;
  const { kicks } = watchmanPhase(boss);
  const ticks = boss.stateTicks - ticksOf(fromSeconds);
  if (ticks < 0 || ticks % ticksOf(everySeconds) !== 0) return;
  const number = ticks / ticksOf(everySeconds);
  // The first star is turned by chance, and each next one a little more.
  if (number === 0) boss.kickTurn = random(state) * Math.PI;
  for (let stone = 0; stone < kicks; stone++) {
    const angle = boss.kickTurn + number * turn + (stone / kicks) * 2 * Math.PI;
    pushDrop(state, boss, angle, speed, BOSS.stomp.stoneRadius, "gravel");
  }
  events.push({ type: "watchman-kick", x: boss.x, y: boss.y });
}

/** He gets up after his weak moment: his feet slam on the floor. Who still is under him gets the stones. */
export function getUp(state: GameState, boss: Watchman, events: SimEvent[]): void {
  events.push({ type: "watchman-stomp", x: boss.x, y: boss.y });
  throwGravel(state, boss);
}

/** He walks back to his post. */
export function startReturn(boss: Watchman, top: number): void {
  boss.rampage = false;
  boss.fired = 0;
  const { side } = BOSS.post;
  setWatchmanWay(boss, clamp(boss.x * 0.6, -side, side), top);
  setState(boss, "returning");
}
