import { describe, expect, test } from "vitest";
import { PEARL } from "../content/pearl.ts";
import { onLeaf, pearlGame, playOn, playToPicture, throwPearl } from "./pearl-testing.ts";
import type { DanceMidge, GameState } from "./state.ts";

const midgesOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is DanceMidge => enemy.kind === "dancemidge");

/** A game with some far plants, so that the picture stays, and with two midges. The pearl stays on its leaf. */
function midgeGame(x = 300): GameState {
  const state = pearlGame({ rows: ["ddddd"], midges: [{ at: 0.2, x, y: 0, count: 2 }] });
  playToPicture(state);
  return state;
}

describe("the dancing midges", () => {
  test("come from the near side, dance in a column, and then sink down to Seven", () => {
    const state = midgeGame();
    playOn(state, 1, () => midgesOf(state).length > 0);
    expect(midgesOf(state).map(({ x }) => x > 800)).toEqual([true, true]);
    playOn(state, 1.6, onLeaf(state));
    expect(midgesOf(state).map(({ state: now }) => now)).toEqual(["dancing", "dancing"]);
    for (const { x } of midgesOf(state)) expect(Math.abs(x - 300)).toBeLessThan(70);
    const [midge] = midgesOf(state);
    const wait = onLeaf(state);
    playOn(state, PEARL.midge.danceSeconds, () => wait() || midge?.state === "sinking");
    expect(midge?.state).toBe("sinking");
    const start = midge?.y ?? 0;
    playOn(state, 1.2);
    expect(midge?.y).toBeLessThan(start - 80);
  });

  test("hurt Seven, and a midge that he does not meet is gone", () => {
    const state = midgeGame(0);
    const spots = state.player.spots;
    const wait = onLeaf(state);
    playOn(state, 9, () => wait() || state.player.spots < spots);
    expect(state.player.spots).toBe(spots - 1);
    state.player.x = 700;
    playOn(state, 6, () => wait() || midgesOf(state).length === 0);
    expect(midgesOf(state)).toEqual([]);
  });

  test("push the pearl aside: the midge is out", () => {
    const state = midgeGame(-300);
    playOn(state, 2.5, onLeaf(state));
    const [midge] = midgesOf(state);
    if (midge === undefined) throw new Error("No midge.");
    const pearl = throwPearl(state, { x: midge.x - 10, y: midge.y + 80, speedX: 0, speedY: -500 });
    const events = playOn(state, 0.3);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "enemy-died", kind: "dancemidge", id: midge.id }),
    );
    expect(pearl.speedY).toBeGreaterThan(0);
    expect(Math.abs(pearl.speedX)).toBeGreaterThan(5);
  });
});
