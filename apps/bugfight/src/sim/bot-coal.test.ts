import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { clearCoal } from "./bot-coal.ts";
import { newLump } from "./coal-lumps.ts";
import { createState, type GameState } from "./state.ts";

const SPEED = 600;

function coalGame(): GameState {
  const state = createState(1, waveOfHazard("coal"));
  state.player.x = 0;
  state.player.y = -270;
  return state;
}
const lumpAt = (state: GameState, x: number, y: number, speedY = 0) => {
  const look = { stuff: "coal", size: "middle", fossil: null } as const;
  state.enemies.push(newLump(state, look, { x, y, speedX: 0, speedY }, false));
};

describe("the bot in the coal chute", () => {
  test("flies under a lump and fires at it", () => {
    const state = coalGame();
    lumpAt(state, 300, 200);
    const wish = clearCoal(state, SPEED);
    expect(wish?.x).toBeGreaterThan(20);
    expect(wish?.fire).toBe(false);
    state.player.x = 300;
    expect(clearCoal(state, SPEED)?.fire).toBe(true);
  });

  test("gets out of the way of a lump", () => {
    const state = coalGame();
    lumpAt(state, 10, -140, -190);
    const wish = clearCoal(state, SPEED);
    expect(Math.abs(wish?.x ?? 0)).toBeGreaterThan(20);
  });

  test("fetches the slab of a fossil", () => {
    const state = coalGame();
    state.attacks.lump.slabs.push({
      ...{ id: 9, fossil: "fern", x: -200, y: -270, prevX: -200, prevY: -270, ticks: 0 },
    });
    expect(clearCoal(state, SPEED)?.x).toBeLessThan(-20);
  });

  test("does nothing in another level", () => {
    expect(clearCoal(createState(1, {}), SPEED)).toBeUndefined();
  });
});
