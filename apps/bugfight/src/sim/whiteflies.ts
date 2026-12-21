import { WHITEFLY, type WhiteflyGroup } from "../content/pests.ts";
import { clamp, smooth } from "./curves.ts";
import { ABOVE_FIELD, setState, ticksOf, type Heading } from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Side, Whitefly, WhiteflyCloud } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The whitefly ("Weiße Fliege", chapter 6): tiny white bugs that fly as one cloud. A stone that goes into the cloud kills one,
// and the cloud breaks into two smaller clouds that flee to the sides. Later they join again. Each cloud drops honeydew, and
// now and then the largest one sinks onto Seven. See `WHITEFLY` in `content/pests.ts`.

const { cloud: CLOUD, drift, split, honeydew, sink } = WHITEFLY;

/** The golden angle: the places of a cloud make a sunflower, each one a little farther out. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** A cloud keeps this far from the side edges. */
const SIDE_KEEP = 90;
/** Two clouds that are this near join. */
const JOIN_DISTANCE = 34;

/** The same number from 0 to 1 for the same fly, in each game. */
const diceOf = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const isWhitefly = (enemy: Enemy): enemy is Whitefly => enemy.kind === "whitefly";

/** The number of clouds of a group. */
export function cloudsOfGroup(group: WhiteflyGroup): number {
  return Math.max(Math.ceil(group.count / CLOUD.most), 1);
}

/** The middle of a cloud at the start, over the top edge. The clouds come at other places across the field. */
function startX(number: number, clouds: number): number {
  return clouds === 1 ? -180 : ((number / (clouds - 1)) * 2 - 1) * 420;
}

/** Adds the whiteflies of a wave to the list. Each cloud waits over the top edge. */
export function addWhiteflies(group: WhiteflyGroup, enemies: Enemy[]): void {
  const clouds = cloudsOfGroup(group);
  const each = Math.ceil(group.count / clouds);
  for (let index = 0; index < group.count; index++) {
    const number = Math.floor(index / each);
    const x = startX(number, clouds) + (diceOf(index, 1) - 0.5) * 80;
    const y = ABOVE_FIELD + diceOf(index, 2) * 60;
    enemies.push({
      kind: "whitefly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: WHITEFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(number * WHITEFLY.entryGapSeconds),
      gasTicks: 0,
      cloud: number + 1,
      place: index % each,
      phase: diceOf(index, 3),
      sinking: false,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The start of the attacks of the whiteflies: no cloud yet. The first tick makes them. */
export function firstWhiteflyAttack(): GameState["attacks"]["whitefly"] {
  return { clouds: [], nextCloud: 1, sinkTicks: ticksOf(sink.firstSeconds) };
}

/** A new cloud at this place. */
function createCloud(id: number, x: number, y: number, waitTicks: number): WhiteflyCloud {
  return {
    id,
    x,
    y,
    state: "drifting",
    ticks: 0,
    goalX: x,
    goalY: y,
    homeY: y,
    side: 1,
    calmTicks: 0,
    partner: null,
    tight: 0,
    size: 0,
    dropTicks: ticksOf(honeydew.firstSeconds),
    waitTicks,
  };
}

/** The cloud with this id, or none. */
export function cloudOf(state: GameState, id: number): WhiteflyCloud | undefined {
  return state.attacks.whitefly.clouds.find((cloud) => cloud.id === id);
}

/** The clouds of the flies that have none (at the start of a wave): each one at the middle of its flies. */
function makeClouds(state: GameState, flies: Whitefly[]): void {
  const { whitefly } = state.attacks;
  for (const fly of flies) {
    if (cloudOf(state, fly.cloud) !== undefined) continue;
    const own = flies.filter((other) => other.cloud === fly.cloud);
    const x = own.reduce((sum, other) => sum + other.x, 0) / own.length;
    const y = own.reduce((sum, other) => sum + other.y, 0) / own.length;
    const waiting = fly.state === "waiting" ? Math.max(fly.delayTicks - fly.stateTicks, 0) : 0;
    whitefly.clouds.push(createCloud(fly.cloud, x, y, waiting));
    whitefly.nextCloud = Math.max(whitefly.nextCloud, fly.cloud + 1);
  }
}

/** A new goal of a drifting cloud: a random place in the upper part of the field. */
function newGoal(state: GameState, group: WhiteflyGroup, cloud: WhiteflyCloud): void {
  cloud.goalX = (random(state) * 2 - 1) * drift.area.x;
  cloud.goalY = group.top - random(state) * drift.area.down;
}

/** Moves a cloud toward a point with this speed. Returns true when it is there. */
function flyTo(cloud: WhiteflyCloud, x: number, y: number, speed: number): boolean {
  const dx = x - cloud.x;
  const dy = y - cloud.y;
  const far = Math.hypot(dx, dy);
  const step = speed * TICK_SECONDS;
  if (far <= step) {
    cloud.x = x;
    cloud.y = y;
    return true;
  }
  cloud.x += (dx / far) * step;
  cloud.y += (dy / far) * step;
  return false;
}

/** One fly of the cloud drops a drop of honeydew: it falls straight down, slowly. */
function dropHoneydew(state: GameState, own: Whitefly[], events: SimEvent[]): void {
  const fly = own[Math.floor(random(state) * own.length)];
  if (fly === undefined) return;
  state.drops.push({
    x: fly.x,
    y: fly.y - 6,
    prevX: fly.x,
    prevY: fly.y - 6,
    speedX: 0,
    speedY: -honeydew.speed,
    radius: honeydew.radius,
  });
  events.push({ type: "honeydew-drop", x: fly.x, y: fly.y });
}

/** Moves one cloud for one tick. */
function moveCloud(
  state: GameState,
  group: WhiteflyGroup,
  cloud: WhiteflyCloud,
  own: Whitefly[],
  events: SimEvent[],
): void {
  if (cloud.waitTicks > 0) {
    cloud.waitTicks -= 1;
    return;
  }
  cloud.ticks += 1;
  cloud.calmTicks = Math.max(cloud.calmTicks - 1, 0);
  const sideEdge = FIELD.width / 2 - SIDE_KEEP;
  switch (cloud.state) {
    case "drifting": {
      const there = flyTo(cloud, cloud.goalX, cloud.goalY, drift.speed);
      if (there || cloud.ticks % ticksOf(drift.goalSeconds) === 0) newGoal(state, group, cloud);
      break;
    }
    case "fleeing": {
      const part = cloud.ticks / ticksOf(split.seconds);
      cloud.x = clamp(
        cloud.x + cloud.side * split.speed * (1 - part) * TICK_SECONDS,
        -sideEdge,
        sideEdge,
      );
      if (part < 1) break;
      cloud.state = "drifting";
      cloud.ticks = 0;
      newGoal(state, group, cloud);
      break;
    }
    case "joining": {
      const partner = cloud.partner === null ? undefined : cloudOf(state, cloud.partner);
      if (partner === undefined) {
        cloud.state = "drifting";
        cloud.partner = null;
        break;
      }
      flyTo(cloud, partner.x, partner.y, split.joinSpeed);
      if (Math.hypot(partner.x - cloud.x, partner.y - cloud.y) > JOIN_DISTANCE) break;
      for (const fly of own) fly.cloud = partner.id;
      cloud.size = 0;
      events.push({ type: "whitefly-join", x: partner.x, y: partner.y });
      return;
    }
    case "gathering":
      cloud.tight = smooth(cloud.ticks / ticksOf(sink.gatherSeconds));
      if (cloud.ticks < ticksOf(sink.gatherSeconds)) break;
      cloud.state = "sinking";
      cloud.ticks = 0;
      cloud.homeY = cloud.y;
      {
        const target = aimPointOf(state, null);
        cloud.goalX = clamp(target.x, -sideEdge, sideEdge);
        cloud.goalY = Math.max(target.y, sink.lowest);
      }
      events.push({ type: "whitefly-sink", x: cloud.x, y: cloud.y });
      break;
    case "sinking": {
      const sinkTicks = ticksOf(sink.sinkSeconds);
      const part = smooth(cloud.ticks / sinkTicks);
      flyTo(cloud, cloud.goalX, cloud.homeY + (cloud.goalY - cloud.homeY) * part, 900);
      if (cloud.ticks < sinkTicks + ticksOf(sink.holdSeconds)) break;
      cloud.state = "rising";
      cloud.ticks = 0;
      break;
    }
    case "rising":
      cloud.tight = 1 - smooth(cloud.ticks / ticksOf(sink.riseSeconds));
      flyTo(cloud, cloud.x, cloud.homeY, (cloud.homeY - sink.lowest) / sink.riseSeconds);
      if (cloud.ticks < ticksOf(sink.riseSeconds)) break;
      cloud.state = "drifting";
      cloud.ticks = 0;
      cloud.tight = 0;
      newGoal(state, group, cloud);
      break;
  }
  const sinking = cloud.state === "gathering" || cloud.state === "sinking";
  for (const fly of own) fly.sinking = sinking;
  if (cloud.state === "joining") return;
  cloud.dropTicks -= 1;
  if (cloud.dropTicks > 0) return;
  cloud.dropTicks = ticksOf(honeydew.everySeconds);
  dropHoneydew(state, own, events);
}

/** Two small clouds that are calm join: the smaller one flies to the larger one. */
function joinClouds(state: GameState): void {
  const calm = state.attacks.whitefly.clouds.filter(
    (cloud) => cloud.state === "drifting" && cloud.calmTicks === 0 && cloud.waitTicks === 0,
  );
  for (const cloud of calm) {
    const partner = calm.find(
      (other) =>
        other !== cloud &&
        other.state === "drifting" &&
        other.size >= cloud.size &&
        other.size + cloud.size <= CLOUD.most,
    );
    if (partner === undefined) continue;
    cloud.state = "joining";
    cloud.ticks = 0;
    cloud.partner = partner.id;
    return;
  }
}

/** The largest drifting cloud near over Seven gathers for its sink. */
function startSink(state: GameState): void {
  const { whitefly } = state.attacks;
  whitefly.sinkTicks -= 1;
  if (whitefly.sinkTicks > 0) return;
  const { x } = aimPointOf(state, null);
  const ready = whitefly.clouds.filter(
    (cloud) => cloud.state === "drifting" && cloud.waitTicks === 0 && cloud.size >= 2,
  );
  const best = ready.toSorted(
    (one, other) => other.size - one.size || Math.abs(one.x - x) - Math.abs(other.x - x),
  )[0];
  if (best === undefined) {
    whitefly.sinkTicks = ticksOf(0.5);
    return;
  }
  best.state = "gathering";
  best.ticks = 0;
  whitefly.sinkTicks = ticksOf(sink.everySeconds);
}

/** Moves all clouds for one tick, joins the calm ones, and starts a sink. */
export function moveClouds(
  state: GameState,
  free: Whitefly[],
  group: WhiteflyGroup,
  events: SimEvent[],
): void {
  const all = state.enemies.filter(isWhitefly);
  makeClouds(state, all);
  const { whitefly } = state.attacks;
  for (const cloud of whitefly.clouds) {
    const own = all.filter((fly) => fly.cloud === cloud.id);
    cloud.size = own.length;
    moveCloud(
      state,
      group,
      cloud,
      free.filter((fly) => fly.cloud === cloud.id),
      events,
    );
  }
  whitefly.clouds = whitefly.clouds.filter((cloud) => cloud.size > 0);
  joinClouds(state);
  startSink(state);
}

/** The place of a fly in its cloud, from the middle of the cloud: a sunflower that turns slowly. */
export function placeInCloud(
  fly: Whitefly,
  cloud: WhiteflyCloud,
  seconds: number,
): { x: number; y: number } {
  const far = CLOUD.spread * Math.sqrt(fly.place + 0.5) * (1 - cloud.tight * (1 - sink.tight));
  const turn = fly.place * GOLDEN + seconds * CLOUD.turnsPerSecond * 2 * Math.PI;
  const flutter = 2 * Math.PI * (seconds * 1.7 + fly.phase);
  return {
    x: cloud.x + Math.cos(turn) * far + Math.sin(flutter) * CLOUD.flutter,
    y: cloud.y + Math.sin(turn) * far * 0.8 + Math.cos(flutter * 1.3) * CLOUD.flutter,
  };
}

/** Moves one whitefly for one tick: it follows its place in its cloud. */
export function moveWhitefly(state: GameState, fly: Whitefly): void {
  const cloud = cloudOf(state, fly.cloud);
  if (fly.state === "waiting") {
    if (fly.stateTicks >= fly.delayTicks) setState(fly, "flying");
    // It comes down with its cloud.
    if (cloud === undefined) return;
  }
  if (cloud === undefined) return;
  const goal = placeInCloud(fly, cloud, state.tick * TICK_SECONDS);
  const share = Math.min(CLOUD.follow * TICK_SECONDS * (cloud.state === "fleeing" ? 2 : 1), 1);
  const dx = (goal.x - fly.x) * share;
  const dy = (goal.y - fly.y) * share;
  fly.x += dx;
  fly.y += dy;
  const speed = Math.hypot(dx, dy);
  if (speed > 0.3) {
    fly.aimX = dx / speed;
    fly.aimY = dy / speed;
  }
}

/** Gives each fly of a cloud its new place in the order, from 0. */
function reorder(flies: Whitefly[]): void {
  flies.forEach((fly, index) => {
    fly.place = index;
  });
}

/** A part of a cloud that broke flees to its side. */
function flee(cloud: WhiteflyCloud, side: Side, size: number): void {
  cloud.state = "fleeing";
  cloud.ticks = 0;
  cloud.side = side;
  cloud.tight = 0;
  cloud.partner = null;
  cloud.calmTicks = ticksOf(split.rejoinSeconds);
  cloud.size = size;
}

/**
 * A fly died: its cloud breaks into two smaller clouds that flee to the sides, the left half to the left. A cloud with
 * fewer than `split.least` flies left does not break.
 */
export function splitCloud(state: GameState, dead: Whitefly, events: SimEvent[]): void {
  if (dead.hitPoints > 0) return;
  const cloud = cloudOf(state, dead.cloud);
  if (cloud === undefined) return;
  const rest = state.enemies
    .filter(isWhitefly)
    .filter((fly) => fly.cloud === cloud.id && fly.hitPoints > 0 && fly.state === "flying")
    .toSorted((one, other) => one.x - other.x);
  if (rest.length < split.least) {
    reorder(rest);
    return;
  }
  const { whitefly } = state.attacks;
  const left = rest.slice(0, Math.floor(rest.length / 2));
  const right = rest.slice(left.length);
  const other = createCloud(whitefly.nextCloud, cloud.x - 10, cloud.y, 0);
  whitefly.nextCloud += 1;
  whitefly.clouds.push(other);
  for (const fly of left) fly.cloud = other.id;
  reorder(left);
  reorder(right);
  flee(other, -1, left.length);
  flee(cloud, 1, right.length);
  events.push({ type: "whitefly-split", x: dead.x, y: dead.y });
}

/** A stone kills a whitefly always. A burst and a fire take their damage as usual. */
export function whiteflyDamage(fly: Whitefly, by: HitBy, damage: number): number {
  return by === "stone" ? Math.max(damage, fly.hitPoints) : damage;
}

/** The line of a fly while its cloud gathers or sinks onto Seven, else `null`: the bot gets out from under it. */
export function lineOfWhitefly(fly: Whitefly): Heading | null {
  return fly.sinking ? { x: fly.x, y: fly.y, aimX: 0, aimY: -1 } : null;
}
