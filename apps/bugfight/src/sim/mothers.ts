import { EGGSAC, MOTHER, SPIDERLING, type MotherGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, rowX, setState, ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Eggsac, Enemy, GameState, Mother, Spiderling } from "./state.ts";
import { aimPointOf } from "./target.ts";
import { ANCHOR_TOP } from "./webs.ts";

/**
 * The spider mothers. Each one lowers herself on her thread from over the top edge and swings as a pendulum. She spins
 * an egg sac, which hangs under her and ripens. A ripe egg sac bursts: its spiderlings swarm out and crawl at Seven. A
 * shot egg sac lets no spiderling out. When the mother dies, her egg sac falls and ripens on.
 */

/** Adds the mothers of a wave to the list. They wait over the field, under the points of their threads. */
export function addMothers(group: MotherGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const anchorX = rowX(group.count, MOTHER.rowWidth, slot);
    enemies.push({
      kind: "mother",
      id: enemies.length + 1,
      x: anchorX,
      y: ABOVE_FIELD,
      prevX: anchorX,
      prevY: ABOVE_FIELD,
      hitPoints: MOTHER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(1 + slot * 1.2),
      gasTicks: 0,
      slot,
      anchorX,
      sacTicks: ticksOf(MOTHER.firstSacSeconds),
      // Her head points down, to the field.
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The egg sac of a mother, if she has one. */
function sacOf(state: GameState, mother: Mother): Eggsac | undefined {
  return state.enemies.find(
    (enemy): enemy is Eggsac => enemy.kind === "eggsac" && enemy.mother === mother.id,
  );
}

/** Moves one mother for one tick: down on her thread, then the swing. She spins a new egg sac when it is time. */
export function moveMother(state: GameState, mother: Mother): void {
  switch (mother.state) {
    case "waiting":
      if (mother.stateTicks >= mother.delayTicks) setState(mother, "lowering");
      return;
    case "lowering": {
      // Down on her thread: fast at first, slow at the end.
      const lowerTicks = ticksOf(MOTHER.lowerSeconds);
      const rest = 1 - Math.min(mother.stateTicks / lowerTicks, 1);
      mother.y = ABOVE_FIELD + (ANCHOR_TOP - MOTHER.threadLength - ABOVE_FIELD) * (1 - rest * rest);
      if (mother.stateTicks >= lowerTicks) setState(mother, "swinging");
      return;
    }
    case "swinging": {
      // A pendulum: her thread turns around its point over the top edge.
      const time = mother.stateTicks * TICK_SECONDS;
      const angle = Math.sin((2 * Math.PI * time) / MOTHER.swingSeconds) * MOTHER.swingAngle;
      mother.x = mother.anchorX + Math.sin(angle) * MOTHER.threadLength;
      mother.y = ANCHOR_TOP - Math.cos(angle) * MOTHER.threadLength;
      // Her head points down along her thread.
      mother.aimX = Math.sin(angle);
      mother.aimY = -Math.cos(angle);
      if (sacOf(state, mother) !== undefined || state.over !== null) return;
      mother.sacTicks -= 1;
      if (mother.sacTicks > 0) return;
      spinSac(state, mother);
      mother.sacTicks = ticksOf(MOTHER.sacGapSeconds);
      return;
    }
  }
}

/** The mother spins a new egg sac under her. */
function spinSac(state: GameState, mother: Mother): void {
  const y = mother.y - EGGSAC.below;
  state.enemies.push({
    kind: "eggsac",
    id: state.nextId,
    x: mother.x,
    y,
    prevX: mother.x,
    prevY: y,
    hitPoints: EGGSAC.hitPoints,
    state: "ripening",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    mother: mother.id,
  });
  state.nextId += 1;
}

/** Moves one egg sac for one tick: under its mother, along her head, or it falls after her death. */
export function moveEggsac(state: GameState, sac: Eggsac): void {
  const id = sac.mother;
  const mother = state.enemies.find(
    (enemy): enemy is Mother => enemy.kind === "mother" && enemy.id === id,
  );
  if (mother === undefined) {
    sac.mother = null;
    sac.y -= EGGSAC.fallSpeed * TICK_SECONDS;
    return;
  }
  sac.x = mother.x + mother.aimX * EGGSAC.below;
  sac.y = mother.y + mother.aimY * EGGSAC.below;
}

/** True when an egg sac is ripe: it bursts in this tick. */
export function isRipe(sac: Eggsac): boolean {
  return sac.stateTicks >= ticksOf(EGGSAC.ripeSeconds);
}

/** The mother died: her egg sac falls. */
export function releaseSac(state: GameState, mother: Mother): void {
  const sac = sacOf(state, mother);
  if (sac !== undefined) sac.mother = null;
}

/** A ripe egg sac bursts: its spiderlings fly out to all sides. After the end of a game, nothing comes out. */
export function hatch(state: GameState, sac: Eggsac): void {
  if (state.over !== null) return;
  for (let index = 0; index < SPIDERLING.brood; index++) {
    const angle = (2 * Math.PI * (index + 0.5)) / SPIDERLING.brood;
    state.enemies.push({
      kind: "spiderling",
      id: state.nextId,
      x: sac.x,
      y: sac.y,
      prevX: sac.x,
      prevY: sac.y,
      hitPoints: SPIDERLING.hitPoints,
      state: "spreading",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      speedX: Math.cos(angle) * SPIDERLING.spreadSpeed,
      speedY: Math.sin(angle) * SPIDERLING.spreadSpeed,
      aimX: Math.cos(angle),
      aimY: Math.sin(angle),
    });
    state.nextId += 1;
  }
}

/**
 * True for a spiderling out of a cocoon of the cave (`hanging-cocoons.ts`): it does not hold the end of a wave, and it does
 * not stay. That file moves it.
 */
export function isCocoonSpiderling(enemy: Enemy): enemy is Spiderling {
  return enemy.kind === "spiderling" && enemy.loose === true;
}

/** The spiderlings spread out for this time. Then they crawl at Seven. */
const SPREAD_TICKS = ticksOf(0.5);

/** Moves one spiderling for one tick: it turns to Seven a little in each tick and wobbles to the side. */
export function moveSpiderling(state: GameState, spiderling: Spiderling): void {
  if (spiderling.state === "spreading" && spiderling.stateTicks >= SPREAD_TICKS) {
    setState(spiderling, "crawling");
  }
  const target = aimPointOf(state, spiderling);
  const dx = target.x - spiderling.x;
  const dy = target.y - spiderling.y;
  const length = Math.max(Math.hypot(dx, dy), 1);
  const share = Math.min(SPIDERLING.steer * TICK_SECONDS, 1);
  spiderling.speedX += ((dx / length) * SPIDERLING.chaseSpeed - spiderling.speedX) * share;
  spiderling.speedY += ((dy / length) * SPIDERLING.chaseSpeed - spiderling.speedY) * share;
  const wobble =
    Math.sin(spiderling.stateTicks * TICK_SECONDS * 3 + spiderling.id) * SPIDERLING.wobble;
  const x = spiderling.speedX - (dy / length) * wobble;
  const y = spiderling.speedY + (dx / length) * wobble;
  spiderling.x += x * TICK_SECONDS;
  spiderling.y += y * TICK_SECONDS;
  const speed = Math.hypot(x, y);
  if (speed > 1) {
    spiderling.aimX = x / speed;
    spiderling.aimY = y / speed;
  }
}
