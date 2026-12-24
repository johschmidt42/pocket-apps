import { describe, expect, test } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { fightCaveJumpers } from "./bot-cave-jumpers.ts";
import { createState, type GameState } from "./state.ts";

const WANT = { x: 0, y: -140 };
function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  state.player.y = -140;
  return state;
}
const place = (state: GameState, want = WANT) => fightCaveJumpers(state, want, 700)!;
const away = ({ x, y }: { x: number; y: number }) => Math.hypot(x - WANT.x, y - WANT.y);

describe("the bot with the springtails, the cave crickets and the trapdoor spiders", () => {
  test("has nothing to do without them", () => {
    expect(fightCaveJumpers(game(WAVES.ants), WANT, 700)).toBeUndefined();
  });

  test("goes where it wants while nothing comes near", () => {
    expect(place(game(WAVES.springtails), { x: 90, y: -140 })).toMatchObject({
      x: 90,
      y: -140,
      fire: true,
    });
  });

  test("gets away from a drop, and from a springtail that flies at it", () => {
    const state = game(WAVES.springtails);
    state.drops.push({
      ...{ x: 0, y: -40, prevX: 0, prevY: -40, speedX: 0, speedY: -340, radius: 8 },
    });
    expect(away(place(state))).toBeGreaterThan(20);
    state.drops = [];
    Object.assign(state.enemies[0]!, { state: "flying", x: 0, y: 20, speedX: 0, speedY: -500 });
    expect(away(place(state))).toBeGreaterThan(20);
    Object.assign(state.enemies[0]!, { state: "walking", x: 0, y: -120 });
    expect(away(place(state))).toBeGreaterThan(20);
  });

  test("leaves the arc of a cave cricket, and flies under one that clings to its wall", () => {
    const state = game(WAVES.cavecrickets);
    const [one, other] = state.enemies;
    const arc = { fromX: -706, fromY: 200, toX: 706, toY: 200, cornerX: 0, cornerY: -480 };
    for (const [now, stateTicks] of [
      ["crouching", 60],
      ["leaping", 20],
    ] as const) {
      Object.assign(one!, { ...arc, state: now, stateTicks, leapTicks: 140, x: -500, y: 60 });
      expect(away(place(state))).toBeGreaterThan(20);
    }
    Object.assign(one!, { state: "feeling", x: -706, y: 200 });
    Object.assign(other!, { state: "clinging", x: 706, y: 200 });
    expect(place(state).x).toBeGreaterThan(100);
  });

  test("leaves the goal of a trapdoor spider, and flies under one that is dazed", () => {
    const state = game(WAVES.trapdoors);
    const [one, other] = state.enemies;
    Object.assign(one!, { state: "trembling", x: 0, y: 60, goalX: 0, goalY: -140 });
    expect(away(place(state))).toBeGreaterThan(20);
    Object.assign(one!, { state: "shooting", x: -300, y: 100 });
    Object.assign(other!, { state: "dazed", x: 300, y: 100 });
    expect(place(state).x).toBeGreaterThan(100);
  });
});
