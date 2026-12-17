import { BOMBARDIER, MORTAR, type BombardierGroup } from "../content/enemies.ts";
import { addRowBeetles, moveRowBeetle, startRowShots } from "./bombardiers.ts";
import { ticksOf, type RowAttack } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Enemy, GameState, Mortar } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The mortar beetle ("Mörserkäfer"), a variant of the bombardier beetle. It floats in a row, turns its back to Seven
// and aims as the bombardier does: the row, the float, the aim and the recoil are the ones of `bombardiers.ts`. Its own
// part is the shot: a hot bubble that flies high to the place where Seven was, and bursts there into a ring of drops.

/** Adds the mortar beetles of a wave to the list. They wait over the field and come one after the other. */
export function addMortars(group: BombardierGroup, enemies: Enemy[]): void {
  addRowBeetles(group, enemies, "mortar");
}

/** Moves one mortar beetle for one tick. At the end of its aim, it lobs its bubble. */
export function moveMortar(
  state: GameState,
  mortar: Mortar,
  group: BombardierGroup,
  events: SimEvent[],
): void {
  moveRowBeetle(state, mortar, group, () => {
    lob(state, mortar, events);
  });
}

/** The beetle lobs a hot bubble from the tip of its back part to the place of Seven (or of the bark doll). */
function lob(state: GameState, mortar: Mortar, events: SimEvent[]): void {
  const target = aimPointOf(state, mortar);
  const x = mortar.x + mortar.aimX * BOMBARDIER.tipDistance;
  const y = mortar.y + mortar.aimY * BOMBARDIER.tipDistance;
  state.shells.push({
    x,
    y,
    prevX: x,
    prevY: y,
    startX: x,
    startY: y,
    targetX: target.x,
    targetY: target.y,
    age: 0,
  });
  events.push({ type: "mortar-shot", x, y });
}

/** The part of its flight that a bubble has behind it, from 0 (shot) to 1 (burst). */
export function flightOf(shell: { age: number }): number {
  return Math.min(shell.age / ticksOf(MORTAR.shellSeconds), 1);
}

/**
 * The bubbles fly for one tick. A bubble flies straight from its start to its target, high in the air: it hurts
 * nobody on its way. At its target, it bursts into a ring of drops that fly out to all sides. After the end of a game,
 * a bubble bursts with no drops.
 */
export function moveShells(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const shell of state.shells) {
    shell.prevX = shell.x;
    shell.prevY = shell.y;
    shell.age += 1;
    const part = flightOf(shell);
    shell.x = shell.startX + (shell.targetX - shell.startX) * part;
    shell.y = shell.startY + (shell.targetY - shell.startY) * part;
    if (part < 1) {
      state.shells[kept] = shell;
      kept += 1;
      continue;
    }
    events.push({ type: "mortar-burst", x: shell.x, y: shell.y });
    if (state.over === null) burst(state, shell.x, shell.y);
  }
  state.shells.length = kept;
}

/** The ring of drops of a burst. */
function burst(state: GameState, x: number, y: number): void {
  for (let drop = 0; drop < MORTAR.burstDrops; drop++) {
    const angle = (drop * 2 * Math.PI) / MORTAR.burstDrops;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * MORTAR.dropSpeed,
      speedY: Math.sin(angle) * MORTAR.dropSpeed,
      radius: MORTAR.dropRadius,
    });
  }
}

/** The first shot of the mortar beetles: the one at the left shoots after a time. */
export function firstMortarAttack(): RowAttack {
  return { ticks: ticksOf(BOMBARDIER.firstAttackSeconds), slot: 0 };
}

/** The mortar beetles shoot one after the other, in the order of the row. */
export function startMortarAttacks(state: GameState, free: Mortar[], group: BombardierGroup): void {
  startRowShots(state, free, group, state.attacks.mortar, MORTAR.shotEverySeconds);
}
