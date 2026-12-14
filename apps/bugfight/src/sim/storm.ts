import { distanceOf, distanceToLine } from "./geometry.ts";
import {
  CATTAIL,
  CLEG,
  clegCount,
  STORM,
  type ClegGroup,
  type GustStart,
  type PlantGroup,
  type StormGroup,
  type StormStrike,
} from "../content/storm.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import {
  PLAYER_HIT_RADIUS,
  type Cattail,
  type Cleg,
  type GameState,
  type StormBolt,
} from "./state.ts";

// The thunderstorm ("Das Gewitter"): a hazard level of the pond. The lightning jumps from cattail to cattail, at most
// `STORM.reach` units far. First the cattails of its way glow one after the other, then it hits everything on its lines:
// Seven, and the clegs that hunt him. A shot cattail changes its way. The last lightning hits the middle of the field, runs
// out over all cattails and burns them. See `STORM` in `content/storm.ts`.

/** The seconds since the level started. */
export function stormSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The waves of some hazards have no enemies at their start: the cattails and the clegs, for example, come on time. */
export function addNothing(): void {
  // Nothing to add.
}

/** The first state of the level. */
export function firstStormAttack(): GameState["attacks"]["cattail"] {
  return {
    ...{ nextPlants: 0, nextStrike: 0, nextClegs: 0, nextGust: 0 },
    bolts: [],
    finaleTicks: null,
  };
}

/** The lightnings over the field now. */
export function boltsOf(state: GameState): StormBolt[] {
  return state.wave.storm === undefined ? [] : state.attacks.cattail.bolts;
}

/** The time of the whole level, about: until the rain stopped after the last lightning. */
export function stormLength({ strikes }: StormGroup): number {
  // The way of the finale is the longest one: its cattails need about two seconds to glow.
  return Math.max(0, ...strikes.map(({ at, charge }) => at + charge)) + 2 + STORM.endSeconds;
}

/** True until the rain stopped after the finale: the level is not won before. */
export function isStormOn(state: GameState): boolean {
  if (state.wave.storm === undefined) return false;
  const { finaleTicks } = state.attacks.cattail;
  return finaleTicks === null || finaleTicks < ticksOf(STORM.endSeconds);
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without a thunderstorm. */
export function stormPart(state: GameState): number {
  const { storm } = state.wave;
  return storm === undefined ? 0 : Math.min(stormSeconds(state) / stormLength(storm), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsStormHint(state: GameState): boolean {
  return state.wave.storm !== undefined && stormSeconds(state) < STORM.hintSeconds;
}

/** The clouds and the rain of the level, from 0 to 1. After the finale, they go. */
export function stormClouds(state: GameState): number {
  if (state.wave.storm === undefined) return 0;
  const { start, most, comeSeconds, goSeconds } = STORM.clouds;
  const { finaleTicks } = state.attacks.cattail;
  const come = start + (most - start) * smooth(stormSeconds(state) / comeSeconds);
  const gone = finaleTicks === null ? 0 : smooth((finaleTicks * TICK_SECONDS) / goSeconds);
  return come * (1 - gone);
}

/** The wind of the gust now: from -1 (to the left) to 1 (to the right). */
export function stormWind(state: GameState): number {
  const { gusts = [] } = state.wave.storm ?? {};
  const now = stormSeconds(state);
  return gusts.reduce((wind, { at, side }) => {
    const part = (now - at) / STORM.gust.seconds;
    return part <= 0 || part >= 1 ? wind : wind + side * Math.sin(part * Math.PI);
  }, 0);
}

/** How deep a cattail is under the water, from 0 (it stands) to 1. */
export function cattailUnder({ state: now, stateTicks }: Cattail): number {
  const seconds = stateTicks * TICK_SECONDS;
  if (now === "rising") return 1 - smooth((seconds - STORM.rings) / STORM.riseSeconds);
  return now === "sinking" ? smooth(seconds / STORM.sinkSeconds) : 0;
}

const isCattail = (enemy: { kind: string }): enemy is Cattail => enemy.kind === "cattail";

/** The cattails that the lightning can take: all that stand in the field. */
function rods(state: GameState): Cattail[] {
  return state.enemies.filter(isCattail).filter(({ state: now }) => now === "standing");
}

/** The way of a lightning: the cattails and the links between them, as numbers in the list of the cattails. */
type Way = Pick<StormBolt, "path" | "links">;

/** A chain that goes on from these cattails, always to the nearest one that it did not touch yet. */
function chainFrom(all: Cattail[], start: Cattail[], links: number): Cattail[] {
  const path = [...start];
  while (path.length <= links) {
    const last = path.at(-1);
    if (last === undefined) break;
    const next = all
      .filter((rod) => !path.includes(rod) && distanceOf(rod, last) <= STORM.reach)
      .toSorted((one, other) => distanceOf(one, last) - distanceOf(other, last))[0];
    if (next === undefined) break;
    path.push(next);
  }
  return path;
}

/** The distance from a place to the lines between these cattails. */
function farFromPath(path: Cattail[], at: Point): number {
  return Math.min(
    ...path.map((rod, index) => distanceToLine({ from: rod, to: path[index + 1] ?? rod }, at)),
    Infinity,
  );
}

/** A line of cattails as a way: one link between two that are near enough to each other. */
function lineWay(path: Cattail[]): Way {
  return {
    path: path.map(({ id }) => id),
    links: path.flatMap((rod, index) => {
      const next = path[index + 1];
      return next === undefined || distanceOf(rod, next) > STORM.reach
        ? []
        : [{ from: index, to: index + 1 }];
    }),
  };
}

/** A tree from the cattail in the middle of the field: each next link is the shortest one to a new cattail. */
function treeWay(all: Cattail[]): Way {
  const first = all.toSorted(
    (one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y),
  )[0];
  if (first === undefined) return { path: [], links: [] };
  const tree = [first];
  const links: Way["links"] = [];
  for (;;) {
    const next = tree
      .flatMap((rod, from) =>
        all
          .filter((other) => !tree.includes(other) && distanceOf(rod, other) <= STORM.reach)
          .map((other) => ({ from, other, long: distanceOf(rod, other) + from * 3 })),
      )
      .toSorted((one, other) => one.long - other.long)[0];
    if (next === undefined) return { path: tree.map(({ id }) => id), links };
    links.push({ from: next.from, to: tree.length });
    tree.push(next.other);
  }
}

/** The way of a strike through the cattails that stand now. `before`: its way until a cattail of it broke. */
function wayOf(state: GameState, { way }: StormStrike, before: number[] | null): Way {
  const all = rods(state);
  if (way.kind === "tree") return treeWay(all);
  if (way.kind === "seats") {
    const group = state.attacks.cattail.nextPlants - 1;
    const path = way.seats.flatMap((seat) =>
      all.filter((rod) => rod.group === group && rod.seat === seat),
    );
    return lineWay(path);
  }
  if (before !== null) {
    // The part before the broken cattail stays.
    const kept: Cattail[] = [];
    for (const id of before) {
      const rod = all.find((one) => one.id === id);
      if (rod === undefined) break;
      kept.push(rod);
    }
    if (kept.length > 0) return lineWay(chainFrom(all, kept, way.links));
  }
  // It looks at the chain from each cattail, and it takes the one that fits best.
  const best = all
    .map((rod) => {
      const path = chainFrom(all, [rod], way.links);
      const near = farFromPath(path, state.player);
      const short = (way.links + 1 - path.length) * 90;
      const worth = { left: rod.x, seven: near, away: -near }[way.from];
      return { path, worth: worth + short };
    })
    .toSorted((one, other) => one.worth - other.worth)[0];
  return best === undefined ? { path: [], links: [] } : lineWay(best.path);
}

/** The number of the cattails of a lightning that glow now. */
export function litOf({ phase, ticks, strike, path }: StormBolt): number {
  if (phase !== "glow") return path.length;
  return Math.min(Math.floor((ticks * TICK_SECONDS) / strike.step) + 1, path.length);
}

/**
 * The number of the cattails that a lightning reached. It takes all of its way at once. Only the finale starts in the middle
 * and runs out from cattail to cattail.
 */
export function reachedOf({ phase, ticks, strike, path }: StormBolt): number {
  if (phase !== "bolt" || strike.way.kind !== "tree") return path.length;
  return Math.min(Math.floor((ticks * TICK_SECONDS) / STORM.runSeconds) + 1, path.length);
}

/** True if a circle at this place is on the way of a lightning. */
export function onBolt(bolt: StormBolt, at: Point, radius: number): boolean {
  const reached = reachedOf(bolt);
  const places = bolt.places.slice(0, reached);
  return (
    bolt.links.some(({ from, to }) => {
      const one = places[from];
      const other = places[to];
      return (
        one !== undefined &&
        other !== undefined &&
        distanceToLine({ from: one, to: other }, at) < STORM.half + radius
      );
    }) || places.some((place) => distanceOf(place, at) < STORM.rod + radius)
  );
}

/** True if a lightning hits Seven now. */
export function stormHurts(state: GameState): boolean {
  return boltsOf(state).some(
    (bolt) => bolt.phase === "bolt" && onBolt(bolt, state.player, PLAYER_HIT_RADIUS * 0.6),
  );
}

/**
 * The level for one tick (`startAttacks` of the kind "cattail"): the cattails, the clegs, the gusts and the lightnings come
 * on time.
 */
export function stormRages(
  state: GameState,
  _free: Cattail[],
  group: StormGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.cattail;
  const now = stormSeconds(state);
  if (director.finaleTicks !== null) director.finaleTicks += 1;
  for (const bolt of director.bolts) moveBolt(state, bolt, events);
  director.bolts = director.bolts.filter(
    ({ phase, ticks }) => phase !== "fade" || ticks < ticksOf(STORM.fadeSeconds),
  );
  leaveStorm(state, group);
  if (state.over !== null) return;
  for (;;) {
    const plants = group.plants[director.nextPlants];
    if (plants === undefined || plants.at > now) break;
    addPlants(state, plants, director.nextPlants, events);
    director.nextPlants += 1;
  }
  for (;;) {
    const clegs = group.clegs[director.nextClegs];
    if (clegs === undefined || clegs.at > now) break;
    director.nextClegs += 1;
    addClegs(state, clegs);
  }
  for (;;) {
    const gust = group.gusts[director.nextGust];
    if (gust === undefined || gust.at > now) break;
    director.nextGust += 1;
    blow(state, gust, events);
  }
  for (;;) {
    const strike = group.strikes[director.nextStrike];
    if (strike === undefined || strike.at > now) break;
    director.nextStrike += 1;
    director.bolts.push(newBolt(state, strike, director.nextStrike));
  }
}

/** The ticks until a lightning comes: its cattails glow one after the other, then it charges. */
function glowTicks({ step, charge }: StormStrike, count: number): number {
  return ticksOf(step * Math.max(count - 1, 0) + charge);
}

function newBolt(state: GameState, strike: StormStrike, id: number): StormBolt {
  const way = wayOf(state, strike, null);
  return {
    ...{ id, strike, ...way, places: placesOf(state, way.path) },
    ...{ phase: "glow", ticks: 0, left: glowTicks(strike, way.path.length), hits: 0 },
  };
}

function placesOf(state: GameState, path: number[]): Point[] {
  const all = new Map(state.enemies.filter(isCattail).map((rod) => [rod.id, rod]));
  return path.flatMap((id) => {
    const rod = all.get(id);
    return rod === undefined ? [] : [{ x: rod.x, y: rod.y }];
  });
}

/** A lightning for one tick: its way glows, it hits, and its light fades. */
function moveBolt(state: GameState, bolt: StormBolt, events: SimEvent[]): void {
  const { strike } = bolt;
  const litBefore = litOf(bolt);
  bolt.ticks += 1;
  if (bolt.phase === "fade") return;
  if (bolt.phase === "bolt") {
    burn(state, bolt, events);
    if (strike.way.kind === "tree") burstRods(state, bolt.path.slice(0, reachedOf(bolt)), events);
    if (bolt.ticks >= ticksOf(strike.hold)) Object.assign(bolt, { phase: "fade", ticks: 0 });
    return;
  }
  const standing = new Set(rods(state).map(({ id }) => id));
  if (bolt.path.some((id) => !standing.has(id))) {
    const old = bolt.path;
    Object.assign(bolt, wayOf(state, strike, old));
    // A new link must show for some time before the lightning comes.
    if (bolt.path.some((id) => !old.includes(id)))
      bolt.left = Math.max(bolt.left, ticksOf(STORM.again));
  }
  bolt.places = placesOf(state, bolt.path);
  const lit = litOf(bolt);
  const place = bolt.places[lit - 1];
  if (place !== undefined && (lit > litBefore || bolt.ticks === 1))
    events.push({ type: "cattail-glow", ...place, number: lit });
  bolt.left -= 1;
  if (bolt.left > 0) return;
  // No cattail is left on its way: no lightning. But the finale always comes to its end.
  const finale = strike.way.kind === "tree";
  bolt.phase = "bolt";
  bolt.ticks = 0;
  const first = bolt.places[0] ?? { x: 0, y: 0 };
  if (bolt.places.length > 0 || finale)
    events.push({ type: "storm-strike", ...first, count: bolt.places.length, finale });
  burn(state, bolt, events);
  if (finale) state.attacks.cattail.finaleTicks = 0;
}

/** The lightning takes the clegs on its way: each one gives more pollen than the one before. */
function burn(state: GameState, bolt: StormBolt, events: SimEvent[]): void {
  const { first, most } = STORM.pollen;
  const dead = state.enemies.filter(
    (enemy): enemy is Cleg =>
      enemy.kind === "cleg" && onBolt(bolt, enemy, CLEG.radius * 0.6 + STORM.sticky),
  );
  if (dead.length === 0) return;
  const gone = new Set(dead.map(({ id }) => id));
  state.enemies = state.enemies.filter(({ id }) => !gone.has(id));
  for (const { id, x, y } of dead) {
    bolt.hits += 1;
    const grains = Math.min(first + bolt.hits - 1, most, spareGrains(state));
    if (grains > 0) dropPollen(state, x, y, grains);
    events.push({ type: "cleg-zapped", id, x, y, strike: bolt.id, count: bolt.hits });
  }
}

/** The grains that a cleg may give now: each one that lives or still comes keeps the grain of a shot one. */
function spareGrains(state: GameState): number {
  const { clegs = [] } = state.wave.storm ?? {};
  const toCome = clegCount({ clegs: clegs.slice(state.attacks.cattail.nextClegs) });
  const living = state.enemies.filter(({ kind }) => kind === "cleg").length;
  return Math.max(openGrains(state) - (toCome + living) * STORM.pollen.shot, STORM.pollen.shot);
}

/** The finale burns the cattails that it reaches: their fluff flies over the pond. */
function burstRods(state: GameState, path: number[], events: SimEvent[]): void {
  const reached = new Set(path);
  const gone = state.enemies.filter((enemy) => isCattail(enemy) && reached.has(enemy.id));
  if (gone.length === 0) return;
  for (const { id, x, y } of gone) {
    events.push({ type: "enemy-died", id, kind: "cattail", x, y });
  }
  state.enemies = state.enemies.filter((enemy) => !gone.includes(enemy));
}

/** True after the last lightning ran over the field: the cattails that it did not reach go down. */
function isFinaleOver(state: GameState): boolean {
  const { finaleTicks, bolts } = state.attacks.cattail;
  return finaleTicks !== null && bolts.every(({ phase }) => phase === "fade");
}

/** What is over: the old cattails go down, and the clegs fly away after the finale. */
function leaveStorm(state: GameState, { plants }: StormGroup): void {
  const now = stormSeconds(state);
  for (const enemy of state.enemies) {
    if (!isCattail(enemy) || enemy.state !== "standing") continue;
    if (now < (plants[enemy.group]?.until ?? Infinity) && !isFinaleOver(state)) continue;
    enemy.state = "sinking";
    enemy.stateTicks = 0;
  }
  const out = CLEG.radius * 2;
  state.enemies = state.enemies.filter((enemy) => {
    if (isCattail(enemy))
      return enemy.state !== "sinking" || enemy.stateTicks < ticksOf(STORM.sinkSeconds);
    if (enemy.kind !== "cleg" || enemy.state === "hunting") return true;
    const gone =
      enemy.y > FIELD.height / 2 + out ||
      (enemy.x * enemy.aimX > 0 && Math.abs(enemy.x) > FIELD.width / 2 + out);
    return !gone;
  });
}

/** A group of cattails comes up. A ring comes up around Seven. */
function addPlants(
  state: GameState,
  { places, ring }: PlantGroup,
  group: number,
  events: SimEvent[],
): void {
  const { x, y } = STORM.ringMost;
  const middle =
    ring === undefined
      ? { x: 0, y: 0 }
      : { x: clamp(state.player.x, -x, x), y: clamp(state.player.y, -y, y) };
  places.forEach((place, seat) => {
    const at = { x: middle.x + place.x, y: middle.y + place.y };
    state.enemies.push({
      id: state.nextId,
      kind: "cattail",
      ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
      hitPoints: CATTAIL.hitPoints,
      state: "rising",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ group, seat, homeX: at.x, homeY: at.y, lean: 0 },
    });
    state.nextId += 1;
    events.push({ type: "water-ring", ...at, size: 1.1 });
  });
  const first = places[0];
  if (first !== undefined)
    events.push({ type: "cattails-rise", x: middle.x + first.x, y: middle.y + first.y });
}

/** Moves a cattail for one tick: it comes up, it goes down, and the cattails of a ring come nearer to each other. */
export function moveCattail(
  _state: GameState,
  rod: Cattail,
  { plants }: StormGroup,
  events: SimEvent[],
): void {
  rod.lean = Math.max(rod.lean - 4 * TICK_SECONDS, 0);
  if (rod.state === "rising") {
    if (rod.stateTicks === ticksOf(STORM.rings + STORM.riseSeconds * 0.35))
      events.push({ type: "water-ring", x: rod.x, y: rod.y, size: 0.9 });
    if (rod.stateTicks >= ticksOf(STORM.rings + STORM.riseSeconds)) {
      rod.state = "standing";
      rod.stateTicks = 0;
    }
    return;
  }
  const group = plants[rod.group];
  if (group?.ring === undefined || rod.state !== "standing") return;
  const part = smooth((rod.stateTicks * TICK_SECONDS) / group.ring.seconds);
  const place = group.places[rod.seat] ?? { x: 0, y: 0 };
  const away = (1 - group.ring.to) * part;
  rod.x = rod.homeX - place.x * away;
  rod.y = rod.homeY - place.y * away;
}

/** A stone bends a cattail. */
export function bendCattail(rod: Cattail): void {
  rod.lean = 1;
}

/** Some clegs come in from a side, one after the other. */
function addClegs(state: GameState, { side, y, count, way }: ClegGroup): void {
  for (let index = 0; index < count; index++) {
    const x = side * (FIELD.width / 2 + 40 + index * STORM.cleg.gap);
    const high = y + (index % 2 === 0 ? 1 : -1) * 22;
    state.enemies.push({
      id: state.nextId,
      kind: "cleg",
      ...{ x, y: high, prevX: x, prevY: high },
      hitPoints: CLEG.hitPoints,
      state: way === "line" ? "crossing" : "hunting",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ aimX: -side, aimY: 0, phase: random(state) },
    });
    state.nextId += 1;
  }
}

/** Moves a cleg for one tick: it hunts Seven in wide curves, and the wind blows it to the side. */
export function moveCleg(state: GameState, cleg: Cleg): void {
  const { speed, line, turn, weave } = STORM.cleg;
  const over = state.attacks.cattail.finaleTicks !== null;
  if (over && cleg.state !== "fleeing") cleg.state = "fleeing";
  const seconds = cleg.stateTicks * TICK_SECONDS;
  if (cleg.state === "hunting") {
    const to = Math.atan2(state.player.y - cleg.y, state.player.x - cleg.x);
    const wave = Math.sin((seconds * weave.perSecond + cleg.phase) * 2 * Math.PI) * weave.angle;
    const now = Math.atan2(cleg.aimY, cleg.aimX);
    const gap = Math.atan2(Math.sin(to + wave - now), Math.cos(to + wave - now));
    const next = now + clamp(gap, -turn * TICK_SECONDS, turn * TICK_SECONDS);
    cleg.aimX = Math.cos(next);
    cleg.aimY = Math.sin(next);
  }
  if (cleg.state === "fleeing") {
    cleg.aimX *= 0.97;
    cleg.aimY = cleg.aimY * 0.97 + 0.03;
  }
  const pace = { hunting: speed, crossing: line, fleeing: speed * 2.6 }[cleg.state];
  cleg.x += (cleg.aimX * pace + stormWind(state) * STORM.gust.push) * TICK_SECONDS;
  cleg.y += cleg.aimY * pace * TICK_SECONDS;
  if (cleg.state === "crossing") cleg.y += Math.sin(seconds * 5 + cleg.phase * 6) * 0.25;
}

/** A shot cleg drops its grain. */
export function clegDied(state: GameState, { x, y }: Cleg): void {
  dropPollen(state, x, y, STORM.pollen.shot);
}

/** A gust comes: big drops fall at a slant, with gaps between them. */
function blow(state: GameState, { side, drops }: GustStart, events: SimEvent[]): void {
  const { side: across, fall, radius } = STORM.gust.drop;
  const top = FIELD.height / 2 + 30;
  // They fall to the side: the first one starts far out, so that they come down over the whole field.
  const slant = (FIELD.height * across) / fall;
  const wide = (FIELD.width + slant) / drops;
  const out = FIELD.width / 2 + 30;
  for (let index = 0; index < drops; index++) {
    const far = (index + 0.2 + 0.6 * random(state)) * wide - slant - out;
    // A drop that starts next to the field comes in at its side, lower.
    const late = Math.max(-out - far, 0);
    const x = side * (far + late);
    const y = top - (late * fall) / across;
    state.drops.push({
      ...{ x, y, prevX: x, prevY: y },
      speedX: across * side,
      speedY: -fall,
      radius,
      look: "water",
    });
  }
  events.push({ type: "storm-gust", side });
}
