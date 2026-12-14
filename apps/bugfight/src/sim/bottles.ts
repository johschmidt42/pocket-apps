import { BOTTLE, BOTTLES, CHASER, type BottlesGroup } from "../content/bottles.ts";
import { courseOf, sideOf, type CourseThing } from "./bottle-course.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropHelp, dropPollen, layPollen, sendPollen } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Bottle, type Chaser, type GameState } from "./state.ts";

// The bottle run ("Der Flaschenslalom"): a hazard level of the picnic. The ground and all things on it rush down with one
// speed, and Seven flies between them. A touch costs a spot, and the thing falls over. `bottlesRush()` does the run once
// in each tick: its speed, the new things and grains, the bottles that fly off, and the troops of wasps. Then each thing
// moves by itself (`moveBottle()`, `moveChaser()`). The level is won when the run stands still at the finish.
// See `BOTTLES` in `content/bottles.ts`.

const BOTTOM = -FIELD.height / 2;
const SIDE = FIELD.width / 2;

/** A touch of a body counts only near its middle, as in `hits.ts`. */
const BODY_PART = 0.8;

/** The way on which the run brakes from its full speed. */
const BRAKE_WAY = (BOTTLES.speed * BOTTLES.brakeSeconds) / 2;
/** The run still shows its finish for this time: the corks pop, the foam flies. */
const TABLEAU_SECONDS = 1.1;

/** A wave of the run has no enemies at its start: the things come on the way. */
export function addBottles(): void {
  // Nothing to add.
}

/** The first state of the run. The dice make its course in the first tick. */
export function firstBottleRun(): GameState["attacks"]["bottle"] {
  return {
    course: null,
    nextThing: 0,
    nextGrain: 0,
    nextTroop: 0,
    travelled: 0,
    speed: 0,
    helped: false,
    stoodTicks: 0,
    dashTicks: 0,
  };
}

function runSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True until the run stands at its finish: the level is not won before. */
export function isBottleRunOn(state: GameState): boolean {
  return (
    state.wave.bottles !== undefined && state.attacks.bottle.stoodTicks < ticksOf(TABLEAU_SECONDS)
  );
}

/** The part of the run that is over, from 0 to 1. 0 without a run. */
export function bottlePart(state: GameState): number {
  const { course, travelled } = state.attacks.bottle;
  return course === null ? 0 : Math.min(travelled / course.length, 1);
}

/** True in the first seconds of the run: its hint shows. */
export function showsBottleHint(state: GameState): boolean {
  return state.wave.bottles !== undefined && runSeconds(state) < BOTTLES.hintSeconds;
}

/** The speed of the ground now, in field units per second. 0 without a run. */
export function rushSpeed(state: GameState): number {
  return state.wave.bottles === undefined ? 0 : state.attacks.bottle.speed;
}

const isBottle = (enemy: GameState["enemies"][number]): enemy is Bottle => enemy.kind === "bottle";
const isChaser = (enemy: GameState["enemies"][number]): enemy is Chaser => enemy.kind === "chaser";

/** The radius of the solid circle of a thing. */
export function bottleRadius(bottle: Pick<Bottle, "thing">): number {
  return BOTTLES.radius[bottle.thing];
}

/** True while a thing is solid: it stands on the table or rolls over it. One that fell over or flies does no harm. */
export function isSolid(bottle: Bottle): boolean {
  return bottle.state === "standing" || bottle.state === "rolling";
}

/** The two ends of a bottle that lies on its side: it is longer than a circle. */
export function bottleEnds(bottle: Bottle): Circle[] {
  if (bottle.thing !== "rolling") return [];
  const radius = bottleRadius(bottle);
  const { aimX, aimY } = bottle;
  return [-1, -0.5, 0.5, 1].map((end) => {
    const far = end * (BOTTLES.lying - radius * 0.6);
    // Its neck is narrow.
    const size = end > 0.6 ? radius * 0.55 : radius;
    return { x: bottle.x + aimX * far, y: bottle.y + aimY * far, radius: size };
  });
}

/** All solid circles of a thing. */
function circlesOf(bottle: Bottle): Circle[] {
  return [{ x: bottle.x, y: bottle.y, radius: bottleRadius(bottle) }, ...bottleEnds(bottle)];
}

/** The speed of the run now: it starts softly and brakes at the finish. */
function speedNow(state: GameState, length: number): number {
  const { travelled, speed } = state.attacks.bottle;
  // Seven is dead: the flight runs out.
  if (state.over === "lost") return speed * Math.exp(-1.6 * TICK_SECONDS);
  const left = length - travelled;
  if (left <= 0.5) return 0;
  const started = BOTTLES.speed * smooth((runSeconds(state) + TICK_SECONDS) / BOTTLES.startSeconds);
  return left < BRAKE_WAY ? Math.max(started * Math.sqrt(left / BRAKE_WAY), 10) : started;
}

function newBottle(state: GameState, plan: CourseThing, travelled: number): Bottle {
  const x = sideOf(plan, travelled);
  const y = plan.way - travelled;
  const rolls = plan.thing === "rolling";
  // It rolls straight to the side, so it lies along the way. Its neck points up or down the table.
  const neck = random(state) < 0.5 ? 1 : -1;
  return {
    id: state.nextId,
    kind: "bottle",
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: BOTTLE.hitPoints,
    state: rolls ? "rolling" : "standing",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    thing: plan.thing,
    slant: plan.slant,
    ...{ aimX: 0, aimY: rolls ? neck : 1 },
    fizz: 0,
    party: plan.party,
    popped: false,
    ...{ speedX: 0, speedY: 0 },
  };
}

/** The things and the grains that come into the picture now, and the next troop of wasps. */
function comeOnTheWay(state: GameState, events: SimEvent[]): void {
  const run = state.attacks.bottle;
  const { course, travelled } = run;
  if (course === null) return;
  for (;;) {
    const plan = course.things[run.nextThing];
    if (plan === undefined || plan.way - travelled > BOTTLES.top) break;
    state.enemies.push(newBottle(state, plan, travelled));
    state.nextId += 1;
    run.nextThing += 1;
  }
  for (;;) {
    const plan = course.grains[run.nextGrain];
    if (plan === undefined || plan.way - travelled > BOTTLES.top) break;
    layPollen(state, plan.x, plan.way - travelled, plan.grains);
    run.nextGrain += 1;
  }
  // Before the forest of bottles, one sure drop comes: a spot for a weak player.
  const forest = course.sections.find(({ section }) => section === "forest");
  if (!run.helped && forest !== undefined && travelled > forest.way - BOTTLES.helpBefore) {
    run.helped = true;
    dropHelp(state, state.player.x * 0.5, FIELD.height / 2 - 60);
  }
  const troop = course.troops[run.nextTroop];
  if (troop === undefined || troop.way > travelled) return;
  run.nextTroop += 1;
  for (let seat = 0; seat < troop.count; seat++) addChaser(state, seat);
  run.dashTicks = Math.max(run.dashTicks, ticksOf(BOTTLES.chaser.firstSeconds));
  events.push({ type: "chasers-come", x: state.player.x, y: BOTTOM });
}

/** A thing breaks: it is gone, and its splinters fly. The caller removes it from the list. */
function breakApart(bottle: Bottle, events: SimEvent[]): void {
  const { id, x, y, thing } = bottle;
  bottle.hitPoints = 0;
  events.push({ type: "enemy-died", id, kind: "bottle", x, y });
  events.push({ type: "bottle-break", x, y, thing });
}

/** A bottle that flies off breaks all things in its lane. */
function flyThrough(rocket: Bottle, others: Bottle[], events: SimEvent[]): void {
  for (const other of others) {
    if (!isSolid(other) || other.hitPoints <= 0 || other.y < rocket.y - 60) continue;
    const reach = bottleRadius(rocket) + bottleRadius(other) + BOTTLES.rocket.lane;
    if (Math.hypot(other.x - rocket.x, other.y - rocket.y) < reach) breakApart(other, events);
  }
}

/**
 * Seven touched a thing and lost a spot, or nothing can hurt him now (his shield, the time after a hit): the thing falls
 * over, away from him, and does no more harm. A thin glass breaks.
 */
function knockOver(state: GameState, bottle: Bottle, events: SimEvent[]): void {
  const { player } = state;
  if (player.safeTicks === 0 && player.shieldTicks === 0) return;
  const hit = circlesOf(bottle).find(
    ({ x, y, radius }) =>
      Math.hypot(x - player.x, y - player.y) < radius * BODY_PART + PLAYER_HIT_RADIUS + 1,
  );
  if (hit === undefined) return;
  if (bottle.thing === "glass") {
    breakApart(bottle, events);
    return;
  }
  const dx = bottle.x - player.x;
  const dy = bottle.y - player.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  // It falls to the side more than up the way: there it does not hide the next things.
  const side = dx === 0 ? 1 : Math.sign(dx);
  const way = { x: dx / far + side * 0.6, y: dy / far };
  const length = Math.hypot(way.x, way.y);
  bottle.aimX = way.x / length;
  bottle.aimY = way.y / length;
  bottle.speedX = bottle.aimX * BOTTLES.knock.speed;
  bottle.speedY = bottle.aimY * BOTTLES.knock.speed;
  setState(bottle, "knocked");
  events.push({ type: "bottle-knock", id: bottle.id, x: hit.x, y: hit.y });
}

/** The cork of a bottle of sparkling wine pops. At the finish, it stays and foams. Else it flies off up the field. */
function pop(bottle: Bottle, events: SimEvent[]): void {
  bottle.popped = true;
  events.push({ type: "bottle-pop", x: bottle.x, y: bottle.y, party: bottle.party });
  if (bottle.party) return;
  bottle.slant = 0;
  bottle.aimX = 0;
  // Its neck points back to Seven: the foam drives it.
  bottle.aimY = -1;
  setState(bottle, "flying");
}

/** The run for one tick (`startAttacks` of the kind "bottle"). */
export function bottlesRush(
  state: GameState,
  _free: Bottle[],
  group: BottlesGroup,
  events: SimEvent[],
): void {
  const run = state.attacks.bottle;
  run.course ??= courseOf(group, () => random(state));
  run.speed = speedNow(state, run.course.length);
  run.travelled += run.speed * TICK_SECONDS;
  if (run.course.length - run.travelled <= 0.5) run.stoodTicks += 1;
  if (state.over !== "lost") comeOnTheWay(state, events);
  for (const piece of state.loot) {
    if (piece.kind === "pollen" && piece.lies === true) piece.speedY = -run.speed;
  }
  const bottles = state.enemies.filter(isBottle);
  for (const bottle of bottles) {
    if (bottle.party && !bottle.popped && bottle.y < 250) pop(bottle, events);
    if (bottle.thing === "sparkling" && bottle.state === "standing" && !bottle.popped) {
      if (bottle.fizz >= BOTTLES.fizz) pop(bottle, events);
    }
    if (bottle.state === "flying") flyThrough(bottle, bottles, events);
    else if (isSolid(bottle)) knockOver(state, bottle, events);
  }
  chase(state, bottles, events);
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind === "chaser") return enemy.hitPoints > 0 && !isGone(enemy);
    if (enemy.kind !== "bottle") return true;
    return enemy.hitPoints > 0 && enemy.y > BOTTLES.bottom && enemy.y < BOTTLES.top + 260;
  });
}

/** Moves a thing for one tick. It goes with the ground. A rolling one crosses, a knocked one slides, a popped one flies. */
export function moveBottle(state: GameState, bottle: Bottle): void {
  const way = rushSpeed(state) * TICK_SECONDS;
  const { rocket, knock } = BOTTLES;
  switch (bottle.state) {
    case "standing":
    case "rolling":
      bottle.x += bottle.slant * way;
      bottle.y -= way;
      return;
    case "knocked": {
      const slower = Math.exp((-2.5 * TICK_SECONDS) / knock.seconds);
      bottle.speedX *= slower;
      bottle.speedY *= slower;
      bottle.x += bottle.speedX * TICK_SECONDS;
      bottle.y += bottle.speedY * TICK_SECONDS - way;
      return;
    }
    case "flying":
      // First it goes on with the ground, then the foam drives it up the field.
      if (bottle.stateTicks === 1) bottle.speedY = -rushSpeed(state);
      bottle.speedY = Math.min(bottle.speedY + rocket.push * TICK_SECONDS, rocket.speed);
      bottle.y += bottle.speedY * TICK_SECONDS;
      return;
  }
}

/** A weapon hits a thing: it clinks and swings. A bottle of sparkling wine foams more and more. */
export function clink(bottle: Bottle, from: Point, damage: number, events: SimEvent[]): void {
  if (bottle.thing === "glass") return;
  if (bottle.thing === "sparkling") bottle.fizz += damage;
  const dx = bottle.x - from.x;
  const dy = bottle.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const reach = Math.min(far, bottleRadius(bottle));
  events.push({
    type: "bottle-clink",
    id: bottle.id,
    x: bottle.x - (dx / far) * reach,
    y: bottle.y - (dy / far) * reach,
    foam: bottle.thing === "sparkling",
  });
}

/** True for each thick thing: no weapon breaks it. */
export function isThick(bottle: Bottle): boolean {
  return bottle.thing !== "glass";
}

/** One stone breaks a thin glass: its splinters fly (`bottle-break`). */
export function glassHurt(
  _state: GameState,
  bottle: Bottle,
  _before: number,
  events: SimEvent[],
): void {
  if (bottle.hitPoints > 0) return;
  events.push({ type: "bottle-break", x: bottle.x, y: bottle.y, thing: bottle.thing });
}

// The chase: wasps come from behind, follow Seven, and shoot up past him one after the other.

function addChaser(state: GameState, seat: number): void {
  const x = clamp(state.player.x + seatOf(seat).x, -SIDE + 60, SIDE - 60);
  state.enemies.push({
    id: state.nextId,
    kind: "chaser",
    ...{ x, y: BOTTOM - 70, prevX: x, prevY: BOTTOM - 70 },
    hitPoints: CHASER.hitPoints,
    state: "coming",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    seat,
    ...{ aimX: 0, aimY: 1 },
  });
  state.nextId += 1;
}

/** The place of a wasp in its troop: two in a row, each row farther behind and wider. */
function seatOf(seat: number): Point {
  const { row, beside } = BOTTLES.chaser;
  const line = Math.floor(seat / 2);
  return { x: (seat % 2 === 0 ? -1 : 1) * beside * (0.5 + line * 0.75), y: -line * row };
}

/** A wasp that left the field is gone, with its pollen. */
function isGone(chaser: Chaser): boolean {
  if (chaser.state === "dashing") return chaser.y > FIELD.height / 2 + 60;
  return chaser.state === "leaving" && chaser.y < BOTTOM - 60;
}

/** The troop in this tick: a wasp flies into a thing, and the next one gets ready to shoot up. */
function chase(state: GameState, bottles: Bottle[], events: SimEvent[]): void {
  const chasers = state.enemies.filter(isChaser);
  if (chasers.length === 0) return;
  const solid = bottles.filter((bottle) => isSolid(bottle) && bottle.hitPoints > 0);
  for (const chaser of chasers) {
    if (chaser.state === "coming") continue;
    const thing = solid.find((bottle) =>
      circlesOf(bottle).some(
        ({ x, y, radius }) =>
          Math.hypot(x - chaser.x, y - chaser.y) < radius * 0.9 + CHASER.radius * 0.6,
      ),
    );
    if (thing !== undefined) crash(state, chaser, thing, events);
  }
  const run = state.attacks.bottle;
  const ending = run.course !== null && run.course.length - run.travelled < BRAKE_WAY * 2;
  if (ending || state.over !== null) {
    for (const chaser of chasers) {
      if (chaser.state !== "dashing" && chaser.state !== "leaving") setState(chaser, "leaving");
    }
    return;
  }
  const ready = chasers.find(({ state: now, hitPoints }) => now === "hunting" && hitPoints > 0);
  if (ready === undefined) return;
  run.dashTicks -= 1;
  if (run.dashTicks > 0) return;
  run.dashTicks = ticksOf(BOTTLES.chaser.everySeconds);
  setState(ready, "buzzing");
  events.push({ type: "chaser-buzz", x: ready.x, y: ready.y });
}

/** A wasp flies into a thing: it is out. Its pollen flies to Seven by itself, more than that of a shot one:
 * the wasp crashes behind him. A glass breaks with it. */
function crash(state: GameState, chaser: Chaser, thing: Bottle, events: SimEvent[]): void {
  chaser.hitPoints = 0;
  const { id, x, y } = chaser;
  sendPollen(state, x, y, BOTTLES.chaser.pollen.crashed);
  events.push({
    type: "enemy-died",
    id,
    kind: "chaser",
    x,
    y,
    push: { x: 0, y: -rushSpeed(state) },
  });
  events.push({ type: "chaser-crash", id: thing.id, x, y });
  if (thing.thing === "glass") breakApart(thing, events);
}

/** A wasp that Seven shot drops its pollen. */
export function chaserDied(state: GameState, { x, y }: Chaser): void {
  dropPollen(state, x, y, BOTTLES.chaser.pollen.shot, 0.6);
}

/** Where a wasp of the troop wants to be: behind Seven. Without room under him, it flies at his side. */
function placeBehind(player: Point, seat: number): Point {
  const { behind } = BOTTLES.chaser;
  const at = seatOf(seat);
  const y = Math.max(player.y - behind + at.y, BOTTOM + 40);
  const near = player.y - y < 120;
  const x = near ? Math.sign(at.x) * Math.max(Math.abs(at.x), 125) : at.x;
  return { x: clamp(player.x + x, -SIDE + 40, SIDE - 40), y };
}

/** Moves a wasp of the chase for one tick. */
export function moveChaser(state: GameState, chaser: Chaser, events: SimEvent[]): void {
  const { warnSeconds, riseSpeed, sideSpeed, pull, buzzSeconds, dashSpeed } = BOTTLES.chaser;
  const place = placeBehind(state.player, chaser.seat);
  const aside = clamp((place.x - chaser.x) * pull, -sideSpeed, sideSpeed) * TICK_SECONDS;
  switch (chaser.state) {
    case "coming":
      chaser.x += aside;
      if (chaser.stateTicks >= ticksOf(warnSeconds)) setState(chaser, "hunting");
      return;
    case "hunting": {
      chaser.x += aside;
      const most = riseSpeed * TICK_SECONDS;
      chaser.y += clamp((place.y - chaser.y) * pull * TICK_SECONDS, -most, most);
      return;
    }
    case "buzzing":
      // It holds its line: the player sees where it will fly.
      if (chaser.stateTicks < ticksOf(buzzSeconds)) return;
      setState(chaser, "dashing");
      events.push({ type: "chaser-dash", x: chaser.x, y: chaser.y });
      return;
    case "dashing":
      chaser.y += dashSpeed * TICK_SECONDS;
      return;
    case "leaving":
      chaser.y -= riseSpeed * TICK_SECONDS;
      return;
  }
}
