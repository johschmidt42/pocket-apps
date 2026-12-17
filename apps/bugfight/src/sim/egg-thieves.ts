import { EGG_THIEVES, THIEF, type EggThiefGroup } from "../content/egg-thieves.ts";
import { clamp } from "./curves.ts";
import { ABOVE_FIELD, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen, sendPollen, isPollenFlying } from "./loot.ts";
import type { Egg, GameState, Thief } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The egg thieves ("Die Eierdiebe"): a hazard level of the forest floor. Golden ground beetles run to the clutches of
// ladybug eggs at the bottom, each takes one egg and carries it up. A shot thief loses its egg: Seven picks it up and
// brings it back. After the last thief, each saved egg opens and gives its pollen. See `EGG_THIEVES` in
// `content/egg-thieves.ts`.

/** The seconds since the level started. */
function thiefSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** A wave of the egg thieves has no enemies at its start: they come on time. */
export function addThieves(): void {
  // Nothing to add.
}

/** The first state of the level: the first thief is next, and all eggs are at home. */
export function firstThiefAttack(): GameState["attacks"]["thief"] {
  const eggs = EGG_THIEVES.homes.map(({ x, y }, id): Egg => ({
    id,
    homeX: x,
    homeY: y,
    x,
    y,
    prevX: x,
    prevY: y,
    state: "home",
  }));
  return { next: 0, openTicks: 0, eggs };
}

/** The eggs of the level now. None in other levels. */
export function eggsOf(state: GameState): Egg[] {
  return state.wave.eggThieves === undefined ? [] : state.attacks.thief.eggs;
}

/** True until the last thief came, all saved eggs are open and Seven has their pollen: the level is not won before. */
export function areEggsInDanger(state: GameState): boolean {
  const { eggThieves } = state.wave;
  if (eggThieves === undefined) return false;
  return (
    state.attacks.thief.next < eggThieves.thieves.length ||
    eggsOf(state).some((egg) => egg.state !== "lost" && egg.state !== "open") ||
    // The pollen of the last egg is still on its way to Seven.
    isPollenFlying(state)
  );
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without egg thieves. */
export function thiefPart(state: GameState): number {
  const { eggThieves } = state.wave;
  if (eggThieves === undefined) return 0;
  const last = Math.max(0, ...eggThieves.thieves.map(({ at }) => at));
  return Math.min(thiefSeconds(state) / (last + EGG_THIEVES.lastSeconds), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsEggHint(state: GameState): boolean {
  return state.wave.eggThieves !== undefined && thiefSeconds(state) < EGG_THIEVES.hintSeconds;
}

/** A new thief over the top edge. It looks down. */
function newThief(state: GameState, x: number): Thief {
  return {
    id: state.nextId,
    kind: "thief",
    x,
    y: ABOVE_FIELD,
    prevX: x,
    prevY: ABOVE_FIELD,
    aimX: 0,
    aimY: -1,
    hitPoints: THIEF.hitPoints,
    state: "running",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    egg: null,
    spitTicks: ticksOf(EGG_THIEVES.thief.spit.firstSeconds),
  };
}

/**
 * The level for one tick (`startAttacks` of the kind "thief"): the thieves come on time, a thief over the top edge is
 * gone with its egg, and the eggs that Seven has or that lie on the ground move. At the end, the saved eggs open.
 */
export function thievesCome(
  state: GameState,
  _free: Thief[],
  group: EggThiefGroup,
  events: SimEvent[],
): void {
  leaveWithEggs(state, events);
  moveEggs(state, events);
  if (state.over !== null) return;
  const director = state.attacks.thief;
  const now = thiefSeconds(state);
  for (;;) {
    const thief = group.thieves[director.next];
    if (thief === undefined) break;
    if (thief.at > now) return;
    state.enemies.push(newThief(state, thief.x));
    state.nextId += 1;
    director.next += 1;
  }
  if (!state.enemies.some((enemy) => enemy.kind === "thief")) openEggs(state, events);
}

/** A thief that ran out over the top edge is gone, and its egg with it. */
function leaveWithEggs(state: GameState, events: SimEvent[]): void {
  const top = FIELD.height / 2 + THIEF.radius + 10;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "thief") return true;
    const leaves = enemy.state === "carrying" || enemy.state === "leaving";
    if (!leaves || enemy.y <= top) return true;
    const egg = eggOf(state, enemy);
    if (egg !== undefined) {
      egg.state = "lost";
      events.push({ type: "egg-lost", x: egg.x, y: FIELD.height / 2 });
    }
    return false;
  });
}

/** The egg that the thief runs to, takes or carries. */
function eggOf(state: GameState, thief: Thief): Egg | undefined {
  return state.attacks.thief.eggs.find((egg) => egg.id === thief.egg);
}

/**
 * The eggs for one tick: Seven picks up the eggs on the ground and brings them home. An egg on its way home flies there.
 * When no thief is left, all of them go home by themselves.
 */
function moveEggs(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  const { catchRadius, homeRadius, homeSpeed, trail } = EGG_THIEVES.egg;
  const { next, eggs } = state.attacks.thief;
  const calm =
    next >= (state.wave.eggThieves?.thieves.length ?? 0) &&
    !state.enemies.some((enemy) => enemy.kind === "thief");
  const atHome = EGG_THIEVES.leaves.some(
    (leaf) => Math.hypot(leaf.x - player.x, leaf.y - player.y) < homeRadius,
  );
  // The first egg hangs behind Seven, each other one behind the egg before it.
  let front = { x: player.x, y: player.y - 20 };
  for (const egg of eggs) {
    egg.prevX = egg.x;
    egg.prevY = egg.y;
    if (egg.state === "lying" && state.over === null) {
      if (Math.hypot(egg.x - player.x, egg.y - player.y) < catchRadius) {
        egg.state = "carried";
        events.push({ type: "egg-caught", x: egg.x, y: egg.y });
      }
    }
    if (egg.state === "carried") {
      const dx = egg.x - front.x;
      const dy = egg.y - front.y;
      const far = Math.hypot(dx, dy);
      if (far > trail) {
        egg.x = front.x + (dx / far) * trail;
        egg.y = front.y + (dy / far) * trail;
      }
      front = egg;
    }
    if ((egg.state === "carried" && atHome) || (egg.state === "lying" && calm)) {
      egg.state = "returning";
    } else if (egg.state === "carried" && calm) egg.state = "returning";
    if (egg.state !== "returning") continue;
    const dx = egg.homeX - egg.x;
    const dy = egg.homeY - egg.y;
    const far = Math.hypot(dx, dy);
    const way = homeSpeed * TICK_SECONDS;
    if (far > way) {
      egg.x += (dx / far) * way;
      egg.y += (dy / far) * way;
      continue;
    }
    egg.x = egg.homeX;
    egg.y = egg.homeY;
    egg.state = "home";
    events.push({ type: "egg-home", x: egg.x, y: egg.y });
  }
}

/** At the end, the saved eggs open one after the other, and their pollen flies to Seven. */
function openEggs(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.thief;
  if (director.eggs.some((egg) => egg.state === "returning" || egg.state === "lying")) return;
  director.openTicks -= 1;
  if (director.openTicks > 0) return;
  const egg = director.eggs.find((one) => one.state === "home");
  if (egg === undefined) return;
  egg.state = "open";
  director.openTicks = ticksOf(EGG_THIEVES.egg.openSeconds);
  sendPollen(state, egg.x, egg.y, EGG_THIEVES.egg.pollen);
  events.push({ type: "egg-open", x: egg.x, y: egg.y });
}

/** The egg that a thief wants: the nearest one at home or on the ground that no other thief wants. */
function wantedEgg(state: GameState, thief: Thief): Egg | undefined {
  const taken = new Set(
    state.enemies.map((enemy) =>
      enemy.kind === "thief" && enemy.id !== thief.id ? enemy.egg : null,
    ),
  );
  const free = state.attacks.thief.eggs.filter(
    (egg) => (egg.state === "home" || egg.state === "lying") && !taken.has(egg.id),
  );
  const far = (egg: Egg) => Math.hypot(egg.x - thief.x, egg.y - thief.y);
  return free.sort((a, b) => far(a) - far(b))[0];
}

/** Turns the thief a little to the point and runs it on in the direction of its head. */
function runTo(thief: Thief, { x, y }: Point, speed: number): void {
  const now = Math.atan2(thief.aimY, thief.aimX);
  const wanted = Math.atan2(y - thief.y, x - thief.x);
  const turn = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const most = EGG_THIEVES.thief.turnSpeed * TICK_SECONDS;
  const angle = now + clamp(turn, -most, most);
  thief.aimX = Math.cos(angle);
  thief.aimY = Math.sin(angle);
  // It slows down in a sharp turn: it does not run in circles around its goal.
  const part = Math.max(Math.cos(turn), 0.15);
  thief.x += thief.aimX * speed * part * TICK_SECONDS;
  thief.y += thief.aimY * speed * part * TICK_SECONDS;
  const side = FIELD.width / 2 - THIEF.radius;
  thief.x = clamp(thief.x, -side, side);
}

/** The speed of a thief on its way down, as a part of its full speed: short rushes. */
function rushOf(thief: Thief): number {
  const { seconds, slow } = EGG_THIEVES.thief.rush;
  const wave = Math.sin(
    ((thief.stateTicks * TICK_SECONDS) / seconds + thief.id * 0.37) * Math.PI * 2,
  );
  return slow + (1 - slow) * clamp(0.5 + wave, 0, 1);
}

/** How far a thief aims beside its egg now: it darts from side to side, less and less near the egg. */
function dartOf(thief: Thief, egg: Egg): number {
  const { width, seconds, from } = EGG_THIEVES.thief.dart;
  const turn = ((thief.stateTicks * TICK_SECONDS) / seconds + thief.id * 0.29) * Math.PI * 2;
  return Math.sin(turn) * width * clamp((thief.y - egg.y - 60) / from, 0, 1);
}

/** The thief rears up before it squirts: from 0 to 1. */
export function thiefWarning(thief: Thief): number {
  if (thief.state !== "running" && thief.state !== "hunting") return 0;
  return clamp(1 - thief.spitTicks / ticksOf(EGG_THIEVES.thief.spit.warnSeconds), 0, 1);
}

/** A thief squirts a drop of acid at Seven when he is in front of it. */
function squirt(state: GameState, thief: Thief, events: SimEvent[]): void {
  const { warnSeconds, everySeconds, speed, radius, from, to, angle } = EGG_THIEVES.thief.spit;
  const target = aimPointOf(state, thief);
  const dx = target.x - thief.x;
  const dy = target.y - thief.y;
  const far = Math.hypot(dx, dy);
  const ahead = (dx * thief.aimX + dy * thief.aimY) / Math.max(far, 1) > Math.cos(angle);
  if (!ahead || far < from || far > to) {
    thief.spitTicks = Math.max(thief.spitTicks, ticksOf(warnSeconds));
    return;
  }
  thief.spitTicks -= 1;
  if (thief.spitTicks > 0) return;
  thief.spitTicks = ticksOf(everySeconds);
  const x = thief.x + thief.aimX * THIEF.radius;
  const y = thief.y + thief.aimY * THIEF.radius;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: (dx / far) * speed,
    speedY: (dy / far) * speed,
    radius,
  });
  events.push({ type: "enemy-spit", x, y });
}

/** The state of a thief changes: its time starts again. */
function go(thief: Thief, next: Thief["state"]): void {
  thief.state = next;
  thief.stateTicks = 0;
}

/** Moves a thief for one tick: it runs to its egg, takes it and carries it away. */
export function moveThief(
  state: GameState,
  thief: Thief,
  _group: EggThiefGroup,
  events: SimEvent[],
): void {
  const { speed, grabSeconds, carrySpeed, huntSpeed, huntSeconds, jaws } = EGG_THIEVES.thief;
  switch (thief.state) {
    case "running": {
      const egg = wantedEgg(state, thief);
      thief.egg = egg?.id ?? null;
      if (egg === undefined) {
        go(thief, "hunting");
        return;
      }
      runTo(thief, { x: egg.x + dartOf(thief, egg), y: egg.y }, speed * rushOf(thief));
      squirt(state, thief, events);
      if (Math.hypot(egg.x - thief.x, egg.y - thief.y) < jaws) go(thief, "grabbing");
      return;
    }
    case "grabbing": {
      const egg = eggOf(state, thief);
      // Seven was faster: the egg is no longer there.
      if (egg === undefined || (egg.state !== "home" && egg.state !== "lying")) {
        go(thief, "running");
        return;
      }
      if (thief.stateTicks < ticksOf(grabSeconds)) return;
      egg.state = "stolen";
      go(thief, "carrying");
      events.push({ type: "egg-stolen", x: egg.x, y: egg.y });
      return;
    }
    case "carrying": {
      runTo(thief, { x: thief.x, y: FIELD.height }, carrySpeed);
      const egg = eggOf(state, thief);
      if (egg === undefined) return;
      egg.x = thief.x + thief.aimX * jaws;
      egg.y = thief.y + thief.aimY * jaws;
      return;
    }
    case "hunting":
      // An egg is free again: it goes for it.
      if (wantedEgg(state, thief) !== undefined) {
        go(thief, "running");
        return;
      }
      runTo(thief, aimPointOf(state, thief), huntSpeed);
      squirt(state, thief, events);
      if (thief.stateTicks > ticksOf(huntSeconds)) go(thief, "leaving");
      return;
    case "leaving":
      runTo(thief, { x: thief.x, y: FIELD.height }, huntSpeed);
      return;
  }
}

/** A free egg lies at least this far from the edges of the field. */
const EGG_EDGE = 40;

/** A dead thief drops its pollen, and its egg falls on the ground. */
export function thiefDied(state: GameState, thief: Thief): void {
  dropPollen(state, thief.x, thief.y, EGG_THIEVES.thief.pollen);
  const egg = eggOf(state, thief);
  if (egg?.state !== "stolen") return;
  egg.state = "lying";
  // Seven must reach it: at the top edge, the thief is already half out of the field.
  const { width, height } = FIELD;
  egg.x = clamp(egg.x, -width / 2 + EGG_EDGE, width / 2 - EGG_EDGE);
  egg.y = Math.min(egg.y, height / 2 - EGG_EDGE);
}
