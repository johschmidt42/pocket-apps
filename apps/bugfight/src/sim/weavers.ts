import { bodyOf, WEAVER, type WeaverGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  aimAt,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  PLAYER_MARGIN,
  type Argiope,
  type Enemy,
  type GameState,
  type Weaver,
  type Web,
} from "./state.ts";
import { aimPointOf } from "./target.ts";
import { cellX, mendPlaceOf, newWeb, spinPlaceOf, startAnchorOf } from "./webs.ts";

/**
 * The orb weavers. Each one lowers itself on a thread, spins its web, and sits in its hub. When Seven is under it, it
 * drops on its thread and bites. When its web has holes, it runs to them and mends them. The shape of the web and the
 * hits on it are in `webs.ts`. The wasp spider, a variant, does all of this too: only its web has a band.
 */

/** A spider in its web: the orb weaver or its variant, the wasp spider. */
export type WebSpider = Weaver | Argiope;

/** True for a spider in its web. */
export function isWebSpider(enemy: Enemy): enemy is WebSpider {
  return enemy.kind === "weaver" || enemy.kind === "argiope";
}

/** The hub of the web of a weaver in a wave: the middle of its web. */
export function hubOf(group: WeaverGroup, slot: number): Point {
  return { x: rowX(group.count, WEAVER.rowWidth, slot), y: group.top };
}

/** Adds the weavers of a wave to the list. They wait over the field, over the anchor of their web. */
export function addWeavers(group: WeaverGroup, enemies: Enemy[]): void {
  addWebSpiders(group, enemies, "weaver");
}

/** Adds the spiders of a kind to the list. They wait over the field, over the anchor of their web. */
export function addWebSpiders(group: WeaverGroup, enemies: Enemy[], kind: WebSpider["kind"]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const hub = hubOf(group, slot);
    const { x } = startAnchorOf(newWeb(0, hub.x, hub.y));
    enemies.push({
      kind,
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: bodyOf(kind).hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(WEAVER.firstSeconds + slot * WEAVER.entryGapSeconds),
      gasTicks: 0,
      slot,
      // Its head looks down, to the field.
      aimX: 0,
      aimY: -1,
      targetX: x,
      targetY: hub.y,
      cell: -1,
      restTicks: 0,
    });
  }
}

/** The web of a weaver, or of the weaver with the id of a web event. A web has the id of its weaver. */
export function webOf(state: GameState, weaver: { id: number }): Web | undefined {
  return state.webs.find((web) => web.id === weaver.id);
}

/** Turns the head of the weaver to the way to a point. */
function faceWay(weaver: WebSpider, point: Point): void {
  const dx = point.x - weaver.x;
  const dy = point.y - weaver.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.5) return;
  weaver.aimX = dx / length;
  weaver.aimY = dy / length;
}

/** Moves the weaver to a point, at most `speed` field units per second. Returns true when it is there. */
function runTo(weaver: WebSpider, point: Point, speed: number): boolean {
  faceWay(weaver, point);
  const dx = point.x - weaver.x;
  const dy = point.y - weaver.y;
  const distance = Math.hypot(dx, dy);
  const most = speed * TICK_SECONDS;
  if (distance <= most) {
    weaver.x = point.x;
    weaver.y = point.y;
    return true;
  }
  weaver.x += (dx / distance) * most;
  weaver.y += (dy / distance) * most;
  return false;
}

/** The open cell of the web that is nearest to x, or -1 if the web has no hole. */
export function nearestHole(web: Web, x: number): number {
  let nearest = -1;
  let distance = Infinity;
  web.cells.forEach((cell, index) => {
    const away = Math.abs(cellX(web, index) - x);
    if (cell.open && away < distance) {
      nearest = index;
      distance = away;
    }
  });
  return nearest;
}

/** Sends the weaver to the next hole of its web, or back to the hub if the web has no hole. */
function runToNextHole(weaver: WebSpider, web: Web): void {
  weaver.cell = nearestHole(web, weaver.x);
  setState(weaver, "running");
}

/** Moves one weaver for one tick. Its web has no band. */
export function moveWeaver(
  state: GameState,
  weaver: Weaver,
  group: WeaverGroup,
  events: SimEvent[],
): void {
  moveWebSpider(state, weaver, group, events, 0);
}

/** Moves one spider in its web for one tick. Its new web has a band of this half width (0: none). */
export function moveWebSpider(
  state: GameState,
  weaver: WebSpider,
  group: WeaverGroup,
  events: SimEvent[],
  bandHalfWidth: number,
): void {
  if (weaver.state === "waiting") {
    if (weaver.stateTicks < weaver.delayTicks) return;
    const hub = hubOf(group, weaver.slot);
    state.webs.push(newWeb(weaver.id, hub.x, hub.y, bandHalfWidth));
    setState(weaver, "lowering");
  }
  const web = webOf(state, weaver);
  if (web === undefined) return;
  const hub = { x: web.x, y: web.y };
  if (weaver.restTicks > 0) weaver.restTicks -= 1;
  switch (weaver.state) {
    case "waiting":
      // It started to lower itself above: it never waits again.
      return;
    case "lowering": {
      // Down on its thread from the top edge: fast at first, slow at the end.
      const anchor = startAnchorOf(web);
      const lowerTicks = ticksOf(WEAVER.lowerSeconds);
      const rest = 1 - Math.min(weaver.stateTicks / lowerTicks, 1);
      weaver.x = anchor.x;
      weaver.y = ABOVE_FIELD + (anchor.y - ABOVE_FIELD) * (1 - rest * rest);
      if (weaver.stateTicks >= lowerTicks) setState(weaver, "spinning");
      return;
    }
    case "spinning": {
      web.built = Math.min(weaver.stateTicks / ticksOf(WEAVER.spinSeconds), 1);
      const place = spinPlaceOf(web, web.built);
      faceWay(weaver, place);
      weaver.x = place.x;
      weaver.y = place.y;
      if (web.built >= 1) setState(weaver, "sitting");
      return;
    }
    case "sitting":
      // It sits head down and watches Seven. A hole in its web comes first.
      aimAt(weaver, aimPointOf(state, weaver));
      if (web.cells.some((cell) => cell.open)) runToNextHole(weaver, web);
      return;
    case "threatening":
      aimAt(weaver, { x: weaver.targetX, y: weaver.targetY });
      if (weaver.stateTicks < ticksOf(WEAVER.threatSeconds)) return;
      // After the end of a game, it does not bite.
      setState(weaver, state.over === null ? "dropping" : "sitting");
      return;
    case "dropping":
      if (runTo(weaver, { x: weaver.targetX, y: weaver.targetY }, WEAVER.dropSpeed)) {
        setState(weaver, "biting");
      }
      return;
    case "biting":
      if (weaver.stateTicks >= ticksOf(WEAVER.biteSeconds)) setState(weaver, "climbing");
      return;
    case "climbing":
      if (runTo(weaver, hub, WEAVER.climbSpeed)) {
        weaver.restTicks = ticksOf(WEAVER.restSeconds);
        setState(weaver, "sitting");
      }
      return;
    case "running": {
      const there =
        weaver.cell < 0
          ? runTo(weaver, hub, WEAVER.runSpeed)
          : runTo(weaver, mendPlaceOf(web, weaver.cell), WEAVER.runSpeed);
      if (there) setState(weaver, weaver.cell < 0 ? "sitting" : "mending");
      return;
    }
    case "mending": {
      const cell = web.cells[weaver.cell];
      if (cell === undefined) {
        runToNextHole(weaver, web);
        return;
      }
      cell.strength = Math.min(cell.strength + TICK_SECONDS / WEAVER.mendSeconds, 1);
      if (cell.strength < 1) return;
      cell.open = false;
      events.push({ type: "web-mended", id: web.id, cell: weaver.cell, x: weaver.x, y: weaver.y });
      runToNextHole(weaver, web);
      return;
    }
  }
}

/** The first bite of a weaver can come after a time. */
export function firstWeaverAttack(): Countdown {
  return { ticks: ticksOf(WEAVER.firstAttackSeconds) };
}

/**
 * The weavers bite one after the other. When it is time, a weaver that sits in its hub, has rested, and has Seven under
 * it raises its front legs. Its target is the place of Seven now. If none can, the weavers try again soon. `free` are
 * the weavers that are not wrapped: a weaver in a cocoon of silk cannot bite.
 */
export function startWeaverAttacks(state: GameState, free: Weaver[]): void {
  startBites(state, free, state.attacks.weaver);
}

/** The spiders of a kind bite one after the other, with this countdown (see `startWeaverAttacks()`). */
export function startBites(state: GameState, free: WebSpider[], attack: Countdown): void {
  const player = aimPointOf(state, null);
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  let ready: WebSpider | undefined;
  for (const enemy of free) {
    if (enemy.state !== "sitting" || enemy.restTicks > 0) continue;
    const under =
      player.y < enemy.y - WEAVER.biteBelow && Math.abs(player.x - enemy.x) < WEAVER.biteSide;
    if (!under) continue;
    if (ready === undefined || Math.abs(enemy.x - player.x) < Math.abs(ready.x - player.x)) {
      ready = enemy;
    }
  }
  if (ready === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  ready.targetX = player.x;
  ready.targetY = Math.max(player.y, -FIELD.height / 2 + PLAYER_MARGIN);
  setState(ready, "threatening");
  attack.ticks = ticksOf(WEAVER.biteEverySeconds);
}

/** True while a spider in its web bites: it raises its front legs, drops to its target, or bites there. */
export function isBiting(enemy: Enemy): enemy is WebSpider {
  return (
    isWebSpider(enemy) &&
    (enemy.state === "threatening" || enemy.state === "dropping" || enemy.state === "biting")
  );
}
