import { PEARL, type MidgeStart } from "../content/pearl.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import type { GameState, DanceMidge } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The dancing midges of the water pearl (`pearl.ts`). The real animal: in the evening, the males of the non-biting midges
// ("Zuckmücken") dance in a column over the water, up and down, and wait for a female. Here the column stands in the way of
// the pearl: a midge that it hits is out and pushes it aside. After their dance, they sink down to Seven, and a touch
// costs him a spot. One or two stones kill a midge.

/** A group of midges comes from the near side of the field. */
export function addDanceMidges(state: GameState, { x, y, count }: MidgeStart): void {
  const side = x < 0 ? -1 : 1;
  for (let seat = 0; seat < count; seat++) {
    const id = state.nextId;
    state.nextId += 1;
    const from = { x: side * (FIELD.width / 2 + 60 + seat * 40), y: y + 90 };
    state.enemies.push({
      id,
      kind: "dancemidge",
      ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
      hitPoints: PEARL.midge.hitPoints,
      state: "coming",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ homeX: x, homeY: y, side, seat },
    });
  }
}

/** The place of a midge in the dance: up and down in a narrow column, each one a little later than the one before. */
function danceAt({ homeX, homeY, seat }: DanceMidge, seconds: number): { x: number; y: number } {
  const beat = seconds * 3.4 - seat * 1.1;
  return {
    x: homeX + Math.sin(beat * 2) * 34 + (seat % 2 === 0 ? -1 : 1) * PEARL.midge.gap * 0.5,
    y: homeY + (seat - 1) * PEARL.midge.gap + Math.sin(beat) * 46,
  };
}

/** Moves one midge for one tick. */
export function moveDanceMidge(state: GameState, midge: DanceMidge): void {
  const { comeSeconds, danceSeconds, sink } = PEARL.midge;
  const seconds = midge.stateTicks / TICKS_PER_SECOND;
  const enter = (next: DanceMidge["state"]) => {
    midge.state = next;
    midge.stateTicks = 0;
  };
  switch (midge.state) {
    case "coming": {
      const part = smooth(seconds / comeSeconds);
      const goal = danceAt(midge, 0);
      const from = {
        x: midge.side * (FIELD.width / 2 + 60 + midge.seat * 40),
        y: midge.homeY + 90,
      };
      midge.x = from.x + (goal.x - from.x) * part;
      midge.y = from.y + (goal.y - from.y) * part + Math.sin(part * Math.PI) * 50;
      if (midge.stateTicks >= ticksOf(comeSeconds)) enter("dancing");
      return;
    }
    case "dancing": {
      const at = danceAt(midge, seconds);
      midge.x = at.x;
      midge.y = at.y;
      if (midge.stateTicks >= ticksOf(danceSeconds + midge.seat * 0.7)) enter("sinking");
      return;
    }
    case "sinking": {
      // Slow at first, in a zigzag, and a little to the side of Seven (or of the bark doll).
      const pace = smooth(seconds / 0.8);
      const toSeven = clamp((aimPointOf(state, midge).x - midge.x) * 1.1, -150, 150);
      midge.x += (toSeven + Math.cos(seconds * 7) * 170) * pace * TICK_SECONDS;
      midge.y -= sink * pace * TICK_SECONDS;
    }
  }
}
