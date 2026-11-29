import { ANT, CATERPILLAR, MOSQUITO } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import type { Ant, Caterpillar, Enemy, GameState, Mosquito } from "./state.ts";

type Point = { x: number; y: number };

/** A mosquito comes in from this height over its place: over the top edge of the field. */
const ABOVE_FIELD = FIELD.height / 2 + 80;

/** A mosquito that is this far out of the field after an attack turns back. */
const OUT_OF_FIELD = 80;

/** The corner out of the field from which an ant comes. */
function cornerOf(side: -1 | 1): Point {
  return { x: side * (FIELD.width / 2 + 120), y: FIELD.height / 2 + 80 };
}

function ticksOf(seconds: number): number {
  return Math.round(seconds * TICKS_PER_SECOND);
}

/** The enemies of a wave at the start: all wait out of the field. */
export function createEnemies(wave: Wave): Enemy[] {
  const enemies: Enemy[] = [];
  const half = wave.columns / 2;
  for (let row = 0; row < wave.rows; row++) {
    for (let column = 0; column < wave.columns; column++) {
      const side = column < half ? -1 : 1;
      // The ants of one corner start row by row, the outer column first.
      const order = row * Math.ceil(half) + (side < 0 ? column : wave.columns - 1 - column);
      const corner = cornerOf(side);
      enemies.push({
        kind: "ant",
        id: enemies.length + 1,
        x: corner.x,
        y: corner.y,
        prevX: corner.x,
        prevY: corner.y,
        hitPoints: ANT.hitPoints,
        state: "waiting",
        stateTicks: 0,
        column,
        row,
        side,
        delayTicks: Math.round(order * wave.entryGapSeconds * TICKS_PER_SECOND),
        gasTicks: 0,
      });
    }
  }
  for (let squad = 0; squad < wave.squads; squad++) {
    for (let slot = 0; slot < MOSQUITO.slots.length; slot++) {
      enemies.push({
        kind: "mosquito",
        id: enemies.length + 1,
        x: 0,
        y: ABOVE_FIELD,
        prevX: 0,
        prevY: ABOVE_FIELD,
        hitPoints: MOSQUITO.hitPoints,
        state: "waiting",
        stateTicks: 0,
        squad,
        slot,
        // At the start, the sting points down.
        aimX: 0,
        aimY: -1,
        delayTicks: ticksOf(squad * MOSQUITO.entryGapSeconds),
        gasTicks: 0,
      });
    }
  }
  for (let index = 0; index < wave.caterpillars; index++) {
    const startX = caterpillarX(index);
    enemies.push({
      kind: "caterpillar",
      id: enemies.length + 1,
      x: startX,
      y: ABOVE_FIELD,
      prevX: startX,
      prevY: ABOVE_FIELD,
      hitPoints: CATERPILLAR.hitPoints,
      state: "waiting",
      stateTicks: 0,
      startX,
      fuseTicks: ticksOf(CATERPILLAR.fuseSeconds),
      delayTicks: ticksOf(CATERPILLAR.firstSeconds + index * CATERPILLAR.everySeconds),
      gasTicks: 0,
    });
  }
  return enemies;
}

/**
 * The place to the side where a caterpillar comes in. The golden ratio spreads the places over the width
 * of the field: two caterpillars that come one after the other are never near each other.
 */
function caterpillarX(index: number): number {
  const part = (index * 0.618034 + 0.3) % 1;
  return (part - 0.5) * (FIELD.width - 2 * (CATERPILLAR.swayDistance + 60));
}

/** The place of an ant in the block at a tick. The block moves to the left and to the right. */
export function placeOf(wave: Wave, ant: Ant, tick: number): Point {
  const sway = Math.sin((2 * Math.PI * tick * TICK_SECONDS) / wave.swaySeconds) * wave.swayDistance;
  return {
    x: (ant.column - (wave.columns - 1) / 2) * wave.spacingX + sway,
    y: wave.top - ant.row * wave.spacingY,
  };
}

/**
 * The place of a mosquito at a tick. The squads share the width of the field.
 * Each mosquito floats a little around its place, each one in its own rhythm.
 */
export function squadPlaceOf(wave: Wave, mosquito: Mosquito, tick: number): Point {
  const width = FIELD.width * 0.8;
  const center = ((mosquito.squad + 0.5) / wave.squads - 0.5) * width;
  const slot = MOSQUITO.slots[mosquito.slot] ?? { x: 0, y: 0 };
  const time = tick * TICK_SECONDS;
  return {
    x: center + slot.x * MOSQUITO.spacingX + Math.sin(time * 0.9 + mosquito.id) * MOSQUITO.floatX,
    y:
      wave.squadTop +
      slot.y * MOSQUITO.spacingY +
      Math.sin(time * 1.7 + mosquito.id * 1.3) * MOSQUITO.floatY,
  };
}

/**
 * The way of an ant from the corner to the place: the ant dives down into the field, then it climbs to its place.
 * `part` goes from 0 (corner) to 1 (place). The way is a Bezier curve with two control points.
 */
function entryPoint(ant: Ant, place: Point, part: number): Point {
  const start = cornerOf(ant.side);
  const dive = { x: ant.side * 450, y: -480 };
  const climb = { x: place.x - ant.side * 150, y: place.y - 380 };
  const rest = 1 - part;
  const a = rest * rest * rest;
  const b = 3 * rest * rest * part;
  const c = 3 * rest * part * part;
  const d = part * part * part;
  return {
    x: a * start.x + b * dive.x + c * climb.x + d * place.x,
    y: a * start.y + b * dive.y + c * climb.y + d * place.y,
  };
}

function setState<T extends Enemy>(enemy: T, state: T["state"]): void {
  enemy.state = state;
  enemy.stateTicks = 0;
}

/** Moves one ant for one tick. An ant in the formation can start to spit. */
function moveAnt(state: GameState, ant: Ant): void {
  const { wave } = state;
  const place = placeOf(wave, ant, state.tick);

  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    setState(ant, "entering");
  }
  if (ant.state === "entering") {
    const entryTicks = ticksOf(wave.entrySeconds);
    // Fast at first, slow at the end.
    const rest = 1 - Math.min(ant.stateTicks / entryTicks, 1);
    const point = entryPoint(ant, place, 1 - rest * rest);
    ant.x = point.x;
    ant.y = point.y;
    if (ant.stateTicks >= entryTicks) setState(ant, "formation");
    return;
  }

  ant.x = place.x;
  ant.y = place.y;
  if (ant.state === "formation") {
    if (state.over === null && random(state) < TICK_SECONDS / ANT.spit.everySeconds) {
      setState(ant, "spitting");
    }
    return;
  }
  if (ant.stateTicks === ticksOf(ANT.spit.leaveSeconds)) {
    const y = ant.y - ANT.radius * 0.6;
    state.drops.push({
      x: ant.x,
      y,
      prevX: ant.x,
      prevY: y,
      speedY: -ANT.spit.speed,
      radius: ANT.spit.radius,
    });
  }
  if (ant.stateTicks >= ticksOf(ANT.spit.seconds)) setState(ant, "formation");
}

/** Turns the sting of a mosquito to Seven. */
function aimAtPlayer(state: GameState, mosquito: Mosquito): void {
  const dx = state.player.x - mosquito.x;
  const dy = state.player.y - mosquito.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  mosquito.aimX = dx / length;
  mosquito.aimY = dy / length;
}

/** Moves one mosquito for one tick. */
function moveMosquito(state: GameState, mosquito: Mosquito): void {
  const place = squadPlaceOf(state.wave, mosquito, state.tick);
  switch (mosquito.state) {
    case "waiting":
      if (mosquito.stateTicks < mosquito.delayTicks) return;
      setState(mosquito, "entering");
      flyToPlace(mosquito, place);
      return;
    case "entering":
    case "returning":
      flyToPlace(mosquito, place);
      return;
    case "hovering": {
      mosquito.x = place.x;
      mosquito.y = place.y;
      // The sting points down and swings a little. When the mosquito aims, the player sees it turn to Seven.
      const sway = Math.sin(state.tick * TICK_SECONDS * 0.8 + mosquito.id) * MOSQUITO.swayAngle;
      mosquito.aimX = Math.sin(sway);
      mosquito.aimY = -Math.cos(sway);
      return;
    }
    case "aiming":
      mosquito.x = place.x;
      mosquito.y = place.y;
      aimAtPlayer(state, mosquito);
      if (mosquito.stateTicks >= ticksOf(MOSQUITO.aimSeconds)) setState(mosquito, "warning");
      return;
    case "warning":
      // The mosquito holds still and blinks. Its direction is fixed.
      if (mosquito.stateTicks >= ticksOf(MOSQUITO.warnSeconds)) setState(mosquito, "diving");
      return;
    case "diving": {
      const way = MOSQUITO.diveSpeed * TICK_SECONDS;
      mosquito.x += mosquito.aimX * way;
      mosquito.y += mosquito.aimY * way;
      const out =
        Math.abs(mosquito.x) > FIELD.width / 2 + OUT_OF_FIELD ||
        Math.abs(mosquito.y) > FIELD.height / 2 + OUT_OF_FIELD;
      if (out) {
        // It comes back from the top edge, over its place.
        setState(mosquito, "returning");
        mosquito.x = place.x;
        mosquito.y = ABOVE_FIELD;
        mosquito.prevX = mosquito.x;
        mosquito.prevY = mosquito.y;
      }
      return;
    }
  }
}

/**
 * Moves one caterpillar for one tick. It drifts down and swings. Near Seven, or low in the field, it starts
 * its fuse. A caterpillar whose fuse is over stays in the list: `blastHits()` makes it burst.
 */
function moveCaterpillar(state: GameState, caterpillar: Caterpillar): void {
  switch (caterpillar.state) {
    case "waiting":
      if (caterpillar.stateTicks < caterpillar.delayTicks) return;
      setState(caterpillar, "falling");
      return;
    case "falling": {
      const time = caterpillar.stateTicks * TICK_SECONDS;
      caterpillar.y = ABOVE_FIELD - time * CATERPILLAR.fallSpeed;
      caterpillar.x =
        caterpillar.startX +
        Math.sin((2 * Math.PI * time) / CATERPILLAR.swaySeconds) * CATERPILLAR.swayDistance;
      const near =
        Math.hypot(state.player.x - caterpillar.x, state.player.y - caterpillar.y) <
        CATERPILLAR.triggerDistance;
      const low = caterpillar.y < -FIELD.height / 2 + CATERPILLAR.triggerHeight;
      if ((near && state.over === null) || low) setState(caterpillar, "fusing");
      return;
    }
    case "fusing":
      // It holds still while it swells. `blastHits()` checks the end of the fuse.
      return;
  }
}

/** True if the fuse of a caterpillar is over: it bursts in this tick. */
export function fuseIsOver(caterpillar: Caterpillar): boolean {
  return caterpillar.state === "fusing" && caterpillar.stateTicks >= caterpillar.fuseTicks;
}

/** True if the enemy is a caterpillar whose fuse burns. */
export function isFusing(enemy: Enemy): enemy is Caterpillar {
  return enemy.kind === "caterpillar" && enemy.state === "fusing";
}

/** A burst lights the fuse of a caterpillar with this short time: a chain. */
const CHAIN_TICKS = ticksOf(CATERPILLAR.chainSeconds);

/** A burst reaches a caterpillar: its fuse burns for a short time. A fuse that ends sooner stays as it is. */
export function lightChain(caterpillar: Caterpillar): void {
  const left =
    caterpillar.state === "fusing" ? caterpillar.fuseTicks - caterpillar.stateTicks : Infinity;
  if (left <= CHAIN_TICKS) return;
  setState(caterpillar, "fusing");
  caterpillar.fuseTicks = CHAIN_TICKS;
}

/** True if a burst lit the fuse of the caterpillar: its fuse is shorter than the normal fuse. */
export function isChained(caterpillar: Caterpillar): boolean {
  return caterpillar.fuseTicks < ticksOf(CATERPILLAR.fuseSeconds);
}

/** The way from the top edge down to the place: fast at first, slow at the end. */
function flyToPlace(mosquito: Mosquito, place: Point): void {
  const entryTicks = ticksOf(MOSQUITO.entrySeconds);
  const rest = 1 - Math.min(mosquito.stateTicks / entryTicks, 1);
  const part = 1 - rest * rest;
  mosquito.x = place.x;
  mosquito.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * part;
  // It flies in with the sting down.
  mosquito.aimX = 0;
  mosquito.aimY = -1;
  if (mosquito.stateTicks >= entryTicks) setState(mosquito, "hovering");
}

/**
 * The squads of mosquitoes attack one after the other. When it is time, all mosquitoes of the next squad
 * that are at their place start to aim. A squad with no mosquito at its place lets the next squad go.
 */
function startAttacks(state: GameState): void {
  const { attack, wave } = state;
  if (wave.squads === 0 || state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  for (let tried = 0; tried < wave.squads; tried++) {
    const squad = (attack.squad + tried) % wave.squads;
    const ready = state.enemies.filter(
      (enemy): enemy is Mosquito =>
        enemy.kind === "mosquito" && enemy.squad === squad && enemy.state === "hovering",
    );
    if (ready.length === 0) continue;
    for (const mosquito of ready) setState(mosquito, "aiming");
    attack.squad = (squad + 1) % wave.squads;
    attack.ticks = ticksOf(MOSQUITO.attackEverySeconds);
    return;
  }
  // No squad is ready: try again soon.
  attack.ticks = ticksOf(0.25);
}

/** Moves each enemy for one tick. Ants in the formation spit, squads of mosquitoes attack, and caterpillars drift down. */
export function moveEnemies(state: GameState): void {
  startAttacks(state);
  for (const enemy of state.enemies) {
    enemy.prevX = enemy.x;
    enemy.prevY = enemy.y;
    enemy.stateTicks += 1;
    switch (enemy.kind) {
      case "ant":
        moveAnt(state, enemy);
        break;
      case "mosquito":
        moveMosquito(state, enemy);
        break;
      case "caterpillar":
        moveCaterpillar(state, enemy);
        break;
    }
  }
}

/** Moves each drop for one tick. A drop under the field goes away. */
export function moveDrops(state: GameState): void {
  const bottom = -FIELD.height / 2 - 40;
  let kept = 0;
  for (const drop of state.drops) {
    drop.prevX = drop.x;
    drop.prevY = drop.y;
    drop.y += drop.speedY * TICK_SECONDS;
    if (drop.y < bottom) continue;
    state.drops[kept] = drop;
    kept += 1;
  }
  state.drops.length = kept;
}
