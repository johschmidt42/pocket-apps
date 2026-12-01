import { describe, expect, test } from "vitest";
import { ANOPHELES, MOSQUITO } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { lineOf } from "./enemy-kinds.ts";
import { FIELD } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Anopheles, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.anopheles.anopheles!;

const mosquitoesOf = (state: GameState): Anopheles[] =>
  state.enemies.filter((enemy): enemy is Anopheles => enemy.kind === "anopheles");

/** A game with the malaria mosquitoes. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, WAVES.anopheles);
  state.player.immortal = true;
  return state;
}

describe("the malaria mosquitoes", () => {
  test("wait over the field in their squads and fly in as the mosquitoes do", () => {
    const state = game();
    expect(mosquitoesOf(state)).toHaveLength(GROUP.squads * MOSQUITO.slots.length);
    expect(
      mosquitoesOf(state).every((mosquito) => mosquito.hitPoints === ANOPHELES.hitPoints),
    ).toBe(true);
    runUntil(state, () => mosquitoesOf(state)[0]!.state === "hovering");
  });

  test("sting with a kink: a short dive, then they turn to Seven, blink, and dive on in a new line", () => {
    const state = game();
    const first = mosquitoesOf(state)[0]!;
    runUntil(state, () => first.state === "diving");
    const start = { x: first.x, y: first.y, aimX: first.aimX, aimY: first.aimY };
    // Seven moves to the side: the first line does not lead to him any more.
    state.player.x += 400;
    runUntil(state, () => first.state === "kinking", 1);
    const kink = { x: first.x, y: first.y };
    // The first dive was short and in the first line.
    const way = Math.hypot(kink.x - start.x, kink.y - start.y);
    expect(way).toBeGreaterThan(150);
    expect(way).toBeLessThan(350);
    // The new line points at Seven, and it differs from the first one.
    const toSeven = Math.atan2(state.player.y - first.y, state.player.x - first.x);
    expect(Math.atan2(first.aimY, first.aimX)).toBeCloseTo(toSeven, 6);
    expect(first.aimX * start.aimX + first.aimY * start.aimY).toBeLessThan(0.99);
    expect(lineOf(first)).toBe(first);
    // It holds still while it blinks.
    step(state, NO_INPUT);
    expect(first.x).toBe(kink.x);
    runUntil(state, () => first.state === "plunging", 1);
    expect(lineOf(first)).toBe(first);
    runUntil(state, () => first.state === "returning", 3);
    expect(lineOf(first)).toBeNull();
  });

  test("a first dive out of the field ends the sting: it comes back with no kink", () => {
    const state = game();
    const first = mosquitoesOf(state)[0]!;
    runUntil(state, () => first.state === "diving");
    first.x = FIELD.width / 2 + 75;
    first.aimX = 1;
    first.aimY = 0;
    step(state, NO_INPUT);
    expect(first.state).toBe("returning");
  });
});
