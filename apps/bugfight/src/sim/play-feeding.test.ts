import { expect, test, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { FEEDING, FEEDING_POLLEN } from "../content/feeding.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { winsEnough } from "./play-testing.ts";

vi.setConfig({ testTimeout: 90_000 });

/** The gun at the end of chapter 5: the third steps of the stone, the barrel and the drum, the chili 3, the fan 2. */
const GUN = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  top: "fan",
  topStep: 2,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

/** The pests of the greenhouse have the hit points of chapter 6 already. */
const TOUGHER = {};

/** Plays "Feeding Time" with the gun of the end of chapter 5. */
function playFeeding(seed: number, input: (state: GameState) => Input) {
  const state = createState(seed, waveOfHazard("feeding"), {
    budget: FEEDING_POLLEN,
    tougher: TOUGHER,
  });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false }, GUN);
  let bites = 0;
  while (state.over === null && state.tick < 150 * TICKS_PER_SECOND) {
    const events = step(state, input(state));
    if (events.some((event) => event.type === "flytrap-snap" && event.hungry)) bites += 1;
  }
  return { state, bites };
}

// "Feeding Time" of chapter 6 (2026-12-21). With the whiteflies and the fungus gnats and the gun of the end of chapter 5,
// the bot won 7 of 8 games in 45 to 94 seconds: it fed 70 to 85 enemies to the traps and lost 2.9 spots in the mean.
// It waits under a ready trap until the swarm comes to it, and it keeps out of the marks of the hungry traps. A player
// who does nothing is out after about 24 seconds, and one who only stands and fires after about 34: the traps do not get
// the swarms.
test("the bot wins Feeding Time with the gun of chapter 5, and the traps eat many enemies", () => {
  const games = [1, 2, 3].map((seed) => playFeeding(seed, createBot()));
  expect(winsEnough(games, 2, ({ state }) => state.over === "won")).toBe(true);
  const spots = games.reduce((sum, { state }) => sum + state.player.spots, 0) / games.length;
  expect(spots).toBeGreaterThanOrEqual(3);
  for (const { state, bites } of games) {
    expect(state.feeding?.fed).toBeGreaterThan(30);
    expect(state.dropped).toBeLessThanOrEqual(FEEDING_POLLEN);
    expect(state.tick / TICKS_PER_SECOND).toBeGreaterThan(40);
    // The hungry traps bite: the level has its danger.
    expect(bites).toBeGreaterThan(0);
  }
  const fedAll = games.filter(({ state }) => (state.feeding?.fed ?? 0) >= FEEDING.goal);
  expect(fedAll.length).toBeGreaterThan(0);
});

test("a player who does nothing loses Feeding Time, and one who only stands and fires loses too", () => {
  expect(playFeeding(1, () => NO_INPUT).state.over).toBe("lost");
  expect(playFeeding(1, () => ({ ...NO_INPUT, fire: true })).state.over).toBe("lost");
});
