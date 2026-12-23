import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_PLATES,
  type GreenKnightGroup,
  type KnightAttack,
  type KnightPhase,
} from "../content/greenknight.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, smooth, shortestTurn } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { breakKnightPlate, isKnightWeak, newKnightPlates } from "./greenknight-armor.ts";
import { isInField, knightHead, swingAngle, windSecondsOf } from "./greenknight-body.ts";
import { callSquires, shieldOf, squiresOf, takeShield, throwShield } from "./greenknight-court.ts";
import { crackDisc, healCracks, singFence, throwRing, throwSpurs } from "./greenknight-weapons.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, GreenKnight, KnightEdge } from "./state.ts";

/**
 * The Green Knight, the boss of chapter 7: his entrance out of the evening sun, his rides, his leaps, his sword, his song, his
 * squires, his shield, his last tourney and his five phases. See `GREEN_KNIGHT` in `content/greenknight.ts`. His body is in
 * `greenknight-body.ts`, his armor in `greenknight-armor.ts`, his shots in `greenknight-weapons.ts`, and his squires and his
 * shield in `greenknight-court.ts`.
 */

const { stand: STAND, ride: RIDE, leap: LEAP, sword: SWORD, song: SONG, crack: CRACK } = BOSS;

/** Adds the Green Knight of a boss fight to the list. He waits out of the picture. */
export function addGreenKnight(group: GreenKnightGroup, enemies: Enemy[]): void {
  enemies.push({
    kind: "greenknight",
    id: enemies.length + 1,
    ...{ x: 0, y: group.top, prevX: 0, prevY: group.top },
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 1 },
    ...{ attacks: 0, next: null, steps: [], aimX: 0, aimY: -1, head: 0, air: 1, side: 1 },
    ...{ lane: null, edge: "top", spurWay: 0, swingAt: 0, swingsLeft: 0, parried: 0 },
    ...{ fired: 0, gate: 0, ringsLeft: 0, ringTicks: 0, ringX: 0, ringY: 0 },
    ...{ plates: newKnightPlates(), hitPart: "helm", hitForce: 0, cracks: [] },
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of his phase now. */
function phaseOf(boss: GreenKnight): KnightPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: GreenKnight, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time of his state that is over, from 0 to 1. */
function partOf(boss: GreenKnight, seconds: number): number {
  return Math.min(boss.stateTicks / ticksOf(seconds), 1);
}

function setAim(boss: GreenKnight, angle: number): void {
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** His body turns to an angle, at most `perSecond` radians in a second. */
function turnTo(boss: GreenKnight, angle: number, perSecond: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const most = perSecond * TICK_SECONDS;
  setAim(boss, now + clamp(shortestTurn(now, angle), -most, most));
}

/** The angle from him to Seven. */
function toSeven(state: GameState, boss: Point): number {
  return Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
}

/** His way from his place now to a point, for `moveOnWay()`. */
function setWay(boss: GreenKnight, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

/** One tick of his head: it turns to Seven while he stands. In an attack it looks straight on. */
function turnHead(state: GameState, boss: GreenKnight): void {
  const looks =
    boss.state === "noticing" ||
    boss.state === "greeting" ||
    boss.state === "guarding" ||
    boss.state === "returning" ||
    boss.state === "landed" ||
    boss.state === "stuck";
  const most = BOSS.head.most;
  const goal = looks
    ? clamp(
        shortestTurn(Math.atan2(boss.aimY, boss.aimX), toSeven(state, knightHead(boss))),
        -most,
        most,
      )
    : 0;
  const speed = BOSS.head.turn * (boss.state === "noticing" ? 0.3 : 1) * TICK_SECONDS;
  boss.head += clamp(goal - boss.head, -speed, speed);
}

// His entrance.

/** The times of his entrance: the first time, or short in a new try after a death. */
export function knightEntrance(state: GameState) {
  return state.round.again ? BOSS.entrance.again : BOSS.entrance;
}

/** His entrance in one tick: his shadow falls over the disc, he lands, sees Seven, salutes and cries out. */
function enterArena(
  state: GameState,
  boss: GreenKnight,
  group: GreenKnightGroup,
  events: SimEvent[],
): void {
  const { shadowSeconds, fallSeconds, noticeSeconds, greetSeconds } = knightEntrance(state);
  if (boss.state === "waiting") setState(boss, "entering");
  else if (boss.state === "entering") {
    boss.y = group.top;
    const falling = boss.stateTicks - ticksOf(shadowSeconds);
    if (falling === 1) events.push({ type: "greenknight-shadow", x: boss.x, y: boss.y });
    // He glides down out of the light: fast at the end.
    boss.air = 1 - clamp(falling / ticksOf(fallSeconds), 0, 1) ** 2;
    if (!after(boss, shadowSeconds + fallSeconds)) return;
    boss.air = 0;
    setState(boss, "noticing");
    events.push({ type: "greenknight-land", x: boss.x, y: boss.y });
  } else if (boss.state === "noticing") {
    // His eyes find Seven.
    if (boss.stateTicks === ticksOf(noticeSeconds * 0.45))
      events.push({ type: "greenknight-notice", x: boss.x, y: boss.y });
    if (!after(boss, noticeSeconds)) return;
    setState(boss, "greeting");
    events.push({ type: "greenknight-salute", x: boss.x, y: boss.y });
  } else {
    turnTo(boss, toSeven(state, boss), STAND.turn);
    if (after(boss, greetSeconds)) roar(boss, events);
  }
}

// His stand.

/** He stands and paces: his next attack comes after the time of his phase. */
function startGuard(state: GameState, boss: GreenKnight): void {
  boss.lane = null;
  boss.steps = [];
  boss.next = null;
  boss.side = state.player.x > boss.x ? 1 : -1;
  setState(boss, "guarding");
}

/** One tick of his stand: he paces, his body off Seven and his head to him. */
function guard(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss) + boss.side * STAND.slant, STAND.turn * 0.6);
  boss.x = clamp(boss.x + boss.side * STAND.pace * TICK_SECONDS, -STAND.reach, STAND.reach);
  if (after(boss, phaseOf(boss).guardSeconds)) startAttack(state, boss, events);
}

/** A small leap to a place. What comes then stands in `next`. */
function hopTo(boss: GreenKnight, to: Point, events: SimEvent[]): void {
  boss.lane = null;
  setWay(boss, to);
  setState(boss, "hopping");
  events.push({ type: "greenknight-hop", x: boss.x, y: boss.y });
}

/** He goes back to his stand. */
function goHome(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  boss.next = null;
  boss.steps = [];
  const { reach } = STAND;
  hopTo(boss, { x: clamp(state.player.x * 0.5, -reach, reach), y: BOSS_TOP }, events);
}

/** The height of his stand. */
const BOSS_TOP = 205;

/** One tick of a small leap. In the air he turns: his tail to Seven for his sword, else his head. */
function hop(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const part = moveOnWay(boss, BOSS.hop.seconds);
  boss.air = 0.55 * Math.sin(Math.PI * part);
  const forSword = boss.next === "sword";
  const goal = forSword
    ? toSeven(state, boss) + Math.PI
    : boss.next === "song"
      ? DOWN
      : toSeven(state, boss);
  turnTo(boss, goal, forSword ? 9 : 7);
  if (part < 1) return;
  boss.air = 0;
  events.push({ type: "greenknight-step", x: boss.x, y: boss.y });
  if (forSword) {
    boss.swingsLeft = phaseOf(boss).swings;
    startWind(boss, events);
  } else if (boss.next === "song") setState(boss, "lifting");
  else startGuard(state, boss);
}

/** Straight down the screen. */
const DOWN = -Math.PI / 2;

// His attacks.

/** True if an attack makes sense now. Else he takes the next one of his order. */
function canDo(state: GameState, attack: KnightAttack): boolean {
  switch (attack) {
    case "squires":
      return squiresOf(state).length <= 1;
    case "shield": {
      const shield = shieldOf(state);
      return shield !== undefined && shield.state !== "flying" && shield.state !== "homing";
    }
    case "joust":
    case "leap":
    case "sword":
    case "song":
    case "tourney":
      return true;
  }
}

/** The next attack in the order of his phase. */
function chooseNext(state: GameState, boss: GreenKnight): KnightAttack {
  const { attacks } = phaseOf(boss);
  const first = boss.attacks % attacks.length;
  const order = [...attacks.slice(first), ...attacks.slice(0, first)];
  const found = order.findIndex((next) => canDo(state, next));
  boss.attacks += found + 1;
  return order[found] ?? "joust";
}

/** His next attack starts: a salute first. For his song and his squires he does not salute: they are no duel. */
function startAttack(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const next = chooseNext(state, boss);
  boss.next = next;
  boss.fired = 0;
  if (next === "song") {
    hopTo(boss, { x: 0, y: BOSS_TOP }, events);
    return;
  }
  if (next === "squires") {
    setState(boss, "calling");
    events.push({ type: "greenknight-call", x: boss.x, y: boss.y });
    return;
  }
  setState(boss, "saluting");
  events.push({ type: "greenknight-salute", x: boss.x, y: boss.y });
}

/** One tick of his salute: he turns to Seven. Then his attack comes. */
function salute(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  turnTo(boss, toSeven(state, boss), STAND.turn);
  const phase = phaseOf(boss);
  if (!after(boss, phase.saluteSeconds)) return;
  switch (boss.next) {
    case "leap":
      boss.steps = [...phase.leap];
      nextStep(state, boss, events);
      return;
    case "sword": {
      const { player } = state;
      const edge = FIELD.width / 2 - 190;
      hopTo(
        boss,
        {
          x: clamp(player.x, -edge, edge),
          y: Math.min(player.y + SWORD.over, BOSS_TOP + 20),
        },
        events,
      );
      return;
    }
    case "shield":
      setState(boss, "aiming");
      events.push({ type: "greenknight-level", x: boss.x, y: boss.y });
      return;
    case "joust":
    case "tourney":
    case "song":
    case "squires":
    case null:
      boss.steps = [...phase.joust];
      nextStep(state, boss, events);
      return;
  }
}

/** The next step of his joust: a ride or a leap, from where he is now. Without one, the attack is over. */
function nextStep(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const step = boss.steps.shift();
  const outside = !isInField(boss);
  if (step === undefined) {
    if (outside) comeBack(boss, events);
    else goHome(state, boss, events);
    return;
  }
  if (step === "ride") {
    if (outside) standAtEdge(state, boss);
    startLevel(state, boss, events);
    return;
  }
  if (!outside) {
    setState(boss, "crouching");
    events.push({ type: "greenknight-crouch", x: boss.x, y: boss.y });
    return;
  }
  // He leaps from out of the field: only his shadow comes in.
  boss.x = clamp(boss.x, -FIELD.width / 2 - 60, FIELD.width / 2 + 60);
  boss.y = clamp(boss.y, -FIELD.height / 2 - 60, FIELD.height / 2 + 60);
  boss.air = 1;
  setState(boss, "soaring");
  boss.stateTicks = ticksOf(LEAP.upSeconds);
  events.push({ type: "greenknight-leap", x: boss.x, y: boss.y });
}

// His ride.

/** He stands out of the field with his head at the edge: his lances stick into the picture. */
function standAtEdge(state: GameState, boss: GreenKnight): void {
  const { player } = state;
  if (boss.next === "tourney") boss.edge = otherEdge(state, boss.edge);
  const back = 150;
  const off = (random(state) - 0.5) * 420;
  const x = clamp(player.x + off, -620, 620);
  const y = clamp(player.y + off, -330, 300);
  const places: Record<KnightEdge, Point> = {
    top: { x, y: FIELD.height / 2 + back },
    bottom: { x, y: -FIELD.height / 2 - back },
    left: { x: -FIELD.width / 2 - back, y },
    right: { x: FIELD.width / 2 + back, y },
  };
  const place = places[boss.edge];
  boss.x = place.x;
  boss.y = place.y;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
}

const EDGES = ["top", "right", "bottom", "left"] as const satisfies readonly KnightEdge[];

/** In his tourney he comes from all four sides: never from the edge where he left. */
function otherEdge(state: GameState, edge: KnightEdge): KnightEdge {
  const others = EDGES.filter((each) => each !== edge);
  return others[Math.floor(random(state) * others.length)] ?? "top";
}

/** The edge that is nearest to him: he left the field there. */
function nearestEdge({ x, y }: Point): KnightEdge {
  const overX = Math.abs(x) - FIELD.width / 2;
  const overY = Math.abs(y) - FIELD.height / 2;
  if (overX > overY) return x > 0 ? "right" : "left";
  return y > 0 ? "top" : "bottom";
}

/** His lances sink and his lane shows: the warning of a ride. */
function startLevel(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  // From out of the field he comes straight at Seven. In the field he turns to him: his body must not jump.
  if (!isInField(boss)) setAim(boss, toSeven(state, boss));
  boss.lane = { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
  setState(boss, "leveling");
  const head = knightHead(boss);
  events.push({ type: "greenknight-level", x: head.x, y: head.y });
}

/** One tick of his warning: his lane follows Seven, and it is fixed at the end. Then he rides. */
function level(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const { levelSeconds } = phaseOf(boss);
  if (!after(boss, levelSeconds - RIDE.lockSeconds)) {
    turnTo(boss, toSeven(state, boss), RIDE.turn);
    boss.lane = { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
  } else if (boss.stateTicks === ticksOf(levelSeconds - RIDE.lockSeconds))
    events.push({ type: "greenknight-lock", x: boss.x, y: boss.y });
  if (!after(boss, levelSeconds)) return;
  boss.spurWay = 0;
  setState(boss, "riding");
  events.push({
    type: "greenknight-ride",
    ...{ x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY },
  });
}

/** One tick of his ride: straight on, out of the field. A crack in the disc catches his foot. */
function ride(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const { rideSpeed, spurEvery } = phaseOf(boss);
  // He is heavy: he needs a moment for his full speed.
  const step = rideSpeed * smooth(0.25 + partOf(boss, 0.12)) * TICK_SECONDS;
  boss.x += boss.aimX * step;
  boss.y += boss.aimY * step;
  const crack = boss.cracks.find(
    ({ x, y }) => Math.hypot(x - boss.x, y - boss.y) < CRACK.catch + step / 2,
  );
  if (crack !== undefined) {
    boss.cracks = boss.cracks.filter((each) => each !== crack);
    fallOver(boss, events);
    return;
  }
  boss.spurWay += step;
  if (spurEvery !== null && boss.spurWay >= spurEvery) {
    boss.spurWay -= spurEvery;
    throwSpurs(state, boss);
  }
  if (isInField(boss, -RIDE.beyond)) return;
  boss.lane = null;
  boss.edge = nearestEdge(boss);
  setState(boss, "wheeling");
}

/** His foot is in a crack: he turns over in the air and lands flat on the disc. */
function fallOver(boss: GreenKnight, events: SimEvent[]): void {
  events.push({ type: "greenknight-trip", x: boss.x, y: boss.y });
  boss.lane = null;
  boss.steps = [];
  setWay(boss, {
    x: clamp(boss.x + boss.aimX * 190, -560, 560),
    y: clamp(boss.y + boss.aimY * 190, CRACK.lowest, CRACK.highest),
  });
  setState(boss, "tumbling");
}

/** After a ride, he comes in from the nearest side, tired. */
function comeBack(boss: GreenKnight, events: SimEvent[]): void {
  const side = boss.x > 0 ? 1 : -1;
  boss.x = side * (FIELD.width / 2 + 190);
  boss.y = BOSS_TOP - 20;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
  boss.side = side > 0 ? -1 : 1;
  setAim(boss, side > 0 ? Math.PI : 0);
  setState(boss, "returning");
  events.push({ type: "greenknight-return", x: side * (FIELD.width / 2 - 60), y: boss.y });
}

/** One tick of his way back to his stand: slower and slower. After his tourney he has no breath left. */
function walkBack(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const goal = boss.side * -170;
  const left = (goal - boss.x) * boss.side;
  boss.x += boss.side * RIDE.backSpeed * clamp(left / 220, 0.35, 1) * TICK_SECONDS;
  if (left > 10) return;
  if (boss.next === "tourney") {
    setState(boss, "kneeling");
    events.push({ type: "greenknight-kneel", x: boss.x, y: boss.y });
    return;
  }
  startGuard(state, boss);
}

// His leap.

/** One tick high in the air: up, his shadow hunts Seven, it stops, and he falls down on it. */
function soar(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const up = ticksOf(LEAP.upSeconds);
  const hunt = up + ticksOf(phaseOf(boss).huntSeconds);
  const end = hunt + ticksOf(LEAP.stopSeconds);
  const now = boss.stateTicks;
  if (now <= up) {
    boss.air = smooth(now / up);
    return;
  }
  if (now < hunt) {
    boss.air = 1;
    const far = Math.hypot(state.player.x - boss.x, state.player.y - boss.y);
    const step = Math.min(LEAP.shadowSpeed * TICK_SECONDS, far);
    const way = toSeven(state, boss);
    boss.x += Math.cos(way) * step;
    boss.y += Math.sin(way) * step;
    return;
  }
  if (now === hunt) events.push({ type: "greenknight-stop", x: boss.x, y: boss.y });
  const falls = ticksOf(LEAP.fallSeconds);
  boss.air = Math.min((end - now) / falls, 1);
  if (now < end) return;
  boss.air = 0;
  setAim(boss, DOWN);
  setState(boss, "landed");
  events.push({ type: "greenknight-land", x: boss.x, y: boss.y });
  crackDisc(boss);
  boss.ringX = boss.x;
  boss.ringY = boss.y;
  boss.ringsLeft = phaseOf(boss).rings;
  boss.ringTicks = 1;
}

/** The rings of seeds of his last landing come one after the other. */
function moveRings(state: GameState, boss: GreenKnight): void {
  if (boss.ringsLeft === 0) return;
  boss.ringTicks -= 1;
  if (boss.ringTicks > 0) return;
  boss.ringsLeft -= 1;
  boss.ringTicks = ticksOf(LEAP.ringSeconds);
  throwRing(state, boss);
}

// His sword.

/** His tail points to Seven, and the arc of his sword shows. */
function startWind(boss: GreenKnight, events: SimEvent[]): void {
  boss.swingsLeft -= 1;
  boss.parried = 0;
  boss.swingAt = Math.atan2(-boss.aimY, -boss.aimX);
  boss.side = boss.side === 1 ? -1 : 1;
  setState(boss, "winding");
  events.push({ type: "greenknight-wind", x: boss.x, y: boss.y });
}

/** The body of the knight at this angle of his tail from the middle of the arc. */
function tailAt(boss: GreenKnight, off: number): void {
  setAim(boss, boss.swingAt + off + Math.PI);
}

/** One tick of the warning of a swing: the arc follows Seven, and it is fixed at the end. A parry stops it. */
function wind(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const seconds = windSecondsOf(boss);
  if (!after(boss, seconds - SWORD.lockSeconds)) {
    const most = 3.2 * TICK_SECONDS;
    boss.swingAt += clamp(shortestTurn(boss.swingAt, toSeven(state, boss)), -most, most);
  }
  // He draws back: the blade goes to the start of its arc.
  tailAt(boss, swingAngle(boss, 0) * smooth(partOf(boss, seconds)));
  if (isParried(boss, events) || !after(boss, seconds)) return;
  setState(boss, "swinging");
  events.push({ type: "greenknight-swing", x: boss.x, y: boss.y });
}

/** One tick of a swing. Without a parry, the next swing comes, or the blade sticks in the disc. */
function swing(boss: GreenKnight, events: SimEvent[]): void {
  const part = partOf(boss, SWORD.swingSeconds);
  tailAt(boss, swingAngle(boss, smooth(part)));
  if (isParried(boss, events) || part < 1) return;
  if (boss.swingsLeft > 0) {
    // The next swing starts where this one ended.
    const at = boss.swingAt;
    startWind(boss, events);
    boss.swingAt = at;
    tailAt(boss, swingAngle(boss, 0));
    return;
  }
  setState(boss, "stuck");
}

/** Enough stones hit his blade: it bounces back, and he staggers. Returns true if it did. */
function isParried(boss: GreenKnight, events: SimEvent[]): boolean {
  if (boss.parried < SWORD.parry) return false;
  boss.parried = 0;
  events.push({
    type: "greenknight-parry",
    x: boss.x - boss.aimX * 240,
    y: boss.y - boss.aimY * 240,
  });
  startReel(boss, SWORD.thrown);
  return true;
}

/** He staggers back: a weak moment. */
function startReel(boss: GreenKnight, thrown: number): void {
  boss.lane = null;
  boss.steps = [];
  setWay(boss, {
    x: clamp(boss.x, -580, 580),
    y: clamp(boss.y + thrown, CRACK.lowest, BOSS_TOP),
  });
  setState(boss, "reeling");
}

/** The last hit broke his shield: he reels, if he stands on the disc. */
export function shieldBroke(state: GameState, shield: Point, events: SimEvent[]): void {
  events.push({ type: "greenknight-shield", x: shield.x, y: shield.y });
  const boss = state.enemies.find((enemy) => enemy.kind === "greenknight");
  if (boss === undefined) return;
  const stands =
    boss.state === "guarding" ||
    boss.state === "saluting" ||
    boss.state === "aiming" ||
    boss.state === "crouching" ||
    (boss.state === "leveling" && isInField(boss));
  if (stands) startReel(boss, 0);
}

// The tick.

/** The states in which he cannot be high in the air: his height ends there. */
function sink(boss: GreenKnight): void {
  boss.air = Math.max(boss.air - 5 * TICK_SECONDS, 0);
}

/** Moves the Green Knight for one tick. */
export function moveGreenKnight(
  state: GameState,
  boss: GreenKnight,
  group: GreenKnightGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  turnHead(state, boss);
  healCracks(boss);
  moveRings(state, boss);
  const phase = phaseOf(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "greeting":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      turnTo(boss, toSeven(state, boss), STAND.turn);
      if (after(boss, BOSS.roarSeconds)) startGuard(state, boss);
      return;
    case "raging": {
      // First he leaps to a place where the player sees his cry.
      const part = moveOnWay(boss, 0.4);
      sink(boss);
      if (part < 1) boss.air = Math.max(boss.air, 0.4 * Math.sin(Math.PI * part));
      turnTo(boss, toSeven(state, boss), 9);
      if (after(boss, BOSS.rageSeconds)) startGuard(state, boss);
      return;
    }
    case "guarding":
      sink(boss);
      guard(state, boss, events);
      return;
    case "saluting":
      salute(state, boss, events);
      return;
    case "leveling":
      level(state, boss, events);
      return;
    case "riding":
      ride(state, boss, events);
      return;
    case "wheeling":
      if (after(boss, RIDE.turnSeconds)) nextStep(state, boss, events);
      return;
    case "returning":
      walkBack(state, boss, events);
      return;
    case "tumbling": {
      const part = moveOnWay(boss, CRACK.tumbleSeconds);
      boss.air = 0.6 * Math.sin(Math.PI * part);
      if (part < 1) return;
      boss.air = 0;
      setAim(boss, DOWN);
      setState(boss, "fallen");
      events.push({ type: "greenknight-fall", x: boss.x, y: boss.y });
      return;
    }
    case "fallen":
      if (after(boss, CRACK.lieSeconds)) goHome(state, boss, events);
      return;
    case "crouching":
      turnTo(boss, toSeven(state, boss), 2);
      if (!after(boss, LEAP.crouchSeconds)) return;
      setState(boss, "soaring");
      events.push({ type: "greenknight-leap", x: boss.x, y: boss.y });
      return;
    case "soaring":
      soar(state, boss, events);
      return;
    case "landed":
      if (after(boss, LEAP.riseSeconds)) nextStep(state, boss, events);
      return;
    case "hopping":
      hop(state, boss, events);
      return;
    case "winding":
      wind(state, boss, events);
      return;
    case "swinging":
      swing(boss, events);
      return;
    case "stuck":
      if (after(boss, SWORD.stuckSeconds)) goHome(state, boss, events);
      return;
    case "reeling": {
      const part = moveOnWay(boss, 0.35);
      boss.air = 0.3 * Math.sin(Math.PI * part);
      if (after(boss, SWORD.reelSeconds)) goHome(state, boss, events);
      return;
    }
    case "lifting":
      turnTo(boss, DOWN, STAND.turn);
      if (after(boss, SONG.liftSeconds)) setState(boss, "singing");
      return;
    case "singing":
      if (boss.fired < phase.fences && after(boss, boss.fired * phase.fenceSeconds))
        singFence(state, boss, events);
      if (after(boss, (phase.fences - 1) * phase.fenceSeconds + SONG.endSeconds))
        startGuard(state, boss);
      return;
    case "calling":
      if (!after(boss, BOSS.squires.callSeconds)) return;
      callSquires(state, events);
      startGuard(state, boss);
      return;
    case "aiming":
      turnTo(boss, toSeven(state, boss), 3);
      boss.lane = { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
      if (!after(boss, BOSS.shield.aimSeconds)) return;
      throwShield(state, boss, events);
      startGuard(state, boss);
      return;
    case "kneeling":
      if (after(boss, BOSS.kneelSeconds)) startGuard(state, boss);
      return;
  }
}

/**
 * After a hit: he flinches, more in his weak moments. A new phase starts with a cry of rage: his attack stops. In phase 4 he
 * takes his breastplate as a shield. In phase 5 his last plates burst off. In some phases a drop falls for Seven.
 */
export function hurtGreenKnight(
  state: GameState,
  boss: GreenKnight,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isKnightWeak(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.next = null;
  boss.steps = [];
  boss.lane = null;
  boss.ringsLeft = 0;
  setWay(boss, { x: clamp(boss.x, -520, 520), y: clamp(boss.y, 20, BOSS_TOP) });
  if (boss.phase === 4) {
    breakKnightPlate(boss, "collar", events);
    takeShield(state, boss);
  }
  if (boss.phase === 5) {
    for (const name of KNIGHT_PLATES) breakKnightPlate(boss, name, events);
    const shield = shieldOf(state);
    if (shield !== undefined) {
      events.push({ type: "greenknight-shield", x: shield.x, y: shield.y });
      // The shield falls apart: it is not in the last fight.
      shield.hitPoints = 0;
    }
  }
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** A broken shield is gone. `startAttacks` of its kind calls it: outside of the loop over the enemies. */
export function shieldGoes(state: GameState): void {
  const shield = shieldOf(state);
  if (shield === undefined || shield.hitPoints > 0) return;
  state.enemies = state.enemies.filter((enemy) => enemy !== shield);
}

/** His death: a shower of pollen. */
export function greenKnightDied(state: GameState, boss: GreenKnight): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
