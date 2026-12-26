import { POTATO_BEETLE, type PotatoBeetleGroup } from "../content/pests.ts";
import { blastEnemies } from "./blast-circle.ts";
import { smooth } from "./curves.ts";
import {
  ABOVE_FIELD,
  aimAt,
  rowX,
  setState,
  ticksOf,
  type Circle,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState } from "./state.ts";
import type { PotatoBeetle, PotatoTeam, Tomato } from "./state-pests.ts";
import { aimPointOf } from "./target.ts";

// The potato beetle ("Kartoffelkäfer", chapter 6): three of them are a volleyball team, and a tomato is their ball. They pass
// it on until it is red, set it high, and smash it at Seven. Seven can burst it over the team, or throw a smash back. See
// `POTATO_BEETLE` in `content/pests.ts`.

const { team: TEAM, tomato: TOMATO, smash: SMASH, juice: JUICE } = POTATO_BEETLE;
/** A beetle holds the tomato this far in front of it. */
const HOLD = 27;
/** The spiker rises this far for its smash. */
const RISE = 34;
/** The pose of a touch and of a smash lasts this long. */
const TOUCH_TICKS = ticksOf(0.28);
const SMASH_TICKS = ticksOf(0.4);
/** The part of the radius of a smashed tomato that hurts Seven. */
const HURT_PART = 0.8;

const isPotatoBeetle = (enemy: Enemy): enemy is PotatoBeetle => enemy.kind === "potatobeetle";

/** The number of teams of a group. */
export function teamsOfGroup(group: PotatoBeetleGroup): number {
  return Math.max(Math.ceil(group.count / TEAM.size), 1);
}

/** The home of a team: the teams share the width, each second one lower. */
function homeOf(group: PotatoBeetleGroup, number: number): Point {
  const teams = teamsOfGroup(group);
  return {
    x: teams === 1 ? 0 : rowX(teams, 0.72, number),
    y: group.top - 40 - (number % 2) * TEAM.rowGap,
  };
}

/** The place of a beetle in its team at this time: the whole team sways. */
function placeOf(home: Point, number: number, place: number, seconds: number): Point {
  const turn = (2 * Math.PI * seconds) / TEAM.sway.seconds + number * 1.9;
  const at = TEAM.places[place] ?? { x: 0, y: 0 };
  return {
    x: home.x + at.x + Math.sin(turn) * TEAM.sway.x,
    y: home.y + at.y + Math.sin(turn * 2 + place * 2.1) * TEAM.sway.y,
  };
}

/** Adds the potato beetles of a wave to the list. Each team waits over the top edge. */
export function addPotatoBeetles(group: PotatoBeetleGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const team = Math.floor(index / TEAM.size);
    const place = index % TEAM.size;
    const x = homeOf(group, team).x + (TEAM.places[place]?.x ?? 0);
    const y = ABOVE_FIELD + 30;
    enemies.push({
      kind: "potatobeetle",
      id: enemies.length + 1,
      ...{ x, y, prevX: x, prevY: y },
      hitPoints: POTATO_BEETLE.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + team * TEAM.entryGapSeconds + place * 0.12),
      gasTicks: 0,
      ...{ team, place, aimX: 0, aimY: -1 },
    });
  }
}

/** The start of the attacks of the potato beetles: no tomato yet. */
export function firstPotatoAttack(): GameState["attacks"]["potatobeetle"] {
  return {
    teams: [],
    tomatoes: [],
    stains: [],
    nextTomato: 1,
    smashTicks: ticksOf(SMASH.firstSeconds),
  };
}

/** The tomato of a team, or none. */
function tomatoOf(state: GameState, team: number): Tomato | undefined {
  return state.attacks.potatobeetle.tomatoes.find((tomato) => tomato.team === team);
}

/** Moves one potato beetle for one tick: it keeps its place in its team, and it looks at the tomato. */
export function movePotatoBeetle(
  state: GameState,
  beetle: PotatoBeetle,
  group: PotatoBeetleGroup,
): void {
  if (beetle.state === "waiting") {
    if (beetle.stateTicks >= beetle.delayTicks) setState(beetle, "entering");
    return;
  }
  const home = homeOf(group, beetle.team);
  const place = placeOf(home, beetle.team, beetle.place, state.tick * TICK_SECONDS);
  if (beetle.state === "entering") {
    const part = beetle.stateTicks / ticksOf(TEAM.entrySeconds);
    beetle.x = place.x;
    beetle.y = place.y + (ABOVE_FIELD + 30 - place.y) * (1 - smooth(Math.min(part, 1)));
    if (part >= 1) setState(beetle, "playing");
    return;
  }
  const rise =
    beetle.state === "winding"
      ? RISE * smooth(Math.min(beetle.stateTicks / ticksOf(TOMATO.setSeconds), 1))
      : beetle.state === "smashing"
        ? RISE * (1 - smooth(Math.min(beetle.stateTicks / SMASH_TICKS, 1)))
        : 0;
  // It comes back to its place softly, for example after a push of the air vortex.
  beetle.x += (place.x - beetle.x) * 0.12;
  beetle.y += (place.y + rise - beetle.y) * 0.12;
  if (beetle.state === "touching" && beetle.stateTicks >= TOUCH_TICKS) setState(beetle, "playing");
  if (beetle.state === "smashing" && beetle.stateTicks >= SMASH_TICKS) setState(beetle, "playing");
  if (beetle.state === "dazed") {
    if (beetle.stateTicks >= ticksOf(JUICE.dazeSeconds)) setState(beetle, "playing");
    return;
  }
  const tomato = tomatoOf(state, beetle.team);
  const looksAtSeven =
    tomato === undefined || tomato.state === "held" || beetle.state === "smashing";
  aimAt(beetle, looksAtSeven ? aimPointOf(state, beetle) : tomato);
}

/** The players of a team that can take the tomato now. */
function playersOf(beetles: readonly PotatoBeetle[], team: number): PotatoBeetle[] {
  return beetles.filter(
    (beetle) =>
      beetle.team === team &&
      beetle.hitPoints > 0 &&
      beetle.state !== "waiting" &&
      beetle.state !== "entering" &&
      beetle.state !== "dazed",
  );
}

/** The next player after `last` in the order of the team. A player that is alone plays to itself. */
function nextPlayer(
  players: readonly PotatoBeetle[],
  last: number | undefined,
): PotatoBeetle | undefined {
  const index = players.findIndex(({ id }) => id === last);
  return players[(index + 1) % Math.max(players.length, 1)];
}

/** The teams of the beetles that have none yet (at the start of a wave). */
function makeTeams(state: GameState, all: PotatoBeetle[]): void {
  const { teams } = state.attacks.potatobeetle;
  for (const { team } of all) {
    if (teams.some(({ id }) => id === team)) continue;
    teams.push({ id: team, pauseTicks: ticksOf(0.2 + team * 0.25) });
  }
}

/** A beetle of the team pulls out a new green tomato. */
function serve(
  state: GameState,
  team: PotatoTeam,
  players: PotatoBeetle[],
  events: SimEvent[],
): void {
  const attack = state.attacks.potatobeetle;
  const server = players[attack.nextTomato % Math.max(players.length, 1)];
  if (server === undefined) return;
  const x = server.x;
  const y = server.y - HOLD;
  attack.tomatoes.push({
    id: attack.nextTomato,
    team: team.id,
    ...{ x, y, prevX: x, prevY: y, fromX: x, fromY: y },
    ...{ state: "held", ticks: 0, to: server.id, goalX: x, goalY: y, touches: 0, touched: false },
    hitPoints: TOMATO.rallyHitPoints,
  });
  attack.nextTomato += 1;
  setState(server, "holding");
  events.push({ type: "tomato-new", x, y });
}

/** The tomato leaves a beetle: to the next one, or high to the spiker when it is ripe and it is the turn of the team. */
function playOn(
  state: GameState,
  tomato: Tomato,
  from: PotatoBeetle,
  players: PotatoBeetle[],
  events: SimEvent[],
): void {
  const attack = state.attacks.potatobeetle;
  const next = nextPlayer(players, from.id) ?? from;
  const smash = tomato.touches >= TOMATO.touches && attack.smashTicks <= 0;
  Object.assign(tomato, {
    ...{ state: smash ? "set" : "passed", ticks: 0, to: next.id },
    ...{ fromX: tomato.x, fromY: tomato.y },
  });
  setState(from, "touching");
  events.push({ type: "tomato-touch", x: tomato.x, y: tomato.y });
  if (!smash) return;
  attack.smashTicks = ticksOf(SMASH.everySeconds);
  setState(next, "winding");
  events.push({ type: "tomato-windup", x: next.x, y: next.y });
}

/**
 * The tomato bursts. On the floor (`place` "floor"), its juice flies out in a ring of drops. Over its team, it hurts and dazes
 * the enemies near it.
 */
function burst(
  state: GameState,
  tomato: Tomato,
  place: "floor" | "seven" | "team",
  events: SimEvent[],
): void {
  const attack = state.attacks.potatobeetle;
  const { x, y } = tomato;
  const team = attack.teams.find(({ id }) => id === tomato.team);
  if (team !== undefined) team.pauseTicks = ticksOf(TOMATO.pauseSeconds);
  events.push({ type: "tomato-burst", x, y, team: place === "team" });
  attack.stains.push({ id: tomato.id, x, y, ticks: 0 });
  if (place === "floor") {
    const { drops, speed, radius } = SMASH.splash;
    for (let index = 0; index < drops; index++) {
      const angle = ((index + 0.5) / drops) * 2 * Math.PI + Math.PI / 2;
      state.drops.push({
        ...{ x, y, prevX: x, prevY: y, radius },
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
      });
    }
    return;
  }
  if (place === "seven") return;
  const damage = tomato.state === "returned" ? JUICE.returnDamage : JUICE.damage;
  blastEnemies(state, { x, y, radius: JUICE.radius }, () => damage, events);
  for (const enemy of state.enemies)
    if (isPotatoBeetle(enemy) && Math.hypot(enemy.x - x, enemy.y - y) < JUICE.radius + 20)
      if (enemy.state !== "waiting" && enemy.state !== "entering") setState(enemy, "dazed");
}

/** Moves a tomato in a straight line to a place. Returns true when it is there. */
function flyTo(tomato: Tomato, goal: Point, speed: number): boolean {
  const dx = goal.x - tomato.x;
  const dy = goal.y - tomato.y;
  const far = Math.hypot(dx, dy);
  const step = speed * TICK_SECONDS;
  const part = far <= step ? 1 : step / far;
  tomato.x += dx * part;
  tomato.y += dy * part;
  return far <= step;
}

/** True if a smashed tomato touches Seven. */
function touchesSeven({ player }: GameState, { x, y }: Point): boolean {
  return Math.hypot(x - player.x, y - player.y) < TOMATO.radius * HURT_PART + PLAYER_HIT_RADIUS;
}

/** The mark of a smash: it follows Seven, but it stays in the field. */
function aimSmash(state: GameState, tomato: Tomato, spiker: PotatoBeetle): void {
  const goal = aimPointOf(state, spiker);
  tomato.goalX = goal.x;
  tomato.goalY = Math.max(goal.y, -FIELD.height / 2 + TOMATO.radius);
}

/** Moves one tomato for one tick. Returns false when it is gone. */
function moveTomato(
  state: GameState,
  tomato: Tomato,
  players: PotatoBeetle[],
  events: SimEvent[],
): boolean {
  tomato.prevX = tomato.x;
  tomato.prevY = tomato.y;
  tomato.ticks += 1;
  if (tomato.state === "smashed") {
    if (tomato.hitPoints <= 0) {
      Object.assign(tomato, { state: "returned", ticks: 0 });
      events.push({ type: "tomato-return", x: tomato.x, y: tomato.y });
      return true;
    }
    // It touched Seven in the last tick, and hurt him then (`tomatoHurts()`).
    if (tomato.touched) {
      burst(state, tomato, "seven", events);
      return false;
    }
    if (!flyTo(tomato, { x: tomato.goalX, y: tomato.goalY }, SMASH.speed)) {
      tomato.touched = touchesSeven(state, tomato);
      return true;
    }
    burst(state, tomato, "floor", events);
    return false;
  }
  // The beetle that has it, or that waits for it. When it is gone, the next one takes its place.
  let to = players.find(({ id }) => id === tomato.to);
  if (to === undefined) {
    to = nextPlayer(players, undefined);
    if (to === undefined) {
      burst(state, tomato, "team", events);
      return false;
    }
    tomato.to = to.id;
    if (tomato.state === "set") setState(to, "winding");
  }
  if (tomato.state === "returned") {
    if (!flyTo(tomato, to, JUICE.returnSpeed)) return true;
    burst(state, tomato, "team", events);
    return false;
  }
  if (tomato.hitPoints <= 0) {
    burst(state, tomato, "team", events);
    return false;
  }
  if (tomato.state === "held") {
    tomato.x = to.x;
    tomato.y = to.y - HOLD;
    if (tomato.ticks >= ticksOf(TOMATO.serveSeconds)) playOn(state, tomato, to, players, events);
    return true;
  }
  const set = tomato.state === "set";
  const part = Math.min(tomato.ticks / ticksOf(set ? TOMATO.setSeconds : TOMATO.passSeconds), 1);
  tomato.x = tomato.fromX + (to.x - tomato.fromX) * part;
  tomato.y = tomato.fromY + (to.y - HOLD - tomato.fromY) * part;
  if (set && part < SMASH.lockAt) aimSmash(state, tomato, to);
  if (part < 1) return true;
  if (!set) {
    tomato.touches += 1;
    playOn(state, tomato, to, players, events);
    return true;
  }
  Object.assign(tomato, { state: "smashed", ticks: 0, hitPoints: TOMATO.smashHitPoints });
  setState(to, "smashing");
  events.push({ type: "tomato-smash", x: tomato.x, y: tomato.y });
  return true;
}

/** The game of all teams for one tick: they serve, pass and smash. */
export function playVolleyball(
  state: GameState,
  free: PotatoBeetle[],
  _group: PotatoBeetleGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.potatobeetle;
  makeTeams(state, state.enemies.filter(isPotatoBeetle));
  attack.smashTicks = Math.max(attack.smashTicks - 1, 0);
  for (const stain of attack.stains) stain.ticks += 1;
  attack.stains = attack.stains.filter(({ ticks }) => ticks < ticksOf(POTATO_BEETLE.stainSeconds));
  attack.tomatoes = attack.tomatoes.filter((tomato) =>
    moveTomato(state, tomato, playersOf(free, tomato.team), events),
  );
  for (const team of attack.teams) {
    if (tomatoOf(state, team.id) !== undefined) continue;
    const players = playersOf(free, team.id);
    if (players.length === 0) continue;
    team.pauseTicks -= 1;
    if (team.pauseTicks <= 0) serve(state, team, players, events);
  }
}

/** How high a tomato is over the team now, from 0 to 1: for the view. A set is higher than a pass. */
export function heightOfTomato(tomato: Tomato): number {
  if (tomato.state === "passed")
    return 0.55 * Math.sin(Math.min(tomato.ticks / ticksOf(TOMATO.passSeconds), 1) * Math.PI);
  if (tomato.state !== "set") return 0;
  return Math.sin(Math.min(tomato.ticks / ticksOf(TOMATO.setSeconds), 1) * Math.PI);
}

/** The size of a new tomato, from 0 to 1: it grows in the hands of its beetle. */
export function sizeOfTomato(tomato: Tomato): number {
  if (tomato.state !== "held") return 1;
  return 0.25 + 0.75 * smooth(Math.min(tomato.ticks / ticksOf(TOMATO.serveSeconds * 0.6), 1));
}

/** How ripe a tomato is, from 0 (green) to 1 (red). */
export function ripenessOf(tomato: Tomato): number {
  if (tomato.state === "smashed" || tomato.state === "returned" || tomato.state === "set") return 1;
  return Math.min(tomato.touches / TOMATO.touches, 1);
}

/** The mark of a smash on the floor, or null: how near it is, from 0 to 1. */
export function markOfTomato(tomato: Tomato): (Point & { part: number }) | null {
  const { goalX: x, goalY: y } = tomato;
  if (tomato.state === "smashed") return { x, y, part: 1 };
  if (tomato.state !== "set") return null;
  return { x, y, part: Math.min(tomato.ticks / ticksOf(TOMATO.setSeconds), 1) };
}

/**
 * A shot touches a tomato in the air: the shot is gone, and the tomato takes its damage. Returns true if one caught it. A tomato
 * in the hands of a beetle and one that flies back catch none.
 */
export function hitTomato(
  state: GameState,
  shot: Circle & { damage: number },
  events: SimEvent[],
): boolean {
  const caught = state.attacks.potatobeetle.tomatoes.find(
    (tomato) =>
      tomato.state !== "held" &&
      tomato.state !== "returned" &&
      tomato.hitPoints > 0 &&
      Math.hypot(shot.x - tomato.x, shot.y - tomato.y) < TOMATO.radius + shot.radius,
  );
  if (caught === undefined) return false;
  caught.hitPoints -= shot.damage;
  events.push({ type: "tomato-hit", x: shot.x, y: shot.y });
  return true;
}

/** True if a smashed tomato hits Seven in this tick. */
export function tomatoHurts(state: GameState): boolean {
  return state.attacks.potatobeetle.tomatoes.some(
    (tomato) => tomato.state === "smashed" && touchesSeven(state, tomato),
  );
}

/** The circles that the bot keeps out of: the place of each smash, and the tomato on its way. */
export function smashZones(state: GameState): Circle[] {
  return state.attacks.potatobeetle.tomatoes.flatMap((tomato) => {
    const mark = markOfTomato(tomato);
    if (mark === null) return [];
    const goal = { x: mark.x, y: mark.y, radius: TOMATO.radius + 95 };
    if (tomato.state === "set") return [goal];
    const steps = [0, 0.25, 0.5, 0.75].map((part) => ({
      x: tomato.x + (mark.x - tomato.x) * part,
      y: tomato.y + (mark.y - tomato.y) * part,
      radius: TOMATO.radius + 60,
    }));
    return [goal, ...steps];
  });
}
