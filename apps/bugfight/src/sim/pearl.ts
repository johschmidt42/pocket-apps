import { PEARL, type PearlGroup, type PearlPicture, type PearlGiftName } from "../content/pearl.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import type { LessonHint } from "./lesson.ts";
import { sendPollen } from "./loot.ts";
import { addDanceMidges } from "./dance-midges.ts";
import {
  bounced,
  EDGE,
  offBack,
  steepened,
  touchOf,
  touchOnWay,
  turned,
  type RoundBox,
} from "./pearl-physics.ts";
import {
  addPicture,
  boxOf,
  currentSide,
  isBreakable,
  plantBroke,
  settle,
  strikePlant,
  takeAway,
  tilesOf,
} from "./pearl-plants.ts";
import { random } from "./random.ts";
import type { GameState, DanceMidge, Pearl, PondTile } from "./state.ts";

// The water pearl ("Die Wasserperle"): a hazard level on the pond in the evening, after "Breakout" and "Arkanoid". A drop
// of water bounces off the back of Seven and breaks the plants at the top. A pearl that falls out of the field bursts. The
// last one costs Seven a spot, and a new one rolls off a lotus leaf. Four pictures come one after the other. Each one has
// its time: then the current takes the rest away. See `PEARL` in `content/pearl.ts`.
//
// `pearlsPlay()` does all of it once in each tick. Then each pearl, each plant and each midge moves by itself.

type Director = GameState["attacks"]["pearl"];

/** The first state of the level: no picture yet. */
export function firstPearlAttack(): Director {
  return {
    picture: -1,
    phase: "coming",
    phaseTicks: 0,
    nextMidges: 0,
    row: 0,
    gifts: [],
    trayTicks: 0,
    steelTicks: 0,
    net: false,
    burst: false,
    cleared: 0,
    sevenX: 0,
    sevenY: 0,
  };
}

/** A wave of the water pearl has no enemies at its start: the current brings them. */
export function addPearls(): void {
  // Nothing to add.
}

const isPearl = (enemy: GameState["enemies"][number]): enemy is Pearl => enemy.kind === "pearl";
const isDanceMidge = (enemy: GameState["enemies"][number]): enemy is DanceMidge =>
  enemy.kind === "dancemidge";

/** The pearls in the field, also one on its leaf. */
export function pearlsOf(state: GameState): Pearl[] {
  return state.enemies.filter(isPearl);
}

/** The picture now, or null in other levels and before the first one. */
export function pictureOf(state: GameState): PearlPicture | null {
  return state.wave.pearl?.pictures[state.attacks.pearl.picture] ?? null;
}

/** True until the last picture is gone and Seven has its pollen. */
export function isPearlPlaying(state: GameState): boolean {
  if (state.wave.pearl === undefined) return false;
  const { phase, phaseTicks } = state.attacks.pearl;
  return (
    phase !== "ending" ||
    phaseTicks < ticksOf(PEARL.endSeconds) ||
    state.loot.some((piece) => piece.kind === "pollen" && piece.homing === true)
  );
}

/** The part of the time of this picture that is over, from 0 to 1. */
function picturePart(state: GameState): number {
  const { phase, phaseTicks } = state.attacks.pearl;
  if (phase === "coming") return 0;
  if (phase !== "playing") return 1;
  return Math.min(phaseTicks / ticksOf(pictureOf(state)?.seconds ?? 1), 1);
}

/** The part of the level that is over, from 0 to 1: the pictures, and the time of this one. */
export function pearlPart(state: GameState): number {
  const { pearl } = state.wave;
  if (pearl === undefined) return 0;
  const { picture } = state.attacks.pearl;
  return clamp((Math.max(picture, 0) + picturePart(state)) / pearl.pictures.length, 0, 1);
}

/** The hint now: the rule at the start, then the idea of the snails and of the lily when they come. */
export function pearlHint(state: GameState): LessonHint | null {
  const picture = pictureOf(state);
  const { phase, phaseTicks } = state.attacks.pearl;
  const seconds = phaseTicks / TICKS_PER_SECOND + (phase === "coming" ? 0 : PEARL.come.seconds);
  if (picture === null || (phase !== "coming" && phase !== "playing")) return null;
  if (seconds > PEARL.hintSeconds) return null;
  if (picture.name === "carpet") return "pearl";
  if (picture.name === "snails") return "snails";
  return picture.name === "lily" ? "lily" : null;
}

/** How strong the current pulls now, from 0 to 1: it warns the player in the last seconds of a picture. */
export function currentPull(state: GameState): number {
  const { phase, phaseTicks } = state.attacks.pearl;
  if (state.wave.pearl === undefined) return 0;
  if (phase === "leaving" || phase === "coming") return 1;
  const left = (pictureOf(state)?.seconds ?? 0) - phaseTicks / TICKS_PER_SECOND;
  return phase === "playing" ? smooth(1 - left / PEARL.leave.warnSeconds) * 0.6 : 0;
}

/** The shape of Seven that the pearl bounces off: his back, or his lotus leaf. */
export function backOf({ player, attacks }: GameState): RoundBox {
  const { halfX, round, lift } = attacks.pearl.trayTicks > 0 ? PEARL.tray : PEARL.back;
  return { x: player.x, y: player.y + lift, halfX, halfY: 0, round };
}

/** True in the tick in which the last pearl burst: it costs Seven a spot (`playerHits()`). */
export function pearlHurts(state: GameState): boolean {
  return state.attacks.pearl.burst;
}

/** The level for one tick (`startAttacks` of the kind "pearl"). */
export function pearlsPlay(
  state: GameState,
  _free: Pearl[],
  group: PearlGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.pearl;
  const { player } = state;
  director.burst = false;
  director.phaseTicks += 1;
  director.trayTicks = Math.max(director.trayTicks - 1, 0);
  director.steelTicks = Math.max(director.steelTicks - 1, 0);
  if (director.picture < 0) nextPicture(state, group, events);
  turnPage(state, group, events);
  if (director.phase === "ending") return;
  for (const pearl of pearlsOf(state)) {
    if (pearl.state === "rolling") roll(pearl, events);
    else fly(state, pearl, events);
  }
  bringPearl(state);
  sinkGifts(state, events);
  midgesLeave(state);
  director.sevenX = player.x;
  director.sevenY = player.y;
}

/** The current brings the next picture. After the last one, the level ends. */
function nextPicture(state: GameState, group: PearlGroup, events: SimEvent[]): void {
  const director = state.attacks.pearl;
  director.picture += 1;
  director.phaseTicks = 0;
  director.nextMidges = 0;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "pondtile");
  const picture = group.pictures[director.picture];
  if (picture === undefined) {
    endLevel(state);
    return;
  }
  director.phase = "coming";
  addPicture(state, picture);
  for (const pearl of pearlsOf(state))
    pearl.cruise = Math.max(pearl.cruise * PEARL.ball.calm, PEARL.ball.start);
  events.push({ type: "pond-current", x: currentSide(state) * 700, y: 200, away: false });
}

/** The end: no pearl and no midge is left, and the player collects the last pollen. */
function endLevel(state: GameState): void {
  const director = state.attacks.pearl;
  director.phase = "ending";
  director.gifts = [];
  director.net = false;
  director.trayTicks = 0;
  director.steelTicks = 0;
  state.enemies = state.enemies.filter((enemy) => !isPearl(enemy) && !isDanceMidge(enemy));
}

/** The phases of a picture: the plants come, the game runs, and then no plant is left or the time is over. */
function turnPage(state: GameState, group: PearlGroup, events: SimEvent[]): void {
  const director = state.attacks.pearl;
  const picture = pictureOf(state);
  if (picture === null) return;
  const now = director.phaseTicks;
  const enter = (phase: Director["phase"]) => {
    director.phase = phase;
    director.phaseTicks = 0;
  };
  switch (director.phase) {
    case "coming":
      if (now < ticksOf(PEARL.come.seconds)) return;
      settle(state);
      enter("playing");
      return;
    case "playing": {
      const midges = picture.midges[director.nextMidges];
      if (midges !== undefined && now >= ticksOf(midges.at)) {
        addDanceMidges(state, midges);
        director.nextMidges += 1;
      }
      if (!tilesOf(state).some(isBreakable)) {
        clearPicture(state, picture, events);
        enter("cleared");
      } else if (now >= ticksOf(picture.seconds)) {
        takeAway(state);
        events.push({ type: "pond-current", x: -currentSide(state) * 700, y: 200, away: true });
        enter("leaving");
      }
      return;
    }
    case "cleared":
      if (now < ticksOf(PEARL.clearSeconds)) return;
      // The great water lily stays open until the end of the level.
      if (director.picture === group.pictures.length - 1) {
        nextPicture(state, group, events);
        return;
      }
      takeAway(state);
      enter("leaving");
      return;
    case "leaving":
      if (now >= ticksOf(PEARL.leave.seconds)) nextPicture(state, group, events);
      return;
    case "ending":
      return;
  }
}

/** No plant is left: the bonus of the picture flies to Seven. The great water lily opens for it. */
function clearPicture(state: GameState, picture: PearlPicture, events: SimEvent[]): void {
  state.attacks.pearl.cleared += 1;
  const at = picture.name === "lily" ? PEARL.lily : { x: 0, y: 190 };
  for (let left = picture.pollen.clear; left > 0; left -= 2) {
    const turn = left * 1.9;
    const far = picture.name === "lily" ? 30 : 160;
    const place = { x: at.x + Math.cos(turn) * far, y: at.y + Math.sin(turn) * far * 0.5 };
    sendPollen(state, place.x, place.y, Math.min(left, 2));
  }
  events.push({ type: picture.name === "lily" ? "lily-open" : "picture-cleared", ...at });
}

/** Without a pearl in the field, a new one comes on its lotus leaf: from the side that is farther from Seven. */
function bringPearl(state: GameState): void {
  const { phase, picture, phaseTicks } = state.attacks.pearl;
  if (phase === "ending" || pearlsOf(state).length > 0 || state.over !== null) return;
  // At the start, the player first sees the plants come.
  if (picture === 0 && phase === "coming" && phaseTicks < ticksOf(0.6)) return;
  const side = state.player.x > 0 ? -1 : 1;
  const id = state.nextId;
  state.nextId += 1;
  const { x, y } = PEARL.roll;
  state.enemies.push({
    id,
    kind: "pearl",
    ...{ x: side * x, y, prevX: side * x, prevY: y },
    hitPoints: 1,
    state: "rolling",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ speedX: 0, speedY: 0, cruise: PEARL.ball.start, side, idle: 0, pushTicks: 0 },
    dent: { x: 0, y: 1, ticks: 999 },
  });
}

/** The pearl lies on its leaf. Then the leaf tips, and the pearl rolls off, up into the field. */
function roll(pearl: Pearl, events: SimEvent[]): void {
  if (pearl.stateTicks < ticksOf(PEARL.roll.seconds)) return;
  pearl.state = "bouncing";
  pearl.stateTicks = 0;
  pearl.speedX = -pearl.side * PEARL.roll.speed.x;
  pearl.speedY = PEARL.roll.speed.y;
  events.push({ type: "pearl-roll", x: pearl.x, y: pearl.y });
}

/** One pearl for one tick: what it touches now, and its new speed. Its move comes after that (`movePearl()`). */
function fly(state: GameState, pearl: Pearl, events: SimEvent[]): void {
  pearl.dent.ticks += 1;
  pearl.pushTicks = Math.max(pearl.pushTicks - 1, 0);
  offEdges(pearl, events);
  if (state.over === null) offSeven(state, pearl, events);
  offPlants(state, pearl, events);
  offMidges(state, pearl, events);
  if (!fallsOut(state, pearl, events)) keepPace(state, pearl);
}

/** The pearl flies in a new direction. `out`: away from the thing that it hit. */
function bounce(pearl: Pearl, speed: Point, out: Point): void {
  pearl.speedX = speed.x;
  pearl.speedY = speed.y;
  pearl.dent = { ...out, ticks: 0 };
}

const speedOf = ({ speedX, speedY }: Pearl): Point => ({ x: speedX, y: speedY });

/** The side edges and the top edge send the pearl back. */
function offEdges(pearl: Pearl, events: SimEvent[]): void {
  const out = { x: 0, y: 0 };
  if (Math.abs(pearl.x) > EDGE.side) out.x = -Math.sign(pearl.x);
  if (pearl.y > EDGE.top) out.y = -1;
  if (out.x === 0 && out.y === 0) return;
  const before = speedOf(pearl);
  let speed = before;
  if (out.x !== 0) speed = bounced(speed, { x: out.x, y: 0 });
  if (out.y !== 0) speed = bounced(speed, { x: 0, y: out.y });
  pearl.x = clamp(pearl.x, -EDGE.side, EDGE.side);
  pearl.y = Math.min(pearl.y, EDGE.top);
  if (speed === before) return;
  bounce(pearl, speed, out);
  pearl.idle += 1;
  events.push({ type: "pearl-edge", x: pearl.x, y: pearl.y });
}

/**
 * The pearl bounces off the back of Seven. The whole way of both counts: a fast mouse moves Seven far in one tick. A pearl
 * under him flies on: he is over the water, and only his back carries it.
 */
function offSeven(state: GameState, pearl: Pearl, events: SimEvent[]): void {
  const director = state.attacks.pearl;
  const back = backOf(state);
  const before = { x: director.sevenX, y: back.y + director.sevenY - state.player.y };
  const from = { x: pearl.prevX, y: pearl.prevY };
  const touch = touchOnWay(from, pearl, PEARL.ball.radius, back, before);
  if (touch === null || touch.out.y < -0.25) return;
  // It flies away from him already: one touch is one bounce.
  if (pearl.speedY > 0 && pearl.dent.ticks < ticksOf(0.25) && pearl.idle === 0) return;
  const wide = back.halfX + back.round + PEARL.ball.radius;
  pearl.cruise += PEARL.ball.perTouch;
  const offset = clamp(middleOffset(pearl, back, touch.out), -1, 1);
  const speed = offBack(offset, speedOf(pearl), Math.max(pearl.cruise, PEARL.ball.start));
  bounce(pearl, speed, touch.out);
  // It never stays in him: a Seven that flew up takes it with him.
  const now = touchOf(pearl, PEARL.ball.radius, back);
  if (now !== null)
    pearl.y = Math.max(pearl.y, back.y + Math.sqrt(1 - offset * offset) * (wide - back.halfX));
  pearl.idle = 0;
  director.row = 0;
  const tray = director.trayTicks > 0;
  events.push({ type: "pearl-back", x: pearl.x, y: pearl.y - PEARL.ball.radius, tray });
}

/** Where the pearl touched the back, from -1 (its left edge) to 1. After a fast move, the direction of the touch says it. */
function middleOffset(pearl: Pearl, back: RoundBox, out: Point): number {
  const wide = back.halfX + back.round + PEARL.ball.radius;
  const offset = (pearl.x - back.x) / wide;
  return Math.abs(offset) > 1 ? out.x : offset;
}

/** The pearl hits the plant that it is deepest in. A heavy one flies through all that it can break. */
function offPlants(state: GameState, pearl: Pearl, events: SimEvent[]): void {
  const steel = state.attacks.pearl.steelTicks > 0;
  let deepest: { tile: PondTile; depth: number; out: Point } | null = null;
  for (const tile of tilesOf(state)) {
    if (tile.state !== "resting") continue;
    const touch = touchOf(pearl, PEARL.ball.radius, boxOf(tile));
    if (touch === null) continue;
    if (steel && isBreakable(tile)) hitPlant(state, pearl, tile, 9, events);
    else if (deepest === null || touch.depth > deepest.depth) deepest = { tile, ...touch };
  }
  if (deepest === null) return;
  const { tile, depth, out } = deepest;
  // Out of the plant, but softly: a petal can turn into the pearl.
  pearl.x += out.x * Math.min(depth, 9);
  pearl.y += out.y * Math.min(depth, 9);
  const before = speedOf(pearl);
  const speed = bounced(before, out);
  if (speed === before) return;
  const thrown = tile.plant === "pad" ? PEARL.padThrow : 1;
  bounce(pearl, { x: speed.x * thrown, y: speed.y * thrown }, out);
  hitPlant(state, pearl, tile, 1, events);
}

/** The pearl takes layers from a plant. A broken one is gone, and what was in it falls. */
function hitPlant(
  state: GameState,
  pearl: Pearl,
  tile: PondTile,
  layers: number,
  events: SimEvent[],
): void {
  const { plant, x, y } = tile;
  pearl.idle = isBreakable(tile) ? 0 : pearl.idle + 1;
  if (!strikePlant(tile, layers)) {
    const reach = PEARL.ball.radius;
    const at = { x: pearl.x - pearl.dent.x * reach, y: pearl.y - pearl.dent.y * reach };
    events.push({ type: "plant-hit", ...at, plant });
    return;
  }
  const director = state.attacks.pearl;
  director.row += 1;
  state.enemies = state.enemies.filter(({ id }) => id !== tile.id);
  plantBroke(state, tile);
  events.push({ type: "plant-broken", x, y, plant, row: director.row });
}

/** A midge in the way of the pearl is out, and it pushes the pearl aside. */
function offMidges(state: GameState, pearl: Pearl, events: SimEvent[]): void {
  const hit = state.enemies.filter(isDanceMidge).find((midge) => {
    const box = { x: midge.x, y: midge.y, halfX: 0, halfY: 0, round: PEARL.midge.radius };
    const touch = touchOf(pearl, PEARL.ball.radius, box);
    if (touch !== null) bounce(pearl, bounced(speedOf(pearl), touch.out), touch.out);
    return touch !== null;
  });
  if (hit === undefined) return;
  state.enemies = state.enemies.filter(({ id }) => id !== hit.id);
  events.push({ type: "enemy-died", id: hit.id, kind: "dancemidge", x: hit.x, y: hit.y });
}

/**
 * The bottom edge: the net saves the pearl once. Between two pictures, the current carries it up again. Else it bursts. The
 * last one costs a spot. Returns true if the pearl is gone.
 */
function fallsOut(state: GameState, pearl: Pearl, events: SimEvent[]): boolean {
  const director = state.attacks.pearl;
  const up = { x: 0, y: 1 };
  if (director.net && pearl.speedY < 0 && pearl.y < PEARL.netY + PEARL.ball.radius) {
    director.net = false;
    bounce(pearl, { x: pearl.speedX * 0.8, y: Math.abs(pearl.speedY) }, up);
    events.push({ type: "pearl-net", x: pearl.x, y: PEARL.netY });
    return false;
  }
  if (director.phase !== "playing" && pearl.speedY < 0 && pearl.y < -FIELD.height / 2 + 22) {
    bounce(pearl, bounced(speedOf(pearl), up), up);
    events.push({ type: "water-ring", x: pearl.x, y: pearl.y, size: 1.3 });
    return false;
  }
  if (pearl.y > EDGE.bottom) return false;
  state.enemies = state.enemies.filter(({ id }) => id !== pearl.id);
  const last = pearlsOf(state).length === 0;
  if (last) {
    director.burst = true;
    director.row = 0;
    director.steelTicks = 0;
  }
  events.push({ type: "pearl-burst", x: pearl.x, y: -FIELD.height / 2 + 14, last });
  return true;
}

/** The pearl gets faster by and by, goes back to its own speed after a push, and never flies too flat or the same way for ever. */
function keepPace(state: GameState, pearl: Pearl): void {
  const { ball } = PEARL;
  const fastest = pictureOf(state)?.fastest ?? ball.start;
  pearl.cruise = Math.min(pearl.cruise + ball.perSecond * TICK_SECONDS, fastest);
  if (pearl.pushTicks > 0) return;
  if (pearl.idle >= ball.endless) {
    pearl.idle = 0;
    const speed = turned(
      speedOf(pearl),
      (random(state) < 0.5 ? -1 : 1) * (0.3 + 0.4 * random(state)),
    );
    pearl.speedX = speed.x;
    pearl.speedY = speed.y;
  }
  toLastPlants(state, pearl);
  const now = Math.max(Math.hypot(pearl.speedX, pearl.speedY), 1);
  const next =
    now > pearl.cruise
      ? Math.max(now - ball.relax.down * TICK_SECONDS, pearl.cruise)
      : Math.min(now + ball.relax.up * TICK_SECONDS, pearl.cruise);
  const speed = { x: (pearl.speedX * next) / now, y: (pearl.speedY * next) / now };
  // After a push, the pearl hangs for a moment: it can fly as it wants then.
  const steep = now > pearl.cruise * 0.7 ? steepened(speed) : speed;
  pearl.speedX = steep.x;
  pearl.speedY = steep.y;
}

/** The last plants of a picture pull a pearl that flies up: it turns a little to the nearest one. */
function toLastPlants(state: GameState, pearl: Pearl): void {
  const { few, turn } = PEARL.ball.last;
  if (pearl.speedY <= 0 || state.attacks.pearl.phase !== "playing") return;
  const plants = tilesOf(state).filter(isBreakable);
  if (plants.length > few) return;
  const farTo = ({ x, y }: Point) => Math.hypot(x - pearl.x, y - pearl.y);
  const nearest = plants
    .filter(({ y }) => y > pearl.y)
    .toSorted((one, other) => farTo(one) - farTo(other))[0];
  if (nearest === undefined) return;
  const way = { x: nearest.x - pearl.x, y: nearest.y - pearl.y };
  const aside = Math.atan2(
    pearl.speedX * way.y - pearl.speedY * way.x,
    pearl.speedX * way.x + pearl.speedY * way.y,
  );
  const most = turn * TICK_SECONDS;
  const speed = turned(speedOf(pearl), clamp(aside, -most, most));
  pearl.speedX = speed.x;
  pearl.speedY = speed.y;
}

/** Moves a pearl for one tick. On its leaf, it sways with it. */
export function movePearl(pearl: Pearl): void {
  if (pearl.state === "rolling") {
    const { x, y, seconds } = PEARL.roll;
    const part = pearl.stateTicks / ticksOf(seconds);
    // The leaf swims in, then it tips: the pearl rolls to the edge of the leaf.
    const come = (1 - smooth(part / 0.45)) * 320;
    const off = smooth((part - 0.72) / 0.28) ** 2 * 46;
    pearl.x = pearl.side * (x + come - off);
    pearl.y = y + off * 0.8;
    return;
  }
  pearl.x += pearl.speedX * TICK_SECONDS;
  pearl.y += pearl.speedY * TICK_SECONDS;
}

/**
 * A weapon hits the pearl at the place `from`: it pushes it away from there, and always a little up. Some stones in a row
 * stop a pearl that falls, and then it flies up: the rescue from far away.
 */
export function pushPearl(pearl: Pearl, from: Point, damage: number, events: SimEvent[]): void {
  if (pearl.state !== "bouncing") return;
  const { perDamage, least, most, seconds } = PEARL.push;
  const dx = pearl.x - from.x;
  const dy = pearl.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const way = { x: dx / far, y: dy / far + 0.9 };
  const strong = clamp(damage * perDamage, least, most) / Math.max(Math.hypot(way.x, way.y), 0.1);
  pearl.speedX += way.x * strong;
  pearl.speedY += way.y * strong;
  if (pearl.pushTicks === 0 || pearl.pushTicks < ticksOf(seconds) - ticksOf(0.07)) {
    pearl.dent = { x: dx / far, y: dy / far, ticks: 0 };
    events.push({ type: "pearl-push", x: from.x, y: from.y });
  }
  pearl.pushTicks = ticksOf(seconds);
}

/** The gifts sink in their bubbles and sway. Seven catches one that he touches. */
function sinkGifts(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.pearl;
  const { player } = state;
  const { speed, sway, catch: reach, radius } = PEARL.gift;
  director.gifts = director.gifts.filter((gift) => {
    gift.prevX = gift.x;
    gift.prevY = gift.y;
    gift.ticks += 1;
    const seconds = gift.ticks / TICKS_PER_SECOND;
    gift.y -= speed * smooth(0.3 + seconds) * TICK_SECONDS;
    gift.x = gift.homeX + Math.sin(seconds * 2.6) * sway;
    const caught = state.over === null && Math.hypot(gift.x - player.x, gift.y - player.y) < reach;
    if (caught) {
      events.push({ type: "pearl-gift", x: gift.x, y: gift.y, gift: gift.gift });
      open(state, gift.gift);
    }
    return !caught && gift.y > -FIELD.height / 2 - radius * 2;
  });
}

/** What a gift does. */
function open(state: GameState, gift: PearlGiftName): void {
  const director = state.attacks.pearl;
  switch (gift) {
    case "tray":
      director.trayTicks = ticksOf(PEARL.tray.seconds);
      return;
    case "steel":
      director.steelTicks = ticksOf(PEARL.steelSeconds);
      return;
    case "net":
      director.net = true;
      return;
    case "split":
      split(state);
  }
}

/** Each pearl becomes three, up to `PEARL.mostPearls`. The new ones fly up at a slant, so that the player has time. */
function split(state: GameState): void {
  const pearls = pearlsOf(state).filter((pearl) => pearl.state === "bouncing");
  let room = PEARL.mostPearls - pearls.length;
  for (const pearl of pearls) {
    for (const angle of [0.5, -0.5]) {
      if (room <= 0) return;
      room -= 1;
      const up = { x: pearl.speedX, y: Math.abs(pearl.speedY) };
      const speed = turned(up, angle);
      const id = state.nextId;
      state.nextId += 1;
      state.enemies.push({
        ...pearl,
        id,
        speedX: speed.x,
        speedY: Math.max(speed.y, pearl.cruise * 0.4),
        dent: { x: Math.sign(angle), y: 0, ticks: 0 },
      });
    }
  }
}

/** The midges that sank out of the field are gone. */
function midgesLeave(state: GameState): void {
  const bottom = -FIELD.height / 2 - PEARL.midge.radius * 2;
  if (!state.enemies.some((enemy) => isDanceMidge(enemy) && enemy.y < bottom)) return;
  state.enemies = state.enemies.filter((enemy) => !isDanceMidge(enemy) || enemy.y >= bottom);
}
