import {
  PEARL,
  type PearlGiftName,
  type PearlPicture,
  type PetalRing,
  type Plant,
  type PlantShape,
} from "../content/pearl.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropPollen } from "./loot.ts";
import type { RoundBox } from "./pearl-physics.ts";
import { random } from "./random.ts";
import type { GameState, PondTile } from "./state.ts";

// The things in the water of the level of the water pearl (`pearl.ts`): duckweed, lotus buds, snails and their eggs, the
// petals of the great water lily, and the pads that swim to and fro. See `PEARL` in `content/pearl.ts`.

const isTile = (enemy: GameState["enemies"][number]): enemy is PondTile =>
  enemy.kind === "pondtile";

/** The plants in the field now. */
export function tilesOf(state: GameState): PondTile[] {
  return state.enemies.filter(isTile);
}

export function plantShapeOf(plant: Plant): PlantShape {
  return PEARL.shapes[plant];
}

/** The box of a plant at its place. */
export function boxOf({ plant, x, y }: PondTile): RoundBox {
  const { halfX, halfY, round } = plantShapeOf(plant);
  return { x, y, halfX, halfY, round };
}

/** True for a plant that the pearl can break. The pads and the closed heart of the lily stay. */
export function isBreakable({ layers }: Pick<PondTile, "layers">): boolean {
  return layers > 0;
}

/** The layers that the pearl must still break, from 1. */
export function layersLeft({ hitPoints, layers }: Pick<PondTile, "hitPoints" | "layers">): number {
  return layers === 0 ? 0 : clamp(Math.ceil(hitPoints / PEARL.layer - 0.001), 1, layers);
}

/** True while a weapon and the pearl do not reach it: the current carries it. */
export function isAdrift({ state }: PondTile): boolean {
  return state !== "resting";
}

type Start = {
  plant: Plant;
  x: number;
  y: number;
  layers?: number;
  ring?: PondTile["ring"];
  pad?: PondTile["pad"];
};

function newTile(state: GameState, start: Start): PondTile {
  const id = state.nextId;
  state.nextId += 1;
  const { plant, x, y, ring = null, pad = null } = start;
  const layers = start.layers ?? plantShapeOf(plant).layers;
  return {
    id,
    kind: "pondtile",
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: PEARL.layer * Math.max(layers, 1),
    state: "coming",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ plant, layers, homeX: x, homeY: y, ring, pad },
    // A snail crawls to the far side of the field.
    side: x > 0 ? -1 : 1,
    ...{ eaten: 0, chewTicks: 0, hideTicks: 0, grains: 0, gifts: [], hitTicks: 999 },
  };
}

/** The place of a cell of the grid. */
export function cellAt(column: number, row: number): { x: number; y: number } {
  const { top, stepX, stepY } = PEARL.grid;
  return { x: (column - 7) * stepX, y: top - row * stepY };
}

const signs: Record<string, Plant | undefined> = PEARL.signs;

/** The plants of a picture: its rows, its pads, and the water lily with its rings of petals. */
function startsOf({ rows, pads, rings }: PearlPicture): Start[] {
  const starts: Start[] = rows.flatMap((row, line) =>
    Array.from(row).flatMap((sign, column) => {
      const plant = signs[sign];
      return plant === undefined ? [] : [{ plant, ...cellAt(column, line) }];
    }),
  );
  for (const { x, y, reach, seconds, phase } of pads)
    starts.push({ plant: "pad", x, y, pad: { middle: x, reach, seconds, phase } });
  if (rings.length > 0) starts.push({ plant: "heart", ...PEARL.lily });
  for (const ring of rings) starts.push(...petalsOf(ring));
  return starts;
}

function petalsOf({ count, radius, layers, turn }: PetalRing): Start[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return { plant: "petal", ...PEARL.lily, layers, ring: { angle, radius, turn } };
  });
}

/** The current brings the plants of a picture. The dice hide its pollen and its gifts in them. */
export function addPicture(state: GameState, picture: PearlPicture): void {
  const tiles = startsOf(picture).map((start) => newTile(state, start));
  hidePollen(state, tiles, picture.pollen.plants);
  hideGifts(state, tiles, picture.gifts);
  state.enemies.push(...tiles);
}

/** Puts the list in a random order. Only the generator of the loot: the fights do not change. */
function shuffled<T>(state: GameState, list: readonly T[]): T[] {
  return list
    .map((item) => ({ item, at: random(state.lootDice) }))
    .toSorted((one, other) => one.at - other.at)
    .map(({ item }) => item);
}

/** Each snail has its own grains. The others share the rest, at most one in each. The last ones get what is left. */
function hidePollen(state: GameState, tiles: PondTile[], grains: number): void {
  let left = grains;
  for (const tile of tiles) {
    if (tile.plant !== "snail") continue;
    tile.grains = Math.min(PEARL.snail.grains, left);
    left -= tile.grains;
  }
  const others = shuffled(
    state,
    tiles.filter((tile) => isBreakable(tile) && tile.plant !== "snail"),
  );
  // With more grains than plants, some plants have two.
  for (; left > 0 && others.length > 0;) {
    for (const tile of others.slice(0, left)) {
      tile.grains += 1;
      left -= 1;
    }
  }
}

/**
 * Hides the gifts. They are in the plants that the pearl reaches first (the lower half of the picture, the outer petals):
 * help that comes at the end helps nobody. Never two gifts in one plant.
 */
function hideGifts(state: GameState, tiles: PondTile[], gifts: readonly PearlGiftName[]): void {
  const hiding = tiles.filter((tile) => isBreakable(tile) && tile.plant !== "snail");
  const near = hiding
    .toSorted((one, other) =>
      one.ring !== null && other.ring !== null
        ? other.ring.radius - one.ring.radius
        : one.homeY - other.homeY,
    )
    .slice(0, Math.max(Math.ceil(hiding.length * 0.6), gifts.length));
  const places = shuffled(state, near);
  gifts.forEach((gift, index) => {
    places[index]?.gifts.push(gift);
  });
}

/** The current takes the rest of the plants away. */
export function takeAway(state: GameState): void {
  for (const tile of tilesOf(state)) {
    tile.state = "leaving";
    tile.stateTicks = 0;
  }
}

/** The plants are at their places: the pearl can hit them now. */
export function settle(state: GameState): void {
  for (const tile of tilesOf(state)) {
    tile.state = "resting";
    tile.stateTicks = 0;
  }
}

/** The side from which the current comes: it changes with each picture. */
export function currentSide(state: GameState): 1 | -1 {
  return state.attacks.pearl.picture % 2 === 0 ? -1 : 1;
}

/** How far the current still carries a plant to the side now. Each row has its own pace. */
function driftOf(state: GameState, { state: now, stateTicks, homeY }: PondTile): number {
  const { come, leave } = PEARL;
  const side = currentSide(state);
  const lag = 0.12 * Math.sin(homeY * 0.05);
  if (now === "coming") {
    const part = clamp((stateTicks / ticksOf(come.seconds)) * (1 + Math.abs(lag)), 0, 1);
    return side * come.way * (1 - part) ** 3;
  }
  if (now === "leaving") {
    const part = stateTicks / ticksOf(leave.seconds);
    return -side * come.way * Math.max(part * (1 + lag), 0) ** 2.2;
  }
  return 0;
}

/** Moves a plant for one tick: the current carries it, a pad swims, a petal turns around the heart, a snail crawls. */
export function movePlant(state: GameState, tile: PondTile, events: SimEvent[]): void {
  tile.hitTicks += 1;
  const { ring, pad } = tile;
  if (ring !== null) {
    ring.angle += ring.turn * TICK_SECONDS;
    tile.homeX = PEARL.lily.x + Math.cos(ring.angle) * ring.radius;
    tile.homeY = PEARL.lily.y + Math.sin(ring.angle) * ring.radius;
  }
  if (pad !== null) {
    pad.phase += TICK_SECONDS / pad.seconds;
    tile.homeX = pad.middle + Math.sin(pad.phase * Math.PI * 2) * pad.reach;
  }
  if (tile.plant === "snail" && tile.state === "resting") crawl(state, tile, events);
  tile.x = tile.homeX + driftOf(state, tile);
  tile.y = tile.homeY;
}

/** The snail turns this far from the side edge. */
const SNAIL_EDGE = FIELD.width / 2 - 90;

/** A snail crawls along its row and eats what lies in its way. It stops while it chews or hides in its shell. */
function crawl(state: GameState, snail: PondTile, events: SimEvent[]): void {
  snail.hideTicks = Math.max(snail.hideTicks - 1, 0);
  snail.chewTicks = Math.max(snail.chewTicks - 1, 0);
  if (snail.hideTicks > 0 || snail.chewTicks > 0) return;
  const ahead = tilesOf(state).find(
    (tile) =>
      tile.id !== snail.id &&
      tile.state === "resting" &&
      Math.abs(tile.y - snail.y) < 30 &&
      (tile.x - snail.x) * snail.side > 0 &&
      Math.abs(tile.x - snail.x) < PEARL.shapes.snail.round + 40,
  );
  if (ahead?.plant === "duckweed") {
    eat(state, snail, ahead, events);
    return;
  }
  // It turns before its eggs, before another snail and before the edge.
  if (ahead !== undefined || snail.homeX * snail.side > SNAIL_EDGE)
    snail.side = -snail.side > 0 ? 1 : -1;
  const pace = smooth(snail.stateTicks / ticksOf(0.6)) * PEARL.snail.speed;
  snail.homeX += snail.side * pace * TICK_SECONDS;
}

/** The snail eats a plant: the pollen and the gift of it are in the snail now. */
function eat(state: GameState, snail: PondTile, plant: PondTile, events: SimEvent[]): void {
  snail.eaten += 1;
  snail.grains += plant.grains;
  snail.gifts.push(...plant.gifts);
  snail.chewTicks = ticksOf(PEARL.snail.chewSeconds);
  state.enemies = state.enemies.filter(({ id }) => id !== plant.id);
  events.push({ type: "snail-bite", x: plant.x, y: plant.y });
  // A full snail lays its eggs behind it, on its free way.
  if (snail.eaten % PEARL.snail.eggsAfter !== 0) return;
  const x = snail.x - snail.side * PEARL.grid.stepX;
  if (Math.abs(x) > SNAIL_EDGE) return;
  const taken = tilesOf(state).some(
    (tile) => Math.hypot(tile.x - x, tile.y - snail.y) < 88 && tile.id !== snail.id,
  );
  if (taken) return;
  const eggs = newTile(state, { plant: "jelly", x, y: snail.y });
  eggs.state = "resting";
  eggs.hitTicks = 0;
  state.enemies.push(eggs);
}

/**
 * The pearl hits a plant: it takes one layer, the heavy one all. Returns true if the plant is broken now. The caller takes
 * it out of the field (`plantBroke()` gives what was in it).
 */
export function strikePlant(tile: PondTile, layers: number): boolean {
  tile.hitTicks = 0;
  if (!isBreakable(tile)) return false;
  // A stone took a part of a layer: the pearl still takes the whole layer.
  tile.hitPoints = (layersLeft(tile) - layers) * PEARL.layer;
  if (tile.plant === "snail") tile.hideTicks = ticksOf(PEARL.snail.hideSeconds);
  return tile.hitPoints <= 0;
}

/** A broken plant gives its pollen and its gift, also when a stone broke it (`onDeath` of its kind). */
export function plantBroke(state: GameState, { x, y, grains, gifts }: PondTile): void {
  // Some clumps: a snail with a full belly rains pollen.
  for (let left = grains; left > 0; left -= 2) dropPollen(state, x, y, Math.min(left, 2), 0.62);
  gifts.forEach((gift, index) => {
    const at = { x: clamp(x + index * 70, -700, 700), y };
    state.attacks.pearl.gifts.push({
      ...{ gift, ...at, prevX: at.x, prevY: at.y, homeX: at.x, ticks: 0 },
    });
  });
}
