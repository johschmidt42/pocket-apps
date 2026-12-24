import { waveOfHazard, type Hazard } from "../content/campaign.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { Input } from "./input.ts";
import { giveGun, toughnessOf, type Gun } from "./play-testing.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** Whole games of the hazard levels of the autumn garden for the tests (`play-autumn-*.test.ts`). */

/** The gear of the start of chapter 9: the fire power 9, the magazine 5, and the third steps of the parts. */
export const AUTUMN_GEAR: Gun = {
  level: 9,
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 3, firefly: true, top: "fan", topStep: 3 },
  upgrades: { strength: 8, magazine: 5, charges: 0 },
};

/** Plays one hazard level to its end, or for 150 seconds. The enemies are as tough as in chapter 9. */
export function playHazard(
  hazard: Exclude<Hazard, "rain">,
  budget: number,
  seed: number,
  control: (state: GameState) => Input,
  watch: (state: GameState) => void = () => undefined,
): { state: GameState; hits: number; seconds: number } {
  const state = createState(seed, waveOfHazard(hazard), {
    budget,
    ...toughnessOf("chapter9"),
  });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, AUTUMN_GEAR);
  let hits = 0;
  while (state.over === null && state.tick < 150 * TICKS_PER_SECOND) {
    hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
    watch(state);
  }
  return { state, hits, seconds: state.tick / TICKS_PER_SECOND };
}
