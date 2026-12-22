import { HARLEQUIN, HARLEQUIN_LEAD, type HarlequinGroup } from "../content/harlequins.ts";
import { isWrapped } from "./cocoons.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, GameState, Harlequin, HarlequinLead } from "./state.ts";
import { aimPointOf } from "./target.ts";
import { face, fly, loopHome, steer, turn } from "./wasps.ts";

// The harlequin ladybugs ("Asiatische Marienkäfer"), a fighter squad with a leader. The leader (`harlequinlead`) and the
// others (`harlequin`) are two kinds with one group. They share this file: the air show, the formation, the attack in
// pairs, and what happens when a wing mate or the leader dies.

/** A member of a squad: the leader or one of the others. */
export type Pilot = Harlequin | HarlequinLead;

const isPilot = (enemy: Enemy): enemy is Pilot =>
  enemy.kind === "harlequin" || enemy.kind === "harlequinlead";

const ease = (part: number) => {
  const t = Math.min(Math.max(part, 0), 1);
  return t * t * (3 - 2 * t);
};

// The start.

/** The fields that a new leader and a new member share. */
function newPilot(id: number, squad: number, member: number) {
  const { x, y, aimX, aimY } = showPlaceOf(squad, member, 0);
  return {
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    stateTicks: 0,
    delayTicks: ticksOf(0.3 + squad * HARLEQUIN.squadGapSeconds),
    gasTicks: 0,
    squad,
    member,
    spotX: 0,
    spotY: 0,
    shots: 0,
    furious: false,
    aimX,
    aimY,
  };
}

/** Adds the leader of each squad of a wave. */
export function addHarlequinLeads(group: HarlequinGroup, enemies: Enemy[]): void {
  for (let squad = 0; squad * HARLEQUIN.squad < group.count; squad++) {
    enemies.push({
      ...newPilot(enemies.length + 1, squad, 0),
      kind: "harlequinlead",
      hitPoints: HARLEQUIN_LEAD.hitPoints,
      state: "waiting",
    });
  }
}

/** Adds the other members of each squad of a wave. */
export function addHarlequins(group: HarlequinGroup, enemies: Enemy[]): void {
  for (let place = 0; place < group.count; place++) {
    const member = place % HARLEQUIN.squad;
    if (member === 0) continue;
    enemies.push({
      ...newPilot(enemies.length + 1, Math.floor(place / HARLEQUIN.squad), member),
      kind: "harlequin",
      hitPoints: HARLEQUIN.hitPoints,
      state: "waiting",
    });
  }
}

// The places.

/** The side of a member in its squad: 0 for the leader, -1 left, 1 right. */
const sideOf = (member: number) => (member === 0 ? 0 : member % 2 === 1 ? -1 : 1);
/** The number of its pair: 0 for the leader, then 1, 2 and 3. */
const pairOf = (member: number) => Math.ceil(member / 2);

const SHOW = HARLEQUIN.show;
/** The way of the show: straight from the start out of the field to the loop, then the loop and a quarter more. */
const SHOW_START = -FIELD.width / 2 - 80;
const SHOW_RUN = -SHOW.loopX - SHOW_START;
const SHOW_WAY = SHOW_RUN + SHOW.loopRadius * Math.PI * 2.5;

/** The place and the direction on the way of the show, after this way. The squad 0 comes from the left. */
function showWayAt(way: number): Heading {
  if (way <= SHOW_RUN) return { x: SHOW_START + way, y: SHOW.lowY, aimX: 1, aimY: 0 };
  const angle = (way - SHOW_RUN) / SHOW.loopRadius;
  return {
    x: -SHOW.loopX + SHOW.loopRadius * Math.sin(angle),
    y: SHOW.lowY + SHOW.loopRadius * (1 - Math.cos(angle)),
    aimX: Math.cos(angle),
    aimY: Math.sin(angle),
  };
}

/**
 * The place of a member in the air show, this time after the start of its squad, and true at the end of its way. First
 * they fly as a V. Before the loop, the V changes to a row: each one follows the one before it.
 */
export function showPlaceOf(
  squad: number,
  member: number,
  seconds: number,
): Heading & { done: boolean } {
  const lead = SHOW.speed * seconds;
  const row = ease((lead - SHOW_RUN + SHOW.change) / SHOW.change);
  const pair = pairOf(member);
  const way = lead - (1 - row) * pair * SHOW.behind - row * member * SHOW.row;
  const aside = (1 - row) * sideOf(member) * pair * SHOW.side;
  const at = showWayAt(way);
  // The second squad flies the mirror picture of the first one.
  const mirror = squad % 2 === 0 ? 1 : -1;
  return {
    x: (at.x - at.aimY * aside) * mirror,
    y: at.y + at.aimX * aside,
    aimX: at.aimX * mirror,
    aimY: at.aimY,
    done: way >= SHOW_WAY,
  };
}

/** The place of a member in the formation at a tick: a V with the leader at its low tip, that sways. */
export function formationPlaceOf(
  group: HarlequinGroup,
  { squad, member }: Pick<Pilot, "squad" | "member">,
  tick: number,
): Point {
  const squads = Math.ceil(group.count / HARLEQUIN.squad);
  // Many squads share the width of the field.
  const width = (FIELD.width - 2 * HARLEQUIN.swayX - 60) / squads;
  const apart = Math.min(HARLEQUIN.pairX, width / 6.6);
  const time = (2 * Math.PI * tick * TICK_SECONDS) / HARLEQUIN.swaySeconds;
  const pair = pairOf(member);
  return {
    x:
      (squad - (squads - 1) / 2) * width +
      sideOf(member) * pair * apart +
      Math.sin(time) * HARLEQUIN.swayX,
    y: Math.min(
      group.top + (pair - 1.5) * HARLEQUIN.pairY + Math.sin(time * 2 - pair) * HARLEQUIN.swayY,
      FIELD.height / 2 - 30,
    ),
  };
}

// The members of a squad.

/** The wing mate of a member: the other one of its pair. `undefined` for the leader, or if it is dead. */
function mateOf(state: GameState, pilot: Pilot): Harlequin | undefined {
  if (pilot.kind === "harlequinlead") return undefined;
  return state.enemies.find(
    (enemy): enemy is Harlequin =>
      enemy.kind === "harlequin" &&
      enemy.squad === pilot.squad &&
      enemy.id !== pilot.id &&
      pairOf(enemy.member) === pairOf(pilot.member),
  );
}

/** The leader of a squad, if he lives. */
export function leadOf(state: GameState, squad: number): HarlequinLead | undefined {
  return state.enemies.find(
    (enemy): enemy is HarlequinLead => enemy.kind === "harlequinlead" && enemy.squad === squad,
  );
}

/** The states of an attack, from the warning to the last shot. */
const ATTACKS: readonly string[] = ["signaling", "diving", "aiming", "firing"];
export const isAttacking = (pilot: Pilot) => ATTACKS.includes(pilot.state);

/** True while its direction is fixed for the burst: the line of its shots. The bot gets out of it. */
export function harlequinLine(pilot: Pilot): Heading | null {
  return pilot.state === "firing" || (pilot.state === "aiming" && isLocked(pilot)) ? pilot : null;
}

const isLocked = (pilot: Pilot) =>
  pilot.stateTicks >= ticksOf(HARLEQUIN.aimSeconds - HARLEQUIN.lockSeconds);

/**
 * Starts the attack of a member: the warning, then the dive to a place over Seven at this side of him. The place stays
 * in the field: near an edge, it is nearer to Seven.
 */
function attack(state: GameState, pilot: Pilot, side: number): void {
  const player = aimPointOf(state, pilot);
  const mostX = FIELD.width / 2 - 70;
  pilot.spotX = Math.min(Math.max(player.x + side * HARLEQUIN.spotX, -mostX), mostX);
  pilot.spotY = Math.min(
    Math.max(player.y + HARLEQUIN.spotY, HARLEQUIN.spotLow),
    FIELD.height / 2 - 90,
  );
  pilot.shots = pilot.furious
    ? HARLEQUIN.furious.shots
    : pilot.kind === "harlequinlead"
      ? HARLEQUIN_LEAD.shots
      : HARLEQUIN.shots;
  setState(pilot, "signaling");
}

/** Fires one shot of the burst, from the tip of the gun. */
function shoot(state: GameState, pilot: Pilot, events: SimEvent[]): void {
  const x = pilot.x + pilot.aimX * HARLEQUIN.radius;
  const y = pilot.y + pilot.aimY * HARLEQUIN.radius;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: pilot.aimX * HARLEQUIN.shotSpeed,
    speedY: pilot.aimY * HARLEQUIN.shotSpeed,
    radius: HARLEQUIN.shotRadius,
  });
  events.push({ type: "harlequin-shot", x, y, aimX: pilot.aimX, aimY: pilot.aimY });
}

/** Moves one member of a squad for one tick. */
export function moveHarlequin(
  state: GameState,
  pilot: Pilot,
  group: HarlequinGroup,
  events: SimEvent[],
): void {
  const { player } = state;
  const place = formationPlaceOf(group, pilot, state.tick);
  const speedUp = pilot.furious ? HARLEQUIN.furious.speedUp : 1;
  switch (pilot.state) {
    case "waiting":
      if (pilot.stateTicks >= pilot.delayTicks) setState(pilot, "showing");
      return;
    case "showing": {
      const at = showPlaceOf(pilot.squad, pilot.member, pilot.stateTicks * TICK_SECONDS);
      pilot.x = at.x;
      pilot.y = at.y;
      pilot.aimX = at.aimX;
      pilot.aimY = at.aimY;
      if (at.done) setState(pilot, "joining");
      return;
    }
    case "joining":
      steer(pilot, place, HARLEQUIN.turnSpeed * TICK_SECONDS);
      fly(pilot, HARLEQUIN.joinSpeed);
      if (
        Math.hypot(place.x - pilot.x, place.y - pilot.y) < HARLEQUIN.joinEnd ||
        pilot.stateTicks >= ticksOf(HARLEQUIN.joinSeconds)
      )
        setState(pilot, "holding");
      return;
    case "commanding":
      hold(pilot, place, player);
      if (pilot.stateTicks >= ticksOf(HARLEQUIN.signalSeconds)) setState(pilot, "holding");
      return;
    case "holding":
      hold(pilot, place, player);
      return;
    case "signaling": {
      hold(pilot, place, player);
      const { furious, signalSeconds } = HARLEQUIN;
      if (pilot.stateTicks < ticksOf(pilot.furious ? furious.signalSeconds : signalSeconds)) return;
      if (state.over !== null) {
        setState(pilot, "holding");
        return;
      }
      // It tips over its outer wing: the dive starts to its side, not straight down.
      aimAt(pilot, {
        x: pilot.spotX + (pilot.spotX - aimPointOf(state, pilot).x) * 2,
        y: pilot.spotY,
      });
      setState(pilot, "diving");
      return;
    }
    case "diving": {
      const spot = { x: pilot.spotX, y: pilot.spotY };
      steer(pilot, spot, HARLEQUIN.diveTurn * speedUp * TICK_SECONDS);
      fly(pilot, HARLEQUIN.diveSpeed * speedUp);
      if (
        Math.hypot(spot.x - pilot.x, spot.y - pilot.y) < HARLEQUIN.spotEnd ||
        pilot.stateTicks >= ticksOf(HARLEQUIN.diveSeconds)
      )
        setState(pilot, "aiming");
      return;
    }
    case "aiming":
      if (!isLocked(pilot)) face(pilot, aimPointOf(state, pilot));
      pilot.y -= HARLEQUIN.aimDrift * TICK_SECONDS;
      if (pilot.stateTicks < ticksOf(HARLEQUIN.aimSeconds)) return;
      setState(pilot, state.over === null ? "firing" : "looping");
      return;
    case "firing":
      if ((pilot.stateTicks - 1) % ticksOf(HARLEQUIN.shotGapSeconds) !== 0) return;
      if (pilot.shots > 0) {
        shoot(state, pilot, events);
        pilot.shots -= 1;
        return;
      }
      pilot.furious = false;
      setState(pilot, "looping");
      return;
    case "looping": {
      const most = HARLEQUIN.turnSpeed * TICK_SECONDS;
      const near = loopHome(pilot, place, player, most, HARLEQUIN.loopSpeed, HARLEQUIN.joinEnd);
      if (near || pilot.stateTicks >= ticksOf(HARLEQUIN.loopSeconds)) setState(pilot, "holding");
      return;
    }
    case "confused": {
      // Small circles, each one in its own direction, and back up if it is low.
      const way = pilot.member % 2 === 0 ? 1 : -1;
      turn(pilot, way * HARLEQUIN.confusedTurn * TICK_SECONDS);
      fly(pilot, HARLEQUIN.confusedSpeed);
      if (pilot.stateTicks >= ticksOf(HARLEQUIN.confusedSeconds)) setState(pilot, "looping");
      return;
    }
  }
}

/** It flies to its place in the formation, with a limit on the speed, and looks at Seven. */
function hold(pilot: Pilot, place: Point, player: Point): void {
  const dx = place.x - pilot.x;
  const dy = place.y - pilot.y;
  const distance = Math.hypot(dx, dy);
  const most = HARLEQUIN.holdSpeed * TICK_SECONDS;
  const part = distance > most ? most / distance : 1;
  pilot.x += dx * part;
  pilot.y += dy * part;
  face(pilot, player);
}

// The attacks.

/** The first attack of the squad comes after the air show. */
export function firstHarlequinAttack(): Countdown {
  return { ticks: ticksOf(HARLEQUIN.firstAttackSeconds) };
}

const isRested = (pilot: Pilot) =>
  pilot.state === "holding" && pilot.stateTicks >= ticksOf(HARLEQUIN.restSeconds);

/** The side of Seven that a member takes alone: the side on which it flies. */
const nearSideOf = (state: GameState, pilot: Pilot) => (pilot.x < state.player.x ? -1 : 1);

/**
 * The squads attack in turns. While the leader of a squad lives, he sends the pair that rested longest: one of them
 * goes to the left of Seven, the other one to the right. A member without its mate attacks alone, and so do all members
 * of a squad without a leader. A leader who is the last one of his squad attacks himself. `free` are the others that
 * are not wrapped.
 */
export function startHarlequinAttacks(
  state: GameState,
  free: Harlequin[],
  _group: HarlequinGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const next = state.attacks.harlequin;
  next.ticks -= 1;
  if (next.ticks > 0) return;
  next.ticks = ticksOf(RETRY_SECONDS);
  const pilots = state.enemies.filter(isPilot);
  const attackers = pilots.filter((pilot) => isAttacking(pilot) && !pilot.furious).length;
  if (attackers > HARLEQUIN.mostAttackers - 2) return;

  // The last ones of their squads: a leader alone.
  const lonely = pilots.filter(
    (pilot) =>
      pilot.kind === "harlequinlead" &&
      !isWrapped(state, pilot) &&
      !pilots.some((other) => other.kind === "harlequin" && other.squad === pilot.squad),
  );
  let ready: Pilot | undefined;
  for (const pilot of [...free, ...lonely]) {
    if (!isRested(pilot) || pilot.stateTicks <= (ready?.stateTicks ?? -1)) continue;
    const mate = mateOf(state, pilot);
    // With its leader, it waits for its mate.
    const waits = leadOf(state, pilot.squad) !== undefined && mate !== undefined && !isRested(mate);
    if (!waits) ready = pilot;
  }
  if (ready === undefined) return;

  const lead = leadOf(state, ready.squad);
  const mate = mateOf(state, ready);
  if (lead === undefined || ready === lead) {
    attack(state, ready, nearSideOf(state, ready));
    next.ticks = ticksOf(HARLEQUIN.aloneEverySeconds);
    return;
  }
  if (mate === undefined || isWrapped(state, mate)) {
    attack(state, ready, nearSideOf(state, ready));
  } else {
    // The pincer: the left one to the left side, the right one to the right side.
    const [left, right] = ready.x < mate.x ? [ready, mate] : [mate, ready];
    attack(state, left, -1);
    attack(state, right, 1);
  }
  if (lead.state === "holding" && !isWrapped(state, lead)) {
    setState(lead, "commanding");
    events.push({ type: "harlequin-command", x: lead.x, y: lead.y });
  }
  next.ticks = ticksOf(HARLEQUIN.attackEverySeconds);
}

/** A member died: its wing mate gets furious and attacks at once. In the air show, it only flies on. */
export function harlequinDied(state: GameState, dead: Harlequin): void {
  const mate = mateOf(state, dead);
  if (mate === undefined || state.over !== null) return;
  if (mate.state === "holding" || mate.state === "looping" || mate.state === "joining") {
    mate.furious = true;
    attack(state, mate, nearSideOf(state, mate));
  }
}

/** The leader died: his squad is disordered, also the ones in an attack. The next attack comes after that. */
export function harlequinLeadDied(state: GameState, dead: HarlequinLead): void {
  for (const enemy of state.enemies) {
    if (enemy.kind !== "harlequin" || enemy.squad !== dead.squad) continue;
    if (enemy.state === "waiting" || enemy.state === "showing") continue;
    enemy.furious = false;
    setState(enemy, "confused");
  }
}
