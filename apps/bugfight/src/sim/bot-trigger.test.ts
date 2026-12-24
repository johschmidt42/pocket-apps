import { expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import { createTriggerRest } from "./bot-trigger.ts";
import { createBot } from "./bot.ts";
import { play, type Gun } from "./play-testing.ts";
import { createState } from "./state.ts";

/** The bot asks the rest with these stones in a drum of 20, and with this pull of the trigger. */
function asks(gun: Gun, turns: readonly { rounds: number; pull: number }[]): boolean[] {
  const state = createState(1, { ants: FIRST_ANTS });
  Object.assign(state.player, gun);
  const rests = createTriggerRest();
  return turns.map(({ rounds, pull }) => {
    state.player.gauges.seeds.rounds = rounds;
    state.player.triggerPull = pull;
    return rests(state, 20);
  });
}

const TURNS = [
  { rounds: 20, pull: 0 },
  { rounds: 9, pull: 0 },
  // The drum fills again: it still waits for the big stone.
  { rounds: 14, pull: 0.6 },
  { rounds: 18, pull: 1 },
  { rounds: 17, pull: 0 },
];

it("the bot rests below a half drum until the big stone is ready", () => {
  expect(asks({ trigger: "drawn" }, TURNS)).toEqual([false, true, true, false, false]);
});

it("the bot never rests with another trigger or with the finale drum", () => {
  const never = TURNS.map(() => false);
  expect(asks({ trigger: "plain" }, TURNS)).toEqual(never);
  expect(asks({ trigger: "rapid" }, TURNS)).toEqual(never);
  expect(asks({ trigger: "drawn", drum: "finale" }, TURNS)).toEqual(never);
});

it("the bot wins the first wave with each trigger", () => {
  for (const trigger of ["rapid", "drawn"] as const) {
    const gun: Gun = { level: 4, trigger, triggerStep: 1 };
    expect(play(1, createBot(), 120, "seeds", undefined, gun).state.over).toBe("won");
  }
});
