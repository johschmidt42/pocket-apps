import { BIKER_POST, BLACK_BIKER as BOSS } from "../content/blackbiker.ts";
import {
  bikerAfter,
  bikerPhase,
  bikerPostOf,
  bikerTail,
  holeAt,
  setBikerWay,
  turnBiker,
} from "./blackbiker-body.ts";
import { bringGang } from "./blackbiker-gang.ts";
import { touchesPost, wreckPost } from "./blackbiker-post.ts";
import { curveAhead, onRoad, roadLength, roadOf } from "./blackbiker-roads.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop, pushFan, toEdge } from "./dragonfly-body.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { BlackBiker, GameState, RoadPoint, Side } from "./state.ts";

/**
 * The attacks of the Black Biker (`blackbiker.ts`): the race with its drifts and its skid, the ram, the burnout, the drill
 * into the post, and the call for its gang. Each attack returns true at its end: then the biker hangs on its line again.
 */

/** The height of its line: its roads end there. */
export function topOf(state: GameState): number {
  return state.wave.blackBiker?.top ?? 205;
}

/** A place in the field, at least `margin` from its edges. */
function inField(x: number, y: number, margin: number): { x: number; y: number } {
  const wide = FIELD.width / 2 - margin;
  const high = FIELD.height / 2 - margin;
  return { x: clamp(x, -wide, wide), y: clamp(y, -high, high) };
}

/** A splinter of wood, or (each second one) a pink grain of dust: the spray of its drift. */
function spray(state: GameState, boss: BlackBiker, angle: number, speed: number): void {
  const look = boss.fired % 2 === 0 ? "splinter" : undefined;
  boss.fired += 1;
  pushDrop(state, boss, angle, speed, BOSS.race.sprayRadius, look);
}

/** It stands and revs up: the dust shows its next road (in phase 3, also the one after it). */
export function startRace(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const { races } = bikerPhase(boss);
  const [first = "hairpin", second] = races[boss.races % races.length] ?? [];
  boss.races += 1;
  const { player } = state;
  const side = random(state) < 0.5 ? -1 : 1;
  const top = topOf(state);
  startRoad(boss, roadOf(first, boss, player, side, top), events);
  const end = boss.road.at(-1);
  if (second === undefined || end === undefined) return;
  const other: Side = side === 1 ? -1 : 1;
  boss.nextRoad = roadOf(second, end, player, other, top);
}

/** It revs up at the start of this road. */
export function startRoad(boss: BlackBiker, road: RoadPoint[], events: SimEvent[]): void {
  setState(boss, "revving");
  boss.road = road;
  boss.nextRoad = [];
  boss.along = 0;
  boss.speed = 0;
  boss.slip = 0;
  boss.fired = 0;
  boss.sprayWay = 0;
  boss.emberWay = 0;
  events.push({ type: "blackbiker-rev", ...bikerTail(boss) });
}

/** Its next place on the road, its drift in a curve, its spray, and its jump over the post. */
function drive(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const { race } = BOSS;
  const { straight, curve, spray: splinters } = bikerPhase(boss);
  // It gets slower a moment before a curve.
  const goal = curveAhead(boss.road, boss.along, 90) ? curve : straight;
  const gain = race.gain * TICK_SECONDS;
  boss.speed += clamp(goal - boss.speed, -gain * 1.4, gain);
  const way = boss.speed * TICK_SECONDS;
  const before = onRoad(boss.road, boss.along).bend;
  boss.along += way;
  const at = onRoad(boss.road, boss.along);
  boss.x = at.x;
  boss.y = at.y;
  // In a curve, its head turns into the curve more than its way: it drifts.
  const drift = at.bend * race.drift;
  turnBiker(
    boss,
    at.aimX * Math.cos(drift) - at.aimY * Math.sin(drift),
    at.aimX * Math.sin(drift) + at.aimY * Math.cos(drift),
    12,
  );
  if (at.bend !== 0 && before === 0)
    events.push({ type: "blackbiker-drift", x: boss.x, y: boss.y });
  if (at.bend !== 0) {
    boss.sprayWay += way;
    if (boss.sprayWay >= race.sprayGap) {
      boss.sprayWay = 0;
      // To the outside of the curve: to the right of its way in a curve to the left.
      const out = Math.atan2(-at.aimX * at.bend, at.aimY * at.bend);
      for (let number = 0; number < splinters; number++)
        spray(state, boss, out + (random(state) - 0.5) * 0.16, race.spraySpeed + number * 90);
      events.push({ type: "blackbiker-spray", x: boss.x, y: boss.y, angle: out });
    }
  }
  burnRoad(boss, way);
  leapPost(state, boss, events);
}

/** From phase 3, its exhaust burns: it leaves sparks on its road. */
function burnRoad(boss: BlackBiker, way: number): void {
  if (boss.phase < 3) return;
  const { emberGap, emberSeconds } = BOSS.race;
  boss.emberWay += way;
  if (boss.emberWay < emberGap) return;
  boss.emberWay = 0;
  boss.embers.push({ ...bikerTail(boss), ticks: ticksOf(emberSeconds) });
}

/** On its road, it jumps over the post as over a ramp. */
function leapPost(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const post = bikerPostOf(state);
  const ahead = { x: boss.x + boss.aimX * 90, y: boss.y + boss.aimY * 90 };
  const over =
    post?.state === "lying" && (touchesPost(post, ahead, 20) || touchesPost(post, boss, 30));
  if (over && boss.up === 0) events.push({ type: "blackbiker-leap", x: boss.x, y: boss.y });
  const step = TICK_SECONDS / 0.14;
  boss.up = clamp(boss.up + (over ? step : -step * 0.7), 0, 1);
}

/** It slips: it spins off its road, along its way and to the outside of the curve. */
function startSkid(boss: BlackBiker, events: SimEvent[]): void {
  const at = onRoad(boss.road, boss.along);
  const side: Side = at.bend === 0 ? 1 : at.bend;
  const end = inField(
    boss.x + (at.aimX + 0.5 * at.aimY * side) * BOSS.race.skidWay,
    boss.y + (at.aimY - 0.5 * at.aimX * side) * BOSS.race.skidWay,
    130,
  );
  boss.side = side;
  boss.nextRoad = [];
  boss.dizzy = BOSS.race.dizzySeconds;
  setState(boss, "skidding");
  setBikerWay(boss, end.x, end.y);
  events.push({ type: "blackbiker-skid", x: boss.x, y: boss.y });
}

/** It lies on the ground, dizzy. */
function startCrash(boss: BlackBiker, seconds: number, events: SimEvent[]): void {
  boss.dizzy = seconds;
  boss.up = 0;
  setState(boss, "crashed");
  events.push({ type: "blackbiker-crash", x: boss.x, y: boss.y });
}

/** One tick of the race. Returns true at its end. */
export function race(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  if (boss.state === "revving") {
    const start = onRoad(boss.road, 0);
    turnBiker(boss, start.aimX, start.aimY, 7);
    if (!bikerAfter(boss, bikerPhase(boss).revSeconds)) return false;
    setState(boss, "racing");
    if (boss.leads) bringGang(state, boss, events);
    events.push({ type: "blackbiker-go", ...bikerTail(boss) });
    return false;
  }
  if (boss.state === "racing") {
    drive(state, boss, events);
    if (boss.slip >= BOSS.race.skidAt) {
      startSkid(boss, events);
      return false;
    }
    if (boss.along < roadLength(boss.road)) return false;
    if (boss.nextRoad.length > 0) {
      // The second road: it goes on at once.
      boss.road = boss.nextRoad;
      boss.nextRoad = [];
      boss.along = 0;
      boss.slip = 0;
      return false;
    }
    brake(boss, events);
    return false;
  }
  if (boss.state === "skidding") {
    const part = moveOnWay(boss, BOSS.race.skidSeconds);
    // It turns one and a half times around itself, slower at the end.
    const spin = 3 * Math.PI * (1 - smooth(part)) + 1.2;
    turnBiker(
      boss,
      -boss.aimY * boss.side,
      boss.aimX * boss.side,
      spin * (1.6 / BOSS.race.skidSeconds),
    );
    if (part >= 1) startCrash(boss, boss.dizzy, events);
    return false;
  }
  boss.up = Math.max(boss.up - TICK_SECONDS / 0.2, 0);
  turnBiker(boss, 0, -1, 9);
  return bikerAfter(boss, BOSS.race.brakeSeconds);
}

/** It brakes: dust, and a skid mark. */
function brake(boss: BlackBiker, events: SimEvent[]): void {
  setState(boss, "braking");
  events.push({ type: "blackbiker-brake", x: boss.x, y: boss.y });
}

/** It aims at Seven for its ram: a line shows its way. */
export function startRam(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  setState(boss, "aiming");
  boss.road = [];
  boss.nextRoad = [];
  boss.slip = 0;
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  events.push({ type: "blackbiker-aim", x: boss.x, y: boss.y });
}

/** The time of the aim of this ram: the second one in a row is faster. */
export function ramAimSeconds(boss: BlackBiker): number {
  return boss.fired === 0 ? BOSS.ram.aimSeconds : BOSS.ram.nextSeconds;
}

/** The end of its ram: along its aim, near the edge of the field. */
export function ramEnd(boss: BlackBiker): { x: number; y: number } {
  const dx = boss.markX - boss.x;
  const dy = boss.markY - boss.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const reach = Math.max(toEdge(boss, dx / far, dy / far, BOSS.ram.edge), 0);
  return { x: boss.x + (dx / far) * reach, y: boss.y + (dy / far) * reach };
}

/** One tick of the ram. Returns true at its end. */
export function ram(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const { ram: rules } = BOSS;
  const { player } = state;
  if (boss.state === "aiming") {
    const seconds = ramAimSeconds(boss);
    if (!bikerAfter(boss, seconds - rules.lockSeconds)) {
      boss.markX = player.x;
      boss.markY = player.y;
    }
    turnBiker(boss, boss.markX - boss.x, boss.markY - boss.y, 7);
    if (!bikerAfter(boss, seconds)) return false;
    const end = ramEnd(boss);
    setBikerWay(boss, end.x, end.y);
    boss.sprayWay = 0;
    boss.fired += 1;
    setState(boss, "ramming");
    events.push({ type: "blackbiker-go", ...bikerTail(boss) });
    return false;
  }
  if (boss.state === "ramming") return ramTick(state, boss, events);
  // It turns around at the edge.
  turnBiker(boss, player.x - boss.x, player.y - boss.y, 9);
  if (!bikerAfter(boss, rules.stopSeconds)) return false;
  if (boss.fired >= bikerPhase(boss).rams) return true;
  startRam(state, boss, events);
  return false;
}

/** It races along the line of its ram. The post stops it. */
function ramTick(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const { ram: rules } = BOSS;
  const dx = boss.toX - boss.fromX;
  const dy = boss.toY - boss.fromY;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const way = rules.speed * TICK_SECONDS;
  const done = Math.min(Math.hypot(boss.x - boss.fromX, boss.y - boss.fromY) + way, far);
  boss.x = boss.fromX + (dx / far) * done;
  boss.y = boss.fromY + (dy / far) * done;
  burnRoad(boss, way);
  if (boss.phase > 1) {
    boss.sprayWay += way;
    if (boss.sprayWay >= rules.sprayGap) {
      boss.sprayWay = 0;
      // Splinters to both sides of its way.
      const angle = Math.atan2(dy, dx);
      for (const side of [1, -1])
        pushDrop(
          state,
          boss,
          angle + (side * Math.PI) / 2,
          rules.spraySpeed,
          BOSS.race.sprayRadius,
          "splinter",
        );
    }
  }
  const post = bikerPostOf(state);
  const front = {
    x: boss.x + (dx / far) * BOSS.body.head,
    y: boss.y + (dy / far) * BOSS.body.head,
  };
  if (post?.state === "lying" && touchesPost(post, front, 10)) {
    // The post stops its hard head.
    events.push({ type: "blackbiker-bonk", x: front.x, y: front.y });
    wreckPost(state, post, rules.postDamage, events);
    startCrash(boss, rules.dizzySeconds, events);
    return false;
  }
  if (done >= far) brake(boss, events);
  return false;
}

/** It flies to the middle for its burnout. */
export function startBurnout(boss: BlackBiker): void {
  setState(boss, "parking");
  boss.fired = 0;
  boss.side = boss.attacks % 2 === 0 ? 1 : -1;
  setBikerWay(boss, clamp(boss.x, -240, 240), BOSS.burnout.y);
}

/** The time of a burnout when it stops and turns the other way (from phase 2), or null. */
function flipAt(boss: BlackBiker): number | null {
  return boss.phase > 1 ? bikerPhase(boss).burnoutSeconds / 2 : null;
}

/** One tick of the burnout. Returns true at its end. */
export function burnout(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const { goSeconds, revSeconds, turn, gustSeconds, flipSeconds } = BOSS.burnout;
  const { burnoutSeconds } = bikerPhase(boss);
  if (boss.state === "parking") {
    moveOnWay(boss, goSeconds);
    turnBiker(boss, 0, -1, 6);
    if (boss.stateTicks === ticksOf(goSeconds))
      events.push({ type: "blackbiker-rev", ...bikerTail(boss) });
    if (bikerAfter(boss, goSeconds + revSeconds)) setState(boss, "burning");
    return false;
  }
  const flip = flipAt(boss);
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (flip !== null && seconds >= flip && seconds < flip + flipSeconds) {
    if (boss.stateTicks === ticksOf(flip)) {
      boss.side = boss.side === 1 ? -1 : 1;
      events.push({ type: "blackbiker-rev", ...bikerTail(boss) });
    }
    return false;
  }
  turnBiker(boss, -boss.aimY * boss.side, boss.aimX * boss.side, turn);
  if (boss.stateTicks % ticksOf(gustSeconds) === 0) gusts(state, boss, events);
  return bikerAfter(boss, burnoutSeconds + (flip === null ? 0 : flipSeconds));
}

/** One gust of splinters from each wing (and from the exhaust): each splinter of a gust is a little faster. */
function gusts(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const { gust, apart, slowest, step, radius } = BOSS.burnout;
  const front = Math.atan2(boss.aimY, boss.aimX);
  const { arms } = bikerPhase(boss);
  const angles = [front + Math.PI / 2, front - Math.PI / 2, front + Math.PI].slice(0, arms);
  for (const angle of angles) {
    const from = { x: boss.x + Math.cos(angle) * 80, y: boss.y + Math.sin(angle) * 80 };
    for (let number = 0; number < gust; number++) {
      const turned = angle - boss.side * number * apart;
      const look = number === 1 ? undefined : "splinter";
      pushDrop(state, from, turned, slowest + number * step, radius, look);
    }
  }
  events.push({ type: "blackbiker-gust", x: boss.x, y: boss.y });
}

/** It flies to the post. Without a post, it races. */
export function startDrill(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const post = bikerPostOf(state);
  if (post?.state !== "lying") {
    startRace(state, boss, events);
    return;
  }
  boss.fired = 0;
  boss.hole = Math.floor(random(state) * BIKER_POST.holes.length);
  setState(boss, "landing");
  const at = holeAt(post, boss.hole);
  setBikerWay(boss, at.x, at.y);
}

/** Its next hole: another one. */
function nextHole(state: GameState, boss: BlackBiker): number {
  const { length } = BIKER_POST.holes;
  return (boss.hole + 1 + Math.floor(random(state) * (length - 1))) % length;
}

/** The post broke while it was at it: it falls out of the wood, dizzy. */
function fallOut(boss: BlackBiker, events: SimEvent[]): void {
  boss.hitPoints = Math.max(boss.hitPoints - BOSS.hitPoints * BOSS.drill.wreckDamage, 1);
  startCrash(boss, BOSS.drill.wreckDizzySeconds, events);
}

/** One tick of the drill. Returns true at its end. */
export function drill(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const rules = BOSS.drill;
  const post = bikerPostOf(state);
  if (post === undefined) {
    if (boss.state === "landing") return true;
    fallOut(boss, events);
    return false;
  }
  const at = holeAt(post, boss.hole);
  if (boss.state === "inside") return inTheWood(state, boss, events);
  if (boss.state === "looking") return lookOut(state, boss, events);
  if (boss.state === "landing") {
    moveOnWay(boss, rules.goSeconds);
    // It lands with its head at the wood, across the post.
    turnBiker(boss, Math.sin(post.angle), -Math.cos(post.angle), 7);
    if (!bikerAfter(boss, rules.goSeconds)) return false;
    setState(boss, "gnawing");
    events.push({ type: "blackbiker-gnaw", ...at });
    return false;
  }
  if (boss.stateTicks % ticksOf(0.09) === 0) events.push({ type: "blackbiker-sawdust", ...at });
  if (boss.stateTicks === ticksOf(rules.gnawSeconds * 0.35)) openHole(post.gnawed, boss.hole);
  if (!bikerAfter(boss, rules.gnawSeconds)) return false;
  creepIn(state, boss, events);
  post.occupied = true;
  return false;
}

/** A hole with this number is open now. */
function openHole(gnawed: number[], hole: number): void {
  if (!gnawed.includes(hole)) gnawed.push(hole);
}

/** It is in the wood, and crawls to its next hole. */
function creepIn(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  boss.hole = nextHole(state, boss);
  setState(boss, "inside");
  events.push({ type: "blackbiker-inside", x: boss.x, y: boss.y });
}

/** In the wood: it crawls, then sawdust falls out of its next hole. */
function inTheWood(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const { crawlSeconds } = BOSS.drill;
  const post = bikerPostOf(state);
  if (post === undefined) return false;
  const at = holeAt(post, boss.hole);
  const follow = Math.min(9 * TICK_SECONDS, 1);
  boss.x += (at.x - boss.x) * follow;
  boss.y += (at.y - boss.y) * follow;
  if (!bikerAfter(boss, crawlSeconds)) return false;
  if (boss.stateTicks % ticksOf(0.08) === 0) events.push({ type: "blackbiker-sawdust", ...at });
  if (!bikerAfter(boss, crawlSeconds + bikerPhase(boss).tellSeconds)) return false;
  boss.x = at.x;
  boss.y = at.y;
  boss.aimX = Math.sin(post.angle);
  boss.aimY = -Math.cos(post.angle);
  openHole(post.gnawed, boss.hole);
  setState(boss, "looking");
  events.push({ type: "blackbiker-peek", ...at });
  // Two other holes shoot out their plugs of wood.
  const { length } = BIKER_POST.holes;
  for (const step of [2, 3]) {
    const hole = (boss.hole + step) % length;
    openHole(post.gnawed, hole);
    const from = holeAt(post, hole);
    const angle = Math.atan2(state.player.y - from.y, state.player.x - from.x);
    pushDrop(state, from, angle, BOSS.drill.plugSpeed, BOSS.drill.plugRadius, "plug");
    events.push({ type: "blackbiker-plug", ...from });
  }
  return false;
}

/** Its head is out of the hole: it spits plugs at Seven, then it goes back. Returns true after its last look. */
function lookOut(state: GameState, boss: BlackBiker, events: SimEvent[]): boolean {
  const { outSeconds, spitSeconds, staySeconds, backSeconds, fan, apart, plugSpeed } = BOSS.drill;
  const { player } = state;
  turnBiker(boss, player.x - boss.x, player.y - boss.y, 4);
  if (boss.stateTicks === ticksOf(spitSeconds)) {
    const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
    pushFan(state, boss, angle, fan, apart, plugSpeed * 0.85, BOSS.race.sprayRadius, "splinter");
    events.push({ type: "blackbiker-spit", x: boss.x, y: boss.y });
  }
  const last = boss.fired + 1 >= bikerPhase(boss).looks;
  // After its last look, it does not go back into the wood: it flies off.
  if (!bikerAfter(boss, outSeconds + staySeconds + (last ? 0 : backSeconds))) return false;
  boss.fired += 1;
  if (last) return true;
  creepIn(state, boss, events);
  return false;
}

/** It whistles for its gang. */
export function startGang(boss: BlackBiker, events: SimEvent[]): void {
  setState(boss, "whistling");
  events.push({ type: "blackbiker-whistle", x: boss.x, y: boss.y });
}

/** One tick of its whistle. Then it revs up for the road of the gang. */
export function whistle(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  turnBiker(boss, 0, -1, 6);
  if (!bikerAfter(boss, BOSS.gang.whistleSeconds)) return;
  const side = state.player.x >= boss.x ? 1 : -1;
  startRoad(boss, roadOf("arrow", boss, state.player, side, topOf(state)), events);
  boss.leads = true;
}
