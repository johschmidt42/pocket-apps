import { ADMIRAL, type AdmiralGroup } from "../content/autumn-fliers.ts";
import { clamp } from "./curves.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Admiral, Drop, Enemy, GameState } from "./state.ts";
import type { ReelStart } from "./state-autumn-fliers.ts";
import { aimPointOf } from "./target.ts";

// The red admiral ("Admiral", chapter 9): a drunk butterfly. It reels in loops. A hiccup throws it out of its loop, and it
// burps drops that reel too (`Drop.reel`). A stone lets the air out of one that is blown up. Their bumps are in
// `autumn-bumps.ts`. See `ADMIRAL` in `content/autumn-fliers.ts`.

const {
  area: AREA,
  loop: LOOP,
  hiccup: HICCUP,
  burp: BURP,
  reel: REEL,
  whizz: WHIZZ,
  bump: BUMP,
} = ADMIRAL;
const EDGE = { x: FIELD.width / 2 - 40, y: FIELD.height / 2 - 40 };
const FULL = 2 * Math.PI;

export const isAdmiral = (enemy: Enemy): enemy is Admiral => enemy.kind === "admiral";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** Adds the red admirals of a wave to the list. They wait over the top edge. */
export function addAdmirals(group: AdmiralGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const phase = (index * 0.618 + 0.21) % 1;
    const x = (phase * 2 - 1) * AREA.x;
    const y = FIELD.height / 2 + 130;
    enemies.push({
      kind: "admiral",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: ADMIRAL.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.3 + index * ADMIRAL.entryGapSeconds),
      gasTicks: 0,
      middleX: x,
      middleY: y,
      goalX: x * 0.9,
      goalY: AREA.bottom + 60 + ((index * 0.382) % 1) * (AREA.top - AREA.bottom - 60),
      goalTicks: ticksOf(between(ADMIRAL.goalSeconds, phase)),
      loop: phase * FULL,
      side: index % 2 === 0 ? 1 : -1,
      phase,
      speedX: 0,
      speedY: 0,
      rowLeft: 0,
      rowAngle: 0,
      ring: index % 2 === 1,
      bumpRest: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The first hiccup of the wave. */
export function firstAdmiralAttack(): Countdown {
  return { ticks: ticksOf(HICCUP.firstSeconds) };
}

/** How much it is blown up, from 0 to 1. `ticks` can be a part of a tick. */
export function puffOf(admiral: Admiral, ticks = admiral.stateTicks): number {
  if (admiral.state === "puffing") return clamp(ticks / ticksOf(HICCUP.puffSeconds), 0, 1);
  // A balloon loses its air on its way.
  if (admiral.state === "whizzing") return 1 - clamp(ticks / ticksOf(WHIZZ.seconds), 0, 1);
  return 0;
}

/** The radius of its loop now: it swells and shrinks. */
const loopRadius = (state: GameState, { phase }: Admiral) =>
  LOOP.radius * (1 + LOOP.sway * Math.sin((state.tick * TICK_SECONDS * 0.31 + phase) * FULL));

/** Its place in the loop. The loops are wider than high: it reels from side to side. */
function onLoop(state: GameState, admiral: Admiral): Point {
  const radius = loopRadius(state, admiral);
  return {
    x: admiral.middleX + Math.cos(admiral.loop) * radius * 1.25,
    y: admiral.middleY + Math.sin(admiral.loop) * radius * 0.85,
  };
}

/** Its loop starts new at the place where it is now. The other way round: nobody knows where a drunk one goes. */
function joinLoop(state: GameState, admiral: Admiral): void {
  admiral.side = admiral.side === 1 ? -1 : 1;
  admiral.loop = random(state) * FULL;
  admiral.middleX = 0;
  admiral.middleY = 0;
  const { x, y } = onLoop(state, admiral);
  admiral.middleX = admiral.x - x;
  admiral.middleY = admiral.y - y;
  setState(admiral, "reeling");
}

/** The middle of its loop wanders on to its goal. */
function wander(state: GameState, admiral: Admiral): void {
  admiral.goalTicks -= 1;
  if (admiral.goalTicks <= 0) {
    admiral.goalTicks = ticksOf(between(ADMIRAL.goalSeconds, random(state)));
    admiral.goalX = (random(state) * 2 - 1) * AREA.x;
    admiral.goalY = AREA.bottom + random(state) * (AREA.top - AREA.bottom);
  }
  const dx = admiral.goalX - admiral.middleX;
  const dy = admiral.goalY - admiral.middleY;
  const far = Math.hypot(dx, dy);
  if (far < 1) return;
  const speed = admiral.middleY > AREA.top + 40 ? ADMIRAL.enterSpeed : ADMIRAL.drift;
  const step = Math.min(speed * TICK_SECONDS, far);
  admiral.middleX += (dx / far) * step;
  admiral.middleY += (dy / far) * step;
}

/** It reels on for one tick. A blown up one is slow. */
function reel(state: GameState, admiral: Admiral, part: number): void {
  const time = state.tick * TICK_SECONDS;
  const pace = 1 + LOOP.stumble * Math.sin((time * 0.83 + admiral.phase * 3) * FULL);
  admiral.loop += admiral.side * LOOP.turn * pace * TICK_SECONDS * part;
  wander(state, admiral);
  const { x, y } = onLoop(state, admiral);
  aimAt(admiral, { x: admiral.x + (x - admiral.x) * 100, y: admiral.y + (y - admiral.y) * 100 });
  admiral.x = x;
  admiral.y = y;
}

/** Something throws it: it flies on, and bounces off the edges. */
function flyThrown(admiral: Admiral): void {
  admiral.x += admiral.speedX * TICK_SECONDS;
  admiral.y += admiral.speedY * TICK_SECONDS;
  if (Math.abs(admiral.x) > EDGE.x && admiral.speedX * admiral.x > 0) admiral.speedX *= -1;
  if (admiral.y > EDGE.y && admiral.speedY > 0) admiral.speedY *= -1;
  if (admiral.y < HICCUP.lowest && admiral.speedY < 0) admiral.speedY *= -1;
}

/** A drop that reels: its way swings around `angle`. */
export function pushReelDrop(state: GameState, { x, y, angle, speed, side }: ReelStart): void {
  const first = angle + side * REEL.wide;
  const drop: Drop = {
    ...{ x, y, prevX: x, prevY: y },
    speedX: Math.cos(first) * speed,
    speedY: Math.sin(first) * speed,
    radius: BURP.radius,
    reel: { ticks: 0, side },
  };
  state.drops.push(drop);
}

/** A drop that reels turns its way for one tick. `part`: the part of its speed now. */
export function reelDrop(drop: Drop, own: NonNullable<Drop["reel"]>, part: number): void {
  const wide = (ticks: number) =>
    own.side * REEL.wide * Math.cos(ticks * TICK_SECONDS * REEL.perSecond * FULL);
  const angle = wide(own.ticks + part) - wide(own.ticks);
  own.ticks += part;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const { speedX, speedY } = drop;
  drop.speedX = speedX * cos - speedY * sin;
  drop.speedY = speedX * sin + speedY * cos;
}

const angleToSeven = (state: GameState, admiral: Admiral) => {
  const seven = aimPointOf(state, admiral);
  return Math.atan2(seven.y - admiral.y, seven.x - admiral.x);
};

/** Drops all around it, the first one at the angle `first`. */
export function scatterReel(
  state: GameState,
  admiral: Admiral,
  count: number,
  first: number,
): void {
  if (state.drops.length >= BURP.most) return;
  for (let index = 0; index < count; index++) {
    const angle = first + (index / count) * FULL;
    pushReelDrop(state, {
      ...{ x: admiral.x, y: admiral.y, angle, speed: BURP.ringSpeed, side: admiral.side },
    });
  }
}

/** The hiccup: it burps, and it flies off. A braid throws it back, a ring throws it anywhere. */
function hiccup(state: GameState, admiral: Admiral, events: SimEvent[]): void {
  const seven = angleToSeven(state, admiral);
  let way = random(state) * FULL;
  if (admiral.ring) scatterReel(state, admiral, BURP.ring, seven + (0.3 + random(state) * 0.4));
  else {
    admiral.rowLeft = BURP.row;
    admiral.rowAngle = seven + (random(state) - 0.5) * 0.24;
    way = seven + Math.PI + (random(state) * 2 - 1) * 1.2;
  }
  admiral.ring = !admiral.ring;
  const speed = between(HICCUP.far, random(state)) / HICCUP.throwSeconds;
  admiral.speedX = Math.cos(way) * speed;
  admiral.speedY = Math.sin(way) * speed;
  setState(admiral, "thrown");
  events.push({ type: "admiral-hiccup", x: admiral.x, y: admiral.y });
}

/** The next two drops of its braid: all drops of one side fly on the same wavy way, one behind the other. */
function burpRow(state: GameState, admiral: Admiral): void {
  if (admiral.rowLeft <= 0 || state.tick % ticksOf(BURP.gapSeconds) !== 0) return;
  admiral.rowLeft -= 1;
  if (state.drops.length >= BURP.most) return;
  const from = { x: admiral.x, y: admiral.y, angle: admiral.rowAngle, speed: BURP.speed };
  pushReelDrop(state, { ...from, side: 1 });
  pushReelDrop(state, { ...from, side: -1 });
}

/** Moves one red admiral for one tick. */
export function moveAdmiral(
  state: GameState,
  admiral: Admiral,
  _group: AdmiralGroup,
  events: SimEvent[],
): void {
  admiral.bumpRest = Math.max(admiral.bumpRest - 1, 0);
  burpRow(state, admiral);
  switch (admiral.state) {
    case "waiting":
      if (admiral.stateTicks >= admiral.delayTicks) setState(admiral, "reeling");
      return;
    case "reeling":
      reel(state, admiral, 1);
      return;
    case "puffing":
      reel(state, admiral, 0.35);
      if (admiral.stateTicks >= ticksOf(HICCUP.puffSeconds)) hiccup(state, admiral, events);
      return;
    case "thrown":
      flyThrown(admiral);
      if (admiral.stateTicks >= ticksOf(HICCUP.throwSeconds)) joinLoop(state, admiral);
      return;
    case "whizzing": {
      // A balloon with no knot: it flies in curls.
      const curl =
        Math.sin((admiral.stateTicks * TICK_SECONDS * 1.7 + admiral.phase) * FULL) * WHIZZ.curl;
      const angle = Math.atan2(admiral.speedY, admiral.speedX) + curl * TICK_SECONDS;
      const speed = Math.hypot(admiral.speedX, admiral.speedY) * (1 - 0.6 * TICK_SECONDS);
      admiral.speedX = Math.cos(angle) * speed;
      admiral.speedY = Math.sin(angle) * speed;
      flyThrown(admiral);
      aimAt(admiral, { x: admiral.x + admiral.speedX, y: admiral.y + admiral.speedY });
      if (admiral.stateTicks >= ticksOf(WHIZZ.seconds)) joinLoop(state, admiral);
      return;
    }
    case "spinning":
      admiral.speedX *= 1 - 2.4 * TICK_SECONDS;
      admiral.speedY *= 1 - 2.4 * TICK_SECONDS;
      flyThrown(admiral);
      if (admiral.stateTicks >= ticksOf(BUMP.seconds)) joinLoop(state, admiral);
      return;
  }
}

/** When it is time, the next admiral blows itself up. */
export function startAdmiralAttacks(
  state: GameState,
  free: Admiral[],
  _group: AdmiralGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.admiral;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const ready = free.filter(
    (admiral) => admiral.state === "reeling" && admiral.y < FIELD.height / 2 - 60,
  );
  const next = ready[Math.floor(random(state) * ready.length)];
  if (next === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(free.length <= HICCUP.fewFrom ? HICCUP.fewSeconds : HICCUP.everySeconds);
  setState(next, "puffing");
  events.push({ type: "admiral-puff", x: next.x, y: next.y });
}

/** A shot at `from` lets the air out of one that is blown up: it whizzes away from the shot. */
export function popAdmiral(admiral: Admiral, from: Point, events: SimEvent[]): void {
  if (admiral.state !== "puffing") return;
  // From below, it always flies up: the sides of the shot turn it.
  const way = Math.atan2(Math.max(admiral.y - from.y, 14), (admiral.x - from.x) * 1.6);
  admiral.speedX = Math.cos(way) * WHIZZ.speed;
  admiral.speedY = Math.sin(way) * WHIZZ.speed;
  admiral.bumpRest = 0;
  setState(admiral, "whizzing");
  events.push({ type: "admiral-whizz", x: admiral.x, y: admiral.y });
}

/** The damage of a hit: more while it whizzes or spins. */
export function admiralDamage({ state }: Admiral, damage: number): number {
  if (state === "spinning") return damage * BUMP.weak;
  return state === "whizzing" ? damage * WHIZZ.damage : damage;
}
