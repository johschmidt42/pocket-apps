import { FOG_CROW as BOSS, type CrowStation } from "../content/fogcrow.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { crowAfter, crowBirdAt, crowPart, fogCrowPhase, onCrow, turnCrow } from "./fogcrow-body.ts";
import { nextTreasure, throwThing } from "./fogcrow-things.ts";
import { random } from "./random.ts";
import type { FogCrow, GameState, Side } from "./state.ts";

/**
 * The attacks of the Fog Crow (`fogcrow.ts`): the glide of her shade and her fall, the blows of her beak, the shiny things
 * that she throws, the gale of feathers, her flock, and the jumps of her hunt.
 */

const LEFT_EDGE = -FIELD.width / 2;
const RIGHT_EDGE = FIELD.width / 2;

/** Her place now. The height of the place at the top edge comes from the wave. */
export function stationOf(state: GameState, boss: FogCrow): CrowStation {
  const top = { x: 0, y: state.wave.fogCrow?.top ?? 430, aimX: 0, aimY: -1 };
  return BOSS.stations[boss.station - 1] ?? top;
}

/** The start and the end of her way now. */
export function setCrowWay(boss: FogCrow, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** She hops to her place `station`. */
export function hopHome(
  state: GameState,
  boss: FogCrow,
  station: number,
  events: SimEvent[],
): void {
  boss.station = station;
  boss.hunting = false;
  const { x, y } = stationOf(state, boss);
  setCrowWay(boss, x, y);
  setState(boss, "hopping");
  events.push({ type: "fogcrow-hop", x: boss.x, y: boss.y });
}

// The shade.

/** She flies up. */
export function startShade(boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "leaving");
  setCrowWay(boss, boss.x - boss.aimX * 90, boss.y - boss.aimY * 90);
  events.push({ type: "fogcrow-takeoff", x: boss.x, y: boss.y });
}

/** The place where she would land on Seven now. */
function landingAt(state: GameState): Point {
  const { side, lowest } = BOSS.shade;
  return {
    x: clamp(state.player.x, -side, side),
    y: clamp(state.player.y, lowest, FIELD.height / 2 - 120),
  };
}

/** Her shade comes in from a side. With two shades, the second one comes from the other side: it is only a feint. */
function startGlide(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "gliding");
  boss.side = boss.side === 1 ? -1 : 1;
  boss.x = boss.side * (FIELD.width / 2 + 420);
  boss.y = 210 + random(state) * 120;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
  setCrowWay(boss, boss.x, boss.y);
  boss.aimX = -boss.side;
  boss.aimY = 0;
  if (fogCrowPhase(boss).shades === 2) {
    const x = -boss.x;
    const y = -60 - random(state) * 180;
    const speedX = (boss.side * (FIELD.width + 1000)) / BOSS.shade.glideSeconds;
    boss.feint = { x, y, prevX: x, prevY: y, speedX, speedY: 60 + random(state) * 90 };
  }
  events.push({ type: "fogcrow-glide", x: clamp(boss.x, LEFT_EDGE, RIGHT_EDGE), y: boss.y });
}

/** The feint flies on over the field, and it gets away at the other side. */
export function moveFeint(boss: FogCrow): void {
  const { feint } = boss;
  if (feint === null) return;
  feint.prevX = feint.x;
  feint.prevY = feint.y;
  feint.x += feint.speedX * TICK_SECONDS;
  feint.y += feint.speedY * TICK_SECONDS;
  if (Math.abs(feint.x) > FIELD.width / 2 + 520) boss.feint = null;
}

/** Small feathers fly off in a ring around a place. */
function featherRing(state: GameState, at: Point, count: number, speed: number): void {
  const start = random(state) * Math.PI;
  for (let number = 0; number < count; number++) {
    const angle = start + (number / count) * 2 * Math.PI;
    pushDrop(state, at, angle, speed, 15, "crowfeather");
  }
}

/** One tick of her shade, her fall and her landing. Returns true at the end. */
export function shadeTick(
  state: GameState,
  boss: FogCrow,
  step: "leaving" | "gliding" | "falling" | "landed",
  events: SimEvent[],
): boolean {
  const { upSeconds, glideSeconds, lockSeconds, fallSeconds, landedSeconds } = BOSS.shade;
  switch (step) {
    case "leaving":
      boss.air = smooth(moveOnWay(boss, upSeconds));
      if (crowAfter(boss, upSeconds)) startGlide(state, boss, events);
      return false;
    case "gliding": {
      const part = crowPart(boss, glideSeconds - lockSeconds);
      if (part < 1) {
        const goal = landingAt(state);
        boss.markX = goal.x;
        boss.markY = goal.y;
      }
      const { x, y } = boss;
      // A long curve: first across the field, then to Seven.
      const way = smooth(part);
      boss.x = boss.fromX + (boss.markX - boss.fromX) * way;
      boss.y = boss.fromY + (boss.markY - boss.fromY) * way ** 2 + 90 * Math.sin(part * Math.PI);
      if (part < 0.9) turnCrow(boss, boss.x - x, boss.y - y, 3);
      if (!crowAfter(boss, glideSeconds)) return false;
      setState(boss, "falling");
      events.push({ type: "fogcrow-fall", x: boss.x, y: boss.y });
      return false;
    }
    case "falling":
      boss.air = 1 - crowPart(boss, fallSeconds) ** 1.6;
      if (!crowAfter(boss, fallSeconds)) return false;
      boss.air = 0;
      setState(boss, "landed");
      featherRing(state, boss, BOSS.shade.ring, BOSS.shade.ringSpeed);
      featherRing(state, boss, BOSS.shade.ring, BOSS.shade.secondRingSpeed);
      events.push({ type: "fogcrow-thud", x: boss.x, y: boss.y });
      return false;
    case "landed":
      return crowAfter(boss, landedSeconds);
  }
}

// The beak.

/** The time in which the mark follows Seven before this blow. */
export function aimSecondsOf(boss: FogCrow): number {
  if (boss.hunting) return BOSS.hunt.aimSeconds;
  const { aimSeconds, nextAimSeconds } = fogCrowPhase(boss);
  return boss.fired === 0 ? aimSeconds : nextAimSeconds;
}

/** Her next blow: the mark follows Seven. */
export function startAim(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "aiming");
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  events.push({ type: "fogcrow-aim", x: boss.markX, y: boss.markY });
}

/** She moves back from the mark when it is too near for her beak. */
function keepReach(boss: FogCrow): void {
  const near = BOSS.body.tip - 40 - Math.hypot(boss.markX - boss.x, boss.markY - boss.y);
  if (near <= 0) return;
  const step = Math.min(near, 560 * TICK_SECONDS);
  boss.x -= boss.aimX * step;
  boss.y -= boss.aimY * step;
}

/** She watches the way of Seven: his speed, smoothed over some ticks. */
export function noteSeven({ player }: GameState, boss: FogCrow): void {
  boss.leadX += ((player.x - boss.sevenX) / TICK_SECONDS - boss.leadX) * 0.12;
  boss.leadY += ((player.y - boss.sevenY) / TICK_SECONDS - boss.leadY) * 0.12;
  boss.sevenX = player.x;
  boss.sevenY = player.y;
}

/** The mark follows Seven. She is clever: after her first blow, it goes ahead of him on his way. */
function followSeven({ player }: GameState, boss: FogCrow): void {
  const lead = boss.fired === 0 && !boss.hunting ? 0 : BOSS.peck.lead;
  const wide = FIELD.width / 2 - 40;
  const high = FIELD.height / 2 - 40;
  // It slides to its new place: a turn of Seven shows.
  boss.markX += (clamp(player.x + boss.leadX * lead, -wide, wide) - boss.markX) * 0.22;
  boss.markY += (clamp(player.y + boss.leadY * lead, -high, high) - boss.markY) * 0.22;
}

/** One tick of a blow of her beak. Returns true after the last one of the chain. */
export function peckTick(
  state: GameState,
  boss: FogCrow,
  step: "aiming" | "pecking" | "lifting",
  events: SimEvent[],
): boolean {
  const { lockSeconds, strikeSeconds, holdSeconds, backSeconds, rear, stretch } = BOSS.peck;
  switch (step) {
    case "aiming": {
      const seconds = aimSecondsOf(boss);
      if (!crowAfter(boss, seconds - lockSeconds)) followSeven(state, boss);
      keepReach(boss);
      turnCrow(boss, boss.markX - boss.x, boss.markY - boss.y, BOSS.turn.aiming);
      boss.neck = -rear * smooth(crowPart(boss, seconds));
      if (!crowAfter(boss, seconds)) return false;
      setState(boss, "pecking");
      const far = Math.hypot(boss.markX - boss.x, boss.markY - boss.y);
      const aside = Math.max(far - BOSS.body.tip - stretch, 0);
      setCrowWay(boss, boss.x + boss.aimX * aside, boss.y + boss.aimY * aside);
      return false;
    }
    case "pecking": {
      const part = crowPart(boss, strikeSeconds) ** 1.5;
      const far = Math.hypot(boss.markX - boss.toX, boss.markY - boss.toY) - BOSS.body.tip;
      boss.neck = -rear + (clamp(far, -90, stretch) + rear) * part;
      boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
      boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
      if (boss.stateTicks === ticksOf(strikeSeconds)) {
        const { crumbs, crumbSpeed } = BOSS.peck;
        featherRing(state, { x: boss.markX, y: boss.markY }, crumbs, crumbSpeed);
        events.push({ type: "fogcrow-peck", x: boss.markX, y: boss.markY });
      }
      if (crowAfter(boss, strikeSeconds + holdSeconds)) setState(boss, "lifting");
      return false;
    }
    case "lifting": {
      const back = smooth(crowPart(boss, backSeconds));
      boss.x = boss.toX + (boss.fromX - boss.toX) * back;
      boss.y = boss.toY + (boss.fromY - boss.toY) * back;
      boss.neck *= 1 - back;
      if (!crowAfter(boss, backSeconds)) return false;
      boss.fired += 1;
      if (boss.hunting || boss.fired >= fogCrowPhase(boss).pecks) return true;
      startAim(state, boss, events);
      return false;
    }
  }
}

// The shiny things.

/** She bows and picks a shiny thing up. */
export function startPick(boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "picking");
  const at = onCrow(boss, BOSS.body.tip, 0);
  events.push({ type: "fogcrow-pick", x: at.x, y: at.y });
}

/** One tick of a throw. Returns true after the last one. */
export function tossTick(
  state: GameState,
  boss: FogCrow,
  step: "picking" | "tossing",
  events: SimEvent[],
): boolean {
  const { pickSeconds, tossSeconds, releaseSeconds } = BOSS.toss;
  turnCrow(boss, state.player.x - boss.x, state.player.y - boss.y, BOSS.turn.speed);
  if (step === "picking") {
    const part = crowPart(boss, pickSeconds);
    boss.neck = 30 * Math.sin(part * Math.PI) - 34 * smooth((part - 0.6) / 0.4);
    if (crowAfter(boss, pickSeconds)) setState(boss, "tossing");
    return false;
  }
  boss.neck = -34 + 60 * smooth(crowPart(boss, releaseSeconds)) - 26 * crowPart(boss, tossSeconds);
  if (boss.stateTicks === ticksOf(releaseSeconds)) {
    const from = onCrow(boss, BOSS.body.tip, 0);
    const way: Side = random(state) < 0.5 ? -1 : 1;
    throwThing(state, nextTreasure(boss.thrown), from, state.player, way);
    boss.thrown += 1;
    events.push({ type: "fogcrow-toss", x: from.x, y: from.y });
  }
  if (!crowAfter(boss, tossSeconds)) return false;
  boss.neck = 0;
  boss.fired += 1;
  if (boss.fired >= fogCrowPhase(boss).throws) return true;
  startPick(boss, events);
  return false;
}

// The gale.

/** She opens her wings. */
export function startGale(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "spreading");
  boss.gapX = clamp(state.player.x, -500, 500);
  events.push({ type: "fogcrow-spread", x: boss.x, y: boss.y });
}

/** One row of feathers over the whole width of the field, with a gap. */
function featherRow(state: GameState, boss: FogCrow): void {
  const { apart, gap, shift, speed, radius } = BOSS.gale;
  const wide = FIELD.width / 2 + 30;
  if (boss.fired > 0) {
    // The gap goes to a side, and it turns back near the edge.
    const step = (0.45 + 0.55 * random(state)) * shift;
    const inside = Math.abs(boss.gapX) > 330 ? -Math.sign(boss.gapX) : random(state) < 0.5 ? -1 : 1;
    boss.gapX = clamp(boss.gapX + inside * step, -600, 600);
  }
  const start = -wide + random(state) * apart;
  for (let x = start; x < wide; x += apart) {
    if (Math.abs(x - boss.gapX) < gap / 2) continue;
    // The feathers at the tips of her wings come a moment before the ones in the middle. All start just over the edge.
    const y = FIELD.height / 2 + 36 - Math.abs(x) * 0.04;
    pushDrop(state, { x, y }, -Math.PI / 2, speed, radius, "crowblade");
  }
}

/** All feathers of the rows sway to the same side: the gaps stay as wide as they are. */
export function swayFeathers(state: GameState): void {
  const { sway, swaySeconds } = BOSS.gale;
  const rate = (2 * Math.PI) / swaySeconds;
  const speed = sway * rate * Math.cos(state.tick * TICK_SECONDS * rate);
  for (const drop of state.drops) if (drop.look === "crowblade") drop.speedX = speed;
}

/** One tick of the gale. Returns true when her wings are folded again. */
export function galeTick(
  state: GameState,
  boss: FogCrow,
  step: "spreading" | "beating" | "folding",
  events: SimEvent[],
): boolean {
  const { spreadSeconds, beatSeconds, foldSeconds } = BOSS.gale;
  switch (step) {
    case "spreading":
      if (!crowAfter(boss, spreadSeconds)) return false;
      setState(boss, "beating");
      return false;
    case "beating":
      // Each beat takes `beatSeconds`: its row comes when the wings are down.
      if (boss.stateTicks === ticksOf(beatSeconds * 0.4)) {
        featherRow(state, boss);
        events.push({ type: "fogcrow-beat", x: boss.x, y: boss.y });
      }
      if (!crowAfter(boss, beatSeconds)) return false;
      boss.fired += 1;
      setState(boss, boss.fired >= fogCrowPhase(boss).rows ? "folding" : "beating");
      return false;
    case "folding":
      return crowAfter(boss, foldSeconds);
  }
}

// The flock.

/** The directions of the lanes of her flock, in degrees: down in a slant, across, and up in a slant. */
const LANES = [-62, -118, -8, 188, -90, -40, -140];

/** She calls her flock. Each crow gets its lane when it is its turn. */
export function startFlock(boss: FogCrow, events: SimEvent[]): void {
  setState(boss, "calling");
  const between = ticksOf(BOSS.flock.everySeconds);
  boss.flock = Array.from({ length: fogCrowPhase(boss).birds }, (_, number) => {
    const angle = ((LANES[(boss.attacks + number) % LANES.length] ?? -90) * Math.PI) / 180;
    const [aimX, aimY] = [Math.cos(angle), Math.sin(angle)];
    return { x: 0, y: 0, aimX, aimY, ticks: -(number + 1) * between };
  });
  events.push({ type: "fogcrow-call", x: boss.x, y: boss.y });
}

/** The crows of her flock for one tick: a lane comes at the place of Seven, or near him. */
export function moveFlock(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  if (boss.flock.length === 0) return;
  const { warnSeconds, length } = BOSS.flock;
  for (const [number, bird] of boss.flock.entries()) {
    bird.ticks += 1;
    if (bird.ticks === 0) {
      const aside = number % 2 === 0 ? 0 : (random(state) - 0.5) * 460;
      bird.x = state.player.x - bird.aimX * (length / 2) - bird.aimY * aside;
      bird.y = state.player.y - bird.aimY * (length / 2) + bird.aimX * aside;
      events.push({ type: "fogcrow-lane", x: state.player.x, y: state.player.y });
    }
    if (bird.ticks === ticksOf(warnSeconds + 0.3))
      events.push({ type: "fogcrow-bird", x: state.player.x, y: state.player.y });
  }
  boss.flock = boss.flock.filter(
    (bird) => bird.ticks <= ticksOf(warnSeconds) || crowBirdAt(bird) !== null,
  );
}

// The hunt.

/** She jumps after Seven: she lands in front of him, so that her beak reaches him. */
export function startJump(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  const { short, lowest } = BOSS.hunt;
  boss.hunting = true;
  const x = state.player.x - boss.x;
  const y = state.player.y - boss.y;
  const far = Math.max(Math.hypot(x, y), 1);
  setCrowWay(
    boss,
    clamp(state.player.x - (x / far) * short, -620, 620),
    clamp(state.player.y - (y / far) * short, lowest, 420),
  );
  setState(boss, "hopping");
  events.push({ type: "fogcrow-hop", x: boss.x, y: boss.y });
}
