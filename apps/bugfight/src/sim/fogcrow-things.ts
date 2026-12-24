import {
  CROW_THING as THING,
  CROW_TREASURE,
  FOG_CROW as BOSS,
  type CrowThingGroup,
  type CrowThingName,
} from "../content/fogcrow.ts";
import { arrivalLeft } from "./arrival.ts";
import { clamp } from "./curves.ts";
import { pushFan } from "./dragonfly-body.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { CrowThing, Enemy, GameState, Side } from "./state.ts";

/**
 * The shiny things of the Fog Crow (`fogcrow.ts`): a bottle cap, a coin, a shard of a mirror and a key. She throws them, and
 * each one flies in its own way: the cap bounces off the edges, the coin rolls in a curve, the mirror flies straight and
 * bursts into splinters at the edge, the key flies a loop. A stone of Seven shoves a thing. After some stones, the crow must
 * have it.
 */

function newThing(thing: CrowThingName, at: Point, state: CrowThing["state"]): CrowThing {
  return {
    kind: "crowthing",
    id: 0,
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    hitPoints: THING.hitPoints,
    ...{ state, stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ thing, speedX: 0, speedY: 0, angle: 0.4, way: 1 },
    ...{ bounces: THING.kinds[thing].bounces, shoved: 0, mine: false },
  };
}

/** The bottle cap of her entrance: it comes with the ground. */
export function addCrowThings(group: CrowThingGroup, enemies: Enemy[]): void {
  for (let number = 0; number < group.count; number++) {
    const cap = newThing("cap", { x: 0, y: BOSS.entrance.capY + FIELD.height }, "waiting");
    enemies.push({ ...cap, id: enemies.length + 1 });
  }
}

/** Her shiny things in the field. */
export function crowThingsOf(state: GameState): CrowThing[] {
  return state.enemies.filter((enemy): enemy is CrowThing => enemy.kind === "crowthing");
}

/** The thing that she throws next: `thrown` things flew so far. */
export function nextTreasure(thrown: number): CrowThingName {
  return CROW_TREASURE[thrown % CROW_TREASURE.length] ?? "cap";
}

/** She throws a thing from her beak at a point. The oldest things fade when too many lie around. */
export function throwThing(
  state: GameState,
  thing: CrowThingName,
  from: Point,
  at: Point,
  way: Side,
): void {
  const lying = crowThingsOf(state).filter((each) => each.state !== "fading");
  for (const old of lying.slice(0, Math.max(lying.length - THING.mostThings + 1, 0)))
    setState(old, "fading");
  const { speed, curve } = THING.kinds[thing];
  // A thing on a curve starts to its side, so that its way goes through the point.
  const angle = Math.atan2(at.y - from.y, at.x - from.x) - way * curve * 0.32;
  joinFight(state, [
    {
      ...newThing(thing, from, "sliding"),
      way,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
    },
  ]);
}

/** The speed of a thing now. */
export function thingSpeed(thing: CrowThing): number {
  return Math.hypot(thing.speedX, thing.speedY);
}

/** True while a thing does not hurt Seven: it lies still or is slow, or he shot it himself. */
export function isThingCalm(thing: CrowThing): boolean {
  return thing.state !== "sliding" || thing.mine || thingSpeed(thing) < THING.hurtsFrom;
}

/** True while no weapon reaches a thing: it comes with the ground, or it fades. */
export function isThingAway(thing: CrowThing): boolean {
  return thing.state !== "sliding" && thing.state !== "lying";
}

/** A stone shoves a thing along its way, and gas shoves it away. */
export function shoveThing(
  thing: CrowThing,
  from: Point & { speedX?: number; speedY?: number },
  damage: number,
  events: SimEvent[],
): void {
  const x = from.speedX ?? thing.x - from.x;
  const y = from.speedY ?? thing.y - from.y;
  const far = Math.max(Math.hypot(x, y), 1);
  thing.shoved += damage;
  thing.speedX += (x / far) * damage * THING.shove;
  thing.speedY += (y / far) * damage * THING.shove;
  const speed = thingSpeed(thing);
  if (speed > THING.shoveMost) {
    const slower = Math.max(THING.shoveMost / speed, 0.82);
    thing.speedX *= slower;
    thing.speedY *= slower;
  }
  // A thing that still flies at Seven stays dangerous until his stones turned it.
  if (thing.speedY >= 0 || speed < THING.hurtsFrom) thing.mine = true;
  if (thing.state === "lying") setState(thing, "sliding");
  events.push({ type: "fogcrow-clink", x: thing.x, y: thing.y });
}

/** True when Seven shoved a thing enough: she cannot resist it. */
export function isTempting(thing: CrowThing): boolean {
  return !isThingAway(thing) && thing.shoved >= THING.lureAt;
}

/** A thing at the edge of the field bounces off. The mirror bursts into splinters. */
function bounce(state: GameState, thing: CrowThing, events: SimEvent[]): void {
  const wide = FIELD.width / 2 - THING.radius;
  const high = FIELD.height / 2 - THING.radius;
  const outX = Math.abs(thing.x) > wide && Math.sign(thing.speedX) === Math.sign(thing.x);
  const outY = Math.abs(thing.y) > high && Math.sign(thing.speedY) === Math.sign(thing.y);
  if (!outX && !outY) return;
  thing.x = clamp(thing.x, -wide, wide);
  thing.y = clamp(thing.y, -high, high);
  const left = thing.bounces > 0 ? 0.82 : 0.2;
  if (outX) thing.speedX *= -1;
  if (outY) thing.speedY *= -1;
  thing.speedX *= left;
  thing.speedY *= left;
  thing.bounces = Math.max(thing.bounces - 1, 0);
  // After a bounce, a thing rolls straight on.
  events.push({ type: "fogcrow-bounce", x: thing.x, y: thing.y });
  if (thing.thing !== "mirror" || thing.mine) return;
  const back = Math.atan2(thing.speedY, thing.speedX);
  pushFan(state, thing, back, THING.splinters, 0.36, THING.splinterSpeed, 12, "shard");
}

/** One tick of a thing that flies or slides. */
function slide(state: GameState, thing: CrowThing, events: SimEvent[]): void {
  const { drag, curve, spin, speed, bounces } = THING.kinds[thing.thing];
  const now = thingSpeed(thing);
  // The curve gets weaker with its speed, and ends at its first bounce or at a stone.
  if (!thing.mine && thing.bounces === bounces) {
    const turn = thing.way * curve * TICK_SECONDS;
    const { speedX, speedY } = thing;
    thing.speedX = speedX * Math.cos(turn) - speedY * Math.sin(turn);
    thing.speedY = speedX * Math.sin(turn) + speedY * Math.cos(turn);
  }
  // It gets slower: evenly by its drag, and by the ground at its end.
  const keep = Math.max(1 - drag * TICK_SECONDS - (70 * TICK_SECONDS) / Math.max(now, 1), 0);
  thing.speedX *= keep;
  thing.speedY *= keep;
  thing.x += thing.speedX * TICK_SECONDS;
  thing.y += thing.speedY * TICK_SECONDS;
  thing.angle += thing.way * spin * Math.min(now / speed, 1) * TICK_SECONDS;
  bounce(state, thing, events);
  if (now < 26) setState(thing, "lying");
}

/** Moves a shiny thing for one tick. */
export function moveCrowThing(state: GameState, thing: CrowThing, events: SimEvent[]): void {
  switch (thing.state) {
    case "waiting":
      setState(thing, "arriving");
      return;
    case "arriving":
      thing.y =
        BOSS.entrance.capY + (state.round.again ? 0 : arrivalLeft(thing.stateTicks * TICK_SECONDS));
      return;
    case "sliding":
      slide(state, thing, events);
      return;
    case "lying":
      if (thing.stateTicks >= ticksOf(THING.liesSeconds)) setState(thing, "fading");
      return;
    case "fading":
  }
}

/** The things that faded away leave the fight. */
export function crowThingsLeave(state: GameState): void {
  const gone = ticksOf(THING.fadeSeconds);
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "crowthing" || enemy.state !== "fading" || enemy.stateTicks < gone,
  );
}
