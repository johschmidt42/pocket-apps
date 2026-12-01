import { ARGIOPE, WEAVER, type WeaverGroup } from "../content/enemies.ts";
import { ticksOf, type Countdown } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Argiope, Enemy, GameState } from "./state.ts";
import { addWebSpiders, moveWebSpider, startBites } from "./weavers.ts";

/**
 * The wasp spiders, a variant of the orb weaver. They move and bite with the code of the orb weavers. Only their web is
 * their own: it has a band through the hub that the stones bounce off (`catchSeed()` in `webs.ts`).
 */

/** Adds the wasp spiders of a wave to the list. They wait over the field, over the anchor of their web. */
export function addArgiopes(group: WeaverGroup, enemies: Enemy[]): void {
  addWebSpiders(group, enemies, "argiope");
}

/** Moves one wasp spider for one tick. Its web has a band. */
export function moveArgiope(
  state: GameState,
  spider: Argiope,
  group: WeaverGroup,
  events: SimEvent[],
): void {
  moveWebSpider(state, spider, group, events, ARGIOPE.bandHalfWidth);
}

/** The first bite of a wasp spider can come after a time: the same as for the orb weavers. */
export function firstArgiopeAttack(): Countdown {
  return { ticks: ticksOf(WEAVER.firstAttackSeconds) };
}

/** The wasp spiders bite one after the other, as the orb weavers do. */
export function startArgiopeAttacks(state: GameState, free: Argiope[]): void {
  startBites(state, free, state.attacks.argiope);
}
