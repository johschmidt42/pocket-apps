import { CHAFER, type ChaferGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  backFromTop,
  OUT_OF_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Chafer, Enemy, GameState } from "./state.ts";

// The rose chafer ("Rosenkäfer"), a variant of the rhinoceros beetle. It floats in a row as the beetles do. Its own
// parts are its fall on Seven and its mirror shell (see `mirrorsBeam` in `enemy-kinds.ts`). After its fall, it comes
// back from the top edge as a carpenter ant does after its dive (`backFromTop()`).

/** The part of the width of the field that the row of the chafers uses. */
const ROW_WIDTH = 0.85;

/** Adds the rose chafers of a wave to the list. They wait over the top edge, over their places. */
export function addChafers(group: ChaferGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, ROW_WIDTH, slot);
    enemies.push({
      kind: "chafer",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: CHAFER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * CHAFER.entryGapSeconds),
      gasTicks: 0,
      slot,
      fallSpeed: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The place of a chafer in its row at a tick. Each one floats a little around it, in its own rhythm. */
export function chaferPlaceOf(group: ChaferGroup, chafer: Chafer, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x:
      rowX(group.count, ROW_WIDTH, chafer.slot) +
      Math.sin(time * 0.7 + chafer.slot * 1.9) * CHAFER.floatX,
    y: group.top + Math.sin(time * 1.3 + chafer.slot * 2.3) * CHAFER.floatY,
  };
}

/** True while a chafer warns or drops: then it attacks in a line, straight down. */
export function isDropping(chafer: Chafer): boolean {
  return chafer.state === "warning" || chafer.state === "dropping";
}

/** True if one more chafer may drop: only a few drop at the same time. */
function mayDrop(state: GameState): boolean {
  let dropping = 0;
  for (const enemy of state.enemies) {
    if (enemy.kind === "chafer" && isDropping(enemy)) dropping += 1;
  }
  return dropping < CHAFER.mostDropping;
}

/** A hit disturbs a chafer in its place: it drops. A dead one does not. */
export function disturbChafer(state: GameState, chafer: Chafer): void {
  if (chafer.hitPoints <= 0 || chafer.state !== "floating" || !mayDrop(state)) return;
  setState(chafer, "warning");
}

/** Moves one rose chafer for one tick. */
export function moveChafer(state: GameState, chafer: Chafer, group: ChaferGroup): void {
  const place = chaferPlaceOf(group, chafer, state.tick);
  switch (chafer.state) {
    case "waiting":
      if (chafer.stateTicks < chafer.delayTicks) return;
      setState(chafer, "entering");
      if (backFromTop(chafer, place, CHAFER.entrySeconds)) setState(chafer, "floating");
      return;
    case "entering":
      if (backFromTop(chafer, place, CHAFER.entrySeconds)) setState(chafer, "floating");
      return;
    case "floating":
      chafer.x = place.x;
      chafer.y = place.y;
      return;
    case "warning":
      // It holds its place, folds its wings and blinks.
      chafer.x = place.x;
      chafer.y = place.y;
      if (chafer.stateTicks >= ticksOf(CHAFER.warnSeconds)) {
        setState(chafer, "dropping");
        chafer.fallSpeed = CHAFER.dropSpeed;
      }
      return;
    case "dropping":
      // It falls like a stone, faster and faster. Under the field, it comes back from the top edge.
      chafer.fallSpeed += CHAFER.gravity * TICK_SECONDS;
      chafer.y -= chafer.fallSpeed * TICK_SECONDS;
      if (chafer.y < -FIELD.height / 2 - OUT_OF_FIELD) {
        setState(chafer, "returning");
        chafer.x = place.x;
        chafer.y = ABOVE_FIELD;
        chafer.prevX = chafer.x;
        chafer.prevY = chafer.y;
      }
      return;
    case "returning":
      if (backFromTop(chafer, place, CHAFER.returnSeconds)) setState(chafer, "floating");
      return;
  }
}

/** The first drop of the chafers comes after a time. */
export function firstChaferAttack(): Countdown {
  return { ticks: ticksOf(CHAFER.firstAttackSeconds) };
}

/**
 * The chafers drop one after the other. When it is time, the floating chafer nearest over Seven starts to warn, if it
 * is near enough to the side of him. `free` are the chafers that are not wrapped.
 */
export function startChaferAttacks(state: GameState, free: Chafer[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.chafer;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  let nearest: Chafer | undefined;
  for (const chafer of free) {
    const side = Math.abs(chafer.x - state.player.x);
    const over = chafer.state === "floating" && chafer.y > state.player.y && side < CHAFER.reachX;
    if (over && side < Math.abs((nearest?.x ?? Infinity) - state.player.x)) nearest = chafer;
  }
  if (nearest === undefined || !mayDrop(state)) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(nearest, "warning");
  attack.ticks = ticksOf(CHAFER.attackEverySeconds);
}
