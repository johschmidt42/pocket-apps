import { describe, expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { moveDrops } from "./enemies.ts";
import { TICK_SECONDS } from "./field.ts";
import { createState, type Drop } from "./state.ts";

/** A shot that falls at Seven, this far above him. */
function shotAbove(y: number): Drop {
  return { x: 0, y, prevX: 0, prevY: y, speedX: 0, speedY: -400, radius: 8 };
}

describe("the river pearl (a talisman)", () => {
  it("makes the enemy shots in the still water around Seven slower, and only there", () => {
    const state = createState();
    state.player.x = 0;
    state.player.y = 0;
    state.player.talismans = ["pearl"];
    const near = shotAbove(TALISMAN.pearl.radius - 20);
    const far = shotAbove(TALISMAN.pearl.radius + 20);
    state.drops = [near, far];
    moveDrops(state);
    expect(near.prevY - near.y).toBeCloseTo(400 * TICK_SECONDS * TALISMAN.pearl.slow);
    expect(far.prevY - far.y).toBeCloseTo(400 * TICK_SECONDS);
    // Its speed stays: out of the water, it is as fast as before.
    expect(near.speedY).toBe(-400);
  });

  it("does nothing without the pearl", () => {
    const state = createState();
    state.player.x = 0;
    state.player.y = 0;
    const near = shotAbove(50);
    state.drops = [near];
    moveDrops(state);
    expect(near.prevY - near.y).toBeCloseTo(400 * TICK_SECONDS);
  });
});
