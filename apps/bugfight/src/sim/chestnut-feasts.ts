import { CHESTNUTS, type NutFeast } from "../content/chestnuts.ts";
import { FIRST_ANTS, type Wave } from "../content/waves.ts";
import { clamp } from "./curves.ts";
import { createEnemies } from "./enemies.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Chestnuts, Feaster, GameState } from "./state.ts";

// The pests of "Chestnut Rain" that eat on the ground. They are known ants: each one attacks as its kind does, but its place
// is at the feast (`feastAt`), not in a formation. They run in from the side, go in circles around the food, and run from
// the shade of a thing that falls. Some of them see it too late. A pest that is full runs out of the field at the bottom.

const { feast } = CHESTNUTS;
/** The feasters start this far out of the field. */
const OUT = 70;

function blockOf({ kind, count }: NutFeast): Wave {
  const block = { ...FIRST_ANTS, columns: count, rows: 1 };
  switch (kind) {
    case "ant":
      return { ants: block };
    case "fireant":
      return { fireants: block };
    case "woodant":
      return { woodants: block };
    case "carpenter":
      return { carpenters: block };
  }
}

/** A crowd runs in from the side that is nearer to its feast. */
export function startFeast(state: GameState, level: Chestnuts, plan: NutFeast): void {
  const wave = blockOf(plan);
  const coming = createEnemies(wave, state.nextId, state.field);
  const side = plan.x < 0 ? -1 : 1;
  coming.forEach((enemy, index) => {
    const ring = Math.floor(index / feast.inRing);
    const x = side * (state.field.right + OUT + (index % 6) * 46);
    const y = clamp(plan.y + (random(state) - 0.5) * 240, -40, 400);
    Object.assign(enemy, { state: "formation", guest: true, x, y, prevX: x, prevY: y });
    enemy.feastAt = { x, y };
    level.feasters.push({
      ...{ id: enemy.id, homeX: plan.x, homeY: plan.y, ring },
      ...{ angle: ((index % feast.inRing) / feast.inRing) * 2 * Math.PI + ring * 0.4 },
      ...{ x, y, speedX: 0, speedY: 0, nerve: random(state), scaredTicks: 0, ticks: 0 },
    });
    level.book.guests.push({ id: enemy.id, share: plan.grains / coming.length });
  });
  state.enemies.push(...coming);
  state.nextId += coming.length;
  // Their kind needs its group in the wave: its attacks read it. A flight of the same kind keeps its own group.
  state.wave = { ...wave, ...state.wave };
}

/** The place that a feaster wants in its ring around the food. The outer rings turn the other way. */
function placeAt(one: Feaster): { x: number; y: number } {
  const radius = feast.ring + one.ring * feast.ringGap;
  return {
    x: one.homeX + Math.cos(one.angle) * radius * 1.25,
    y: one.homeY + Math.sin(one.angle) * radius * 0.8,
  };
}

/** The shade that a feaster runs from: the nearest one that it saw. */
function fearOf(level: Chestnuts, one: Feaster): { x: number; y: number } | null {
  for (const nut of level.nuts) {
    const reach = CHESTNUTS.nuts[nut.kind].splash + feast.fear;
    // A calm one sees the shade only just before the thing lands.
    if (nut.height > 0.95 - one.nerve * 0.9) continue;
    if (Math.hypot(nut.x - one.x, nut.y - one.y) < reach) return nut;
  }
  return null;
}

/** All feasters for one tick. The ones that died are gone. */
export function moveFeasters(state: GameState, level: Chestnuts): void {
  const gone = new Set(
    level.feasters.filter(({ y }) => y < state.field.bottom - OUT * 0.6).map(({ id }) => id),
  );
  if (gone.size > 0) state.enemies = state.enemies.filter(({ id }) => !gone.has(id));
  const living = new Map(state.enemies.map((enemy) => [enemy.id, enemy]));
  level.feasters = level.feasters.filter((one) => living.has(one.id));
  for (const one of level.feasters) {
    const enemy = living.get(one.id);
    if (enemy === undefined) continue;
    one.ticks += 1;
    const full = one.ticks > ticksOf(feast.eats + one.nerve * feast.leaves);
    const threat = full ? null : fearOf(level, one);
    if (threat !== null) one.scaredTicks = ticksOf(feast.scared);
    else one.scaredTicks = Math.max(one.scaredTicks - 1, 0);
    one.angle += (one.ring % 2 === 0 ? 1 : -1) * feast.turn * TICK_SECONDS;
    const place = placeAt(one);
    let toX = place.x - one.x;
    let toY = place.y - one.y;
    let speed = Math.min(feast.walk, Math.hypot(toX, toY) * 4);
    if (full) {
      // Full: it runs out at the bottom, in a crooked line.
      toX = Math.sin(one.ticks * 0.035 + one.id) * 0.8;
      toY = -1;
      speed = feast.runs;
    } else if (threat !== null) {
      toX = one.x - threat.x;
      toY = one.y - threat.y;
      speed = feast.flee;
    } else if (one.scaredTicks > 0) speed = 40;
    const far = Math.hypot(toX, toY) || 1;
    const part = Math.min(7 * TICK_SECONDS, 1);
    one.speedX += ((toX / far) * speed - one.speedX) * part;
    one.speedY += ((toY / far) * speed - one.speedY) * part;
    one.x += one.speedX * TICK_SECONDS;
    one.y += one.speedY * TICK_SECONDS;
    // Before that, it stays in the upper part of the field.
    if (!full) one.y = clamp(one.y, -90, state.field.top - 30);
    enemy.feastAt = { x: one.x, y: one.y };
  }
}
