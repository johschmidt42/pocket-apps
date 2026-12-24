import { KITE } from "../content/kite.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { knotOfBow } from "./kite-tail.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Kite, type KiteMoth } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// The moths of "The Kite". They fly in from the sides, sit down on the last bows of the tail and eat them. Seven shoots them
// off. An eaten bow falls off with all that hangs under it. When no bow is left, the hungry moths fly at Seven.

const { moth: MOTH } = KITE;

/** So many moths come in from both sides. */
export function bringMoths(state: GameState, kite: Kite, count: number): void {
  for (let index = 0; index < count && kite.moths.length < MOTH.most; index++) {
    const side = index % 2 === 0 ? 1 : -1;
    const x = side * (state.field.right + 60);
    const y = -60 + random(state) * 260;
    kite.moths.push({
      ...{ id: state.nextId, x, y, prevX: x, prevY: y, bow: null, sits: false },
      ...{ ticks: 0, age: 0, hitPoints: MOTH.hitPoints, hitTicks: 1000 },
    });
    state.nextId += 1;
  }
}

/** The last bow that no other moth wants. */
function freeBow(kite: Kite, moth: KiteMoth): number | null {
  for (let bow = kite.bows - 1; bow >= 0; bow--)
    if (!kite.moths.some((other) => other !== moth && other.bow === bow)) return bow;
  return null;
}

/** No bow is left, and the moth is hungry: it flies at Seven, and bites once. */
function hunt({ player, over }: GameState, kite: Kite, moth: KiteMoth, events: SimEvent[]): void {
  const dx = player.x - moth.x;
  const dy = player.y - moth.y;
  const far = Math.hypot(dx, dy) || 1;
  const sway = Math.sin(moth.age * 0.05 + moth.id) * 0.7;
  moth.x += ((dx - dy * sway) / far) * MOTH.speed * TICK_SECONDS;
  moth.y += ((dy + dx * sway) / far) * MOTH.speed * TICK_SECONDS;
  if (far > MOTH.radius * 0.7 + PLAYER_HIT_RADIUS || over !== null) return;
  kite.bitten = true;
  moth.hitPoints = 0;
  events.push({ type: "kite-moth-dies", x: moth.x, y: moth.y });
}

/** All moths for one tick. */
export function moveMoths(state: GameState, kite: Kite, events: SimEvent[]): void {
  for (const moth of kite.moths) {
    Object.assign(moth, { prevX: moth.x, prevY: moth.y });
    moth.age += 1;
    moth.hitTicks += 1;
    if (moth.bow !== null && moth.bow >= kite.bows) Object.assign(moth, { bow: null, sits: false });
    if (kite.endTicks !== null) Object.assign(moth, { bow: null, sits: false });
    else moth.bow ??= freeBow(kite, moth);
    const knot = moth.bow === null ? undefined : kite.tail[knotOfBow(moth.bow)];
    if (knot === undefined) {
      if (kite.bows > 0 || kite.endTicks !== null) moth.y += MOTH.speed * TICK_SECONDS;
      else hunt(state, kite, moth, events);
      continue;
    }
    if (moth.sits) {
      moth.x = knot.x;
      moth.y = knot.y;
      moth.ticks += 1;
      if (moth.ticks > ticksOf(MOTH.eats) && moth.bow !== null) {
        kite.bows = moth.bow;
        events.push({ type: "kite-bow-eaten", x: knot.x, y: knot.y });
        Object.assign(moth, { bow: null, sits: false, ticks: 0 });
      }
      continue;
    }
    // It flutters: up and down, and never straight.
    const dx = knot.x - moth.x;
    const dy = knot.y - moth.y;
    const far = Math.hypot(dx, dy) || 1;
    const speed = MOTH.speed * (far < 160 ? 1.7 : 1) * TICK_SECONDS;
    const sway = Math.sin(moth.age * 0.06 + moth.id) * 1.1;
    moth.x += ((dx - dy * sway * 0.4) / far) * speed;
    moth.y += ((dy + dx * sway * 0.4) / far) * speed;
    if (far > MOTH.radius) continue;
    Object.assign(moth, { sits: true, ticks: 0 });
    events.push({ type: "kite-moth-sits", x: moth.x, y: moth.y });
  }
  kite.moths = kite.moths.filter(({ y, hitPoints }) => y < state.field.top + 80 && hitPoints > 0);
}

/** A shot (or a burst) at this place hits a moth. Returns true if it touched one. */
export function hitMothAt(
  state: GameState,
  kite: Kite,
  shot: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): boolean {
  const moth = kite.moths.find(
    ({ x, y }) => Math.hypot(x - shot.x, y - shot.y) < MOTH.radius + size,
  );
  if (moth === undefined) return false;
  moth.hitPoints -= onThing(state, damage);
  moth.hitTicks = 0;
  const dies = moth.hitPoints <= 0;
  events.push({ type: dies ? "kite-moth-dies" : "kite-moth-hit", x: moth.x, y: moth.y });
  if (dies) kite.moths = kite.moths.filter((other) => other !== moth);
  return true;
}
