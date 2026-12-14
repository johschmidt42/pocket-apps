import { GIANT_MOSQUITO as BOSS } from "../content/giantmosquito.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { ticksLeft } from "./mosquito-stabs.ts";
import { random } from "./random.ts";
import type { GameState, GiantMosquito, MirrorPlace } from "./state.ts";

/**
 * The dance of the giant mosquito (`giantmosquito.ts`) and her doubles in the mist: four places in a row. They change
 * places in pairs, along arcs. Then all of them stab at the same time. The real one and a double fly in the same way: only
 * the mirror image on the water tells who is who.
 */

/** A dancer: she or a double. */
type Dancer = Point & { place: MirrorPlace; aimX: number; aimY: number };

/** The seconds of the plunge of her needle, at the end of the time of a mark. */
export const PLUNGE_SECONDS = 0.09;
/** The dancers come back to their places in this share of the way per tick. */
const GLIDE = 0.06;

/** The place in the row, from the left. */
export function slotX(slot: number): number {
  return (slot - (BOSS.mirror.count - 1) / 2) * BOSS.mirror.apart;
}

/** The first places: each one in its own. */
export function firstPlaces(): MirrorPlace[] {
  return Array.from({ length: BOSS.mirror.count }, (_, slot) => ({ slot, from: slot, bow: 1 }));
}

/** The pairs that can change places at the same time. */
const SWAPS = [
  [1, 0, 3, 2],
  [0, 2, 1, 3],
  [3, 1, 2, 0],
  [2, 3, 0, 1],
] as const;

/** The next step of the dance: each dancer gets its new place. It is never the same step two times in a row. */
export function nextStep(state: GameState, places: readonly MirrorPlace[]): void {
  const same = SWAPS.findIndex((swap) =>
    places.every(({ slot, from }) => swap[from] === slot && slot !== from),
  );
  const others = SWAPS.filter((_, index) => index !== same);
  const swap = others[Math.floor(random(state) * others.length)] ?? SWAPS[0];
  for (const place of places) {
    place.from = place.slot;
    place.slot = swap[place.slot] ?? place.slot;
    place.bow = place.slot > place.from ? 1 : -1;
  }
}

/** The places of the marks of all dancers: a row with the middle of one mark on Seven. The first one is at the left. */
export function rowOfMarks(player: Point): Point[] {
  const { count, markApart } = BOSS.mirror;
  const most = FIELD.width / 2 - 40;
  // The mark on Seven: in the middle of the field one of the middle ones, at an edge the last one.
  const own = clamp(Math.round((player.x / FIELD.width + 0.5) * count - 0.5), 0, count - 1);
  return Array.from({ length: count }, (_, index) => ({
    x: clamp(player.x + (index - own) * markApart, -most, most),
    y: player.y,
  }));
}

/** A dancer for one tick, at its place in the dance, over its mark or at its stab. */
export function dancerAt(boss: GiantMosquito, dancer: Dancer): void {
  const { place } = dancer;
  const { swapSeconds, bow } = BOSS.mirror;
  if (boss.state === "dancing") {
    const part = smooth(Math.min(boss.stateTicks / ticksOf(swapSeconds), 1));
    const far = Math.abs(place.slot - place.from);
    dancer.x = slotX(place.from) + (slotX(place.slot) - slotX(place.from)) * part;
    dancer.y = boss.homeY + place.bow * Math.sin(part * Math.PI) * bow * Math.min(far, 2) * 0.75;
    dancer.aimX = 0;
    dancer.aimY = -1;
    return;
  }
  const mark = boss.marks.find(({ slot }) => slot === place.slot);
  if (mark === undefined) return;
  const home = { x: slotX(place.slot), y: boss.homeY };
  const length = Math.max(Math.hypot(mark.x - home.x, mark.y - home.y), 1);
  const way = { x: (mark.x - home.x) / length, y: (mark.y - home.y) / length };
  dancer.aimX = way.x;
  dancer.aimY = way.y;
  const left = ticksLeft(mark);
  const plunge = ticksOf(PLUNGE_SECONDS);
  if (left > plunge) {
    dancer.x += (home.x - dancer.x) * GLIDE;
    dancer.y += (home.y - dancer.y) * GLIDE;
    return;
  }
  const part = clamp(1 - left / plunge, 0, 1);
  dancer.x = home.x + way.x * (length - BOSS.stab.reach) * part;
  dancer.y = home.y + way.y * (length - BOSS.stab.reach) * part;
}
